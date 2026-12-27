import { Hono } from 'hono'
import { audit } from '../lib/audit'
import { HttpError, notFound } from '../lib/errors'
import { newId } from '../lib/ids'
import {
  createChecklistItemSchema,
  createJourneyPlanSchema,
  createLearningPlanSchema,
  createPlanItemSchema,
  parseWith,
  updateChecklistItemSchema,
  updateJourneyPlanSchema,
  updateLearningPlanSchema,
  updatePlanItemSchema,
} from '../lib/validation'
import { nowIso, readJson, requireUser } from './helpers'

/**
 * Private workspace: learning plans, journey plans, checklists.
 * Every statement scopes by user_id = signed-in user AND ownership is verified
 * before mutating a child row (plan item / checklist item).
 * Another user's record is reported as NOT_FOUND (no existence oracle).
 */
const workspace = new Hono<{ Bindings: Env }>()

/* ------------------------------ Learning plans ------------------------------ */

workspace.get('/learning-plans', async (c) => {
  const user = await requireUser(c)
  const plans = await c.env.DB.prepare(
    `SELECT * FROM learning_plans WHERE user_id = ? AND archived_at IS NULL ORDER BY updated_at DESC`,
  )
    .bind(user.id)
    .all()
  const items = await c.env.DB.prepare(
    `SELECT * FROM plan_items WHERE user_id = ? ORDER BY position, created_at`,
  )
    .bind(user.id)
    .all()
  return c.json({ plans: plans.results ?? [], items: items.results ?? [] })
})

workspace.post('/learning-plans', async (c) => {
  const user = await requireUser(c)
  const data = parseWith(createLearningPlanSchema, await readJson(c))
  const id = newId()
  await c.env.DB.prepare('INSERT INTO learning_plans (id, user_id, title, description) VALUES (?, ?, ?, ?)')
    .bind(id, user.id, data.title, data.description ?? '')
    .run()
  await audit(c.env.DB, { actorUserId: user.id, action: 'learning_plan.create', entityType: 'learning_plan', entityId: id })
  const plan = await c.env.DB.prepare('SELECT * FROM learning_plans WHERE id = ?').bind(id).first()
  return c.json({ plan }, 201)
})

workspace.patch('/learning-plans/:id', async (c) => {
  const user = await requireUser(c)
  const id = c.req.param('id')
  const data = parseWith(updateLearningPlanSchema, await readJson(c))
  const existing = await c.env.DB.prepare('SELECT id FROM learning_plans WHERE id = ? AND user_id = ?')
    .bind(id, user.id)
    .first<{ id: string }>()
  if (!existing) throw notFound('Plan not found.')

  const sets: string[] = []
  const params: unknown[] = []
  if (data.title !== undefined) {
    sets.push('title = ?')
    params.push(data.title)
  }
  if (data.description !== undefined) {
    sets.push('description = ?')
    params.push(data.description)
  }
  if (data.archived !== undefined) {
    sets.push('archived_at = ?')
    params.push(data.archived ? nowIso() : null)
  }
  sets.push("updated_at = datetime('now')")
  await c.env.DB.prepare(`UPDATE learning_plans SET ${sets.join(', ')} WHERE id = ? AND user_id = ?`)
    .bind(...params, id, user.id)
    .run()
  const plan = await c.env.DB.prepare('SELECT * FROM learning_plans WHERE id = ?').bind(id).first()
  return c.json({ plan })
})

workspace.delete('/learning-plans/:id', async (c) => {
  const user = await requireUser(c)
  const id = c.req.param('id')
  const result = await c.env.DB.prepare('DELETE FROM learning_plans WHERE id = ? AND user_id = ?')
    .bind(id, user.id)
    .run()
  if ((result.meta?.changes ?? 0) === 0) throw notFound('Plan not found.')
  await audit(c.env.DB, { actorUserId: user.id, action: 'learning_plan.delete', entityType: 'learning_plan', entityId: id })
  return c.json({ ok: true })
})

