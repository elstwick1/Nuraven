/**
 * Small fixed-window rate limiter backed by D1.
 * Used for auth endpoints and public write endpoints (feedback).
 *
 * The table is keyed by an opaque caller key (never an email address in clear —
 * callers hash first when needed). Failures are non-fatal: if the limiter is
 * unavailable we let the request through, because D1 errors should not lock users out.
 */
export async function rateLimit(
  db: D1Database,
  key: string,
  limit: number,
  windowSeconds: number,
): Promise<{ allowed: boolean; retryAfterSeconds: number }> {
  const now = Date.now()
  const resetAt = new Date(now + windowSeconds * 1000).toISOString()
  try {
    const row = await db.prepare('SELECT count, reset_at FROM rate_limits WHERE key = ?').bind(key).first<{
      count: number
      reset_at: string
    }>()

    if (!row || row.reset_at <= new Date(now).toISOString()) {
      await db
        .prepare(
          `INSERT INTO rate_limits (key, count, reset_at) VALUES (?, 1, ?)
           ON CONFLICT(key) DO UPDATE SET count = 1, reset_at = excluded.reset_at`,
        )
        .bind(key, resetAt)
        .run()
      return { allowed: true, retryAfterSeconds: 0 }
    }

    if (row.count >= limit) {
      const retry = Math.max(1, Math.ceil((new Date(row.reset_at).getTime() - now) / 1000))
      return { allowed: false, retryAfterSeconds: retry }
    }

    await db.prepare('UPDATE rate_limits SET count = count + 1 WHERE key = ?').bind(key).run()
    return { allowed: true, retryAfterSeconds: 0 }
  } catch {
    return { allowed: true, retryAfterSeconds: 0 }
  }
}

export async function callerKey(prefix: string, ip: string | undefined | null, extra?: string): Promise<string> {
  const raw = `${prefix}|${ip ?? 'unknown'}|${extra ?? ''}`
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw))
  const hex = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
  return `${prefix}:${hex.slice(0, 32)}`
}
