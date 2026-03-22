import { NextRequest, NextResponse } from 'next/server'
import { getIronSession } from 'iron-session'
import { cookies } from 'next/headers'
import { createHash } from 'crypto'
import { sessionOptions, type SessionData } from '@/lib/session'
import dbConnect from '@/lib/mongodb'
import Visitor from '@/models/Visitor'
import { commitAttribute } from '@/services/ZKService'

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

    // Compute commitment matching the ZK contract: SHA256(attributeValue + secret)
    const commitment = createHash('sha256').update(`${attributeValue}${secret}`).digest('hex')

    await dbConnect()

    const visitor = await Visitor.findById(session.visitor.id)
    if (!visitor) {
      return NextResponse.json({ error: 'Visitor not found' }, { status: 404 })
    }

    const result = await commitAttribute(
      visitor.fingerprint,
      attributeType,
      commitment
    )

    visitor.zkCommitments.push({
      attributeType,
      commitment,
      txHash: result.txHash,
      committedAt: new Date(),
    })
    visitor.activities.push({
      action: 'zk-commit',
      itemType: 'attribute',
      itemId: attributeType,
      timestamp: new Date(),
    })
    await visitor.save()

    return NextResponse.json({
      commitment: {
        attributeType,
        commitment,
        txHash: result.txHash,
        ccdScanLink: result.ccdScanLink,
      },
    })
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Commitment failed'
    console.error('Prove error:', message)
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
