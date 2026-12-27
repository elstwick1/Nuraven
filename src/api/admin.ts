import { Hono } from 'hono'
import { audit } from '../lib/audit'
import { conflict, HttpError, notFound } from '../lib/errors'
import { newId } from '../lib/ids'
import {
  createContentSchema,
  parseWith,
  reviewDecisionSchema,
  updateContentSchema,
} from '../lib/validation'
import { EDITOR_ROLES, REVIEWER_ROLES } from '../types'
import { readJson, requireRole } from './helpers'

/**
 * Admin / editorial content lifecycle.
 *
 * Lifecycle: draft → needs_review → approved → published → archived
 *            (rejected / changes_requested return the item to the editor)
 *
 * Hard gates enforced here (server-side):
 *  - Editing requires role editor|admin.
 *  - Recording a review decision requires role reviewer|admin AND a reviewer name.
 *  - Publishing requires: review_status = 'approved', reviewer_name present,
 *    reviewed_at present, and (for religious_sensitive items) at least one
 *    documented source reference. Draft / unreviewed items cannot be published.
 *  - Published items revert to 'needs_review' when their body is edited,
 *    so an approved text cannot be silently changed after review.
 */
const admin = new Hono<{ Bindings: Env }>()

interface ContentRow {
  id: string
  slug: string
  title: string
  summary: string
  body: string
  topic: string
  audience: string
  sensitivity: 'general' | 'religious_sensitive'
  source_refs_json: string
  review_status: 'draft' | 'needs_review' | 'approved' | 'rejected' | 'archived'
  reviewer_name: string | null
  reviewed_at: string | null
  version: number
  published_at: string | null
  correction_contact: string | null
  author_name: string | null
  created_at: string
  updated_at: string
}

/* ------------------------------ Content: list & read ------------------------------ */

admin.get('/content', async (c) => {
  await requireRole(c, EDITOR_ROLES)
  const status = c.req.query('status')
  const rows = status
    ? await c.env.DB.prepare('SELECT * FROM content_items WHERE review_status = ? ORDER BY updated_at DESC')
        .bind(status)
        .all<ContentRow>()
    : await c.env.DB.prepare('SELECT * FROM content_items ORDER BY updated_at DESC').all<ContentRow>()
  return c.json({ items: rows.results ?? [] })
})

admin.get('/content/:id', async (c) => {
  await requireRole(c, EDITOR_ROLES)
  const row = await c.env.DB.prepare('SELECT * FROM content_items WHERE id = ?').bind(c.req.param('id')).first<ContentRow>()
  if (!row) throw notFound('Content item not found.')
  const reviews = await c.env.DB.prepare(
    'SELECT * FROM content_reviews WHERE content_item_id = ? ORDER BY created_at DESC',
  )
    .bind(row.id)
    .all()
  return c.json({ item: row, reviews: reviews.results ?? [] })
})

/* ------------------------------ Content: create / edit ------------------------------ */

admin.post('/content', async (c) => {
  const user = await requireRole(c, EDITOR_ROLES)
  const data = parseWith(createContentSchema, await readJson(c))

  const existing = await c.env.DB.prepare('SELECT id FROM content_items WHERE slug = ?').bind(data.slug).first()
  if (existing) throw conflict('A content item with this slug already exists.')

  const id = newId()
  await c.env.DB.prepare(
    `INSERT INTO content_items
      (id, slug, title, summary, body, topic, audience, sensitivity, source_refs_json,
       review_status, version, correction_contact, author_name)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', 1, ?, ?)`,
  )
    .bind(
      id,
      data.slug,
      data.title,
      data.summary ?? '',
      data.body,
      data.topic,
      data.audience,
      data.sensitivity,
      JSON.stringify(data.sourceRefs ?? []),
      data.correctionContact ?? null,
      user.display_name ?? user.email,
    )
    .run()

  await audit(c.env.DB, { actorUserId: user.id, action: 'content.create', entityType: 'content_item', entityId: id })
  const item = await c.env.DB.prepare('SELECT * FROM content_items WHERE id = ?').bind(id).first()
  return c.json({ item }, 201)
})

