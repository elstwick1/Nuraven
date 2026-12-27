import { describe, expect, it } from 'vitest'
import { apiFetch, registerUser, seedPublishedContent } from './helpers'

/**
 * Ownership / IDOR matrix.
 * Every private record is scoped server-side by the signed-in user's id.
 * Accessing another user's record must behave as NOT_FOUND (no existence oracle)
 * and must never mutate it.
 */

async function createLearningPlan(cookie: string, title = 'My plan') {
  const res = await apiFetch('/api/learning-plans', { method: 'POST', cookie, body: { title } })
  expect(res.status).toBe(201)
  const data = (await res.json()) as { plan: { id: string } }
  return data.plan.id
}

async function createJourneyPlan(cookie: string, title = 'My journey') {
  const res = await apiFetch('/api/journey-plans', { method: 'POST', cookie, body: { title } })
  expect(res.status).toBe(201)
  const data = (await res.json()) as { plan: { id: string } }
  return data.plan.id
}

async function createJournal(cookie: string) {
  const res = await apiFetch('/api/journal', { method: 'POST', cookie, body: { body: 'private reflection text' } })
  expect(res.status).toBe(201)
  const data = (await res.json()) as { entry: { id: string } }
  return data.entry.id
}

describe('ownership: learning plans', () => {
  it("cannot read another user's plan in the list", async () => {
    const a = await registerUser()
    const b = await registerUser()
    const planId = await createLearningPlan(a.cookie, 'Alice private plan')

    const res = await apiFetch('/api/learning-plans', { cookie: b.cookie })
    const data = (await res.json()) as { plans: { id: string }[] }
    expect(data.plans.find((p) => p.id === planId)).toBeUndefined()
  })

  it("cannot PATCH another user's plan", async () => {
    const a = await registerUser()
    const b = await registerUser()
    const planId = await createLearningPlan(a.cookie)

    const res = await apiFetch(`/api/learning-plans/${planId}`, {
      method: 'PATCH',
      cookie: b.cookie,
      body: { title: 'hacked' },
    })
    expect(res.status).toBe(404)

    const check = await apiFetch('/api/learning-plans', { cookie: a.cookie })
    const data = (await check.json()) as { plans: { id: string; title: string }[] }
    expect(data.plans.find((p) => p.id === planId)?.title).toBe('My plan')
  })

  it("cannot DELETE another user's plan", async () => {
    const a = await registerUser()
    const b = await registerUser()
    const planId = await createLearningPlan(a.cookie)

    const res = await apiFetch(`/api/learning-plans/${planId}`, { method: 'DELETE', cookie: b.cookie })
    expect(res.status).toBe(404)

    const check = await apiFetch('/api/learning-plans', { cookie: a.cookie })
    const data = (await check.json()) as { plans: { id: string }[] }
    expect(data.plans.find((p) => p.id === planId)).toBeTruthy()
  })

  it("cannot add an item to another user's plan", async () => {
    const a = await registerUser()
    const b = await registerUser()
    const planId = await createLearningPlan(a.cookie)

    const res = await apiFetch(`/api/learning-plans/${planId}/items`, {
      method: 'POST',
      cookie: b.cookie,
      body: { title: 'injected item' },
    })
    expect(res.status).toBe(404)
  })

  it("cannot toggle or delete another user's plan item", async () => {
    const a = await registerUser()
    const b = await registerUser()
    const planId = await createLearningPlan(a.cookie)

    const added = await apiFetch(`/api/learning-plans/${planId}/items`, {
      method: 'POST',
      cookie: a.cookie,
      body: { title: 'step one' },
    })
    const addedData = (await added.json()) as { item: { id: string } }
    const itemId = addedData.item.id

    const patch = await apiFetch(`/api/plan-items/${itemId}`, {
      method: 'PATCH',
      cookie: b.cookie,
      body: { completed: true },
    })
    expect(patch.status).toBe(404)
    const del = await apiFetch(`/api/plan-items/${itemId}`, { method: 'DELETE', cookie: b.cookie })
    expect(del.status).toBe(404)
  })
})

describe('ownership: journey plans and checklist', () => {
  it("cannot read/PATCH/DELETE another user's journey plan", async () => {
    const a = await registerUser()
    const b = await registerUser()
    const planId = await createJourneyPlan(a.cookie)

    const list = await apiFetch('/api/journey-plans', { cookie: b.cookie })
    const listData = (await list.json()) as { plans: { id: string }[] }
    expect(listData.plans.find((p) => p.id === planId)).toBeUndefined()

    const patch = await apiFetch(`/api/journey-plans/${planId}`, {
      method: 'PATCH',
      cookie: b.cookie,
      body: { title: 'hacked' },
    })
    expect(patch.status).toBe(404)

    const del = await apiFetch(`/api/journey-plans/${planId}`, { method: 'DELETE', cookie: b.cookie })
    expect(del.status).toBe(404)
  })

  it("cannot add or tick a checklist item on another user's journey plan", async () => {
    const a = await registerUser()
    const b = await registerUser()
    const planId = await createJourneyPlan(a.cookie)

    const add = await apiFetch(`/api/journey-plans/${planId}/checklist-items`, {
      method: 'POST',
      cookie: b.cookie,
      body: { label: 'injected' },
    })
    expect(add.status).toBe(404)

    const ownAdd = await apiFetch(`/api/journey-plans/${planId}/checklist-items`, {
      method: 'POST',
      cookie: a.cookie,
      body: { label: 'my item' },
    })
    const ownData = (await ownAdd.json()) as { item: { id: string } }
    const itemId = ownData.item.id

    const patch = await apiFetch(`/api/checklist-items/${itemId}`, {
      method: 'PATCH',
      cookie: b.cookie,
      body: { completed: true },
    })
    expect(patch.status).toBe(404)
    const del = await apiFetch(`/api/checklist-items/${itemId}`, { method: 'DELETE', cookie: b.cookie })
    expect(del.status).toBe(404)
  })
})

