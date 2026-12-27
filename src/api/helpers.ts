import type { Context } from 'hono'
import { forbidden, unauthorized } from '../lib/errors'
import { getSessionUser, type SessionUser } from '../lib/session'
import type { Role } from '../types'

export async function requireUser(c: Context<{ Bindings: Env }>): Promise<SessionUser> {
  const user = await getSessionUser(c)
  if (!user) throw unauthorized()
  return user
}

export async function requireRole(c: Context<{ Bindings: Env }>, roles: Role[]): Promise<SessionUser> {
  const user = await requireUser(c)
  if (!roles.includes(user.role)) throw forbidden('Your role does not allow this action.')
  return user
}

export function clientIp(c: Context<{ Bindings: Env }>): string {
  return c.req.header('CF-Connecting-IP') ?? c.req.header('X-Forwarded-For') ?? 'unknown'
}

/** Parse a JSON body defensively (large or malformed bodies → controlled errors). */
export async function readJson(c: Context<{ Bindings: Env }>): Promise<unknown> {
  const len = Number(c.req.header('Content-Length') ?? '0')
  if (len > 200_000) {
    const { HttpError } = await import('../lib/errors')
    throw new HttpError('PAYLOAD_TOO_LARGE', 'The request body is too large.')
  }
  try {
    return await c.req.json()
  } catch {
    const { HttpError } = await import('../lib/errors')
    throw new HttpError('VALIDATION_ERROR', 'The request body must be valid JSON.')
  }
}

export const nowIso = () => new Date().toISOString()
export const todayIso = () => new Date().toISOString().slice(0, 10)
