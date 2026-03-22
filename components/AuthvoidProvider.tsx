'use client'

import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react'

export interface VisitorData {
  id: string
  fingerprint: string
  displayName: string
  did: string
  didTxHash: string
  sessionCount: number
  firstSeen: string
  consent: {
    analytics: boolean
    personalization: boolean
    marketing: boolean
  }
  voidSigned: boolean
  activityCount?: number
}

interface DIDResult {
  ccdScanLink: string
  confirmationTime: number
}

interface IdentifyResult {
  visitor: VisitorData
  isNew: boolean
  didResult: DIDResult | null
}

interface AuthvoidContextValue {
  visitor: VisitorData | null
  isIdentified: boolean
  isLoading: boolean
  isEnabling: boolean
  lastDIDResult: DIDResult | null
  enableLoginless: () => Promise<IdentifyResult | null>
  disableLoginless: () => Promise<void>
  trackActivity: (action: string, itemType: string, itemId?: string, metadata?: Record<string, unknown>) => Promise<void>
  sessionActivityCount: number
}

const AuthvoidContext = createContext<AuthvoidContextValue | null>(null)

export function useAuthvoid() {
  const ctx = useContext(AuthvoidContext)
  if (!ctx) throw new Error('useAuthvoid must be used within AuthvoidProvider')
  return ctx
}

async function collectFingerprint(): Promise<Record<string, string>> {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  let canvasHash = ''
  if (ctx) {
    ctx.textBaseline = 'top'
    ctx.font = '14px Arial'
    ctx.fillText('authvoid-fp', 2, 2)
    canvasHash = canvas.toDataURL().slice(-50)
  }

  return {
    screen: `${window.screen.width}x${window.screen.height}`,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    canvasHash,
    colorDepth: String(window.screen.colorDepth),
    platform: navigator.platform || '',
  }
}

export default function AuthvoidProvider({ children }: { children: ReactNode }) {
  const [visitor, setVisitor] = useState<VisitorData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isEnabling, setIsEnabling] = useState(false)
  const [lastDIDResult, setLastDIDResult] = useState<DIDResult | null>(null)
  const [sessionActivityCount, setSessionActivityCount] = useState(0)

  useEffect(() => {
    fetch('/api/authvoid/visitor')
      .then((res) => res.json())
      .then((data) => {
        if (data.visitor) {
          setVisitor(data.visitor)
          setSessionActivityCount(data.visitor.activityCount || 0)
        }
      })
      .catch(() => {})
      .finally(() => setIsLoading(false))
  }, [])

  const enableLoginless = useCallback(async (): Promise<IdentifyResult | null> => {
    setIsEnabling(true)
    try {
      const signals = await collectFingerprint()
      const res = await fetch('/api/authvoid/identify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(signals),
      })

      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || 'Identification failed')
      }

      const data: IdentifyResult = await res.json()
      setVisitor(data.visitor)
      if (data.didResult) setLastDIDResult(data.didResult)
      return data
    } catch (error) {
      console.error('Enable loginless failed:', error)
      return null
    } finally {
      setIsEnabling(false)
    }
  }, [])

  const disableLoginless = useCallback(async () => {
    await fetch('/api/authvoid/visitor', { method: 'DELETE' })
    setVisitor(null)
    setLastDIDResult(null)
    setSessionActivityCount(0)
  }, [])

  const trackActivity = useCallback(
    async (action: string, itemType: string, itemId?: string, metadata?: Record<string, unknown>) => {
      if (!visitor) return
      try {
        await fetch('/api/authvoid/track', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action, itemType, itemId, metadata }),
        })
        setSessionActivityCount((c) => c + 1)
      } catch {
        // silently fail tracking — non-critical
      }
    },
    [visitor]
  )

  return (
    <AuthvoidContext.Provider
      value={{
        visitor,
        isIdentified: !!visitor,
        isLoading,
        isEnabling,
        lastDIDResult,
        enableLoginless,
        disableLoginless,
        trackActivity,
        sessionActivityCount,
      }}
    >
      {children}
    </AuthvoidContext.Provider>
  )
}
