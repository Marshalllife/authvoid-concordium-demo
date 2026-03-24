'use client'

import { useState } from 'react'
import { useAuthvoid } from '@/components/AuthvoidProvider'

const ATTRIBUTES = [
  { type: 'location', label: 'I am based in Africa', value: 'africa' },
  { type: 'age', label: 'I am 18 or older', value: '18+' },
  { type: 'role', label: 'I am a developer', value: 'developer' },
]

function generateSecret(): string {
  const array = new Uint8Array(32)
  crypto.getRandomValues(array)
  return '0x' + Array.from(array).map((b) => b.toString(16).padStart(2, '0')).join('')
}

export default function ProvePage() {
  const { visitor, isIdentified, isEnabling, enableLoginless } = useAuthvoid()
  const [selected, setSelected] = useState<number | null>(null)
  const [isCommitting, setIsCommitting] = useState(false)
  const [commitResult, setCommitResult] = useState<{
    attributeType: string
    commitment: string
    txHash: string
    ccdScanLink: string
    secret: string
    value: string
  } | null>(null)
  const [isVerifying, setIsVerifying] = useState(false)
  const [verifyResult, setVerifyResult] = useState<boolean | null>(null)

  async function handleCommit() {
    if (selected === null) return
    const attr = ATTRIBUTES[selected]
    setIsCommitting(true)

    try {
      const secret = generateSecret()

      const res = await fetch('/api/authvoid/prove', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          attributeType: attr.type,
          attributeValue: attr.value,
          secret,
        }),
      })

      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || 'Commitment failed')
      }

      const data = await res.json()
      setCommitResult({
        ...data.commitment,
        secret,
        value: attr.value,
      })
    } catch (error) {
      console.error('Commit error:', error)
    } finally {
      setIsCommitting(false)
    }
  }

  async function handleVerify() {
    if (!commitResult) return
    setIsVerifying(true)
    setVerifyResult(null)

    try {
      const res = await fetch('/api/authvoid/prove/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          attributeType: commitResult.attributeType,
          attributeValue: commitResult.value,
          secret: commitResult.secret,
        }),
      })

      const data = await res.json()
      setVerifyResult(data.verified)
    } catch (error) {
      console.error('Verify error:', error)
      setVerifyResult(false)
    } finally {
      setIsVerifying(false)
    }
  }

  if (!isIdentified) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <div className="glass-card p-8 glow-border space-y-4">
          <h1 className="text-2xl font-bold text-auth-accent">Attribute Verification</h1>
          <p className="text-auth-light/60">
            Anchor claims about yourself on Concordium without storing the data on-chain.
            Enable Authvoid Loginless first.
          </p>
          <button
            onClick={enableLoginless}
            disabled={isEnabling}
            className="glow-btn"
          >
            {isEnabling ? 'Identifying...' : 'Enable Loginless to Prove'}
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-2">Attribute Verification</h1>
      <p className="text-auth-light/50 text-sm mb-2">
        Anchor a claim about yourself on Concordium — without storing the claim text on-chain.
      </p>
      <div className="flex gap-3 mb-8">
        <span className="text-xs bg-auth-accent/10 text-auth-accent px-2 py-1 rounded">
          ✓ Live on Concordium Testnet
        </span>
        <span className="text-xs bg-white/5 text-auth-light/40 px-2 py-1 rounded">
          Full ZK circuits (snarkjs/circom) — Authvoid roadmap
        </span>
      </div>

      {!commitResult ? (
        <div className="space-y-6">
          {/* Attribute Selection */}
          <div className="glass-card p-6 space-y-4">
            <h2 className="font-semibold">Select a claim to anchor</h2>
            <p className="text-sm text-auth-light/40">
              As {visitor?.displayName}, commit one of the following on-chain:
            </p>

            <div className="space-y-2">
              {ATTRIBUTES.map((attr, i) => (
                <button
                  key={attr.type}
                  onClick={() => setSelected(i)}
                  className={`w-full text-left glass-card p-4 transition-all ${
                    selected === i
                      ? 'border-auth-accent/60 shadow-[0_0_12px_rgba(0,229,255,0.2)]'
                      : 'hover:border-auth-accent/30'
                  }`}
                >
                  <span className={selected === i ? 'text-auth-accent' : 'text-auth-light/70'}>
                    {attr.label}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* How It Works */}
          <div className="glass-card p-6 space-y-4">
            <h3 className="text-sm font-semibold text-auth-light/60">What this demo does (commit-reveal)</h3>
            <ol className="text-sm text-auth-light/40 space-y-1.5 list-decimal list-inside">
              <li>You pick a claim to anchor on-chain</li>
              <li>A random secret is generated locally on your device</li>
              <li><span className="font-mono text-auth-light/60">commitment = hash(claim + secret)</span> is stored on Concordium</li>
              <li>The claim text itself never touches the blockchain</li>
              <li>To verify later, you reveal the original claim + secret — the contract checks the hash matches</li>
            </ol>
            <div className="border-t border-void-border/50 pt-3 space-y-1">
              <p className="text-xs text-auth-light/30 font-semibold uppercase tracking-wide">Authvoid Roadmap — Real ZK</p>
              <p className="text-xs text-auth-light/25">
                Full ZK proofs (snarkjs/circom) will prove predicates like &ldquo;age ≥ 18&rdquo; without revealing the actual value — the verifier confirms the proof without learning anything about the underlying data.
              </p>
            </div>
          </div>

          {/* Commit Button */}
          {selected !== null && (
            <button
              onClick={handleCommit}
              disabled={isCommitting}
              className="glow-btn w-full disabled:opacity-50"
            >
              {isCommitting ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="w-4 h-4 border-2 border-void-bg border-t-transparent rounded-full animate-spin" />
                  Committing to Concordium...
                </span>
              ) : (
                `Prove: "${ATTRIBUTES[selected].label}"`
              )}
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-6 animate-slide-up">
          {/* Commitment Result */}
          <div className="glass-card p-6 space-y-4 glow-border">
            <div className="text-center mb-2">
              <div className="text-3xl text-auth-accent mb-2">{'\u2713'}</div>
              <h2 className="text-xl font-bold text-auth-accent">Claim Anchored On-Chain</h2>
              <p className="text-sm text-auth-light/50 mt-1">
                The commitment hash is on Concordium. The claim text stayed on your device.
              </p>
            </div>

            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-auth-light/40">Attribute</span>
                <span className="text-auth-light">
                  {ATTRIBUTES.find((a) => a.type === commitResult.attributeType)?.label}
                </span>
              </div>

              <div>
                <span className="text-auth-light/40">Commitment (on-chain)</span>
                <div className="font-mono text-xs text-auth-accent/70 break-all mt-1">
                  {commitResult.commitment}
                </div>
              </div>

              <div>
                <span className="text-auth-light/40">Transaction Hash</span>
                <div className="font-mono text-xs text-auth-light/60 break-all mt-1">
                  {commitResult.txHash}
                </div>
              </div>

              <div className="bg-white/5 rounded-lg p-3 space-y-2">
                <p className="text-xs text-auth-light/30">
                  Your secret (device only — required to verify later):
                </p>
                <p className="font-mono text-xs text-auth-light/50 break-all">
                  {commitResult.secret}
                </p>
              </div>
            </div>

            <a
              href={commitResult.ccdScanLink}
              target="_blank"
              rel="noopener noreferrer"
              className="glow-btn-outline w-full text-center block"
            >
              View on CCDScan
            </a>
          </div>

          {/* Verification */}
          <div className="glass-card p-6 space-y-4">
            <h3 className="font-semibold">Verify the Commitment</h3>
            <p className="text-sm text-auth-light/40">
              Provide the original claim + secret — the contract recomputes the hash and checks it matches what&apos;s stored on-chain.
            </p>

            <button
              onClick={handleVerify}
              disabled={isVerifying}
              className="glow-btn-outline w-full disabled:opacity-50"
            >
              {isVerifying ? 'Verifying on-chain...' : 'Verify Attribute'}
            </button>

            {verifyResult !== null && (
              <div className={`text-center p-3 rounded-lg ${
                verifyResult
                  ? 'bg-auth-accent/10 text-auth-accent'
                  : 'bg-red-400/10 text-red-400'
              }`}>
                {verifyResult
                  ? 'Verified! The commitment matches.'
                  : 'Verification failed. Commitment does not match.'}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
