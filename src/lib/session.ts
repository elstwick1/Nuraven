import type { Context } from 'hono'
import { deleteCookie, getCookie, setCookie } from 'hono/cookie'
import { randomToken, sha256Hex } from './ids'

export const SESSION_COOKIE = 'nuraven_session'
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 14 // 14 days

/**
 * Sessions are opaque random tokens. Only the SHA-256 of the token is stored in D1,
 * so a database read does not reveal usable session tokens.
 */
export async function createSession(db: D1Database, userId: string): Promise<{ token: string; expiresAt: string }> {
  const token = randomToken(32)
  const id = await sha256Hex(token)
  const expiresAt = new Date(Date.now() + SESSION_TTL_SECONDS * 1000).toISOString()
  await db.prepare('INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, ?)').bind(id, userId, expiresAt).run()
  return { token, expiresAt }
}

export async function destroySession(db: D1Database, token: string): Promise<void> {
  const id = await sha256Hex(token)
  await db.prepare('DELETE FROM sessions WHERE id = ?').bind(id).run()
}

export async function destroyAllSessions(db: D1Database, userId: string): Promise<void> {
  await db.prepare('DELETE FROM sessions WHERE user_id = ?').bind(userId).run()
}

export interface SessionUser {
  id: string
  email: string
  display_name: string | null
  role: 'learner' | 'editor' | 'reviewer' | 'admin'
  status: 'active' | 'disabled'
}

interface SessionRow {
  id: string
  user_id: string
  expires_at: string
  email: string
  display_name: string | null
  role: SessionUser['role']
  status: SessionUser['status']
}

/** Resolve the signed-in user from the session cookie. Returns null when absent/invalid. */
export async function getSessionUser(c: Context<{ Bindings: Env }>): Promise<SessionUser | null> {
  const token = getCookie(c, SESSION_COOKIE)
  if (!token) return null
  const id = await sha256Hex(token)
  const row = await c.env.DB.prepare(
    `SELECT s.id, s.user_id, s.expires_at, u.email, u.display_name, u.role, u.status
     FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.id = ?`,
  )
    .bind(id)
    .first<SessionRow>()
  if (!row) return null
  if (row.expires_at <= new Date().toISOString()) {
    await c.env.DB.prepare('DELETE FROM sessions WHERE id = ?').bind(id).run()
    return null
  }
  if (row.status !== 'active') return null
  return {
    id: row.user_id,
    email: row.email,
    display_name: row.display_name,
    role: row.role,
    status: row.status,
  }
}

export function setSessionCookie(c: Context<{ Bindings: Env }>, token: string): void {
  setCookie(c, SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'Lax',
    secure: c.req.url.startsWith('https://'),
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
  })
}

export function clearSessionCookie(c: Context<{ Bindings: Env }>): void {
  deleteCookie(c, SESSION_COOKIE, { path: '/' })
}
