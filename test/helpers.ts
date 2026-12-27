import { env, SELF } from 'cloudflare:test'

export interface TestUser {
  id: string
  email: string
  cookie: string
  role: string
}

let counter = 0

/** Register a user through the real API and return the session cookie. */
export async function registerUser(overrides: { email?: string; password?: string; displayName?: string } = {}): Promise<TestUser> {
  counter++
  const email = overrides.email ?? `user${counter}-${Date.now()}@example.test`
  const password = overrides.password ?? 'correct-horse-battery'
  const res = await SELF.fetch('https://nuraven.test/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: 'https://nuraven.test' },
    body: JSON.stringify({ email, password, displayName: overrides.displayName ?? '' }),
  })
  if (!res.ok) {
    const text = await res.text()
    throw new Error(`registerUser failed: ${res.status} ${text}`)
  }
  const data = (await res.json()) as { user: { id: string; email: string; role: string } }
  const cookie = extractCookie(res.headers.get('set-cookie'))
  return { id: data.user.id, email, cookie, role: data.user.role }
}

export function extractCookie(setCookie: string | null): string {
  if (!setCookie) throw new Error('no Set-Cookie header in response')
  const first = setCookie.split(';')[0]
  if (!first) throw new Error('malformed Set-Cookie')
  return first
}

export async function apiFetch(
  path: string,
  options: { method?: string; cookie?: string; body?: unknown; headers?: Record<string, string> } = {},
): Promise<Response> {
  const { method = 'GET', cookie, body, headers = {} } = options
  const h: Record<string, string> = { Origin: 'https://nuraven.test', ...headers }
  if (cookie) h.Cookie = cookie
  if (body !== undefined) {
    h['Content-Type'] = 'application/json'
  }
  return SELF.fetch(`https://nuraven.test${path}`, {
    method,
    headers: h,
    body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
  })
}

/**
 * Invoke the Hono app directly with a custom Env (used for the binding-flag
 * tests like ALLOW_REGISTRATION / BOOTSTRAP_FIRST_USER_ADMIN, where SELF.fetch
 * always sees the configured bindings).
 */
export async function callApp(
  path: string,
  options: { method?: string; cookie?: string; body?: unknown; envOverrides?: Record<string, unknown> } = {},
): Promise<Response> {
  const { default: app } = await import('../src/index')
  const { envOverrides = {}, ...rest } = options
  const mergedEnv = { ...(env as unknown as Record<string, unknown>), ...envOverrides }
  const req = new Request(`https://nuraven.test${path}`, {
    method: rest.method ?? 'GET',
    headers: {
      Origin: 'https://nuraven.test',
      ...(rest.cookie ? { Cookie: rest.cookie } : {}),
      ...(rest.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    },
    body: rest.body === undefined ? undefined : JSON.stringify(rest.body),
  })
  return app.fetch(req, mergedEnv as unknown as Env, {} as ExecutionContext)
}

/** Set a user's role directly (there is no public API for this by design). */
export async function setRole(userId: string, role: 'learner' | 'editor' | 'reviewer' | 'admin'): Promise<void> {
  await env.DB.prepare('UPDATE users SET role = ? WHERE id = ?').bind(role, userId).run()
}

/** Seed a published content item (approved + reviewer + published_at) for tests. */
export async function seedPublishedContent(overrides: Partial<{
  id: string
  slug: string
  title: string
  sensitivity: 'general' | 'religious_sensitive'
  sourceRefsJson: string
}> = {}): Promise<string> {
  const id = overrides.id ?? `c-${Math.random().toString(36).slice(2, 10)}`
  const slug = overrides.slug ?? `content-${id}`
  await env.DB.prepare(
    `INSERT INTO content_items
      (id, slug, title, summary, body, topic, audience, sensitivity, source_refs_json,
       review_status, reviewer_name, reviewed_at, version, published_at)
     VALUES (?, ?, ?, 'summary', 'A body that is long enough for a test.', 'general', 'general', ?, ?,
       'approved', 'Test Reviewer', datetime('now'), 1, datetime('now'))`,
  )
    .bind(id, slug, overrides.title ?? 'Test content', overrides.sensitivity ?? 'general', overrides.sourceRefsJson ?? '[]')
    .run()
  return id
}
