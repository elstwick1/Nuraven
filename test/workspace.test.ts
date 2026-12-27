import { describe, expect, it } from 'vitest'
import { apiFetch, registerUser, seedPublishedContent } from './helpers'

describe('learning plans: CRUD + validation', () => {
  it('creates, lists, updates and deletes a learning plan', async () => {
    const user = await registerUser()
    const created = await apiFetch('/api/learning-plans', {
      method: 'POST',
      cookie: user.cookie,
      body: { title: 'Learn the basics', description: 'First plan' },
    })
    expect(created.status).toBe(201)
    const plan = (await created.json()) as { plan: { id: string; title: string } }

    const listed = await apiFetch('/api/learning-plans', { cookie: user.cookie })
    const listedData = (await listed.json()) as { plans: { id: string }[] }
    expect(listedData.plans.some((p) => p.id === plan.plan.id)).toBe(true)

    const updated = await apiFetch(`/api/learning-plans/${plan.plan.id}`, {
      method: 'PATCH',
      cookie: user.cookie,
      body: { title: 'Learn the basics (revised)' },
    })
    expect(updated.status).toBe(200)
    const updatedData = (await updated.json()) as { plan: { title: string } }
    expect(updatedData.plan.title).toBe('Learn the basics (revised)')

    const deleted = await apiFetch(`/api/learning-plans/${plan.plan.id}`, { method: 'DELETE', cookie: user.cookie })
    expect(deleted.status).toBe(200)

    const after = await apiFetch('/api/learning-plans', { cookie: user.cookie })
    const afterData = (await after.json()) as { plans: { id: string }[] }
    expect(afterData.plans.some((p) => p.id === plan.plan.id)).toBe(false)
  })

  it('rejects an empty title with VALIDATION_ERROR', async () => {
    const user = await registerUser()
    const res = await apiFetch('/api/learning-plans', { method: 'POST', cookie: user.cookie, body: { title: '   ' } })
    expect(res.status).toBe(400)
    const data = (await res.json()) as { error: { code: string } }
    expect(data.error.code).toBe('VALIDATION_ERROR')
  })

  it('rejects malformed JSON with a safe error (no stack trace)', async () => {
    const user = await registerUser()
    const res = await apiFetch('/api/learning-plans', {
      method: 'POST',
      cookie: user.cookie,
      body: '{not valid json',
    })
    expect(res.status).toBe(400)
    const text = await res.text()
    expect(text).not.toMatch(/at .*\.(ts|js):\d+/)
  })

  it('adds, completes and deletes a plan item; cannot link an unpublished resource', async () => {
    const user = await registerUser()
    const created = await apiFetch('/api/learning-plans', {
      method: 'POST',
      cookie: user.cookie,
      body: { title: 'Plan with items' },
    })
    const planId = ((await created.json()) as { plan: { id: string } }).plan.id

    // Unpublished content id must be rejected.
    const badLink = await apiFetch(`/api/learning-plans/${planId}/items`, {
      method: 'POST',
      cookie: user.cookie,
      body: { title: 'bad link', contentItemId: 'does-not-exist' },
    })
    expect(badLink.status).toBe(400)

    const publishedId = await seedPublishedContent({ slug: 'linkable-item' })
    const good = await apiFetch(`/api/learning-plans/${planId}/items`, {
      method: 'POST',
      cookie: user.cookie,
      body: { title: 'read resource', contentItemId: publishedId },
    })
    expect(good.status).toBe(201)
    const itemId = ((await good.json()) as { item: { id: string } }).item.id

    const tick = await apiFetch(`/api/plan-items/${itemId}`, {
      method: 'PATCH',
      cookie: user.cookie,
      body: { completed: true },
    })
    expect(tick.status).toBe(200)
    const ticked = (await tick.json()) as { item: { completed_at: string | null } }
    expect(ticked.item.completed_at).toBeTruthy()

    const untick = await apiFetch(`/api/plan-items/${itemId}`, {
      method: 'PATCH',
      cookie: user.cookie,
      body: { completed: false },
    })
    const unticked = (await untick.json()) as { item: { completed_at: string | null } }
    expect(unticked.item.completed_at).toBeNull()

    const del = await apiFetch(`/api/plan-items/${itemId}`, { method: 'DELETE', cookie: user.cookie })
    expect(del.status).toBe(200)
  })

  it('archiving a plan hides it from the default list but keeps the row', async () => {
    const user = await registerUser()
    const created = await apiFetch('/api/learning-plans', {
      method: 'POST',
      cookie: user.cookie,
      body: { title: 'To archive' },
    })
    const planId = ((await created.json()) as { plan: { id: string } }).plan.id
    const archived = await apiFetch(`/api/learning-plans/${planId}`, {
      method: 'PATCH',
      cookie: user.cookie,
      body: { archived: true },
    })
    expect(archived.status).toBe(200)

    const list = await apiFetch('/api/learning-plans', { cookie: user.cookie })
    const data = (await list.json()) as { plans: { id: string }[] }
    expect(data.plans.some((p) => p.id === planId)).toBe(false)
  })
})

