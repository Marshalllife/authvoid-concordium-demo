'use client'

import { useState } from 'react'
import { useAuthvoid } from './AuthvoidProvider'

const CCDSCAN_BASE = 'https://testnet.ccdscan.io'

export default function TechLayerOverlay() {
  const { visitor, isIdentified, sessionActivityCount } = useAuthvoid()
  const [isOpen, setIsOpen] = useState(false)

  if (!isIdentified || !visitor) return null

  return (
    <>
      {/* Toggle Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-4 right-4 z-50 w-10 h-10 rounded-full bg-auth-primary-dark
                   border border-auth-accent/30 flex items-center justify-center
                   hover:border-auth-accent/60 hover:shadow-[0_0_12px_rgba(0,229,255,0.3)]
                   transition-all duration-300 text-auth-accent text-sm"
        title="Show Authvoid Layer"
      >
        {isOpen ? '\u2715' : '\u25C8'}
      </button>

      {/* Overlay Panel */}
      {isOpen && (
        <div className="fixed bottom-16 right-4 z-50 w-80 glass-card p-4 space-y-3 animate-slide-up glow-border">
          <h3 className="text-sm font-semibold text-auth-accent">Authvoid Layer</h3>

          <div className="space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-auth-light/40">Display Name</span>
              <span className="text-auth-light font-mono">{visitor.displayName}</span>
            </div>

            <div className="flex justify-between">
              <span className="text-auth-light/40">Fingerprint</span>
              <span className="text-auth-light font-mono">{visitor.fingerprint}</span>
            </div>

            <div>
              <span className="text-auth-light/40">DID</span>
              <div className="text-auth-accent/70 font-mono break-all mt-1">{visitor.did}</div>
            </div>

            {visitor.didTxHash && (
              <div className="flex justify-between">
                <span className="text-auth-light/40">DID Tx</span>
                <a
                  href={`${CCDSCAN_BASE}/?dcount=1&dentity=transaction&dhash=${visitor.didTxHash}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-auth-accent/70 hover:text-auth-accent underline font-mono"
                >
                  {visitor.didTxHash.slice(0, 10)}...
                </a>
              </div>
            )}

            <div className="flex justify-between">
              <span className="text-auth-light/40">Session #</span>
              <span className="text-auth-light font-mono">{visitor.sessionCount}</span>
            </div>

            <div className="flex justify-between">
              <span className="text-auth-light/40">Activity Count</span>
              <span className="text-auth-accent font-mono">{sessionActivityCount}</span>
            </div>

            <div className="flex justify-between">
              <span className="text-auth-light/40">VoidSigned</span>
              <span className={`font-mono ${visitor.voidSigned ? 'text-auth-accent' : 'text-auth-light/30'}`}>
                {visitor.voidSigned ? 'Yes' : 'No'}
              </span>
            </div>

            <div className="flex gap-2 pt-1">
              {visitor.consent.analytics && (
                <span className="bg-auth-accent/10 text-auth-accent px-1.5 py-0.5 rounded text-xs">analytics</span>
              )}
              {visitor.consent.personalization && (
                <span className="bg-auth-accent/10 text-auth-accent px-1.5 py-0.5 rounded text-xs">personalization</span>
              )}
              {visitor.consent.marketing && (
                <span className="bg-auth-accent/10 text-auth-accent px-1.5 py-0.5 rounded text-xs">marketing</span>
              )}
            </div>
          </div>

          <p className="text-xs text-auth-light/20 pt-1 border-t border-void-border">
            This is the invisible layer. Everything Authvoid tracks, made visible.
          </p>
        </div>
      )}
    </>
  )
}
