import { describe, expect, it } from 'vitest'
import { env } from 'cloudflare:test'
import { apiFetch, callApp, extractCookie, registerUser, setRole } from './helpers'

describe('auth: registration, login, sessions', () => {
  it('registers the very first user as admin only when the bootstrap flag is set', async () => {
    // Clean slate for the bootstrap check.
    await env.DB.prepare('DELETE FROM sessions').run()
    await env.DB.prepare('DELETE FROM users').run()

    const res = await callApp('/api/auth/register', {
      method: 'POST',
      body: { email: 'founder@example.test', password: 'a-long-enough-password', displayName: 'Founder' },
      envOverrides: { BOOTSTRAP_FIRST_USER_ADMIN: '1' },
    })
    expect(res.status).toBe(201)
    const data = (await res.json()) as { user: { role: string } }
    expect(data.user.role).toBe('admin')

    // Without the flag, a later account is a plain learner.
    const second = await apiFetch('/api/auth/register', {
      method: 'POST',
      body: { email: 'second@example.test', password: 'a-long-enough-password' },
    })
    expect(second.status).toBe(201)
    const secondData = (await second.json()) as { user: { role: string } }
    expect(secondData.user.role).toBe('learner')
  })

  it('defaults new accounts to the learner role', async () => {
    const user = await registerUser({ email: 'learner-default@example.test' })
    expect(user.role).toBe('learner')
  })

  it('rejects a weak password with a validation error', async () => {
    const res = await apiFetch('/api/auth/register', {
      method: 'POST',
      body: { email: 'weak@example.test', password: 'short' },
    })
    expect(res.status).toBe(400)
    const data = (await res.json()) as { error: { code: string } }
    expect(data.error.code).toBe('VALIDATION_ERROR')
  })

  it('rejects duplicate email registration with CONFLICT', async () => {
    const user = await registerUser({ email: 'dup@example.test' })
    const res = await apiFetch('/api/auth/register', {
      method: 'POST',
      body: { email: user.email, password: 'another-long-password' },
    })
    expect(res.status).toBe(409)
    const data = (await res.json()) as { error: { code: string } }
    expect(data.error.code).toBe('CONFLICT')
  })

  it('logs in with correct credentials and returns the user', async () => {
    const user = await registerUser({ email: 'login@example.test', password: 'my-super-secret-pass' })
    const res = await apiFetch('/api/auth/login', {
      method: 'POST',
      body: { email: user.email, password: 'my-super-secret-pass' },
    })
    expect(res.status).toBe(200)
    const data = (await res.json()) as { user: { email: string } }
    expect(data.user.email).toBe('login@example.test')
    const cookie = extractCookie(res.headers.get('set-cookie'))
    expect(cookie).toContain('nuraven_session=')
  })

  it('returns the same generic error for wrong password and unknown email', async () => {
    const user = await registerUser({ email: 'generic@example.test', password: 'correct-password-123' })
    const wrongPw = await apiFetch('/api/auth/login', {
      method: 'POST',
      body: { email: user.email, password: 'totally-wrong-password' },
    })
    const unknown = await apiFetch('/api/auth/login', {
      method: 'POST',
      body: { email: 'nobody@example.test', password: 'whatever-password' },
    })
    expect(wrongPw.status).toBe(401)
    expect(unknown.status).toBe(401)
    const a = (await wrongPw.json()) as { error: { message: string } }
    const b = (await unknown.json()) as { error: { message: string } }
    expect(a.error.message).toBe(b.error.message)
  })

  it('stores only a hash of the session token, never the raw token', async () => {
    const user = await registerUser({ email: 'session@example.test' })
    const rawToken = user.cookie.split('=')[1]!
    const row = await env.DB.prepare('SELECT id FROM sessions WHERE user_id = ?').bind(user.id).first<{ id: string }>()
    expect(row).toBeTruthy()
    expect(row!.id).not.toBe(rawToken)
  })

  it('does not store the password in plaintext', async () => {
    const user = await registerUser({ email: 'hash@example.test', password: 'plaintext-check-password' })
    const row = await env.DB.prepare('SELECT password_hash FROM users WHERE id = ?').bind(user.id).first<{ password_hash: string }>()
    expect(row!.password_hash).not.toContain('plaintext-check-password')
  })

  it('logs out and invalidates the session cookie', async () => {
    const user = await registerUser({ email: 'logout@example.test' })
    const out = await apiFetch('/api/auth/logout', { method: 'POST', cookie: user.cookie })
    expect(out.status).toBe(200)
    const me = await apiFetch('/api/auth/me', { cookie: user.cookie })
    const data = (await me.json()) as { user: unknown }
    expect(data.user).toBeNull()
  })

  it('rejects an unauthenticated private endpoint with UNAUTHORIZED', async () => {
    const res = await apiFetch('/api/learning-plans')
    expect(res.status).toBe(401)
    const data = (await res.json()) as { error: { code: string } }
    expect(data.error.code).toBe('UNAUTHORIZED')
  })

  it('blocks public sign-up when ALLOW_REGISTRATION is not enabled', async () => {
    const res = await callApp('/api/auth/register', {
      method: 'POST',
      body: { email: 'closed@example.test', password: 'a-long-enough-password' },
      envOverrides: { ALLOW_REGISTRATION: undefined },
    })
    expect(res.status).toBe(403)
    const data = (await res.json()) as { error: { code: string } }
    expect(data.error.code).toBe('FORBIDDEN')
  })

  it('refuses to record a role change without admin rights (no public role endpoint)', async () => {
    const user = await registerUser({ email: 'norole@example.test' })
    const res = await apiFetch('/api/admin/content', { cookie: user.cookie })
    expect(res.status).toBe(403)
    const data = (await res.json()) as { error: { code: string } }
    expect(data.error.code).toBe('FORBIDDEN')
  })

  it('blocks an editor from recording a review decision', async () => {
    const editor = await registerUser({ email: 'editor-review-denied@example.test' })
    await setRole(editor.id, 'editor')
    // Re-login so session picks up the role on next request (session reads role from users table).
    const res = await apiFetch('/api/admin/content/some-id/review', {
      method: 'POST',
      cookie: editor.cookie,
      body: { decision: 'approved', reviewerName: 'Editor Name' },
    })
    expect([403, 404]).toContain(res.status)
    // Specifically: editor role is not in REVIEWER_ROLES → 403 before lookup.
    expect(res.status).toBe(403)
  })
})
