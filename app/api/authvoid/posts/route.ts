import { NextResponse } from 'next/server'
import { getIronSession } from 'iron-session'
import { cookies } from 'next/headers'
import { sessionOptions, type SessionData } from '@/lib/session'
import dbConnect from '@/lib/mongodb'
import Post from '@/models/Post'
import Visitor from '@/models/Visitor'

export async function GET() {
  try {
    await dbConnect()

    const session = await getIronSession<SessionData>(await cookies(), sessionOptions)

    const likedPostIds: Set<string> = new Set()
    const savedPostIds: Set<string> = new Set()

    if (session.visitor) {
      const visitor = await Visitor.findById(session.visitor.id).select('activities').lean()
      if (visitor?.activities) {
        for (const a of visitor.activities as { action: string; itemId?: string }[]) {
          if (a.action === 'like' && a.itemId) likedPostIds.add(a.itemId)
          if (a.action === 'save' && a.itemId) savedPostIds.add(a.itemId)
        }
      }
    }

    const posts = await Post.find().sort({ createdAt: -1 }).lean()

    return NextResponse.json({
      posts: posts.map((p) => ({
        id: p._id.toString(),
        title: p.title,
        content: p.content,
        author: p.author,
        category: p.category,
        likes: p.likes,
        saves: p.saves,
        liked: likedPostIds.has(p._id.toString()),
        saved: savedPostIds.has(p._id.toString()),
        comments: p.comments.map((c: { _id?: { toString(): string }; author: string; content: string; createdAt: Date }) => ({
          id: c._id?.toString(),
          author: c.author,
          content: c.content,
          createdAt: c.createdAt,
        })),
        createdAt: p.createdAt,
      })),
    })
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to fetch posts'
    console.error('Posts fetch error:', message)
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
