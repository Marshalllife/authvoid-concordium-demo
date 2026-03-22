import { NextRequest, NextResponse } from 'next/server'
import { getIronSession } from 'iron-session'
import { cookies } from 'next/headers'
import { createHash } from 'crypto'
import { sessionOptions, type SessionData } from '@/lib/session'
import dbConnect from '@/lib/mongodb'
import Visitor from '@/models/Visitor'
import { generateDisplayName } from '@/lib/displayName'
import { registerDID } from '@/services/DIDService'

function generateFingerprint(
  clientSignals: Record<string, string>,
  headers: Headers
): string {
  const signals = {
    userAgent: headers.get('user-agent') || '',
    acceptLanguage: headers.get('accept-language') || '',
    screen: clientSignals.screen || '',
    timezone: clientSignals.timezone || '',
    canvasHash: clientSignals.canvasHash || '',
    colorDepth: clientSignals.colorDepth || '',
    platform: clientSignals.platform || '',
  }
  return createHash('sha256').update(JSON.stringify(signals)).digest('hex')
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { screen, timezone, canvasHash, colorDepth, platform } = body

    if (!screen || !timezone) {
      return NextResponse.json({ error: 'Missing fingerprint signals' }, { status: 400 })
    }

    const fingerprint = generateFingerprint(
      { screen, timezone, canvasHash, colorDepth, platform },
      req.headers
    )

    await dbConnect()

    let visitor = await Visitor.findOne({ fingerprint })
    let isNew = false
    let didResult = null

    if (visitor) {
      visitor.sessionCount += 1
      visitor.lastSeen = new Date()
      await visitor.save()
    } else {
      const displayName = generateDisplayName(fingerprint)

      didResult = await registerDID(fingerprint, displayName)

      visitor = await Visitor.create({
        fingerprint,
        displayName,
        did: didResult.did,
        didTxHash: didResult.txHash,
        consent: { analytics: true, personalization: true, marketing: false, grantedAt: new Date() },
      })
      isNew = true
    }

    const session = await getIronSession<SessionData>(await cookies(), sessionOptions)
    session.visitor = {
      id: visitor._id.toString(),
      fingerprint: visitor.fingerprint,
      displayName: visitor.displayName,
      did: visitor.did,
    }
    await session.save()

    return NextResponse.json({
      visitor: {
        id: visitor._id.toString(),
        fingerprint: visitor.fingerprint.slice(0, 8) + '...',
        displayName: visitor.displayName,
        did: visitor.did,
        didTxHash: visitor.didTxHash,
        sessionCount: visitor.sessionCount,
        firstSeen: visitor.firstSeen,
        consent: visitor.consent,
        voidSigned: visitor.voidSigned,
      },
      isNew,
      didResult: didResult
        ? {
            ccdScanLink: didResult.ccdScanLink,
            confirmationTime: didResult.confirmationTime,
          }
        : null,
    })
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Identification failed'
    console.error('Identify error:', message)
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
