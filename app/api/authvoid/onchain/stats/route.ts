export const dynamic = 'force-dynamic'

import { NextResponse } from 'next/server'
import { getTotalDIDs } from '@/services/DIDService'
import { getTotalSignatures, getTotalConsentEvents } from '@/services/VoidSignService'
import { getTotalCommitments } from '@/services/ZKService'

export async function GET() {
  try {
    const [totalDIDs, totalSignatures, totalConsentEvents, totalCommitments] =
      await Promise.all([
        getTotalDIDs(),
        getTotalSignatures(),
        getTotalConsentEvents(),
        getTotalCommitments(),
      ])

    return NextResponse.json({
      totalDIDs,
      totalSignatures,
      totalConsentEvents,
      totalCommitments,
      totalOnChainEvents: totalDIDs + totalSignatures + totalConsentEvents + totalCommitments,
    })
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to fetch on-chain stats'
    console.error('On-chain stats error:', message)
    return NextResponse.json({
      totalDIDs: 0,
      totalSignatures: 0,
      totalConsentEvents: 0,
      totalCommitments: 0,
      totalOnChainEvents: 0,
      error: message,
    })
  }
}