admin.patch('/content/:id', async (c) => {
  const user = await requireRole(c, EDITOR_ROLES)
  const id = c.req.param('id')
  const data = parseWith(updateContentSchema, await readJson(c))
  const existing = await c.env.DB.prepare('SELECT * FROM content_items WHERE id = ?').bind(id).first<ContentRow>()
  if (!existing) throw notFound('Content item not found.')

  const sets: string[] = []
  const params: unknown[] = []

  const textChanged =
    (data.title !== undefined && data.title !== existing.title) ||
    (data.summary !== undefined && data.summary !== existing.summary) ||
    (data.body !== undefined && data.body !== existing.body) ||
    (data.sensitivity !== undefined && data.sensitivity !== existing.sensitivity) ||
    (data.sourceRefs !== undefined && JSON.stringify(data.sourceRefs) !== existing.source_refs_json)

  if (data.title !== undefined) {
    sets.push('title = ?')
    params.push(data.title)
  }
  if (data.summary !== undefined) {
    sets.push('summary = ?')
    params.push(data.summary)
  }
  if (data.body !== undefined) {
    sets.push('body = ?')
    params.push(data.body)
  }
  if (data.topic !== undefined) {
    sets.push('topic = ?')
    params.push(data.topic)
  }
  if (data.audience !== undefined) {
    sets.push('audience = ?')
    params.push(data.audience)
  }
  if (data.sensitivity !== undefined) {
    sets.push('sensitivity = ?')
    params.push(data.sensitivity)
  }
  if (data.sourceRefs !== undefined) {
    sets.push('source_refs_json = ?')
    params.push(JSON.stringify(data.sourceRefs))
  }
  if (data.correctionContact !== undefined) {
    sets.push('correction_contact = ?')
    params.push(data.correctionContact)
  }

  // Editing the reviewed text invalidates an approval: return to review and
  // unpublish, keeping the reviewer record for history but requiring re-review.
  if (textChanged && existing.review_status === 'approved') {
    sets.push("review_status = 'needs_review'")
    sets.push('published_at = NULL')
  }
  if (textChanged && existing.review_status === 'archived') {
    throw new HttpError('CONFLICT', 'Archived content cannot be edited. Restore it to draft first.')
  }

  sets.push("updated_at = datetime('now')")
  await c.env.DB.prepare(`UPDATE content_items SET ${sets.join(', ')} WHERE id = ?`)
    .bind(...params, id)
    .run()

  await audit(c.env.DB, { actorUserId: user.id, action: 'content.update', entityType: 'content_item', entityId: id })
  const item = await c.env.DB.prepare('SELECT * FROM content_items WHERE id = ?').bind(id).first()
  return c.json({ item })
})

/* ------------------------------ Workflow transitions ------------------------------ */

admin.post('/content/:id/submit-review', async (c) => {
  const user = await requireRole(c, EDITOR_ROLES)
  const id = c.req.param('id')
  const existing = await c.env.DB.prepare('SELECT review_status FROM content_items WHERE id = ?')
    .bind(id)
    .first<Pick<ContentRow, 'review_status'>>()
  if (!existing) throw notFound('Content item not found.')
  if (!['draft', 'rejected', 'needs_review'].includes(existing.review_status)) {
    throw conflict(`Cannot submit for review from state "${existing.review_status}".`)
  }
  await c.env.DB.prepare(
    "UPDATE content_items SET review_status = 'needs_review', updated_at = datetime('now') WHERE id = ?",
  )
    .bind(id)
    .run()
  await audit(c.env.DB, { actorUserId: user.id, action: 'content.submit_review', entityType: 'content_item', entityId: id })
  return c.json({ ok: true })
})

