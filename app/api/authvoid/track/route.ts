import { NextRequest, NextResponse } from 'next/server'
import { getIronSession } from 'iron-session'
import { cookies } from 'next/headers'
import { sessionOptions, type SessionData } from '@/lib/session'
import dbConnect from '@/lib/mongodb'
import Visitor from '@/models/Visitor'

export async function POST(req: NextRequest) {
  try {
    const session = await getIronSession<SessionData>(await cookies(), sessionOptions)

    if (!session.visitor) {
      return NextResponse.json({ error: 'Not identified' }, { status: 401 })
    }

    const { action, itemType, itemId, metadata } = await req.json()

    if (!action || !itemType) {
      return NextResponse.json({ error: 'action and itemType required' }, { status: 400 })
    }

    await dbConnect()

    const visitor = await Visitor.findByIdAndUpdate(
      session.visitor.id,
      {
        $push: {
          activities: {
            action,
            itemType,
            itemId: itemId || undefined,
            metadata: metadata || undefined,
            timestamp: new Date(),
          },
        },
        $set: { lastSeen: new Date() },
      },
      { returnDocument: 'after' }
    )

    if (!visitor) {
      return NextResponse.json({ error: 'Visitor not found' }, { status: 404 })
    }

    return NextResponse.json({
      activityCount: visitor.activities.length,
      tracked: { action, itemType, itemId },
    })
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Tracking failed'
    console.error('Track error:', message)
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
