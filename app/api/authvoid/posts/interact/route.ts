import { NextRequest, NextResponse } from 'next/server'
import { getIronSession } from 'iron-session'
import { cookies } from 'next/headers'
import { sessionOptions, type SessionData } from '@/lib/session'
import dbConnect from '@/lib/mongodb'
import Post from '@/models/Post'
import Visitor from '@/models/Visitor'

export async function POST(req: NextRequest) {
  try {
    const session = await getIronSession<SessionData>(await cookies(), sessionOptions)

    if (!session.visitor) {
      return NextResponse.json({ error: 'Not identified' }, { status: 401 })
    }

    const { postId, action, comment } = await req.json()

    if (!postId || !action) {
      return NextResponse.json({ error: 'postId and action required' }, { status: 400 })
    }

    await dbConnect()

    if (action === 'like' || action === 'save') {
      const visitor = await Visitor.findById(session.visitor.id).select('activities').lean()
      const alreadyDone = (visitor?.activities as { action: string; itemId?: string }[] || [])
        .some((a) => a.action === action && a.itemId === postId)
      if (alreadyDone) {
        return NextResponse.json({ error: 'Already performed this action' }, { status: 409 })
      }
    }

    let update: Record<string, unknown> = {}

    if (action === 'like') {
      update = { $inc: { likes: 1 } }
    } else if (action === 'save') {
      update = { $inc: { saves: 1 } }
    } else if (action === 'comment' && comment) {
      update = {
        $push: {
          comments: {
            author: session.visitor.displayName,
            content: comment,
            createdAt: new Date(),
          },
        },
      }
    } else {
      return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
    }

    const post = await Post.findByIdAndUpdate(postId, update, { returnDocument: 'after' })

    if (!post) {
      return NextResponse.json({ error: 'Post not found' }, { status: 404 })
    }

    await Visitor.findByIdAndUpdate(session.visitor.id, {
      $push: {
        activities: {
          action,
          itemType: 'post',
          itemId: postId,
          metadata: action === 'comment' ? { comment } : undefined,
          timestamp: new Date(),
        },
      },
      $set: { lastSeen: new Date() },
    })

    return NextResponse.json({
      post: {
        id: post._id.toString(),
        likes: post.likes,
        saves: post.saves,
        commentCount: post.comments.length,
      },
    })
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Interaction failed'
    console.error('Post interact error:', message)
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