admin.post('/content/:id/review', async (c) => {
  const user = await requireRole(c, REVIEWER_ROLES)
  const id = c.req.param('id')
  const data = parseWith(reviewDecisionSchema, await readJson(c))
  const existing = await c.env.DB.prepare('SELECT * FROM content_items WHERE id = ?').bind(id).first<ContentRow>()
  if (!existing) throw notFound('Content item not found.')
  if (existing.review_status === 'archived') throw conflict('Archived content cannot be reviewed.')

  const reviewId = newId()
  await c.env.DB.prepare(
    `INSERT INTO content_reviews (id, content_item_id, reviewer_user_id, reviewer_name, decision, source_check, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(reviewId, id, user.id, data.reviewerName, data.decision, data.sourceCheck ?? '', data.notes ?? '')
    .run()

  if (data.decision === 'approved') {
    await c.env.DB.prepare(
      `UPDATE content_items
       SET review_status = 'approved', reviewer_name = ?, reviewed_at = datetime('now'), updated_at = datetime('now')
       WHERE id = ?`,
    )
      .bind(data.reviewerName, id)
      .run()
  } else {
    await c.env.DB.prepare(
      `UPDATE content_items
       SET review_status = ?, published_at = NULL, updated_at = datetime('now')
       WHERE id = ?`,
    )
      .bind(data.decision === 'rejected' ? 'rejected' : 'needs_review', id)
      .run()
  }

  await audit(c.env.DB, {
    actorUserId: user.id,
    action: `content.review.${data.decision}`,
    entityType: 'content_item',
    entityId: id,
    metadata: { reviewId },
  })
  const item = await c.env.DB.prepare('SELECT * FROM content_items WHERE id = ?').bind(id).first()
  return c.json({ item, reviewId })
})

admin.post('/content/:id/publish', async (c) => {
  const user = await requireRole(c, REVIEWER_ROLES)
  const id = c.req.param('id')
  const existing = await c.env.DB.prepare('SELECT * FROM content_items WHERE id = ?').bind(id).first<ContentRow>()
  if (!existing) throw notFound('Content item not found.')

  // Publish gate — cannot be bypassed by any role.
  if (existing.review_status !== 'approved') {
    throw conflict('Only content with an approved review can be published.')
  }
  if (!existing.reviewer_name || !existing.reviewed_at) {
    throw conflict('A recorded reviewer name and review date are required before publishing.')
  }
  let refs: unknown[] = []
  try {
    const parsed = JSON.parse(existing.source_refs_json)
    refs = Array.isArray(parsed) ? parsed : []
  } catch {
    refs = []
  }
  if (existing.sensitivity === 'religious_sensitive' && refs.length === 0) {
    throw conflict('Religious/sensitive content needs at least one documented source before publishing.')
  }

  const result = await c.env.DB.prepare(
    `UPDATE content_items
     SET review_status = 'approved', published_at = COALESCE(published_at, datetime('now')),
         version = CASE WHEN published_at IS NULL THEN version ELSE version + 1 END,
         updated_at = datetime('now')
     WHERE id = ? AND review_status = 'approved' AND reviewer_name IS NOT NULL AND reviewer_name <> ''`,
  )
    .bind(id)
    .run()
  if ((result.meta?.changes ?? 0) === 0) throw conflict('Publishing was refused by the review gate.')

  await audit(c.env.DB, { actorUserId: user.id, action: 'content.publish', entityType: 'content_item', entityId: id })
  const item = await c.env.DB.prepare('SELECT * FROM content_items WHERE id = ?').bind(id).first()
  return c.json({ item })
})

admin.post('/content/:id/unpublish', async (c) => {
  const user = await requireRole(c, REVIEWER_ROLES)
  const id = c.req.param('id')
  const existing = await c.env.DB.prepare('SELECT id FROM content_items WHERE id = ?').bind(id).first()
  if (!existing) throw notFound('Content item not found.')
  await c.env.DB.prepare(
    "UPDATE content_items SET published_at = NULL, updated_at = datetime('now') WHERE id = ?",
  )
    .bind(id)
    .run()
  await audit(c.env.DB, { actorUserId: user.id, action: 'content.unpublish', entityType: 'content_item', entityId: id })
  return c.json({ ok: true })
})

admin.post('/content/:id/archive', async (c) => {
  const user = await requireRole(c, REVIEWER_ROLES)
  const id = c.req.param('id')
  const existing = await c.env.DB.prepare('SELECT id FROM content_items WHERE id = ?').bind(id).first()
  if (!existing) throw notFound('Content item not found.')
  await c.env.DB.prepare(
    "UPDATE content_items SET review_status = 'archived', published_at = NULL, updated_at = datetime('now') WHERE id = ?",
  )
    .bind(id)
    .run()
  await audit(c.env.DB, { actorUserId: user.id, action: 'content.archive', entityType: 'content_item', entityId: id })
  return c.json({ ok: true })
})

/* ------------------------------ Feedback inbox & audit ------------------------------ */

admin.get('/feedback', async (c) => {
  await requireRole(c, EDITOR_ROLES)
  const rows = await c.env.DB.prepare('SELECT * FROM feedback_reports ORDER BY created_at DESC LIMIT 200').all()
  return c.json({ items: rows.results ?? [] })
})

admin.post('/feedback/:id/resolve', async (c) => {
  const user = await requireRole(c, EDITOR_ROLES)
  const id = c.req.param('id')
  const existing = await c.env.DB.prepare('SELECT id FROM feedback_reports WHERE id = ?').bind(id).first()
  if (!existing) throw notFound('Feedback not found.')
  await c.env.DB.prepare(
    "UPDATE feedback_reports SET status = 'resolved', resolved_at = datetime('now') WHERE id = ?",
  )
    .bind(id)
    .run()
  await audit(c.env.DB, { actorUserId: user.id, action: 'feedback.resolve', entityType: 'feedback', entityId: id })
  return c.json({ ok: true })
})

admin.get('/audit', async (c) => {
  await requireRole(c, ['admin'])
  const rows = await c.env.DB.prepare('SELECT * FROM audit_events ORDER BY created_at DESC LIMIT 200').all()
  return c.json({ items: rows.results ?? [] })
})

export default admin
