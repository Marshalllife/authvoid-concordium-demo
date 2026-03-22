import { SessionOptions, IronSession } from 'iron-session'

export interface SessionVisitor {
  id: string
  fingerprint: string
  displayName: string
  did: string
}

export interface SessionData {
  visitor?: SessionVisitor
}

export type AppSession = IronSession<SessionData>

export const sessionOptions: SessionOptions = {
  password: process.env.SESSION_SECRET!,
  cookieName: 'authvoid-session',
  cookieOptions: {
    secure: process.env.NODE_ENV === 'production',
    maxAge: 60 * 60 * 24 * 7,
  },
}