workspace.post('/learning-plans/:id/items', async (c) => {
  const user = await requireUser(c)
  const planId = c.req.param('id')
  const data = parseWith(createPlanItemSchema, await readJson(c))

  const plan = await c.env.DB.prepare('SELECT id FROM learning_plans WHERE id = ? AND user_id = ?')
    .bind(planId, user.id)
    .first<{ id: string }>()
  if (!plan) throw notFound('Plan not found.')

  // A referenced library item must be publicly visible (published + reviewed).
  if (data.contentItemId) {
    const item = await c.env.DB.prepare(
      "SELECT id FROM content_items WHERE id = ? AND review_status = 'approved' AND published_at IS NOT NULL AND reviewer_name IS NOT NULL AND reviewer_name <> ''",
    )
      .bind(data.contentItemId)
      .first<{ id: string }>()
    if (!item) throw new HttpError('VALIDATION_ERROR', 'That resource is not available.')
  }

  const maxRow = await c.env.DB.prepare('SELECT COALESCE(MAX(position), -1) AS m FROM plan_items WHERE plan_id = ?')
    .bind(planId)
    .first<{ m: number }>()
  const id = newId()
  await c.env.DB.prepare(
    'INSERT INTO plan_items (id, plan_id, user_id, content_item_id, custom_title, position) VALUES (?, ?, ?, ?, ?, ?)',
  )
    .bind(id, planId, user.id, data.contentItemId ?? null, data.title, (maxRow?.m ?? -1) + 1)
    .run()
  const item = await c.env.DB.prepare('SELECT * FROM plan_items WHERE id = ?').bind(id).first()
  return c.json({ item }, 201)
})

workspace.patch('/plan-items/:id', async (c) => {
  const user = await requireUser(c)
  const id = c.req.param('id')
  const data = parseWith(updatePlanItemSchema, await readJson(c))
  const existing = await c.env.DB.prepare('SELECT id FROM plan_items WHERE id = ? AND user_id = ?')
    .bind(id, user.id)
    .first<{ id: string }>()
  if (!existing) throw notFound('Item not found.')

  const sets: string[] = []
  const params: unknown[] = []
  if (data.title !== undefined) {
    sets.push('custom_title = ?')
    params.push(data.title)
  }
  if (data.completed !== undefined) {
    sets.push('completed_at = ?')
    params.push(data.completed ? nowIso() : null)
  }
  if (data.position !== undefined) {
    sets.push('position = ?')
    params.push(data.position)
  }
  sets.push("updated_at = datetime('now')")
  await c.env.DB.prepare(`UPDATE plan_items SET ${sets.join(', ')} WHERE id = ? AND user_id = ?`)
    .bind(...params, id, user.id)
    .run()
  const item = await c.env.DB.prepare('SELECT * FROM plan_items WHERE id = ?').bind(id).first()
  return c.json({ item })
})

workspace.delete('/plan-items/:id', async (c) => {
  const user = await requireUser(c)
  const id = c.req.param('id')
  const result = await c.env.DB.prepare('DELETE FROM plan_items WHERE id = ? AND user_id = ?')
    .bind(id, user.id)
    .run()
  if ((result.meta?.changes ?? 0) === 0) throw notFound('Item not found.')
  return c.json({ ok: true })
})

/* ------------------------------ Journey plans ------------------------------ */

workspace.get('/journey-plans', async (c) => {
  const user = await requireUser(c)
  const plans = await c.env.DB.prepare(
    'SELECT * FROM journey_plans WHERE user_id = ? AND archived_at IS NULL ORDER BY updated_at DESC',
  )
    .bind(user.id)
    .all()
  const items = await c.env.DB.prepare('SELECT * FROM checklist_items WHERE user_id = ? ORDER BY position, created_at')
    .bind(user.id)
    .all()
  return c.json({ plans: plans.results ?? [], items: items.results ?? [] })
})

