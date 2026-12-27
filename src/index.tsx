import { Hono } from 'hono'
import admin from './api/admin'
import account from './api/account'
import auth from './api/auth'
import content from './api/content'
import feedback from './api/feedback'
import journal from './api/journal'
import workspace from './api/workspace'
import { errorBody, HttpError } from './lib/errors'
import { apiErrorHandler, sameOriginWrites, securityHeaders } from './lib/middleware'
import { randomId } from './lib/ids'
import { shellHtml } from './pages/shell'

const app = new Hono<{ Bindings: Env }>()

app.use('*', async (c, next) => {
  c.header('X-Request-Id', randomId('req'))
  await next()
})

app.use('*', securityHeaders)

// Health endpoint (no personal data) for smoke tests and monitoring.
app.get('/api/health', (c) =>
  c.json({
    ok: true,
    service: 'nuraven',
    time: new Date().toISOString(),
    environment: c.env.ENVIRONMENT_NAME ?? 'local',
  }),
)

// CSRF protection for all state-changing API requests.
app.use('/api/*', sameOriginWrites)

app.route('/api/auth', auth)
app.route('/api/content', content)
app.route('/api', workspace)
app.route('/api/journal', journal)
app.route('/api/account', account)
app.route('/api/feedback', feedback)
app.route('/api/admin', admin)

app.all('/api/*', (c) => c.json(errorBody('NOT_FOUND', 'Endpoint not found.'), 404))

// Hono error boundary for the API: uniform JSON, no stack traces.
app.onError((err, c) => {
  const requestId = c.res.headers.get('X-Request-Id') ?? randomId('req')
  if (c.req.path.startsWith('/api/')) {
    const mapped = apiErrorHandler(err, requestId)
    if (!(err instanceof HttpError)) console.error(`[${requestId}] unhandled error`, err?.message ?? 'unknown')
    return c.json(mapped.body, mapped.status)
  }
  if (err instanceof HttpError) return c.text(err.message, err.status)
  console.error(`[${requestId}] unhandled page error`, err?.message ?? 'unknown')
  return c.text('Something went wrong. Please try again.', 500)
})

// SPA shell for all remaining GET routes (client-side router renders the view).
app.get('*', (c) => {
  const requestId = c.res.headers.get('X-Request-Id') ?? ''
  return c.html(shellHtml({ requestId }))
})

app.notFound((c) => c.text('Not found.', 404))

export default app
