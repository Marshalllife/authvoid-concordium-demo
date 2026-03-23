// Redeploy only the ZK verifier contract (source changed).
// Updates ZK_CONTRACT_INDEX in .env.local automatically.
// Run: node scripts/redeploy-zk.mjs
import { readFileSync, writeFileSync } from 'fs'
import { createHash } from 'crypto'
import { createRequire } from 'module'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'

const require = createRequire(import.meta.url)
const __dirname = dirname(fileURLToPath(import.meta.url))

// Load .env.local
const envPath = join(__dirname, '..', '.env.local')
const env = {}
readFileSync(envPath, 'utf8').split('\n').forEach(line => {
  if (!line || line.startsWith('#')) return
  const idx = line.indexOf('=')
  if (idx === -1) return
  env[line.slice(0, idx).trim()] = line.slice(idx + 1).trim()
})

const { ConcordiumGRPCNodeClient } = require('@concordium/web-sdk/nodejs')
const {
  AccountAddress, buildAccountSigner, parseWallet,
  TransactionExpiry, AccountTransactionType,
  signTransaction, TransactionHash,
  CcdAmount, Energy, Parameter, ContractName, ModuleReference,
} = require('@concordium/web-sdk')
const { credentials } = require('@grpc/grpc-js')

const NODE = env.CONCORDIUM_NODE || 'node.testnet.concordium.com'
const PORT = parseInt(env.CONCORDIUM_PORT || '20000')
const client = new ConcordiumGRPCNodeClient(NODE, PORT, credentials.createInsecure(), { timeout: 30000 })

const walletExport = parseWallet(env.ADMIN_WALLET_EXPORT)
const adminAddress = AccountAddress.fromBase58(walletExport.value.address)
const signer = buildAccountSigner(walletExport)

function moduleRefFromFile(wasmPath) {
  const bytes = readFileSync(wasmPath)
  const hash = createHash('sha256').update(bytes).digest('hex')
  return ModuleReference.fromHexString(hash)
}

async function sendTx(payload, type) {
  const nextNonce = await client.getNextAccountNonce(adminAddress)
  const header = {
    expiry: TransactionExpiry.fromDate(new Date(Date.now() + 300_000)),
    nonce: nextNonce.nonce,
    sender: adminAddress,
  }
  const transaction = { header, payload, type }
  const signature = await signTransaction(transaction, signer)
  const txHash = await client.sendAccountTransaction(transaction, signature)
  const txHex = TransactionHash.toHexString(txHash)
  console.log(`  tx: ${txHex}`)
  return await client.waitForTransactionFinalization(txHash)
}

async function main() {
  console.log(`Admin: ${AccountAddress.toBase58(adminAddress)}`)
  console.log(`Node:  ${NODE}:${PORT}`)

  const wasmPath = join(__dirname, '..', 'contracts', 'target', 'authvoid_zk_verifier.wasm.v1')
  const moduleRef = moduleRefFromFile(wasmPath)
  const refHex = ModuleReference.toHexString(moduleRef)

  console.log(`\nZK module ref: ${refHex}`)

  // Deploy module if not already on-chain
  try {
    await client.getModuleSource(moduleRef)
    console.log('  module already on-chain — skipping deploy')
  } catch {
    console.log('  deploying new module...')
    const source = new Uint8Array(readFileSync(wasmPath))
    await sendTx({ source }, AccountTransactionType.DeployModule)
  }

  // Init new contract instance
  console.log('\nInitialising new authvoid_zk_verifier...')
  const result = await sendTx(
    {
      amount: CcdAmount.fromMicroCcd(0n),
      moduleRef,
      initName: ContractName.fromString('authvoid_zk_verifier'),
      param: Parameter.empty(),
      maxContractExecutionEnergy: Energy.create(10_000n),
    },
    AccountTransactionType.InitContract
  )

  const contractAddress =
    result.summary?.contractInitialized?.address ??
    result.contractInitialized?.address
  if (!contractAddress) {
    const safe = JSON.stringify(result, (_, v) => typeof v === 'bigint' ? v.toString() : v, 2)
    console.log('raw result:', safe)
    throw new Error('Could not extract contract address')
  }

  const newIndex = contractAddress.index
  console.log(`\nNew ZK contract index: ${newIndex}`)

  // Patch .env.local
  const envContent = readFileSync(envPath, 'utf8')
  const updated = envContent.replace(
    /^ZK_CONTRACT_INDEX=.*/m,
    `ZK_CONTRACT_INDEX=${newIndex}`
  )
  writeFileSync(envPath, updated, 'utf8')
  console.log(`.env.local updated: ZK_CONTRACT_INDEX=${newIndex}`)
}

main().catch(err => {
  console.error('\nRedeploy failed:', err.message || err)
  process.exit(1)
})
