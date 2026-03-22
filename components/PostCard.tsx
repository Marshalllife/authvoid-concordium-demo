'use client'

import { useState } from 'react'
import { useAuthvoid } from './AuthvoidProvider'
import LoginlessGate from './LoginlessGate'

interface Comment {
  id?: string
  author: string
  content: string
  createdAt: string
}

interface PostProps {
  id: string
  title: string
  content: string
  author: string
  category: string
  likes: number
  saves: number
  liked?: boolean
  saved?: boolean
  comments: Comment[]
}

export default function PostCard({ id, title, content, author, category, likes: initialLikes, saves: initialSaves, liked: initialLiked, saved: initialSaved, comments: initialComments }: PostProps) {
  const { isIdentified, trackActivity } = useAuthvoid()
  const [likes, setLikes] = useState(initialLikes)
  const [saves, setSaves] = useState(initialSaves)
  const [comments, setComments] = useState(initialComments)
  const [liked, setLiked] = useState(initialLiked ?? false)
  const [saved, setSaved] = useState(initialSaved ?? false)
  const [commentText, setCommentText] = useState('')
  const [showComments, setShowComments] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleAction(action: 'like' | 'save') {
    if (action === 'like' && liked) return
    if (action === 'save' && saved) return

    try {
      const res = await fetch('/api/authvoid/posts/interact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ postId: id, action }),
      })

      if (res.ok) {
        if (action === 'like') { setLikes((l) => l + 1); setLiked(true) }
        if (action === 'save') { setSaves((s) => s + 1); setSaved(true) }
        trackActivity(action, 'post', id)
      }
    } catch { /* non-critical */ }
  }

  async function handleComment() {
    if (!commentText.trim() || isSubmitting) return
    setIsSubmitting(true)

    try {
      const res = await fetch('/api/authvoid/posts/interact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ postId: id, action: 'comment', comment: commentText.trim() }),
      })

      if (res.ok) {
        setComments((prev) => [...prev, {
          author: 'You',
          content: commentText.trim(),
          createdAt: new Date().toISOString(),
        }])
        setCommentText('')
        trackActivity('comment', 'post', id, { comment: commentText.trim() })
      }
    } catch { /* non-critical */ }
    finally { setIsSubmitting(false) }
  }

  return (
    <article className="glass-card p-6 space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-xs text-auth-accent bg-auth-accent/10 px-2 py-1 rounded">
          {category}
        </span>
        <span className="text-xs text-auth-light/30">{author}</span>
      </div>

      <h3 className="text-lg font-semibold leading-snug">{title}</h3>
      <p className="text-sm text-auth-light/60 leading-relaxed">{content}</p>

      {/* Actions */}
      <div className="flex items-center gap-4 pt-2 border-t border-void-border">
        {isIdentified ? (
          <>
            <button
              onClick={() => handleAction('like')}
              className={`flex items-center gap-1.5 text-sm transition-colors ${
                liked ? 'text-auth-accent' : 'text-auth-light/40 hover:text-auth-accent'
              }`}
            >
              <span>{liked ? '\u2665' : '\u2661'}</span>
              <span>{likes}</span>
            </button>

            <button
              onClick={() => handleAction('save')}
              className={`flex items-center gap-1.5 text-sm transition-colors ${
                saved ? 'text-auth-accent' : 'text-auth-light/40 hover:text-auth-accent'
              }`}
            >
              <span>{saved ? '\u2605' : '\u2606'}</span>
              <span>{saves}</span>
            </button>

            <button
              onClick={() => setShowComments(!showComments)}
              className="flex items-center gap-1.5 text-sm text-auth-light/40 hover:text-auth-accent transition-colors"
            >
              <span>{'\u2709'}</span>
              <span>{comments.length}</span>
            </button>
          </>
        ) : (
          <LoginlessGate message="Enable Loginless to interact" />
        )}
      </div>

      {/* Comments Section */}
      {showComments && isIdentified && (
        <div className="space-y-3 animate-slide-up">
          {comments.map((c, i) => (
            <div key={i} className="bg-white/5 rounded-lg p-3">
              <div className="flex justify-between items-center mb-1">
                <span className="text-xs font-medium text-auth-accent">{c.author}</span>
                <span className="text-xs text-auth-light/20">
                  {new Date(c.createdAt).toLocaleDateString()}
                </span>
              </div>
              <p className="text-sm text-auth-light/60">{c.content}</p>
            </div>
          ))}

          <div className="flex gap-2">
            <input
              type="text"
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleComment()}
              placeholder="Add a comment..."
              className="flex-1 bg-white/5 border border-void-border rounded-lg px-3 py-2 text-sm
                         text-auth-light placeholder:text-auth-light/30 focus:outline-none
                         focus:border-auth-accent/50"
            />
            <button
              onClick={handleComment}
              disabled={!commentText.trim() || isSubmitting}
              className="glow-btn text-sm px-4 py-2 disabled:opacity-40"
            >
              Post
            </button>
          </div>
        </div>
      )}
    </article>
  )
}
