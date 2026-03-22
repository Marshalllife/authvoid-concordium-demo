'use client'

import { useAuthvoid } from './AuthvoidProvider'

export default function VisitorBadge() {
  const { visitor, isIdentified, isLoading } = useAuthvoid()

  if (isLoading) return null

  if (!isIdentified || !visitor) {
    return (
      <span className="text-sm text-auth-light/50">Anonymous</span>
    )
  }

  return (
    <div className="flex items-center gap-2 animate-fade-in">
      <div className="w-2 h-2 rounded-full bg-auth-accent animate-pulse-glow" />
      <span className="text-sm font-medium text-auth-accent">
        {visitor.displayName}
      </span>
      <span className="text-xs text-auth-light/40 hidden sm:inline">
        {visitor.fingerprint}
      </span>
    </div>
  )
}
