import { ContractAddress } from '@concordium/web-sdk'

function contractAddress(indexEnv: string): ContractAddress.Type {
  const raw = process.env[indexEnv]
  if (!raw) throw new Error(`${indexEnv} is not set in environment`)
  try {
    return ContractAddress.create(BigInt(raw), 0n)
  } catch {
    throw new Error(`${indexEnv} must be a valid integer, got: "${raw}"`)
  }
}

export function getDIDAddress(): ContractAddress.Type {
  return contractAddress('DID_CONTRACT_INDEX')
}

export function getVoidSignAddress(): ContractAddress.Type {
  return contractAddress('VOIDSIGN_CONTRACT_INDEX')
}

export function getZKAddress(): ContractAddress.Type {
  return contractAddress('ZK_CONTRACT_INDEX')
}

export const CCDSCAN_BASE = 'https://testnet.ccdscan.io'

export function txLink(txHash: string): string {
  return `${CCDSCAN_BASE}/?dcount=1&dentity=transaction&dhash=${txHash}`
}

// Fingerprint is already a 32-byte SHA-256 hex string from the identify route.
// Decode it directly — no re-hashing.
export function fingerprintToBytes(fingerprint: string): Buffer {
  const bytes = Buffer.from(fingerprint, 'hex')
  if (bytes.length !== 32) throw new Error(`Invalid fingerprint length: ${bytes.length}`)
  return bytes
}

// Parameter serialization helpers (Concordium Rust Serial encoding)
// [u8; 32] → 32 raw bytes
// String   → 2-byte LE u16 length + UTF-8 bytes
// bool     → 1 byte

export function serializeString(value: string): Buffer {
  const strBuf = Buffer.from(value, 'utf8')
  const lenBuf = Buffer.alloc(4)
  lenBuf.writeUInt32LE(strBuf.length, 0)
  return Buffer.concat([lenBuf, strBuf])
}

export function serializeBool(value: boolean): Buffer {
  return Buffer.from([value ? 1 : 0])
}
