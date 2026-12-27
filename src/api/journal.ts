import { Hono } from 'hono'
import { notFound } from '../lib/errors'
import { newId } from '../lib/ids'
import { createJournalSchema, parseWith, updateJournalSchema } from '../lib/validation'
import { readJson, requireUser } from './helpers'

/**
 * Private reflection journal.
 *  * Owner-only: every query filters by user_id = signed-in user.
 *  * No admin browse endpoint exists by design.
 *  * Journal bodies are never written to audit metadata or logs.
 */
const journal = new Hono<{ Bindings: Env }>()

journal.get('/', async (c) => {
  const user = await requireUser(c)
  const rows = await c.env.DB.prepare('SELECT * FROM journal_entries WHERE user_id = ? ORDER BY created_at DESC')
    .bind(user.id)
    .all()
  return c.json({ entries: rows.results ?? [] })
})

journal.post('/', async (c) => {
  const user = await requireUser(c)
  const data = parseWith(createJournalSchema, await readJson(c))
  const id = newId()
  await c.env.DB.prepare('INSERT INTO journal_entries (id, user_id, title, body) VALUES (?, ?, ?, ?)')
    .bind(id, user.id, data.title ?? '', data.body)
    .run()
  const entry = await c.env.DB.prepare('SELECT * FROM journal_entries WHERE id = ?').bind(id).first()
  return c.json({ entry }, 201)
})

journal.patch('/:id', async (c) => {
  const user = await requireUser(c)
  const id = c.req.param('id')
  const data = parseWith(updateJournalSchema, await readJson(c))
  const existing = await c.env.DB.prepare('SELECT id FROM journal_entries WHERE id = ? AND user_id = ?')
    .bind(id, user.id)
    .first<{ id: string }>()
  if (!existing) throw notFound('Entry not found.')

  const sets: string[] = []
  const params: unknown[] = []
  if (data.title !== undefined) {
    sets.push('title = ?')
    params.push(data.title)
  }
  if (data.body !== undefined) {
    sets.push('body = ?')
    params.push(data.body)
  }
  sets.push("updated_at = datetime('now')")
  await c.env.DB.prepare(`UPDATE journal_entries SET ${sets.join(', ')} WHERE id = ? AND user_id = ?`)
    .bind(...params, id, user.id)
    .run()
  const entry = await c.env.DB.prepare('SELECT * FROM journal_entries WHERE id = ?').bind(id).first()
  return c.json({ entry })
})

journal.delete('/:id', async (c) => {
  const user = await requireUser(c)
  const id = c.req.param('id')
  const result = await c.env.DB.prepare('DELETE FROM journal_entries WHERE id = ? AND user_id = ?')
    .bind(id, user.id)
    .run()
  if ((result.meta?.changes ?? 0) === 0) throw notFound('Entry not found.')
  return c.json({ ok: true })
})

export default journal