describe('ownership: journal privacy', () => {
  it("journal entries are never returned to another user", async () => {
    const a = await registerUser()
    const b = await registerUser()
    await createJournal(a.cookie)

    const res = await apiFetch('/api/journal', { cookie: b.cookie })
    const data = (await res.json()) as { entries: unknown[] }
    expect(data.entries).toHaveLength(0)
  })

  it("cannot PATCH or DELETE another user's journal entry", async () => {
    const a = await registerUser()
    const b = await registerUser()
    const entryId = await createJournal(a.cookie)

    const patch = await apiFetch(`/api/journal/${entryId}`, {
      method: 'PATCH',
      cookie: b.cookie,
      body: { body: 'overwritten' },
    })
    expect(patch.status).toBe(404)
    const del = await apiFetch(`/api/journal/${entryId}`, { method: 'DELETE', cookie: b.cookie })
    expect(del.status).toBe(404)
  })

  it('there is no admin endpoint that lists or reads journal entries', async () => {
    const a = await registerUser()
    const entryId = await createJournal(a.cookie)

    // Attempt a few plausible admin paths — all must not expose the entry.
    for (const path of ['/api/admin/journal', `/api/admin/journal/${entryId}`, `/api/admin/audit`]) {
      const res = await apiFetch(path, { cookie: a.cookie })
      const text = await res.text()
      expect(text).not.toContain('private reflection text')
    }
  })

  it('feedback is not exposed through the public API', async () => {
    const res = await apiFetch('/api/admin/feedback')
    expect(res.status).toBe(401)
  })
})

describe('ownership: export & account deletion scope', () => {
  it('export returns only the signed-in user records', async () => {
    const a = await registerUser()
    const b = await registerUser()
    await createLearningPlan(a.cookie, 'Alice plan')
    await apiFetch('/api/journal', { method: 'POST', cookie: b.cookie, body: { body: 'Bob secret text' } })

    const res = await apiFetch('/api/account/export', { cookie: a.cookie })
    expect(res.status).toBe(200)
    const text = await res.text()
    expect(text).toContain('Alice plan')
    expect(text).not.toContain('Bob secret text')
    expect(text).not.toContain(b.email)
  })

  it('deleting an account requires the DELETE confirmation and removes only own data', async () => {
    const a = await registerUser()
    const b = await registerUser()
    await createLearningPlan(a.cookie, 'Alice plan')
    await createLearningPlan(b.cookie, 'Bob plan')

    const wrong = await apiFetch('/api/account', { method: 'DELETE', cookie: a.cookie, body: { confirm: 'yes' } })
    expect(wrong.status).toBe(400)

    const ok = await apiFetch('/api/account', { method: 'DELETE', cookie: a.cookie, body: { confirm: 'DELETE' } })
    expect(ok.status).toBe(200)

    // Alice's data is gone; Bob's remains.
    const bobList = await apiFetch('/api/learning-plans', { cookie: b.cookie })
    const bobData = (await bobList.json()) as { plans: { title: string }[] }
    expect(bobData.plans.some((p) => p.title === 'Bob plan')).toBe(true)
  })
})

describe('content visibility gate', () => {
  it('draft / needs_review items are not returned by public content APIs', async () => {
    const a = await registerUser()
    // Direct insert (bypassing API) for a needs_review item.
    await (await import('cloudflare:test')).env.DB.prepare(
      `INSERT INTO content_items (id, slug, title, summary, body, topic, audience, sensitivity, review_status, published_at)
       VALUES ('draft-1', 'secret-draft-slug', 'Secret Draft', 's', 'body body body', 'general', 'general', 'general', 'needs_review', NULL)`,
    ).run()

    const list = await apiFetch('/api/content')
    const listData = (await list.json()) as { items: { slug: string }[] }
    expect(listData.items.find((i) => i.slug === 'secret-draft-slug')).toBeUndefined()

    const detail = await apiFetch('/api/content/secret-draft-slug')
    expect(detail.status).toBe(404)

    // Even an authenticated learner cannot see drafts through the public endpoint.
    const detailAuthed = await apiFetch('/api/content/secret-draft-slug', { cookie: a.cookie })
    expect(detailAuthed.status).toBe(404)
  })

  it('approved but unpublished items are not public', async () => {
    const { env } = await import('cloudflare:test')
    await env.DB.prepare(
      `INSERT INTO content_items (id, slug, title, summary, body, topic, audience, sensitivity,
        review_status, reviewer_name, reviewed_at, published_at)
       VALUES ('approved-not-pub', 'approved-not-pub', 'Approved But Unpublished', 's', 'body body body',
        'general', 'general', 'general', 'approved', 'Reviewer', datetime('now'), NULL)`,
    ).run()

    const detail = await apiFetch('/api/content/approved-not-pub')
    expect(detail.status).toBe(404)
  })

  it('published approved content is publicly readable', async () => {
    const id = await seedPublishedContent({ slug: 'public-item' })
    expect(id).toBeTruthy()
    const detail = await apiFetch('/api/content/public-item')
    expect(detail.status).toBe(200)
    const data = (await detail.json()) as { item: { slug: string; body: string } }
    expect(data.item.slug).toBe('public-item')
    expect(data.item.body.length).toBeGreaterThan(0)
  })
})