describe('journey plans: templates, dates, checklist', () => {
  it('creates a journey plan from a template and copies its checklist items', async () => {
    const user = await registerUser()
    const templates = await apiFetch('/api/checklist-templates')
    const tplData = (await templates.json()) as { templates: { id: string }[] }
    expect(tplData.templates.length).toBeGreaterThan(0)
    const templateId = tplData.templates[0]!.id

    const created = await apiFetch('/api/journey-plans', {
      method: 'POST',
      cookie: user.cookie,
      body: { title: 'Family trip', templateId, startDate: '2026-06-01', endDate: '2026-06-10' },
    })
    expect(created.status).toBe(201)
    const data = (await created.json()) as { plan: { id: string }; items: { label: string }[] }
    expect(data.items.length).toBeGreaterThan(0)
    expect(data.items[0]!.label.length).toBeGreaterThan(0)
  })

  it('rejects an end date before the start date', async () => {
    const user = await registerUser()
    const res = await apiFetch('/api/journey-plans', {
      method: 'POST',
      cookie: user.cookie,
      body: { title: 'Bad dates', startDate: '2026-06-10', endDate: '2026-06-01' },
    })
    expect(res.status).toBe(400)
  })

  it('rejects an invalid date format', async () => {
    const user = await registerUser()
    const res = await apiFetch('/api/journey-plans', {
      method: 'POST',
      cookie: user.cookie,
      body: { title: 'Bad format', startDate: 'not-a-date' },
    })
    expect(res.status).toBe(400)
  })

  it('adds, ticks and deletes checklist items', async () => {
    const user = await registerUser()
    const created = await apiFetch('/api/journey-plans', {
      method: 'POST',
      cookie: user.cookie,
      body: { title: 'Checklist test' },
    })
    const planId = ((await created.json()) as { plan: { id: string } }).plan.id

    const add = await apiFetch(`/api/journey-plans/${planId}/checklist-items`, {
      method: 'POST',
      cookie: user.cookie,
      body: { label: 'Confirm dates' },
    })
    expect(add.status).toBe(201)
    const itemId = ((await add.json()) as { item: { id: string } }).item.id

    const tick = await apiFetch(`/api/checklist-items/${itemId}`, {
      method: 'PATCH',
      cookie: user.cookie,
      body: { completed: true },
    })
    expect(tick.status).toBe(200)

    const list = await apiFetch('/api/journey-plans', { cookie: user.cookie })
    const data = (await list.json()) as { items: { id: string; completed_at: string | null }[] }
    expect(data.items.find((i) => i.id === itemId)?.completed_at).toBeTruthy()

    const del = await apiFetch(`/api/checklist-items/${itemId}`, { method: 'DELETE', cookie: user.cookie })
    expect(del.status).toBe(200)
  })

  it('rejects an unpublished template id', async () => {
    const user = await registerUser()
    const res = await apiFetch('/api/journey-plans', {
      method: 'POST',
      cookie: user.cookie,
      body: { title: 'Bad tpl', templateId: 'nope' },
    })
    expect(res.status).toBe(400)
  })
})

