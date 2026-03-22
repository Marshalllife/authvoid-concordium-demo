import { getVoidSignAddress, txLink, fingerprintToBytes, serializeString, serializeBool } from '@/lib/contracts'
import { invokeContract, updateContract } from '@/lib/blockchain'

export interface SignatureResult {
  txHash: string
  ccdScanLink: string
  timestamp: number
}

export async function recordSignature(
  fingerprint: string,
  documentHash: string,
  action: string
): Promise<SignatureResult> {
  const docHashBytes = Buffer.from(documentHash, 'hex')
  if (docHashBytes.length !== 32) throw new Error(`documentHash must be a 64-char hex SHA-256, got length ${docHashBytes.length}`)
  const paramHex = Buffer.concat([
    fingerprintToBytes(fingerprint),
    docHashBytes,
    serializeString(action),
  ]).toString('hex')

  const txHash = await updateContract(
    getVoidSignAddress(),
    'voidsign_audit.recordSignature',
    paramHex
  )

  return {
    txHash,
    ccdScanLink: txLink(txHash),
    timestamp: Date.now(),
  }
}

export async function recordConsent(
  fingerprint: string,
  consentType: string,
  granted: boolean
): Promise<SignatureResult> {
  const paramHex = Buffer.concat([
    fingerprintToBytes(fingerprint),
    serializeString(consentType),
    serializeBool(granted),
  ]).toString('hex')

  const txHash = await updateContract(
    getVoidSignAddress(),
    'voidsign_audit.recordConsent',
    paramHex
  )

  return {
    txHash,
    ccdScanLink: txLink(txHash),
    timestamp: Date.now(),
  }
}

export async function getTotalSignatures(): Promise<number> {
  const result = await invokeContract(getVoidSignAddress(), 'voidsign_audit.totalSignatures', '')
  if (!result) return 0
  return Number(result.readBigUInt64LE(0))
}

export async function getTotalConsentEvents(): Promise<number> {
  const result = await invokeContract(getVoidSignAddress(), 'voidsign_audit.totalConsentEvents', '')
  if (!result) return 0
  return Number(result.readBigUInt64LE(0))
}
