import { Hono } from 'hono'
import { HttpError } from '../lib/errors'
import { newId } from '../lib/ids'
import { callerKey, rateLimit } from '../lib/rate-limit'
import { getSessionUser } from '../lib/session'
import { feedbackSchema, parseWith } from '../lib/validation'
import { clientIp, readJson } from './helpers'

/**
 * Feedback / correction requests. Publicly submittable (no account required)
 * but rate-limited. Accepts no sensitive data by design.
 */
const feedback = new Hono<{ Bindings: Env }>()

feedback.post('/', async (c) => {
  const limit = await rateLimit(c.env.DB, await callerKey('feedback', clientIp(c)), 10, 60 * 60)
  if (!limit.allowed) throw new HttpError('RATE_LIMITED', 'Too many submissions. Please try again later.')

  const data = parseWith(feedbackSchema, await readJson(c))
  const user = await getSessionUser(c)

  if (data.contentItemId) {
    const item = await c.env.DB.prepare('SELECT id FROM content_items WHERE id = ?').bind(data.contentItemId).first()
    if (!item) throw new HttpError('VALIDATION_ERROR', 'That resource does not exist.')
  }

  const id = newId()
  await c.env.DB.prepare(
    'INSERT INTO feedback_reports (id, user_id, content_item_id, category, message) VALUES (?, ?, ?, ?, ?)',
  )
    .bind(id, user?.id ?? null, data.contentItemId ?? null, data.category, data.message)
    .run()

  return c.json({ ok: true, id }, 201)
})

export default feedback