describe('journal: private CRUD', () => {
  it('creates, lists, edits and deletes own entries', async () => {
    const user = await registerUser()
    const created = await apiFetch('/api/journal', {
      method: 'POST',
      cookie: user.cookie,
      body: { title: 'Day 1', body: 'A short reflection.' },
    })
    expect(created.status).toBe(201)
    const entryId = ((await created.json()) as { entry: { id: string } }).entry.id

    const listed = await apiFetch('/api/journal', { cookie: user.cookie })
    const listedData = (await listed.json()) as { entries: { id: string }[] }
    expect(listedData.entries.some((e) => e.id === entryId)).toBe(true)

    const edit = await apiFetch(`/api/journal/${entryId}`, {
      method: 'PATCH',
      cookie: user.cookie,
      body: { body: 'An edited reflection.' },
    })
    expect(edit.status).toBe(200)
    const editedData = (await edit.json()) as { entry: { body: string } }
    expect(editedData.entry.body).toBe('An edited reflection.')

    const del = await apiFetch(`/api/journal/${entryId}`, { method: 'DELETE', cookie: user.cookie })
    expect(del.status).toBe(200)
  })

  it('rejects an empty journal body and an over-long body', async () => {
    const user = await registerUser()
    const empty = await apiFetch('/api/journal', { method: 'POST', cookie: user.cookie, body: { body: '   ' } })
    expect(empty.status).toBe(400)
    const long = await apiFetch('/api/journal', {
      method: 'POST',
      cookie: user.cookie,
      body: { body: 'x'.repeat(10001) },
    })
    expect(long.status).toBe(400)
  })

  it('journal body never appears in audit events', async () => {
    const user = await registerUser()
    const { env } = await import('cloudflare:test')
    await apiFetch('/api/journal', {
      method: 'POST',
      cookie: user.cookie,
      body: { body: 'CANARY-JOURNAL-CONTENT-12345' },
    })
    const rows = await env.DB.prepare('SELECT metadata_json FROM audit_events').all<{ metadata_json: string }>()
    const joined = (rows.results ?? []).map((r) => r.metadata_json).join(' ')
    expect(joined).not.toContain('CANARY-JOURNAL-CONTENT-12345')
  })
})

describe('export & feedback', () => {
  it('export includes the signed-in user data and downloads as JSON', async () => {
    const user = await registerUser()
    await apiFetch('/api/learning-plans', { method: 'POST', cookie: user.cookie, body: { title: 'Exported plan' } })
    const res = await apiFetch('/api/account/export', { cookie: user.cookie })
    expect(res.status).toBe(200)
    expect(res.headers.get('content-disposition') || '').toContain('attachment')
    const data = (await res.json()) as { format: string; learningPlans: { title: string }[] }
    expect(data.format).toBe('nuraven-export-v1')
    expect(data.learningPlans.some((p) => p.title === 'Exported plan')).toBe(true)
  })

  it('feedback accepts a valid message and rejects short ones', async () => {
    const ok = await apiFetch('/api/feedback', {
      method: 'POST',
      body: { category: 'correction', message: 'A typo in the second paragraph.' },
    })
    expect(ok.status).toBe(201)
    const bad = await apiFetch('/api/feedback', { method: 'POST', body: { category: 'general', message: 'hi' } })
    expect(bad.status).toBe(400)
  })
})

describe('security headers and CSRF', () => {
  it('adds baseline security headers on API and page responses', async () => {
    const res = await apiFetch('/api/health')
    expect(res.headers.get('x-content-type-options')).toBe('nosniff')
    expect(res.headers.get('x-frame-options')).toBe('DENY')
    expect(res.headers.get('content-security-policy') || '').toContain("default-src 'self'")
    expect(res.headers.get('cache-control')).toBe('no-store')
  })

  it('rejects a cross-origin POST (CSRF protection)', async () => {
    const user = await registerUser()
    const res = await apiFetch('/api/learning-plans', {
      method: 'POST',
      cookie: user.cookie,
      body: { title: 'Cross-site attempt' },
      headers: { Origin: 'https://evil.example' },
    })
    expect(res.status).toBe(403)
  })

  it('health endpoint returns ok without personal data', async () => {
    const res = await apiFetch('/api/health')
    const data = (await res.json()) as Record<string, unknown>
    expect(data.ok).toBe(true)
    expect(JSON.stringify(data)).not.toContain('@')
  })
})
