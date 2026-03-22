import { getZKAddress, txLink, fingerprintToBytes, serializeString } from '@/lib/contracts'
import { invokeContract, updateContract } from '@/lib/blockchain'
import { createHash } from 'crypto'

export interface CommitResult {
  txHash: string
  ccdScanLink: string
  commitment: string
}

export async function commitAttribute(
  fingerprint: string,
  attributeType: string,
  commitment: string  // hex string: SHA256(attributeValue + secret) from prove/route.ts
): Promise<CommitResult> {
  // Decode commitment hex directly — no re-hashing
  const commitmentBytes = Buffer.from(commitment, 'hex')
  if (commitmentBytes.length !== 32) throw new Error('Commitment must be 32 bytes hex')

  const paramHex = Buffer.concat([
    fingerprintToBytes(fingerprint),
    serializeString(attributeType),
    commitmentBytes,
  ]).toString('hex')

  const txHash = await updateContract(
    getZKAddress(),
    'authvoid_zk_verifier.commitAttribute',
    paramHex
  )

  return {
    txHash,
    ccdScanLink: txLink(txHash),
    commitment,
  }
}

export async function verifyAttribute(
  fingerprint: string,
  attributeType: string,
  attributeValue: string,
  secret: string
): Promise<boolean> {
  // Recompute the same commitment: SHA256(attributeValue + secret)
  const commitment = Buffer.from(
    createHash('sha256').update(`${attributeValue}${secret}`).digest()
  )

  const paramHex = Buffer.concat([
    fingerprintToBytes(fingerprint),
    serializeString(attributeType),
    commitment,
  ]).toString('hex')

  const result = await invokeContract(
    getZKAddress(),
    'authvoid_zk_verifier.verifyAttribute',
    paramHex
  )

  if (!result) return false
  return result[0] === 1
}

export async function getTotalCommitments(): Promise<number> {
  const result = await invokeContract(getZKAddress(), 'authvoid_zk_verifier.totalCommitments', '')
  if (!result) return 0
  return Number(result.readBigUInt64LE(0))
}
