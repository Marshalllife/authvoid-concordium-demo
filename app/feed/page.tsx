'use client'

import { useState, useEffect } from 'react'
import { useAuthvoid } from '@/components/AuthvoidProvider'
import PostCard from '@/components/PostCard'

interface Post {
  id: string
  title: string
  content: string
  author: string
  category: string
  likes: number
  saves: number
  comments: { id?: string; author: string; content: string; createdAt: string }[]
  createdAt: string
}

export default function FeedPage() {
  const { isIdentified, sessionActivityCount, trackActivity } = useAuthvoid()
  const [posts, setPosts] = useState<Post[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<string>('All')
  const [seeding, setSeeding] = useState(false)

  useEffect(() => {
    fetchPosts()
  }, [])

  useEffect(() => {
    if (!isIdentified) return
    trackActivity('view', 'page', 'feed')
  }, [isIdentified, trackActivity])

  async function fetchPosts() {
    try {
      const res = await fetch('/api/authvoid/posts')
      if (!res.ok) return
      const data = await res.json()
      setPosts(data.posts || [])
    } catch { /* silent */ }
    finally { setLoading(false) }
  }

  async function seedPosts() {
    setSeeding(true)
    try {
      await fetch('/api/authvoid/seed', { method: 'POST' })
      await fetchPosts()
    } catch { /* silent */ }
    finally { setSeeding(false) }
  }

  const categories = ['All', ...Array.from(new Set(posts.map((p) => p.category)))]
  const filtered = filter === 'All' ? posts : posts.filter((p) => p.category === filter)

  function handleFilterClick(cat: string) {
    setFilter(cat)
    if (isIdentified) {
      trackActivity('filter', 'category', cat)
    }
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Feed</h1>
        {isIdentified && (
          <div className="glass-card px-3 py-1.5 text-xs text-auth-accent">
            {sessionActivityCount} interactions tracked
          </div>
        )}
      </div>

      {loading ? (
        <div className="text-center py-20 text-auth-light/40">Loading posts...</div>
      ) : posts.length === 0 ? (
        <div className="text-center py-20 space-y-4">
          <p className="text-auth-light/40">No posts yet.</p>
          <button
            onClick={seedPosts}
            disabled={seeding}
            className="glow-btn-outline text-sm"
          >
            {seeding ? 'Seeding...' : 'Seed Demo Posts'}
          </button>
        </div>
      ) : (
        <>
          {/* Category Filter */}
          <div className="flex gap-2 mb-6 flex-wrap">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => handleFilterClick(cat)}
                className={`px-3 py-1 text-sm rounded-full transition-colors ${
                  filter === cat
                    ? 'bg-auth-accent text-void-bg'
                    : 'bg-white/5 text-auth-light/50 hover:bg-white/10'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Posts */}
          <div className="space-y-4">
            {filtered.map((post) => (
              <PostCard key={post.id} {...post} />
            ))}
          </div>
        </>
      )}
    </div>
  )
}
