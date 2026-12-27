import { Hono } from 'hono'
import { audit } from '../lib/audit'
import { conflict, HttpError, unauthorized } from '../lib/errors'
import { newId } from '../lib/ids'
import { hashPassword, passwordProblem, verifyPassword } from '../lib/password'
import { callerKey, rateLimit } from '../lib/rate-limit'
import {
  clearSessionCookie,
  createSession,
  destroyAllSessions,
  destroySession,
  getSessionUser,
  SESSION_COOKIE,
  setSessionCookie,
} from '../lib/session'
import { loginSchema, parseWith, registerSchema } from '../lib/validation'
import { clientIp, readJson } from './helpers'
import { getCookie } from 'hono/cookie'

const auth = new Hono<{ Bindings: Env }>()

interface UserRow {
  id: string
  email: string
  display_name: string | null
  role: 'learner' | 'editor' | 'reviewer' | 'admin'
  status: 'active' | 'disabled'
  password_hash: string
  password_salt: string
  password_iterations: number
}

auth.get('/me', async (c) => {
  const user = await getSessionUser(c)
  if (!user) return c.json({ user: null })
  return c.json({ user })
})

auth.post('/register', async (c) => {
  // Public sign-up is an explicit owner decision. Default: closed.
  if (c.env.ALLOW_REGISTRATION !== '1') {
    throw new HttpError(
      'FORBIDDEN',
      'Public sign-up is not enabled on this deployment. The owner can enable it with ALLOW_REGISTRATION=1.',
    )
  }

  const limit = await rateLimit(c.env.DB, await callerKey('register', clientIp(c)), 5, 15 * 60)
  if (!limit.allowed) throw new HttpError('RATE_LIMITED', 'Too many attempts. Please try again later.')

  const data = parseWith(registerSchema, await readJson(c))
  const problem = passwordProblem(data.password)
  if (problem) throw new HttpError('VALIDATION_ERROR', problem)

  const existing = await c.env.DB.prepare('SELECT id FROM users WHERE email = ?').bind(data.email).first<{ id: string }>()
  if (existing) throw conflict('An account with this email already exists.')

  const hash = await hashPassword(data.password)
  const id = newId()

  // Optional single-founder bootstrap: the very first account may become admin
  // when the operator explicitly sets BOOTSTRAP_FIRST_USER_ADMIN=1.
  let role: UserRow['role'] = 'learner'
  if (c.env.BOOTSTRAP_FIRST_USER_ADMIN === '1') {
    const count = await c.env.DB.prepare('SELECT COUNT(*) AS n FROM users').first<{ n: number }>()
    if ((count?.n ?? 0) === 0) role = 'admin'
  }

  await c.env.DB.prepare(
    `INSERT INTO users (id, email, display_name, role, password_hash, password_salt, password_iterations)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(id, data.email, data.displayName || null, role, hash.password_hash, hash.password_salt, hash.password_iterations)
    .run()

  const session = await createSession(c.env.DB, id)
  setSessionCookie(c, session.token)
  await audit(c.env.DB, { actorUserId: id, action: 'auth.register', entityType: 'user', entityId: id, metadata: { role } })

  return c.json({ user: { id, email: data.email, display_name: data.displayName || null, role, status: 'active' } }, 201)
})

auth.post('/login', async (c) => {
  const limit = await rateLimit(c.env.DB, await callerKey('login', clientIp(c)), 10, 15 * 60)
  if (!limit.allowed) throw new HttpError('RATE_LIMITED', 'Too many attempts. Please try again later.')

  const data = parseWith(loginSchema, await readJson(c))
  const row = await c.env.DB.prepare(
    `SELECT id, email, display_name, role, status, password_hash, password_salt, password_iterations
     FROM users WHERE email = ?`,
  )
    .bind(data.email)
    .first<UserRow>()

  // Same generic message whether the email exists or not (no account enumeration).
  const denied = unauthorized('Email or password is incorrect.')
  if (!row) throw denied
  if (row.status !== 'active') throw forbiddenMessage()

  const ok = await verifyPassword(data.password, row)
  if (!ok) throw denied

  const session = await createSession(c.env.DB, row.id)
  setSessionCookie(c, session.token)
  await audit(c.env.DB, { actorUserId: row.id, action: 'auth.login', entityType: 'user', entityId: row.id })

  return c.json({
    user: { id: row.id, email: row.email, display_name: row.display_name, role: row.role, status: row.status },
  })
})

function forbiddenMessage() {
  return new HttpError('FORBIDDEN', 'This account is disabled.')
}

auth.post('/logout', async (c) => {
  const token = getCookie(c, SESSION_COOKIE)
  if (token) await destroySession(c.env.DB, token)
  clearSessionCookie(c)
  return c.json({ ok: true })
})

/** Change password: requires the current password; invalidates other sessions. */
auth.post('/change-password', async (c) => {
  const user = await getSessionUser(c)
  if (!user) throw unauthorized()

  const limit = await rateLimit(c.env.DB, await callerKey('pwchange', clientIp(c), user.id), 5, 15 * 60)
  if (!limit.allowed) throw new HttpError('RATE_LIMITED', 'Too many attempts. Please try again later.')

  const body = (await readJson(c)) as { currentPassword?: string; newPassword?: string }
  if (typeof body?.currentPassword !== 'string' || typeof body?.newPassword !== 'string') {
    throw new HttpError('VALIDATION_ERROR', 'Current and new password are required.')
  }
  const problem = passwordProblem(body.newPassword)
  if (problem) throw new HttpError('VALIDATION_ERROR', problem)

  const row = await c.env.DB.prepare(
    'SELECT password_hash, password_salt, password_iterations FROM users WHERE id = ?',
  )
    .bind(user.id)
    .first<Pick<UserRow, 'password_hash' | 'password_salt' | 'password_iterations'>>()
  if (!row) throw unauthorized()

  const ok = await verifyPassword(body.currentPassword, row)
  if (!ok) throw new HttpError('VALIDATION_ERROR', 'Current password is incorrect.')

  const hash = await hashPassword(body.newPassword)
  await c.env.DB.prepare(
    'UPDATE users SET password_hash = ?, password_salt = ?, password_iterations = ?, updated_at = datetime(\'now\') WHERE id = ?',
  )
    .bind(hash.password_hash, hash.password_salt, hash.password_iterations, user.id)
    .run()

  // Sign out everywhere, then issue a fresh session for this device.
  await destroyAllSessions(c.env.DB, user.id)
  const session = await createSession(c.env.DB, user.id)
  setSessionCookie(c, session.token)
  await audit(c.env.DB, { actorUserId: user.id, action: 'auth.change_password', entityType: 'user', entityId: user.id })

  return c.json({ ok: true })
})

export default auth
