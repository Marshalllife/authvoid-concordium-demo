'use client'

import { useState, useEffect, useCallback } from 'react'

const CCDSCAN_BASE = 'https://ccdscan.io'

interface AdminData {
  stats: {
    totalVisitors: number
    activeToday: number
    totalVoidSigned: number
    totalWithZK: number
  }
  funnel: {
    visitors: number
    active: number
    voidSigned: number
    attributeProven: number
  }
  onChainCounters: {
    totalDIDs: number
    totalSignatures: number
    totalConsentEvents: number
    totalCommitments: number
    totalOnChain: number
  }
  visitors: {
    id: string
    displayName: string
    did: string
    didTxHash: string
    firstSeen: string
    activityCount: number
    voidSigned: boolean
    hasZKProof: boolean
  }[]
  recentActivity: {
    displayName: string
    action: string
    itemType: string
    itemId?: string
    timestamp: string
  }[]
  onChainEvents: {
    id: string
    displayName: string
    action: string
    documentTitle: string
    txHash: string
    ccdScanLink: string
    createdAt: string
  }[]
}

const STAT_CARDS = [
  { key: 'totalVisitors' as const, label: 'Total Visitors', color: 'text-auth-accent' },
  { key: 'activeToday' as const, label: 'Active Today', color: 'text-auth-accent-soft' },
  { key: 'totalVoidSigned' as const, label: 'VoidSign Events', color: 'text-auth-accent' },
  { key: 'totalWithZK' as const, label: 'Attribute Proofs', color: 'text-auth-accent-soft' },
]