workspace.post('/journey-plans', async (c) => {
  const user = await requireUser(c)
  const data = parseWith(createJourneyPlanSchema, await readJson(c))

  if (data.startDate && data.endDate && data.startDate > data.endDate) {
    throw new HttpError('VALIDATION_ERROR', 'End date must be on or after the start date.')
  }

  let templateItems: { label: string }[] = []
  if (data.templateId) {
    const tpl = await c.env.DB.prepare('SELECT id FROM checklist_templates WHERE id = ? AND published = 1')
      .bind(data.templateId)
      .first<{ id: string }>()
    if (!tpl) throw new HttpError('VALIDATION_ERROR', 'That checklist template is not available.')
    const tplItems = await c.env.DB.prepare(
      'SELECT label FROM checklist_template_items WHERE template_id = ? ORDER BY position',
    )
      .bind(data.templateId)
      .all<{ label: string }>()
    templateItems = tplItems.results ?? []
  }

  const id = newId()
  await c.env.DB.prepare(
    `INSERT INTO journey_plans (id, user_id, title, destination_category, start_date, end_date, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(id, user.id, data.title, data.destinationCategory || null, data.startDate ?? null, data.endDate ?? null, data.notes ?? '')
    .run()

  for (let i = 0; i < templateItems.length; i++) {
    await c.env.DB.prepare('INSERT INTO checklist_items (id, journey_plan_id, user_id, label, position) VALUES (?, ?, ?, ?, ?)')
      .bind(newId(), id, user.id, templateItems[i]!.label, i)
      .run()
  }

  await audit(c.env.DB, { actorUserId: user.id, action: 'journey_plan.create', entityType: 'journey_plan', entityId: id })
  const plan = await c.env.DB.prepare('SELECT * FROM journey_plans WHERE id = ?').bind(id).first()
  const items = await c.env.DB.prepare('SELECT * FROM checklist_items WHERE journey_plan_id = ? ORDER BY position')
    .bind(id)
    .all()
  return c.json({ plan, items: items.results ?? [] }, 201)
})

workspace.patch('/journey-plans/:id', async (c) => {
  const user = await requireUser(c)
  const id = c.req.param('id')
  const data = parseWith(updateJourneyPlanSchema, await readJson(c))
  const existing = await c.env.DB.prepare(
    'SELECT id, start_date, end_date FROM journey_plans WHERE id = ? AND user_id = ?',
  )
    .bind(id, user.id)
    .first<{ id: string; start_date: string | null; end_date: string | null }>()
  if (!existing) throw notFound('Journey plan not found.')

  const nextStart = data.startDate === undefined ? existing.start_date : data.startDate
  const nextEnd = data.endDate === undefined ? existing.end_date : data.endDate
  if (nextStart && nextEnd && nextStart > nextEnd) {
    throw new HttpError('VALIDATION_ERROR', 'End date must be on or after the start date.')
  }

  const sets: string[] = []
  const params: unknown[] = []
  if (data.title !== undefined) {
    sets.push('title = ?')
    params.push(data.title)
  }
  if (data.destinationCategory !== undefined) {
    sets.push('destination_category = ?')
    params.push(data.destinationCategory || null)
  }
  if (data.startDate !== undefined) {
    sets.push('start_date = ?')
    params.push(data.startDate)
  }
  if (data.endDate !== undefined) {
    sets.push('end_date = ?')
    params.push(data.endDate)
  }
  if (data.notes !== undefined) {
    sets.push('notes = ?')
    params.push(data.notes)
  }
  if (data.archived !== undefined) {
    sets.push('archived_at = ?')
    params.push(data.archived ? nowIso() : null)
  }
  sets.push("updated_at = datetime('now')")
  await c.env.DB.prepare(`UPDATE journey_plans SET ${sets.join(', ')} WHERE id = ? AND user_id = ?`)
    .bind(...params, id, user.id)
    .run()
  const plan = await c.env.DB.prepare('SELECT * FROM journey_plans WHERE id = ?').bind(id).first()
  return c.json({ plan })
})

workspace.delete('/journey-plans/:id', async (c) => {
  const user = await requireUser(c)
  const id = c.req.param('id')
  const result = await c.env.DB.prepare('DELETE FROM journey_plans WHERE id = ? AND user_id = ?')
    .bind(id, user.id)
    .run()
  if ((result.meta?.changes ?? 0) === 0) throw notFound('Journey plan not found.')
  await audit(c.env.DB, { actorUserId: user.id, action: 'journey_plan.delete', entityType: 'journey_plan', entityId: id })
  return c.json({ ok: true })
})

/* ------------------------------ Checklist items ------------------------------ */

workspace.post('/journey-plans/:id/checklist-items', async (c) => {
  const user = await requireUser(c)
  const planId = c.req.param('id')
  const data = parseWith(createChecklistItemSchema, await readJson(c))

  // Ownership is verified through the parent plan (never trust client-supplied ids).
  const plan = await c.env.DB.prepare('SELECT id FROM journey_plans WHERE id = ? AND user_id = ?')
    .bind(planId, user.id)
    .first<{ id: string }>()
  if (!plan) throw notFound('Journey plan not found.')

  const maxRow = await c.env.DB.prepare(
    'SELECT COALESCE(MAX(position), -1) AS m FROM checklist_items WHERE journey_plan_id = ?',
  )
    .bind(planId)
    .first<{ m: number }>()
  const id = newId()
  await c.env.DB.prepare(
    'INSERT INTO checklist_items (id, journey_plan_id, user_id, label, position) VALUES (?, ?, ?, ?, ?)',
  )
    .bind(id, planId, user.id, data.label, (maxRow?.m ?? -1) + 1)
    .run()
  const item = await c.env.DB.prepare('SELECT * FROM checklist_items WHERE id = ?').bind(id).first()
  return c.json({ item }, 201)
})

workspace.patch('/checklist-items/:id', async (c) => {
  const user = await requireUser(c)
  const id = c.req.param('id')
  const data = parseWith(updateChecklistItemSchema, await readJson(c))
  const existing = await c.env.DB.prepare('SELECT id FROM checklist_items WHERE id = ? AND user_id = ?')
    .bind(id, user.id)
    .first<{ id: string }>()
  if (!existing) throw notFound('Checklist item not found.')

  const sets: string[] = []
  const params: unknown[] = []
  if (data.label !== undefined) {
    sets.push('label = ?')
    params.push(data.label)
  }
  if (data.completed !== undefined) {
    sets.push('completed_at = ?')
    params.push(data.completed ? nowIso() : null)
  }
  if (data.position !== undefined) {
    sets.push('position = ?')
    params.push(data.position)
  }
  sets.push("updated_at = datetime('now')")
  await c.env.DB.prepare(`UPDATE checklist_items SET ${sets.join(', ')} WHERE id = ? AND user_id = ?`)
    .bind(...params, id, user.id)
    .run()
  const item = await c.env.DB.prepare('SELECT * FROM checklist_items WHERE id = ?').bind(id).first()
  return c.json({ item })
})

workspace.delete('/checklist-items/:id', async (c) => {
  const user = await requireUser(c)
  const id = c.req.param('id')
  const result = await c.env.DB.prepare('DELETE FROM checklist_items WHERE id = ? AND user_id = ?')
    .bind(id, user.id)
    .run()
  if ((result.meta?.changes ?? 0) === 0) throw notFound('Checklist item not found.')
  return c.json({ ok: true })
})

/* ------------------------------ Templates (public, published only) ------------------------------ */

workspace.get('/checklist-templates', async (c) => {
  const templates = await c.env.DB.prepare(
    'SELECT id, title, category, version FROM checklist_templates WHERE published = 1 ORDER BY title',
  ).all<{ id: string; title: string; category: string; version: number }>()
  const items = await c.env.DB.prepare(
    `SELECT i.template_id, i.label, i.position FROM checklist_template_items i
     JOIN checklist_templates t ON t.id = i.template_id
     WHERE t.published = 1 ORDER BY i.position`,
  ).all()
  return c.json({ templates: templates.results ?? [], items: items.results ?? [] })
})

export default workspace
