import { NextRequest, NextResponse } from 'next/server'
import { getIronSession } from 'iron-session'
import { cookies } from 'next/headers'
import { sessionOptions, type SessionData } from '@/lib/session'
import dbConnect from '@/lib/mongodb'
import Visitor from '@/models/Visitor'
import VoidSignEvent from '@/models/VoidSignEvent'
import { recordSignature } from '@/services/VoidSignService'
import { txLink } from '@/lib/contracts'

export async function POST(req: NextRequest) {
  try {
    const session = await getIronSession<SessionData>(await cookies(), sessionOptions)

    if (!session.visitor) {
      return NextResponse.json({ error: 'Not identified' }, { status: 401 })
    }

    const { documentHash, documentTitle, documentId } = await req.json()

    if (!documentHash || !documentTitle) {
      return NextResponse.json({ error: 'documentHash and documentTitle required' }, { status: 400 })
    }

    await dbConnect()

    const visitor = await Visitor.findById(session.visitor.id)
    if (!visitor) {
      return NextResponse.json({ error: 'Visitor not found' }, { status: 404 })
    }

    const result = await recordSignature(
      visitor.fingerprint,
      documentHash,
      'voidsign-consent'
    )

    const event = await VoidSignEvent.create({
      visitorId: visitor._id,
      displayName: visitor.displayName,
      fingerprintHash: visitor.fingerprint.slice(0, 16),
      documentId: documentId || 'privacy-consent-v1',
      documentTitle,
      documentHash,
      action: 'voidsign-consent',
      txHash: result.txHash,
      ccdScanLink: txLink(result.txHash),
    })

    visitor.voidSigned = true
    visitor.voidSignTxHash = result.txHash
    visitor.activities.push({
      action: 'voidsign',
      itemType: 'document',
      itemId: documentId || 'privacy-consent-v1',
      timestamp: new Date(),
    })
    await visitor.save()

    return NextResponse.json({
      event: {
        id: event._id.toString(),
        documentTitle: event.documentTitle,
        documentHash: event.documentHash,
        txHash: event.txHash,
        ccdScanLink: event.ccdScanLink,
        signedAt: event.signedAt,
      },
    })
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'VoidSign failed'
    console.error('VoidSign error:', message)
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
