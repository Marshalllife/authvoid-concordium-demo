import { NextResponse } from 'next/server'
import { getIronSession } from 'iron-session'
import { cookies } from 'next/headers'
import { sessionOptions, type SessionData } from '@/lib/session'
import dbConnect from '@/lib/mongodb'
import Visitor from '@/models/Visitor'

export async function GET() {
  try {
    const session = await getIronSession<SessionData>(await cookies(), sessionOptions)

    if (!session.visitor) {
      return NextResponse.json({ visitor: null })
    }

    await dbConnect()
    const visitor = await Visitor.findById(session.visitor.id).lean()

    if (!visitor) {
      return NextResponse.json({ visitor: null })
    }

    const activities = (visitor.activities || [])
      .sort((a: { timestamp: Date }, b: { timestamp: Date }) =>
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
      )
      .slice(0, 10)
      .map((a: { action: string; itemType: string; itemId?: string; timestamp: Date }) => ({
        action: a.action,
        itemType: a.itemType,
        itemId: a.itemId,
        timestamp: a.timestamp,
      }))

    return NextResponse.json({
      visitor: {
        id: visitor._id.toString(),
        fingerprint: visitor.fingerprint,
        displayName: visitor.displayName,
        did: visitor.did,
        didTxHash: visitor.didTxHash,
        sessionCount: visitor.sessionCount,
        firstSeen: visitor.firstSeen,
        lastSeen: visitor.lastSeen,
        consent: visitor.consent,
        voidSigned: visitor.voidSigned,
        voidSignTxHash: visitor.voidSignTxHash,
        activityCount: visitor.activities?.length || 0,
        activities,
        zkCommitments: (visitor.zkCommitments || []).map(
          (z: { attributeType: string; commitment: string; txHash: string; committedAt: Date }) => ({
            attributeType: z.attributeType,
            commitment: z.commitment,
            txHash: z.txHash,
            committedAt: z.committedAt,
          })
        ),
      },
    })
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to get identity data'
    console.error('Identity fetch error:', message)
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
