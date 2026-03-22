import { NextResponse } from 'next/server'
import dbConnect from '@/lib/mongodb'
import Post from '@/models/Post'

const SEED_POSTS = [
  {
    title: '67% of users abandon signup forms. Here\'s what you\'re actually losing.',
    content: 'Every extra field in your signup form is a leak in your conversion funnel. Research shows 67% of users abandon forms when they hit complications, and 81% never complete signup flows. The cost isn\'t just lost users — it\'s lost trust. When you demand an email before delivering value, you\'re asking for commitment before proving worth. The future of onboarding is frictionless: let users experience your product first, then earn their identity.',
    author: 'Authvoid Research',
    category: 'Conversion',
    likes: 47,
    saves: 12,
    comments: [
      { author: 'GhostNode22', content: 'This is why I built my SaaS with loginless onboarding. Conversion jumped 3x.', createdAt: new Date('2026-03-01') },
      { author: 'CipherWave91', content: 'The 81% stat is wild. Most founders don\'t realize how much they\'re losing at the gate.', createdAt: new Date('2026-03-02') },
    ],
  },
  {
    title: 'The future of identity is faceless — and it\'s already here.',
    content: 'We\'ve been conditioned to think identity means a face, a name, an email. But in the digital world, identity should be about what you do, not who you claim to be. Faceless identity — where your device, behavior, and consent define you — is more private, more secure, and more honest than any profile photo. VoidSign takes this further: your signature is verifiable without ever revealing your personal data. The age of faceless signatures is here.',
    author: 'Authvoid Vision',
    category: 'Identity',
    likes: 63,
    saves: 28,
    comments: [
      { author: 'StealthPrism44', content: 'Faceless signatures are such a powerful concept. No more exposing biometrics to third parties.', createdAt: new Date('2026-03-01') },
      { author: 'FluxOrbit07', content: 'This aligns with how I think about privacy in Web3. Identity should be portable and user-controlled.', createdAt: new Date('2026-03-03') },
      { author: 'AnonTrace15', content: 'VoidSign on Concordium means the audit trail is immutable. Game changer for compliance.', createdAt: new Date('2026-03-04') },
    ],
  },
  {
    title: 'Building for Africa means building for the network, not the ideal connection.',
    content: 'In Lagos, Nairobi, or Accra, a user might have 2G speeds, an entry-level Android device, and expensive data. Every megabyte matters. Traditional auth systems that require loading OAuth libraries, redirecting to third-party login pages, and verifying emails are designed for Silicon Valley connections. Building for Africa means mobile-first, low-bandwidth, offline-capable authentication that works on any device. That\'s not a limitation — it\'s a design principle.',
    author: 'Mydappr Insights',
    category: 'Emerging Markets',
    likes: 72,
    saves: 34,
    comments: [
      { author: 'NovaGate33', content: 'As a developer in Lagos, this resonates deeply. Auth flows that assume fast internet are exclusionary.', createdAt: new Date('2026-03-02') },
      { author: 'DriftMask88', content: 'The offline queue concept is brilliant. Events sync when connection returns. No data lost.', createdAt: new Date('2026-03-03') },
    ],
  },
  {
    title: 'GDPR, NDPR, POPIA: Why compliance can\'t be an afterthought in 2026.',
    content: 'Most auth providers bolt compliance on after the fact. GDPR for Europe. NDPR for Nigeria. POPIA for South Africa. Each requires different consent flows, data retention policies, and user rights. When you\'re building for multiple markets, this complexity multiplies. The answer isn\'t more compliance plugins — it\'s building compliance into the identity layer itself. Every consent grant, every data access, every withdrawal — recorded immutably on-chain. That\'s compliance by default, not by patch.',
    author: 'Authvoid Compliance',
    category: 'Compliance',
    likes: 38,
    saves: 19,
    comments: [
      { author: 'VoidKey56', content: 'On-chain consent records are the only way to truly prove compliance during an audit.', createdAt: new Date('2026-03-01') },
      { author: 'PulseCore71', content: 'We spent months building NDPR compliance. If this was built-in from day one, we\'d have shipped faster.', createdAt: new Date('2026-03-04') },
    ],
  },
  {
    title: 'What if your app knew who you were without ever asking?',
    content: 'Imagine landing on a platform and being recognized — not by your email or login credentials, but by your device\'s unique signature. No forms. No passwords. No friction. You browse, you interact, and the app knows you\'re you. Not your name. Not your address. Just that you\'re a consistent, real visitor. That\'s loginless identity. It\'s not surveillance — it\'s consent-based recognition that respects your privacy while giving developers the insights they need.',
    author: 'Authvoid Concept',
    category: 'Privacy',
    likes: 55,
    saves: 22,
    comments: [
      { author: 'ShadowSpark19', content: 'The key distinction is consent-based. Users choose to be recognized. That\'s the ethical line.', createdAt: new Date('2026-03-02') },
      { author: 'EmberLink60', content: 'Progressive identity enrichment is smart — start anonymous, earn trust, then optionally share more.', createdAt: new Date('2026-03-03') },
      { author: 'FrostByte42', content: 'With the DID on Concordium, this becomes portable across any dApp. Huge potential.', createdAt: new Date('2026-03-05') },
    ],
  },
  {
    title: 'Why passwords are a UX crime — and what privacy-first auth looks like instead.',
    content: 'Passwords are the worst authentication mechanism ever normalized. Users reuse them. They forget them. They write them on sticky notes. Password managers help, but they\'re a band-aid on a broken system. The real question is: why do we need passwords at all? Your device has a Secure Enclave or TPM chip that can generate and store cryptographic keys — keys that never leave the hardware. Combine that with device fingerprinting and consent-based identity, and you get authentication that\'s both invisible and unbreakable.',
    author: 'Authvoid Security',
    category: 'Authentication',
    likes: 80,
    saves: 41,
    comments: [
      { author: 'CipherVoid03', content: 'TPM-backed identity is the way. Hardware security is fundamentally stronger than any password.', createdAt: new Date('2026-03-01') },
      { author: 'SwiftLayer77', content: 'We switched from password auth to WebAuthn + fingerprinting. Support tickets dropped 60%.', createdAt: new Date('2026-03-02') },
    ],
  },
]

export async function POST() {
  try {
    await dbConnect()

    const existing = await Post.countDocuments()
    if (existing > 0) {
      return NextResponse.json({ message: `Already seeded (${existing} posts exist)` })
    }

    await Post.insertMany(SEED_POSTS)

    return NextResponse.json({ message: `Seeded ${SEED_POSTS.length} posts` })
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Seed failed'
    console.error('Seed error:', message)
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
