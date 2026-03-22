import { getDIDAddress, txLink, fingerprintToBytes, serializeString } from '@/lib/contracts'
import { invokeContract, updateContract } from '@/lib/blockchain'

export interface DIDResult {
  did: string
  txHash: string
  ccdScanLink: string
  confirmationTime: number
}

export async function registerDID(
  fingerprint: string,
  displayName: string
): Promise<DIDResult> {
  const fpBytes = fingerprintToBytes(fingerprint)

  const paramHex = Buffer.concat([
    fpBytes,
    serializeString(displayName),
  ]).toString('hex')

  const startTime = Date.now()
  const txHash = await updateContract(
    getDIDAddress(),
    'authvoid_did.registerDID',
    paramHex
  )
  const confirmationTime = Date.now() - startTime

  // DID matches what the contract generates on-chain
  const did = `did:authvoid:concordium:${fpBytes.toString('hex')}`

  return {
    did,
    txHash,
    ccdScanLink: txLink(txHash),
    confirmationTime,
  }
}

export async function getOnChainIdentity(fingerprint: string): Promise<{
  did: string
  displayName: string
  registeredAt: number
} | null> {
  try {
    const fpBytes = fingerprintToBytes(fingerprint)
    const paramHex = fpBytes.toString('hex')

    const result = await invokeContract(
      getDIDAddress(),
      'authvoid_did.getIdentity',
      paramHex
    )

    if (!result) return null

    // Deserialize IdentityView: String, String, Timestamp (u64 LE ms)
    let offset = 0
    const didLen = result.readUInt16LE(offset); offset += 2
    const did = result.slice(offset, offset + didLen).toString('utf8'); offset += didLen
    const nameLen = result.readUInt16LE(offset); offset += 2
    const displayName = result.slice(offset, offset + nameLen).toString('utf8'); offset += nameLen
    const registeredAt = Number(result.readBigUInt64LE(offset))

    return { did, displayName, registeredAt }
  } catch {
    return null
  }
}

export async function getTotalDIDs(): Promise<number> {
  const result = await invokeContract(getDIDAddress(), 'authvoid_did.totalDIDs', '')
  if (!result) return 0
  return Number(result.readBigUInt64LE(0))
}
