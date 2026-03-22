import { NextResponse } from 'next/server'
import dbConnect from '@/lib/mongodb'
import Visitor from '@/models/Visitor'
import VoidSignEvent from '@/models/VoidSignEvent'
import { getTotalDIDs } from '@/services/DIDService'
import { getTotalSignatures, getTotalConsentEvents } from '@/services/VoidSignService'
import { getTotalCommitments } from '@/services/ZKService'

export async function GET() {
  try {
    await dbConnect()

    const [visitors, voidSignEvents, totalDIDs, totalSignatures, totalConsentEvents, totalCommitments] =
      await Promise.all([
        Visitor.find().sort({ lastSeen: -1 }).lean(),
        VoidSignEvent.find().sort({ signedAt: -1 }).limit(20).lean(),
        getTotalDIDs(),
        getTotalSignatures(),
        getTotalConsentEvents(),
        getTotalCommitments(),
      ])

    const now = new Date()
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate())

    const allActivities: { displayName: string; action: string; itemType: string; itemId?: string; timestamp: Date }[] = []
    let activeToday = 0
    let totalVoidSigned = 0
    let totalWithZK = 0
    let activeVisitors = 0

    const visitorRows = visitors.map((v) => {
      const actCount = v.activities?.length || 0
      const isActiveToday = new Date(v.lastSeen) >= todayStart
      if (isActiveToday) activeToday++
      if (v.voidSigned) totalVoidSigned++
      if ((v.zkCommitments?.length || 0) > 0) totalWithZK++
      if (actCount >= 3) activeVisitors++

      for (const a of (v.activities || []).slice(-5)) {
        allActivities.push({
          displayName: v.displayName,
          action: a.action,
          itemType: a.itemType,
          itemId: a.itemId,
          timestamp: a.timestamp,
        })
      }

      return {
        id: v._id.toString(),
        displayName: v.displayName,
        did: v.did,
        didTxHash: v.didTxHash,
        firstSeen: v.firstSeen,
        activityCount: actCount,
        voidSigned: v.voidSigned,
        hasZKProof: (v.zkCommitments?.length || 0) > 0,
      }
    })

    allActivities.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())

    const onChainEvents = voidSignEvents.map((e) => ({
      id: e._id.toString(),
      displayName: e.displayName,
      action: e.action,
      documentTitle: e.documentTitle,
      txHash: e.txHash,
      ccdScanLink: e.ccdScanLink,
      createdAt: e.signedAt,
    }))

    return NextResponse.json({
      stats: {
        totalVisitors: visitors.length,
        activeToday,
        totalVoidSigned,
        totalWithZK,
      },
      funnel: {
        visitors: visitors.length,
        active: activeVisitors,
        voidSigned: totalVoidSigned,
        attributeProven: totalWithZK,
      },
      onChainCounters: {
        totalDIDs,
        totalSignatures,
        totalConsentEvents,
        totalCommitments,
        totalOnChain: totalDIDs + totalSignatures + totalConsentEvents + totalCommitments,
      },
      visitors: visitorRows,
      recentActivity: allActivities.slice(0, 20),
      onChainEvents,
    })
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to fetch admin data'
    console.error('Admin data error:', message)
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
