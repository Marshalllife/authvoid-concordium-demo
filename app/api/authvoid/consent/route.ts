import { NextRequest, NextResponse } from 'next/server'
import { getIronSession } from 'iron-session'
import { cookies } from 'next/headers'
import { sessionOptions, type SessionData } from '@/lib/session'
import dbConnect from '@/lib/mongodb'
import Visitor from '@/models/Visitor'
import { recordConsent } from '@/services/VoidSignService'

export async function POST(req: NextRequest) {
  try {
    const session = await getIronSession<SessionData>(await cookies(), sessionOptions)

    if (!session.visitor) {
      return NextResponse.json({ error: 'Not identified' }, { status: 401 })
    }

    const { consentType, granted } = await req.json()

    if (!consentType || typeof granted !== 'boolean') {
      return NextResponse.json({ error: 'consentType and granted (boolean) required' }, { status: 400 })
    }

    const validTypes = ['analytics', 'personalization', 'marketing']
    if (!validTypes.includes(consentType)) {
      return NextResponse.json({ error: 'Invalid consent type' }, { status: 400 })
    }

    await dbConnect()

    const visitor = await Visitor.findById(session.visitor.id)
    if (!visitor) {
      return NextResponse.json({ error: 'Visitor not found' }, { status: 404 })
    }

    const result = await recordConsent(visitor.fingerprint, consentType, granted)

    if (consentType === 'analytics') visitor.consent.analytics = granted
    else if (consentType === 'personalization') visitor.consent.personalization = granted
    else if (consentType === 'marketing') visitor.consent.marketing = granted
    visitor.consent.grantedAt = new Date()
    visitor.consent.consentTxHash = result.txHash
    visitor.activities.push({
      action: granted ? 'consent-grant' : 'consent-revoke',
      itemType: 'consent',
      itemId: consentType,
      timestamp: new Date(),
    })
    await visitor.save()

    return NextResponse.json({
      consent: {
        consentType,
        granted,
        txHash: result.txHash,
        ccdScanLink: result.ccdScanLink,
      },
    })
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Consent update failed'
    console.error('Consent error:', message)
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
