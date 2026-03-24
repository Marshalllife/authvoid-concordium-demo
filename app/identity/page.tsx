'use client'

import { useState, useEffect, useCallback } from 'react'
import { useAuthvoid } from '@/components/AuthvoidProvider'

const CCDSCAN_BASE = 'https://testnet.ccdscan.io'

interface Activity {
  action: string
  itemType: string
  itemId?: string
  timestamp: string
}

interface ZKCommitment {
  attributeType: string
  commitment: string
  txHash: string
  committedAt: string
}

interface IdentityData {
  id: string
  fingerprint: string
  displayName: string
  did: string
  didTxHash: string
  sessionCount: number
  firstSeen: string
  lastSeen: string
  consent: {
    analytics: boolean
    personalization: boolean
    marketing: boolean
    grantedAt?: string
    consentTxHash?: string
  }
  voidSigned: boolean
  voidSignTxHash?: string
  activityCount: number
  activities: Activity[]
  zkCommitments: ZKCommitment[]
}

const CONSENT_TYPES = [
  { key: 'analytics' as const, label: 'Analytics', description: 'Track interactions for platform insights' },
  { key: 'personalization' as const, label: 'Personalization', description: 'Tailor content to your preferences' },
  { key: 'marketing' as const, label: 'Marketing', description: 'Receive relevant recommendations' },
]

