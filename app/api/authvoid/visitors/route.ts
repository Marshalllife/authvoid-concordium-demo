import { NextResponse } from 'next/server'
import dbConnect from '@/lib/mongodb'
import Visitor from '@/models/Visitor'

export async function GET() {
  try {
    await dbConnect()

    const visitors = await Visitor.find()
      .sort({ lastSeen: -1 })
      .select('displayName did didTxHash firstSeen lastSeen sessionCount activities zkCommitments voidSigned consent')
      .lean()

    return NextResponse.json({
      visitors: visitors.map((v) => ({
        id: v._id.toString(),
        displayName: v.displayName,
        did: v.did,
        didTxHash: v.didTxHash,
        firstSeen: v.firstSeen,
        lastSeen: v.lastSeen,
        sessionCount: v.sessionCount,
        activityCount: v.activities?.length || 0,
        voidSigned: v.voidSigned,
        hasZKProof: (v.zkCommitments?.length || 0) > 0,
        consentAnalytics: v.consent?.analytics ?? false,
        consentPersonalization: v.consent?.personalization ?? false,
      })),
      total: visitors.length,
    })
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to fetch visitors'
    console.error('Visitors error:', message)
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
