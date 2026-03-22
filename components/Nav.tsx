'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import VisitorBadge from './VisitorBadge'

const navLinks = [
  { href: '/', label: 'Home' },
  { href: '/feed', label: 'Feed' },
  { href: '/identity', label: 'Identity' },
  { href: '/voidsign', label: 'VoidSign' },
  { href: '/prove', label: 'Prove' },
  { href: '/admin', label: 'Admin' },
]

export default function Nav() {
  const pathname = usePathname()

  return (
    <nav className="border-b border-void-border bg-void-bg/80 backdrop-blur-md sticky top-0 z-50">
      <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
        <div className="flex items-center gap-6">
          <Link href="/" className="text-lg font-bold tracking-tight">
            <span className="text-auth-light">auth</span>
            <span className="text-auth-accent">void</span>
          </Link>

          <div className="hidden md:flex items-center gap-1">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`px-3 py-1.5 text-sm rounded-md transition-colors ${
                  pathname === link.href
                    ? 'text-auth-accent bg-auth-accent/10'
                    : 'text-auth-light/60 hover:text-auth-light hover:bg-white/5'
                }`}
              >
                {link.label}
              </Link>
            ))}
          </div>
        </div>

        <VisitorBadge />
      </div>
    </nav>
  )
}