export default function AdminPage() {
  const [data, setData] = useState<AdminData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'activity' | 'visitors' | 'onchain'>('activity')

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch('/api/authvoid/admin')
      if (!res.ok) return
      const json = await res.json()
      if (!json.error) setData(json)
    } catch {
      // silently fail
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
    const interval = setInterval(fetchData, 5000)
    return () => clearInterval(interval)
  }, [fetchData])

  if (isLoading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-20 text-center">
        <div className="w-6 h-6 border-2 border-auth-accent border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-auth-light/40 text-sm mt-4">Loading dashboard...</p>
      </div>
    )
  }

  if (!data) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-20 text-center">
        <p className="text-auth-light/40">Failed to load admin data.</p>
      </div>
    )
  }

  const funnelMax = Math.max(data.funnel.visitors, 1)

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-1">Developer Dashboard</h1>
      <p className="text-auth-light/50 text-sm mb-8">
        Real-time Authvoid analytics. All data backed by Concordium Testnet testnet.
      </p>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        {STAT_CARDS.map(({ key, label, color }) => (
          <div key={key} className="glass-card p-4 text-center">
            <div className={`text-3xl font-bold ${color} font-mono`}>{data.stats[key]}</div>
            <div className="text-xs text-auth-light/40 mt-1">{label}</div>
          </div>
        ))}
      </div>

      {/* On-Chain Counter */}
      <div className="glass-card p-4 mb-8 glow-border">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-xs text-auth-light/40">Live Concordium Counter</span>
            <div className="text-2xl font-bold text-auth-accent font-mono">
              {data.onChainCounters.totalOnChain}
            </div>
          </div>
          <div className="flex gap-6 text-xs">
            <div className="text-center">
              <div className="text-auth-light font-mono">{data.onChainCounters.totalDIDs}</div>
              <div className="text-auth-light/30">DIDs</div>
            </div>
            <div className="text-center">
              <div className="text-auth-light font-mono">{data.onChainCounters.totalSignatures}</div>
              <div className="text-auth-light/30">Signatures</div>
            </div>
            <div className="text-center">
              <div className="text-auth-light font-mono">{data.onChainCounters.totalConsentEvents}</div>
              <div className="text-auth-light/30">Consents</div>
            </div>
            <div className="text-center">
              <div className="text-auth-light font-mono">{data.onChainCounters.totalCommitments}</div>
              <div className="text-auth-light/30">ZK Proofs</div>
            </div>
          </div>
        </div>
        <p className="text-xs text-auth-light/20 mt-2">Queried directly from Concordium Testnet contracts</p>
      </div>

      {/* Conversion Funnel */}
      <div className="glass-card p-6 mb-8 space-y-3">
        <h3 className="font-semibold text-sm">Conversion Funnel</h3>
        {[
          { label: 'Visitors (Identified)', value: data.funnel.visitors },
          { label: 'Active (3+ interactions)', value: data.funnel.active },
          { label: 'VoidSigned', value: data.funnel.voidSigned },
          { label: 'Attribute Proven', value: data.funnel.attributeProven },
        ].map(({ label, value }) => (
          <div key={label} className="flex items-center gap-3">
            <div className="w-36 text-xs text-auth-light/50 shrink-0">{label}</div>
            <div className="flex-1 h-6 bg-white/5 rounded overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-auth-accent/40 to-auth-accent/20 rounded transition-all duration-500"
                style={{ width: `${Math.max((value / funnelMax) * 100, 2)}%` }}
              />
            </div>
            <div className="w-8 text-right text-sm font-mono text-auth-accent">{value}</div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-4">
        {[
          { key: 'activity' as const, label: 'Live Activity' },
          { key: 'visitors' as const, label: 'Visitors' },
          { key: 'onchain' as const, label: 'On-Chain Events' },
        ].map(({ key, label }) => (
          <button
            key={key}
            onClick={() => setActiveTab(key)}
            className={`px-4 py-2 rounded-t text-sm transition-colors ${
              activeTab === key
                ? 'bg-white/10 text-auth-accent'
                : 'text-auth-light/40 hover:text-auth-light/60'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="glass-card p-4">
        {activeTab === 'activity' && (
          <div className="space-y-1">
            <div className="flex items-center gap-2 mb-3">
              <span className="w-2 h-2 bg-auth-accent rounded-full animate-pulse" />
              <span className="text-xs text-auth-light/40">Polling every 5s</span>
            </div>
            {data.recentActivity.length === 0 ? (
              <p className="text-sm text-auth-light/30 py-4 text-center">No activity yet.</p>
            ) : (
              data.recentActivity.map((a, i) => (
                <div key={i} className="flex items-center justify-between p-2 bg-white/5 rounded text-xs">
                  <div className="flex items-center gap-2">
                    <span className="text-auth-accent font-mono">{a.displayName}</span>
                    <span className="text-auth-light/40">{a.action}</span>
                    <span className="text-auth-light/20">{a.itemType}</span>
                    {a.itemId && <span className="text-auth-light/15 font-mono">{a.itemId}</span>}
                  </div>
                  <span className="text-auth-light/20">{new Date(a.timestamp).toLocaleTimeString()}</span>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'visitors' && (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-auth-light/40 border-b border-void-border">
                  <th className="text-left py-2 px-2">Name</th>
                  <th className="text-left py-2 px-2">DID</th>
                  <th className="text-left py-2 px-2">First Seen</th>
                  <th className="text-right py-2 px-2">Activities</th>
                  <th className="text-center py-2 px-2">VoidSigned</th>
                  <th className="text-center py-2 px-2">ZK Proof</th>
                </tr>
              </thead>
              <tbody>
                {data.visitors.map((v) => (
                  <tr key={v.id} className="border-b border-void-border/30 hover:bg-white/5">
                    <td className="py-2 px-2 text-auth-accent font-mono">{v.displayName}</td>
                    <td className="py-2 px-2">
                      {v.didTxHash ? (
                        <a
                          href={`${CCDSCAN_BASE}/?dcount=1&dentity=transaction&dhash=${v.didTxHash}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-auth-accent/60 hover:text-auth-accent underline font-mono"
                        >
                          {v.did.slice(0, 28)}...
                        </a>
                      ) : (
                        <span className="text-auth-light/20 font-mono">{v.did.slice(0, 28)}...</span>
                      )}
                    </td>
                    <td className="py-2 px-2 text-auth-light/40">
                      {new Date(v.firstSeen).toLocaleDateString()}
                    </td>
                    <td className="py-2 px-2 text-right font-mono text-auth-light">{v.activityCount}</td>
                    <td className="py-2 px-2 text-center">
                      <span className={v.voidSigned ? 'text-auth-accent' : 'text-auth-light/20'}>
                        {v.voidSigned ? '\u2713' : '\u2014'}
                      </span>
                    </td>
                    <td className="py-2 px-2 text-center">
                      <span className={v.hasZKProof ? 'text-auth-accent' : 'text-auth-light/20'}>
                        {v.hasZKProof ? '\u2713' : '\u2014'}
                      </span>
                    </td>
                  </tr>
                ))}
                {data.visitors.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-4 text-center text-auth-light/30">No visitors yet.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'onchain' && (
          <div className="space-y-2">
            {data.onChainEvents.length === 0 ? (
              <p className="text-sm text-auth-light/30 py-4 text-center">No on-chain events recorded yet.</p>
            ) : (
              data.onChainEvents.map((e) => (
                <div key={e.id} className="flex items-center justify-between p-3 bg-white/5 rounded text-xs">
                  <div className="flex items-center gap-2">
                    <span className="text-auth-accent font-mono">{e.displayName}</span>
                    <span className="text-auth-light/40">{e.action}</span>
                    {e.documentTitle && (
                      <span className="text-auth-light/20">{e.documentTitle}</span>
                    )}
                  </div>
                  <a
                    href={e.ccdScanLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-auth-accent/60 hover:text-auth-accent underline font-mono"
                  >
                    {e.txHash.slice(0, 14)}...
                  </a>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  )
}
