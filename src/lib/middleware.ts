import type { MiddlewareHandler } from 'hono'
import { HttpError, errorBody } from './errors'
import { randomId } from './ids'

/**
 * Baseline security headers. CSP allows the app's own bundle plus inline styles
 * that Hono JSX does not emit; scripts are same-origin only (no CDN scripts) so
 * the policy stays tight.
 */
export const securityHeaders: MiddlewareHandler<{ Bindings: Env }> = async (c, next) => {
  await next()
  const h = c.res.headers
  h.set('X-Content-Type-Options', 'nosniff')
  h.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  h.set('X-Frame-Options', 'DENY')
  h.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), interest-cohort=()')
  h.set(
    'Content-Security-Policy',
    [
      "default-src 'self'",
      "script-src 'self'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data:",
      "font-src 'self'",
      "connect-src 'self'",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'none'",
    ].join('; '),
  )
  // Private user data must never be cached by shared caches.
  if (c.req.path.startsWith('/api/')) {
    h.set('Cache-Control', 'no-store')
  }
}

/**
 * CSRF defence for cookie-authenticated writes: require a same-origin Origin
 * (or Sec-Fetch-Site: same-origin) on any state-changing request. Browsers always
 * send Origin for cross-site POST/PATCH/DELETE, so a missing/mismatched origin
 * is rejected.
 */
export const sameOriginWrites: MiddlewareHandler<{ Bindings: Env }> = async (c, next) => {
  const method = c.req.method.toUpperCase()
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return next()

  const origin = c.req.header('Origin')
  const reqUrl = new URL(c.req.url)
  if (origin) {
    let originHost: string
    try {
      originHost = new URL(origin).host
    } catch {
      return c.json(errorBody('FORBIDDEN', 'Request origin is not allowed.'), 403)
    }
    if (originHost !== reqUrl.host) {
      return c.json(errorBody('FORBIDDEN', 'Request origin is not allowed.'), 403)
    }
  } else {
    const site = c.req.header('Sec-Fetch-Site')
    if (site && site !== 'same-origin' && site !== 'none') {
      return c.json(errorBody('FORBIDDEN', 'Request origin is not allowed.'), 403)
    }
  }
  return next()
}

/** Uniform error responses for JSON API routes. */
export const apiErrorHandler = (err: unknown, requestId: string) => {
  if (err instanceof HttpError) {
    return { status: err.status, body: errorBody(err.code, err.message, requestId) }
  }
  return {
    status: 500 as const,
    body: errorBody('INTERNAL', 'Something went wrong. Please try again.', requestId),
  }
}

export { randomId }
