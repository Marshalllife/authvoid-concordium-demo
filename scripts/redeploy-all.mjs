// Redeploy all 3 contracts (new modules after source changes).
// Auto-patches .env.local with new indices.
// Run: node scripts/redeploy-all.mjs
import { readFileSync, writeFileSync } from 'fs'
import { createHash } from 'crypto'
import { createRequire } from 'module'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'

const require = createRequire(import.meta.url)
const __dirname = dirname(fileURLToPath(import.meta.url))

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

async function deployModuleIfNeeded(name, wasmPath) {
  const moduleRef = moduleRefFromFile(wasmPath)
  const refHex = ModuleReference.toHexString(moduleRef)
  console.log(`\n[${name}] module ref: ${refHex}`)
  try {
    await client.getModuleSource(moduleRef)
    console.log(`  already on-chain — skipping deploy`)
  } catch {
    console.log(`  deploying module...`)
    const source = new Uint8Array(readFileSync(wasmPath))
    await sendTx({ source }, AccountTransactionType.DeployModule)
  }
  return moduleRef
}

async function initContract(label, contractName, moduleRef) {
  console.log(`\n[${label}] initialising ${contractName}...`)
  const result = await sendTx(
    {
      amount: CcdAmount.fromMicroCcd(0n),
      moduleRef,
      initName: ContractName.fromString(contractName),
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
    throw new Error(`Could not extract address for ${contractName}`)
  }
  console.log(`  index: ${contractAddress.index}`)
  return contractAddress.index
}

function patchEnv(key, value) {
  const content = readFileSync(envPath, 'utf8')
  const updated = content.replace(new RegExp(`^${key}=.*`, 'm'), `${key}=${value}`)
  writeFileSync(envPath, updated, 'utf8')
}

async function main() {
  console.log(`Admin: ${AccountAddress.toBase58(adminAddress)}`)
  console.log(`Node:  ${NODE}:${PORT}`)

  const wasmDir = join(__dirname, '..', 'contracts', 'target')

  const didRef = await deployModuleIfNeeded('authvoid_did',         join(wasmDir, 'authvoid_did.wasm.v1'))
  const vsRef  = await deployModuleIfNeeded('voidsign_audit',       join(wasmDir, 'voidsign_audit.wasm.v1'))
  const zkRef  = await deployModuleIfNeeded('authvoid_zk_verifier', join(wasmDir, 'authvoid_zk_verifier.wasm.v1'))

  const didIndex = await initContract('DID',      'authvoid_did',         didRef)
  const vsIndex  = await initContract('VoidSign', 'voidsign_audit',       vsRef)
  const zkIndex  = await initContract('ZK',       'authvoid_zk_verifier', zkRef)

  patchEnv('DID_CONTRACT_INDEX',      didIndex)
  patchEnv('VOIDSIGN_CONTRACT_INDEX', vsIndex)
  patchEnv('ZK_CONTRACT_INDEX',       zkIndex)

  console.log('\n========================================')
  console.log(`.env.local updated:`)
  console.log(`  DID_CONTRACT_INDEX=${didIndex}`)
  console.log(`  VOIDSIGN_CONTRACT_INDEX=${vsIndex}`)
  console.log(`  ZK_CONTRACT_INDEX=${zkIndex}`)
  console.log('========================================')
}

main().catch(err => {
  console.error('\nDeploy failed:', err.message || err)
  process.exit(1)
})
