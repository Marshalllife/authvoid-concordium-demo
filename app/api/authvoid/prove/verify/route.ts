import { NextRequest, NextResponse } from 'next/server'
import { getIronSession } from 'iron-session'
import { cookies } from 'next/headers'
import { sessionOptions, type SessionData } from '@/lib/session'
import { verifyAttribute } from '@/services/ZKService'
import dbConnect from '@/lib/mongodb'
import Visitor from '@/models/Visitor'

export async function POST(req: NextRequest) {
  try {
    const session = await getIronSession<SessionData>(await cookies(), sessionOptions)

    if (!session.visitor) {
      return NextResponse.json({ error: 'Not identified' }, { status: 401 })
    }

    const { attributeType, attributeValue, secret } = await req.json()

    if (!attributeType || !attributeValue || !secret) {
      return NextResponse.json(
        { error: 'attributeType, attributeValue, and secret required' },
        { status: 400 }
      )
    }

    await dbConnect()
    const visitor = await Visitor.findById(session.visitor.id)
    if (!visitor) {
      return NextResponse.json({ error: 'Visitor not found' }, { status: 404 })
    }

    const verified = await verifyAttribute(
      visitor.fingerprint,
      attributeType,
      attributeValue,
      secret
    )

    return NextResponse.json({ verified })
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Verification failed'
    console.error('Verify error:', message)
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
