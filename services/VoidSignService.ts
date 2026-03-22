import { getVoidSignAddress, txLink, fingerprintToBytes, serializeString, serializeBool } from '@/lib/contracts'
import { invokeContract, updateContract } from '@/lib/blockchain'
import { createHash } from 'crypto'

export interface SignatureResult {
  txHash: string
  ccdScanLink: string
  timestamp: number
}

function hashString(input: string): Buffer {
  return Buffer.from(createHash('sha256').update(input).digest())
}

export async function recordSignature(
  fingerprint: string,
  documentHash: string,
  action: string
): Promise<SignatureResult> {
  const paramHex = Buffer.concat([
    fingerprintToBytes(fingerprint),
    hashString(documentHash),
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
