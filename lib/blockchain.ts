import { ConcordiumGRPCNodeClient } from '@concordium/web-sdk/nodejs'
import { credentials } from '@grpc/grpc-js'
import {
  AccountAddress,
  buildAccountSigner,
  parseWallet,
  ContractAddress,
  ReceiveName,
  Parameter,
  Energy,
  CcdAmount,
  TransactionExpiry,
  AccountTransactionType,
  signTransaction,
  serializeAccountTransactionForSubmission,
  TransactionHash,
  type AccountTransaction,
  type AccountTransactionHeader,
  type UpdateContractPayload,
} from '@concordium/web-sdk'

// Use Parameter.empty() for entrypoints that take no parameters
function buildParameter(paramHex: string): Parameter.Type {
  return paramHex ? Parameter.fromHexString(paramHex) : Parameter.empty()
}

const CONCORDIUM_NODE = process.env.CONCORDIUM_NODE || 'node.testnet.concordium.com'
const CONCORDIUM_PORT = parseInt(process.env.CONCORDIUM_PORT || '20000')

let _client: ConcordiumGRPCNodeClient | null = null
let _adminAddress: AccountAddress.Type | null = null
let _adminSigner: ReturnType<typeof buildAccountSigner> | null = null

export function getClient(): ConcordiumGRPCNodeClient {
  if (!_client) {
    _client = new ConcordiumGRPCNodeClient(
      CONCORDIUM_NODE,
      CONCORDIUM_PORT,
      credentials.createInsecure(),
      { timeout: 15000 }
    )
  }
  return _client
}

function loadAdminWallet() {
  if (_adminAddress && _adminSigner) return
  const raw = process.env.ADMIN_WALLET_EXPORT
  if (!raw) throw new Error('ADMIN_WALLET_EXPORT not set')
  const walletExport = parseWallet(raw)
  _adminAddress = AccountAddress.fromBase58(walletExport.value.address)
  _adminSigner = buildAccountSigner(walletExport)
}

export function getAdminAddress(): AccountAddress.Type {
  loadAdminWallet()
  return _adminAddress!
}

export function getAdminSigner(): ReturnType<typeof buildAccountSigner> {
  loadAdminWallet()
  return _adminSigner!
}

export async function invokeContract(
  contractAddress: ContractAddress.Type,
  entrypoint: string,
  paramHex: string
): Promise<Buffer | undefined> {
  const client = getClient()
  const result = await client.invokeContract({
    contract: contractAddress,
    method: ReceiveName.fromString(entrypoint),
    parameter: buildParameter(paramHex),
    energy: Energy.create(1_000_000n),
  })
  if (result.tag !== 'success') {
    throw new Error(`invokeContract failed on ${entrypoint}: ${result.tag}`)
  }
  return result.returnValue
    ? Buffer.from(result.returnValue.buffer)
    : undefined
}

export async function updateContract(
  contractAddress: ContractAddress.Type,
  entrypoint: string,
  paramHex: string,
  energy = 30_000n
): Promise<string> {
  const client = getClient()
  const address = getAdminAddress()
  const signer = getAdminSigner()

  const nextNonce = await client.getNextAccountNonce(address)

  const header: AccountTransactionHeader = {
    expiry: TransactionExpiry.fromDate(new Date(Date.now() + 300_000)),
    nonce: nextNonce.nonce,
    sender: address,
  }

  const payload: UpdateContractPayload = {
    amount: CcdAmount.fromMicroCcd(0n),
    address: contractAddress,
    receiveName: ReceiveName.fromString(entrypoint),
    message: buildParameter(paramHex),
    maxContractExecutionEnergy: Energy.create(energy),
  }

  const transaction: AccountTransaction = {
    header,
    payload,
    type: AccountTransactionType.Update,
  }

  const signature = await signTransaction(transaction, signer)
  const serialized = serializeAccountTransactionForSubmission(transaction, signature)
  const txHash = await client.sendTransaction(serialized)

  await client.waitForTransactionFinalization(TransactionHash.fromHexString(txHash))

  return txHash
}
