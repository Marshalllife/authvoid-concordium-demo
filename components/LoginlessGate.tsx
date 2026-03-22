'use client'

import { ReactNode } from 'react'
import { useAuthvoid } from './AuthvoidProvider'

interface LoginlessGateProps {
  children?: ReactNode
  message?: string
}

export default function LoginlessGate({
  children,
  message = 'Enable Loginless to interact',
}: LoginlessGateProps) {
  const { isIdentified, isEnabling, enableLoginless } = useAuthvoid()

  if (isIdentified) return <>{children}</>

  return (
    <button
      onClick={enableLoginless}
      disabled={isEnabling}
      className="glass-card px-4 py-2 text-sm text-auth-accent border-auth-accent/30
                 hover:border-auth-accent/60 hover:shadow-[0_0_12px_rgba(0,229,255,0.2)]
                 transition-all duration-300 cursor-pointer disabled:opacity-50"
    >
      {isEnabling ? (
        <span className="flex items-center gap-2">
          <span className="w-3 h-3 border-2 border-auth-accent border-t-transparent rounded-full animate-spin" />
          Identifying...
        </span>
      ) : (
        <span>{message} &rarr;</span>
      )}
    </button>
  )
}