export default function IdentityPage() {
  const { isIdentified, isEnabling, enableLoginless, disableLoginless } = useAuthvoid()
  const [identity, setIdentity] = useState<IdentityData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [showTechLayer, setShowTechLayer] = useState(false)
  const [hasWebAuthn, setHasWebAuthn] = useState(false)
  const [consentLoading, setConsentLoading] = useState<string | null>(null)
  const [consentTx, setConsentTx] = useState<{ type: string; txHash: string; ccdScanLink: string } | null>(null)
  const [isWithdrawn, setIsWithdrawn] = useState(false)

  const fetchIdentity = useCallback(async () => {
    try {
      const res = await fetch('/api/authvoid/identity')
      if (!res.ok) return
      const data = await res.json()
      if (data.visitor) {
        setIdentity(data.visitor)
      }
    } catch {
      // silently fail
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    if (isIdentified) {
      fetchIdentity()
    } else {
      setIsLoading(false)
    }
  }, [isIdentified, fetchIdentity])

  useEffect(() => {
    if (typeof window !== 'undefined' && window.PublicKeyCredential) {
      PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()
        .then(setHasWebAuthn)
        .catch(() => setHasWebAuthn(false))
    }
  }, [])

  async function handleConsentToggle(consentType: string, currentValue: boolean) {
    setConsentLoading(consentType)
    setConsentTx(null)

    try {
      const res = await fetch('/api/authvoid/consent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ consentType, granted: !currentValue }),
      })

      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || 'Consent update failed')
      }

      const data = await res.json()
      setConsentTx({
        type: consentType,
        txHash: data.consent.txHash,
        ccdScanLink: data.consent.ccdScanLink || `${CCDSCAN_BASE}/?dcount=1&dentity=transaction&dhash=${data.consent.txHash}`,
      })

      setIdentity((prev) =>
        prev
          ? {
              ...prev,
              consent: { ...prev.consent, [consentType]: !currentValue },
            }
          : prev
      )
    } catch (error) {
      console.error('Consent toggle error:', error)
    } finally {
      setConsentLoading(null)
    }
  }

  function handleExport() {
    if (!identity) return
    const blob = new Blob([JSON.stringify(identity, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `authvoid-data-${identity.displayName}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  async function handleWithdraw() {
    await disableLoginless()
    setIdentity(null)
    setIsWithdrawn(true)
  }

  if (isWithdrawn) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <div className="glass-card p-8 space-y-4 animate-slide-up">
          <div className="text-4xl mb-2">{'\u25CB'}</div>
          <h1 className="text-2xl font-bold text-auth-light">You are anonymous again</h1>
          <p className="text-auth-light/50 text-sm">
            Your session has been cleared. Your on-chain records remain immutable,
            but your local identity has been withdrawn.
          </p>
          <button onClick={() => window.location.reload()} className="glow-btn-outline">
            Start Fresh
          </button>
        </div>
      </div>
    )
  }

  if (!isIdentified) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <div className="glass-card p-8 glow-border space-y-4">
          <h1 className="text-2xl font-bold text-auth-accent">Your Identity</h1>
          <p className="text-auth-light/60">
            See everything Authvoid knows about you. Full transparency, full control.
            Enable Authvoid Loginless first.
          </p>
          <button
            onClick={enableLoginless}
            disabled={isEnabling}
            className="glow-btn"
          >
            {isEnabling ? 'Identifying...' : 'Enable Loginless to View Identity'}
          </button>
        </div>
      </div>
    )
  }

  if (isLoading || !identity) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <div className="w-6 h-6 border-2 border-auth-accent border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-auth-light/40 text-sm mt-4">Loading identity...</p>
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-2">Your Identity</h1>
      <p className="text-auth-light/50 text-sm mb-8">
        Everything Authvoid knows about you. Full transparency, full control.
      </p>

      <div className="space-y-6">
        {/* Profile Card */}
        <div className="glass-card p-6 glow-border">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h2 className="text-xl font-bold text-auth-accent">{identity.displayName}</h2>
              <p className="text-xs text-auth-light/40 font-mono mt-1">
                {identity.fingerprint.slice(0, 8)}...
              </p>
            </div>
            <div className="flex gap-2">
              {hasWebAuthn && (
                <span className="glass-card px-2.5 py-1 text-xs text-auth-accent border-auth-accent/30">
                  Hardware-secured
                </span>
              )}
              {identity.voidSigned && (
                <span className="glass-card px-2.5 py-1 text-xs text-auth-accent border-auth-accent/30">
                  VoidSigned
                </span>
              )}
            </div>
          </div>

          <div className="space-y-3 text-sm">
            <div>
              <span className="text-auth-light/40">On-chain DID</span>
              <div className="font-mono text-xs text-auth-accent/70 break-all mt-1">{identity.did}</div>
            </div>

            {identity.didTxHash && (
              <div className="flex justify-between items-center">
                <span className="text-auth-light/40">DID Transaction</span>
                <a
                  href={`${CCDSCAN_BASE}/?dcount=1&dentity=transaction&dhash=${identity.didTxHash}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-auth-accent/70 hover:text-auth-accent underline font-mono text-xs"
                >
                  {identity.didTxHash.slice(0, 14)}...
                </a>
              </div>
            )}

            <div className="grid grid-cols-3 gap-4 pt-2 border-t border-void-border">
              <div>
                <span className="text-auth-light/40 text-xs">Sessions</span>
                <div className="text-auth-light font-mono">{identity.sessionCount}</div>
              </div>
              <div>
                <span className="text-auth-light/40 text-xs">First Seen</span>
                <div className="text-auth-light text-xs">{new Date(identity.firstSeen).toLocaleDateString()}</div>
              </div>
              <div>
                <span className="text-auth-light/40 text-xs">Activities</span>
                <div className="text-auth-accent font-mono">{identity.activityCount}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Consent Controls */}
        <div className="glass-card p-6 space-y-4">
          <h3 className="font-semibold">Consent Controls</h3>
          <p className="text-xs text-auth-light/40">
            Each toggle records a consent event on Concordium. Immutable compliance evidence.
          </p>

          <div className="space-y-3">
            {CONSENT_TYPES.map(({ key, label, description }) => (
              <div key={key} className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
                <div>
                  <span className="text-sm text-auth-light">{label}</span>
                  <p className="text-xs text-auth-light/30">{description}</p>
                </div>
                <button
                  onClick={() => handleConsentToggle(key, identity.consent[key])}
                  disabled={consentLoading === key}
                  className={`relative w-11 h-6 rounded-full transition-colors duration-200 ${
                    identity.consent[key] ? 'bg-auth-accent/60' : 'bg-white/10'
                  } ${consentLoading === key ? 'opacity-50' : ''}`}
                >
                  {consentLoading === key ? (
                    <span className="absolute inset-0 flex items-center justify-center">
                      <span className="w-3 h-3 border border-auth-light border-t-transparent rounded-full animate-spin" />
                    </span>
                  ) : (
                    <span
                      className={`absolute top-0.5 w-5 h-5 rounded-full bg-white transition-transform duration-200 ${
                        identity.consent[key] ? 'left-[22px]' : 'left-0.5'
                      }`}
                    />
                  )}
                </button>
              </div>
            ))}
          </div>

          {consentTx && (
            <div className="bg-auth-accent/5 border border-auth-accent/20 rounded-lg p-3 text-xs animate-slide-up">
              <span className="text-auth-accent">Consent recorded on-chain</span>
              <a
                href={consentTx.ccdScanLink}
                target="_blank"
                rel="noopener noreferrer"
                className="text-auth-accent/70 hover:text-auth-accent underline font-mono block mt-1"
              >
                {consentTx.txHash.slice(0, 20)}...
              </a>
            </div>
          )}
        </div>

        {/* Activity History */}
        <div className="glass-card p-6 space-y-4">
          <h3 className="font-semibold">Recent Activity</h3>
          {identity.activities.length === 0 ? (
            <p className="text-sm text-auth-light/30">No activity recorded yet.</p>
          ) : (
            <div className="space-y-2">
              {identity.activities.map((activity, i) => (
                <div key={i} className="flex items-center justify-between text-sm p-2 bg-white/5 rounded">
                  <div className="flex items-center gap-2">
                    <span className="text-auth-accent/60 text-xs font-mono">{activity.action}</span>
                    <span className="text-auth-light/40 text-xs">{activity.itemType}</span>
                    {activity.itemId && (
                      <span className="text-auth-light/20 text-xs font-mono">{activity.itemId}</span>
                    )}
                  </div>
                  <span className="text-auth-light/20 text-xs">
                    {new Date(activity.timestamp).toLocaleTimeString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ZK Commitments */}
        {identity.zkCommitments.length > 0 && (
          <div className="glass-card p-6 space-y-4">
            <h3 className="font-semibold">Anchored Attribute Commitments</h3>
            <div className="space-y-3">
              {identity.zkCommitments.map((zk, i) => (
                <div key={i} className="p-3 bg-white/5 rounded-lg space-y-1">
                  <div className="flex justify-between text-sm">
                    <span className="text-auth-light">{zk.attributeType}</span>
                    <a
                      href={`${CCDSCAN_BASE}/?dcount=1&dentity=transaction&dhash=${zk.txHash}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-auth-accent/70 hover:text-auth-accent underline text-xs font-mono"
                    >
                      {zk.txHash.slice(0, 14)}...
                    </a>
                  </div>
                  <div className="font-mono text-xs text-auth-light/30 break-all">{zk.commitment}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Technical Layer */}
        <div className="glass-card p-6 space-y-4">
          <button
            onClick={() => setShowTechLayer(!showTechLayer)}
            className="flex items-center justify-between w-full"
          >
            <h3 className="font-semibold">Technical Layer</h3>
            <span className="text-auth-accent text-sm">{showTechLayer ? 'Hide' : 'Reveal'}</span>
          </button>

          {showTechLayer && (
            <div className="space-y-3 text-xs animate-slide-up">
              <div>
                <span className="text-auth-light/40">Full Fingerprint Hash</span>
                <div className="font-mono text-auth-light/60 break-all mt-1">{identity.fingerprint}</div>
              </div>
              <div className="flex justify-between">
                <span className="text-auth-light/40">Visitor ID</span>
                <span className="font-mono text-auth-light/60">{identity.id}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-auth-light/40">Last Seen</span>
                <span className="text-auth-light/60">{new Date(identity.lastSeen).toLocaleString()}</span>
              </div>
              {identity.voidSignTxHash && (
                <div className="flex justify-between">
                  <span className="text-auth-light/40">VoidSign Tx</span>
                  <a
                    href={`${CCDSCAN_BASE}/?dcount=1&dentity=transaction&dhash=${identity.voidSignTxHash}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-auth-accent/70 hover:text-auth-accent underline font-mono"
                  >
                    {identity.voidSignTxHash.slice(0, 14)}...
                  </a>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-auth-light/40">WebAuthn / TPM</span>
                <span className={hasWebAuthn ? 'text-auth-accent' : 'text-auth-light/30'}>
                  {hasWebAuthn ? 'Available' : 'Not detected'}
                </span>
              </div>
              {identity.consent.consentTxHash && (
                <div className="flex justify-between">
                  <span className="text-auth-light/40">Last Consent Tx</span>
                  <a
                    href={`${CCDSCAN_BASE}/?dcount=1&dentity=transaction&dhash=${identity.consent.consentTxHash}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-auth-accent/70 hover:text-auth-accent underline font-mono"
                  >
                    {identity.consent.consentTxHash.slice(0, 14)}...
                  </a>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Compliance Badges */}
        <div className="glass-card p-6 space-y-4">
          <h3 className="font-semibold">Compliance</h3>
          <div className="flex gap-3">
            {['GDPR', 'NDPR', 'POPIA'].map((reg) => (
              <div
                key={reg}
                className="flex items-center gap-1.5 glass-card px-3 py-1.5 text-xs border-green-400/20"
              >
                <span className="text-green-400">{'\u2713'}</span>
                <span className="text-auth-light/60">{reg}</span>
              </div>
            ))}
          </div>
          <p className="text-xs text-auth-light/30">
            Consent-by-default architecture. All consent events recorded on-chain as immutable compliance evidence.
          </p>
        </div>

        {/* Actions */}
        <div className="flex gap-3">
          <button onClick={handleExport} className="glow-btn-outline flex-1">
            Download My Data (GDPR)
          </button>
          <button
            onClick={handleWithdraw}
            className="flex-1 px-4 py-2 border border-red-400/30 text-red-400/70 rounded-lg
                       hover:border-red-400/60 hover:text-red-400 transition-all text-sm"
          >
            Withdraw Identity
          </button>
        </div>
      </div>
    </div>
  )
}
