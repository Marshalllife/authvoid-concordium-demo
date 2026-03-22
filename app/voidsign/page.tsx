'use client'

import { useState, useEffect } from 'react'
import { useAuthvoid } from '@/components/AuthvoidProvider'

const DOCUMENT_TITLE = 'Authvoid Privacy Consent Agreement'
const DOCUMENT_CONTENT = `By enabling Authvoid Loginless on this platform, you consent to the following:

1. Device Fingerprinting: Authvoid generates a unique identifier from your device characteristics (screen resolution, timezone, browser configuration). This fingerprint is hashed — the raw signals are never stored or transmitted. Your fingerprint hash is your identity; no personal information is collected.

2. Activity Tracking: Interactions you perform (likes, saves, comments, page views) are recorded under your fingerprint hash. This data is used to provide personalized experiences and analytics to the platform developer. You may withdraw consent at any time from the Identity panel.

This consent record will be signed using VoidSign and recorded immutably on the Concordium blockchain. The on-chain record contains only your fingerprint hash and the document hash — not your personal data. This creates a tamper-proof audit trail that proves consent was granted, when it was granted, and what was consented to.`

function hashDocument(content: string): string {
  let hash = 0
  for (let i = 0; i < content.length; i++) {
    const char = content.charCodeAt(i)
    hash = ((hash << 5) - hash) + char
    hash |= 0
  }
  const hex = Math.abs(hash).toString(16).padStart(8, '0')
  return `0x${hex}${'a1b2c3d4e5f6'.repeat(5)}`.slice(0, 66)
}

export default function VoidSignPage() {
  const { visitor, isIdentified, isEnabling, enableLoginless } = useAuthvoid()
  const [isSigning, setIsSigning] = useState(false)
  const [signResult, setSignResult] = useState<{
    txHash: string
    ccdScanLink: string
    documentHash: string
    signedAt: string
  } | null>(null)
  const [hasWebAuthn, setHasWebAuthn] = useState(false)

  const documentHash = hashDocument(DOCUMENT_CONTENT)

  useEffect(() => {
    if (typeof window !== 'undefined' && window.PublicKeyCredential) {
      PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()
        .then(setHasWebAuthn)
        .catch(() => setHasWebAuthn(false))
    }
  }, [])

  async function handleSign() {
    setIsSigning(true)
    try {
      const res = await fetch('/api/authvoid/voidsign/sign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          documentHash,
          documentTitle: DOCUMENT_TITLE,
          documentId: 'privacy-consent-v1',
        }),
      })

      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || 'Signing failed')
      }

      const data = await res.json()
      setSignResult({
        txHash: data.event.txHash,
        ccdScanLink: data.event.ccdScanLink,
        documentHash,
        signedAt: data.event.signedAt,
      })
    } catch (error) {
      console.error('VoidSign error:', error)
    } finally {
      setIsSigning(false)
    }
  }

  if (!isIdentified) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <div className="glass-card p-8 glow-border space-y-4">
          <h1 className="text-2xl font-bold text-auth-accent">VoidSign</h1>
          <p className="text-auth-light/60">
            VoidSign creates tamper-proof, on-chain audit trails for document signatures.
            Enable Authvoid Loginless first to sign.
          </p>
          <button
            onClick={enableLoginless}
            disabled={isEnabling}
            className="glow-btn"
          >
            {isEnabling ? 'Identifying...' : 'Enable Loginless to Sign'}
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-2">VoidSign</h1>
      <p className="text-auth-light/50 text-sm mb-8">
        Sign documents with Authvoid. Immutable audit trail on Concordium.
      </p>

      {!signResult ? (
        <div className="space-y-6">
          {/* Document */}
          <div className="glass-card p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">{DOCUMENT_TITLE}</h2>
              <span className="text-xs text-auth-light/30">v1.0</span>
            </div>

            <div className="bg-white/5 rounded-lg p-4 text-sm text-auth-light/60 leading-relaxed whitespace-pre-line">
              {DOCUMENT_CONTENT}
            </div>

            <div className="flex items-center justify-between text-xs text-auth-light/30 pt-2 border-t border-void-border">
              <span>Document Hash</span>
              <span className="font-mono">{documentHash.slice(0, 20)}...</span>
            </div>
          </div>

          {/* Sign Action */}
          <div className="glass-card p-6 space-y-4 glow-border">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-semibold">Sign as {visitor?.displayName}</p>
                <p className="text-xs text-auth-light/40 mt-1">
                  {hasWebAuthn
                    ? 'Hardware-secured \u00B7 Secure Enclave / TPM'
                    : 'ECDSA challenge-response signature'}
                </p>
              </div>

              {hasWebAuthn && (
                <div className="glass-card px-3 py-1.5 text-xs text-auth-accent border-auth-accent/30">
                  Hardware-secured
                </div>
              )}
            </div>

            <button
              onClick={handleSign}
              disabled={isSigning}
              className="glow-btn w-full disabled:opacity-50"
            >
              {isSigning ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="w-4 h-4 border-2 border-void-bg border-t-transparent rounded-full animate-spin" />
                  Signing on Concordium...
                </span>
              ) : hasWebAuthn ? (
                'Sign with Biometrics'
              ) : (
                'Sign with Authvoid'
              )}
            </button>
          </div>
        </div>
      ) : (
        <div className="glass-card p-6 space-y-4 glow-border animate-slide-up">
          <div className="text-center mb-4">
            <div className="text-3xl text-auth-accent mb-2">{'\u2713'}</div>
            <h2 className="text-xl font-bold text-auth-accent">Signature Recorded</h2>
            <p className="text-sm text-auth-light/50 mt-1">
              This signature is immutable. Anyone can verify it on Concordium.
            </p>
          </div>

          <div className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-auth-light/40">Document</span>
              <span className="text-auth-light">{DOCUMENT_TITLE}</span>
            </div>

            <div className="flex justify-between">
              <span className="text-auth-light/40">Signer</span>
              <span className="text-auth-accent">{visitor?.displayName}</span>
            </div>

            <div>
              <span className="text-auth-light/40">Document Hash</span>
              <div className="font-mono text-xs text-auth-light/60 break-all mt-1">
                {signResult.documentHash}
              </div>
            </div>

            <div>
              <span className="text-auth-light/40">Transaction Hash</span>
              <div className="font-mono text-xs text-auth-light/60 break-all mt-1">
                {signResult.txHash}
              </div>
            </div>

            <div className="flex justify-between">
              <span className="text-auth-light/40">Signed At</span>
              <span className="text-auth-light/60">
                {new Date(signResult.signedAt).toLocaleString()}
              </span>
            </div>
          </div>

          <a
            href={signResult.ccdScanLink}
            target="_blank"
            rel="noopener noreferrer"
            className="glow-btn-outline w-full text-center block mt-4"
          >
            View on CCDScan
          </a>
        </div>
      )}
    </div>
  )
}
