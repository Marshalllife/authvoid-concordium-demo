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

    return NextResponse.json({
      visitor: {
        id: visitor._id.toString(),
        fingerprint: visitor.fingerprint.slice(0, 8) + '...',
        displayName: visitor.displayName,
        did: visitor.did,
        didTxHash: visitor.didTxHash,
        sessionCount: visitor.sessionCount,
        firstSeen: visitor.firstSeen,
        lastSeen: visitor.lastSeen,
        consent: visitor.consent,
        voidSigned: visitor.voidSigned,
        activityCount: visitor.activities?.length || 0,
      },
    })
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to get visitor'
    console.error('Visitor fetch error:', message)
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

export async function DELETE() {
  try {
    const session = await getIronSession<SessionData>(await cookies(), sessionOptions)
    session.destroy()
    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Failed to clear session' }, { status: 500 })
  }
}
