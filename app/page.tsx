'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useAuthvoid } from '@/components/AuthvoidProvider'
const CCDSCAN_BASE = 'https://testnet.ccdscan.io'

export default function LandingPage() {
  const { visitor, isIdentified, isEnabling, enableLoginless, lastDIDResult } = useAuthvoid()
  const [identifyTime, setIdentifyTime] = useState<number | null>(null)
  const [showResult, setShowResult] = useState(false)

  async function handleEnable() {
    const start = Date.now()
    const result = await enableLoginless()
    const elapsed = Date.now() - start
    setIdentifyTime(elapsed)
    if (result) setShowResult(true)
  }

  return (
    <div className="min-h-[calc(100vh-3.5rem)]">
      {/* Hero */}
      <section className="max-w-6xl mx-auto px-4 pt-20 pb-16 text-center">
        <h1 className="text-4xl md:text-6xl font-bold mb-4 tracking-tight">
          Your space.{' '}
          <span className="text-gradient">No account needed.</span>
        </h1>
        <p className="text-lg text-auth-light/60 max-w-2xl mx-auto mb-12">
          Authvoid lets you interact without signing up. No email, no password,
          no data harvesting. Your identity stays on your device — and on Concordium.
        </p>

        {/* Traditional vs Authvoid Comparison */}
        <div className="grid md:grid-cols-2 gap-6 max-w-4xl mx-auto mb-16">
          {/* Traditional */}
          <div className="glass-card p-6 opacity-50 relative">
            <div className="absolute top-3 right-3 text-xs text-red-400 bg-red-400/10 px-2 py-1 rounded">
              Traditional Auth
            </div>
            <div className="space-y-3 mt-4">
              <div className="h-10 bg-white/5 rounded border border-white/10 flex items-center px-3 text-sm text-auth-light/30">
                Email address
              </div>
              <div className="h-10 bg-white/5 rounded border border-white/10 flex items-center px-3 text-sm text-auth-light/30">
                Password
              </div>
              <div className="h-10 bg-white/5 rounded border border-white/10 flex items-center px-3 text-sm text-auth-light/30">
                Confirm password
              </div>
              <div className="h-10 bg-white/5 rounded border border-white/10 flex items-center px-3 text-sm text-auth-light/30">
                Full name
              </div>
              <div className="h-10 bg-white/5 rounded border border-white/10 flex items-center px-3 text-sm text-auth-light/30">
                Phone number
              </div>
              <div className="h-10 bg-white/10 rounded border border-white/10 flex items-center justify-center text-sm text-auth-light/30">
                + Verify email...
              </div>
            </div>
            <p className="text-xs text-auth-light/30 mt-4">
              6 fields. 67% abandonment rate. Data you don&apos;t need.
            </p>
          </div>

          {/* Authvoid */}
          <div className="glass-card p-6 glow-border relative">
            <div className="absolute top-3 right-3 text-xs text-auth-accent bg-auth-accent/10 px-2 py-1 rounded">
              Authvoid
            </div>

            <div className="flex flex-col items-center justify-center h-full min-h-[260px] gap-4 mt-4">
              {!isIdentified ? (
                <>
                  <button
                    onClick={handleEnable}
                    disabled={isEnabling}
                    className="glow-btn text-lg animate-pulse-glow disabled:animate-none disabled:opacity-70"
                  >
                    {isEnabling ? (
                      <span className="flex items-center gap-2">
                        <span className="w-4 h-4 border-2 border-void-bg border-t-transparent rounded-full animate-spin" />
                        Identifying...
                      </span>
                    ) : (
                      'Enable Loginless'
                    )}
                  </button>
                  <p className="text-sm text-auth-light/50">
                    One button. Zero fields. Your device is your identity.
                  </p>
                </>
              ) : (
                <div className={`text-center space-y-3 ${showResult ? 'animate-slide-up' : ''}`}>
                  <p className="text-auth-accent font-semibold text-lg">
                    Welcome, {visitor?.displayName}
                  </p>

                  {identifyTime && (
                    <p className="text-sm text-auth-accent-soft">
                      Identified in {identifyTime}ms
                    </p>
                  )}

                  {lastDIDResult && (
                    <div className="space-y-2">
                      <p className="text-sm text-auth-light/50">
                        DID registered on Concordium in{' '}
                        <span className="text-auth-accent">
                          {(lastDIDResult.confirmationTime / 1000).toFixed(1)}s
                        </span>
                      </p>
                      <a
                        href={lastDIDResult.ccdScanLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-block text-xs text-auth-accent/70 hover:text-auth-accent underline"
                      >
                        View on CCDScan
                      </a>
                    </div>
                  )}

                  <div className="glass-card p-3 text-xs font-mono text-auth-light/40 break-all">
                    {visitor?.did}
                  </div>

                  {!lastDIDResult && visitor?.didTxHash && (
                    <a
                      href={`${CCDSCAN_BASE}/?dcount=1&dentity=transaction&dhash=${visitor.didTxHash}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-block text-xs text-auth-accent/70 hover:text-auth-accent underline"
                    >
                      View DID on CCDScan
                    </a>
                  )}
                </div>
              )}
            </div>

            <p className="text-xs text-auth-accent/50 mt-4">
              No email. No password. Privacy-first. On Concordium.
            </p>
          </div>
        </div>

        {/* CTA */}
        {isIdentified && (
          <div className="animate-fade-in">
            <Link href="/feed" className="glow-btn-outline inline-block">
              Browse Feed &rarr;
            </Link>
          </div>
        )}
      </section>

      {/* Three Steps */}
      <section className="max-w-4xl mx-auto px-4 pb-20">
        <div className="grid md:grid-cols-3 gap-6">
          <div className="glass-card p-6 text-center">
            <div className="text-2xl text-auth-accent mb-3">01</div>
            <h3 className="font-semibold mb-2">Enable</h3>
            <p className="text-sm text-auth-light/50">
              One tap. Your device fingerprint becomes your identity. No forms, no friction.
            </p>
          </div>
          <div className="glass-card p-6 text-center">
            <div className="text-2xl text-auth-accent mb-3">02</div>
            <h3 className="font-semibold mb-2">Interact</h3>
            <p className="text-sm text-auth-light/50">
              Like, comment, sign documents. Every action is tracked with your consent.
            </p>
          </div>
          <div className="glass-card p-6 text-center">
            <div className="text-2xl text-auth-accent mb-3">03</div>
            <h3 className="font-semibold mb-2">Own</h3>
            <p className="text-sm text-auth-light/50">
              Your DID lives on Concordium. Verifiable, portable, and controlled by you.
            </p>
          </div>
        </div>
      </section>
    </div>
  )
}
