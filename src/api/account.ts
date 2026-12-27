import { Hono } from 'hono'
import { audit } from '../lib/audit'
import { HttpError, unauthorized } from '../lib/errors'
import { clearSessionCookie } from '../lib/session'
import { callerKey, rateLimit } from '../lib/rate-limit'
import { clientIp, readJson, requireUser } from './helpers'

/**
 * Data export and account deletion (owner-only).
 * Export returns only the signed-in user's own records in a portable JSON file.
 * Deletion requires typing the word DELETE in the confirmation field
 * (destructive re-confirmation, server-side checked).
 */
const account = new Hono<{ Bindings: Env }>()

account.get('/export', async (c) => {
  const user = await requireUser(c)

  const [learningPlans, planItems, journeyPlans, checklistItems, journalEntries] = await Promise.all([
    c.env.DB.prepare('SELECT * FROM learning_plans WHERE user_id = ?').bind(user.id).all(),
    c.env.DB.prepare('SELECT * FROM plan_items WHERE user_id = ?').bind(user.id).all(),
    c.env.DB.prepare('SELECT * FROM journey_plans WHERE user_id = ?').bind(user.id).all(),
    c.env.DB.prepare('SELECT * FROM checklist_items WHERE user_id = ?').bind(user.id).all(),
    c.env.DB.prepare('SELECT * FROM journal_entries WHERE user_id = ?').bind(user.id).all(),
  ])

  const payload = {
    exportedAt: new Date().toISOString(),
    format: 'nuraven-export-v1',
    account: { id: user.id, email: user.email, displayName: user.display_name, role: user.role },
    learningPlans: learningPlans.results ?? [],
    planItems: planItems.results ?? [],
    journeyPlans: journeyPlans.results ?? [],
    checklistItems: checklistItems.results ?? [],
    journalEntries: journalEntries.results ?? [],
  }

  await audit(c.env.DB, { actorUserId: user.id, action: 'account.export', entityType: 'user', entityId: user.id })

  c.header('Content-Disposition', `attachment; filename="nuraven-export-${new Date().toISOString().slice(0, 10)}.json"`)
  return c.json(payload)
})

account.delete('/', async (c) => {
  const user = await requireUser(c)
  const limit = await rateLimit(c.env.DB, await callerKey('delete', clientIp(c), user.id), 5, 15 * 60)
  if (!limit.allowed) throw new HttpError('RATE_LIMITED', 'Too many attempts. Please try again later.')

  const body = (await readJson(c)) as { confirm?: string }
  if (body?.confirm !== 'DELETE') {
    throw new HttpError('VALIDATION_ERROR', 'Type DELETE to confirm account deletion.')
  }

  // Cascades remove sessions, plans, items, checklists and journal (FK ON DELETE CASCADE).
  await c.env.DB.prepare('DELETE FROM journal_entries WHERE user_id = ?').bind(user.id).run()
  await c.env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(user.id).run()
  await c.env.DB.prepare('DELETE FROM users WHERE id = ?').bind(user.id).run()

  await audit(c.env.DB, { actorUserId: null, action: 'account.delete', entityType: 'user', entityId: user.id })

  clearSessionCookie(c)
  return c.json({ ok: true })
})

account.get('/me', async (c) => {
  const user = await requireUser(c)
  return c.json({ user })
})

export default account
