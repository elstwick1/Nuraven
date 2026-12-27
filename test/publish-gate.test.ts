import { describe, expect, it } from 'vitest'
import { env } from 'cloudflare:test'
import { apiFetch, registerUser, setRole } from './helpers'

/**
 * Content lifecycle + publish gate.
 * An item can only be published when:
 *  - review_status = 'approved' AND a reviewer name + review date are recorded
 *  - religious_sensitive items also need at least one documented source
 * Draft / needs_review / rejected items can never be published by any role.
 */

async function makeUser(email: string, role: 'editor' | 'reviewer' | 'admin' | 'learner') {
  const u = await registerUser({ email })
  await setRole(u.id, role)
  return u
}

const NEW_ITEM = {
  slug: 'gate-test-item',
  title: 'Gate test item',
  summary: 'A summary',
  body: 'This is a body that is definitely long enough for validation.',
  topic: 'general',
  audience: 'general',
  sensitivity: 'general',
  sourceRefs: [],
}

describe('content lifecycle: draft → review → publish', () => {
  it('editor can create a draft but cannot publish it directly', async () => {
    const editor = await makeUser('gate-editor1@example.test', 'editor')
    const created = await apiFetch('/api/admin/content', { method: 'POST', cookie: editor.cookie, body: NEW_ITEM })
    expect(created.status).toBe(201)
    const data = (await created.json()) as { item: { id: string; review_status: string } }
    expect(data.item.review_status).toBe('draft')

    // Editor has no reviewer role → publishing is forbidden (403).
    const pub = await apiFetch(`/api/admin/content/${data.item.id}/publish`, { method: 'POST', cookie: editor.cookie })
    expect(pub.status).toBe(403)
  })

  it('reviewer cannot publish a draft that was never approved', async () => {
    const editor = await makeUser('gate-editor2@example.test', 'editor')
    const reviewer = await makeUser('gate-reviewer2@example.test', 'reviewer')
    const created = await apiFetch('/api/admin/content', { method: 'POST', cookie: editor.cookie, body: NEW_ITEM })
    const data = (await created.json()) as { item: { id: string } }

    const pub = await apiFetch(`/api/admin/content/${data.item.id}/publish`, { method: 'POST', cookie: reviewer.cookie })
    expect(pub.status).toBe(409)
  })

  it('full happy path: create → submit → approve → publish → public visible', async () => {
    const editor = await makeUser('gate-editor3@example.test', 'editor')
    const reviewer = await makeUser('gate-reviewer3@example.test', 'reviewer')

    const created = await apiFetch('/api/admin/content', {
      method: 'POST',
      cookie: editor.cookie,
      body: { ...NEW_ITEM, slug: 'gate-happy' },
    })
    const { item } = (await created.json()) as { item: { id: string } }

    const submit = await apiFetch(`/api/admin/content/${item.id}/submit-review`, { method: 'POST', cookie: editor.cookie })
    expect(submit.status).toBe(200)

    const review = await apiFetch(`/api/admin/content/${item.id}/review`, {
      method: 'POST',
      cookie: reviewer.cookie,
      body: { decision: 'approved', reviewerName: 'Dr. Human Reviewer', sourceCheck: 'checked', notes: 'ok' },
    })
    expect(review.status).toBe(200)

    // Approved but not yet published → still not public.
    const beforePub = await apiFetch('/api/content/gate-happy')
    expect(beforePub.status).toBe(404)

    const pub = await apiFetch(`/api/admin/content/${item.id}/publish`, { method: 'POST', cookie: reviewer.cookie })
    expect(pub.status).toBe(200)

    const afterPub = await apiFetch('/api/content/gate-happy')
    expect(afterPub.status).toBe(200)
  })

  it('a rejected item cannot be published', async () => {
    const editor = await makeUser('gate-editor4@example.test', 'editor')
    const reviewer = await makeUser('gate-reviewer4@example.test', 'reviewer')
    const created = await apiFetch('/api/admin/content', {
      method: 'POST',
      cookie: editor.cookie,
      body: { ...NEW_ITEM, slug: 'gate-rejected' },
    })
    const { item } = (await created.json()) as { item: { id: string } }

    await apiFetch(`/api/admin/content/${item.id}/review`, {
      method: 'POST',
      cookie: reviewer.cookie,
      body: { decision: 'rejected', reviewerName: 'Reviewer', sourceCheck: '', notes: 'not good' },
    })
    const pub = await apiFetch(`/api/admin/content/${item.id}/publish`, { method: 'POST', cookie: reviewer.cookie })
    expect(pub.status).toBe(409)
  })

  it('religious_sensitive content without sources cannot be published', async () => {
    const editor = await makeUser('gate-editor5@example.test', 'editor')
    const reviewer = await makeUser('gate-reviewer5@example.test', 'reviewer')
    const created = await apiFetch('/api/admin/content', {
      method: 'POST',
      cookie: editor.cookie,
      body: { ...NEW_ITEM, slug: 'gate-religious-nosource', sensitivity: 'religious_sensitive', sourceRefs: [] },
    })
    const { item } = (await created.json()) as { item: { id: string } }

    await apiFetch(`/api/admin/content/${item.id}/review`, {
      method: 'POST',
      cookie: reviewer.cookie,
      body: { decision: 'approved', reviewerName: 'Qualified Reviewer', sourceCheck: 'checked', notes: '' },
    })
    const pub = await apiFetch(`/api/admin/content/${item.id}/publish`, { method: 'POST', cookie: reviewer.cookie })
    expect(pub.status).toBe(409)
    const data = (await pub.json()) as { error: { message: string } }
    expect(data.error.message.toLowerCase()).toContain('source')
  })

  it('religious_sensitive content with sources publishes after approval', async () => {
    const editor = await makeUser('gate-editor6@example.test', 'editor')
    const reviewer = await makeUser('gate-reviewer6@example.test', 'reviewer')
    const created = await apiFetch('/api/admin/content', {
      method: 'POST',
      cookie: editor.cookie,
      body: {
        ...NEW_ITEM,
        slug: 'gate-religious-source',
        sensitivity: 'religious_sensitive',
        sourceRefs: [{ label: 'Documented source', url: 'https://example.org/source' }],
      },
    })
    const { item } = (await created.json()) as { item: { id: string } }
    await apiFetch(`/api/admin/content/${item.id}/review`, {
      method: 'POST',
      cookie: reviewer.cookie,
      body: { decision: 'approved', reviewerName: 'Qualified Reviewer', sourceCheck: 'checked', notes: '' },
    })
    const pub = await apiFetch(`/api/admin/content/${item.id}/publish`, { method: 'POST', cookie: reviewer.cookie })
    expect(pub.status).toBe(200)
    const detail = await apiFetch('/api/content/gate-religious-source')
    expect(detail.status).toBe(200)
  })

  it('editing an approved/published item reverts it to needs_review and unpublishes it', async () => {
    const editor = await makeUser('gate-editor7@example.test', 'editor')
    const reviewer = await makeUser('gate-reviewer7@example.test', 'reviewer')
    const created = await apiFetch('/api/admin/content', {
      method: 'POST',
      cookie: editor.cookie,
      body: { ...NEW_ITEM, slug: 'gate-edit-revert' },
    })
    const { item } = (await created.json()) as { item: { id: string } }
    await apiFetch(`/api/admin/content/${item.id}/review`, {
      method: 'POST',
      cookie: reviewer.cookie,
      body: { decision: 'approved', reviewerName: 'Reviewer', sourceCheck: '', notes: '' },
    })
    await apiFetch(`/api/admin/content/${item.id}/publish`, { method: 'POST', cookie: reviewer.cookie })
    expect((await apiFetch('/api/content/gate-edit-revert')).status).toBe(200)

    // Editor changes the body → approval invalidated, unpublished.
    const edited = await apiFetch(`/api/admin/content/${item.id}`, {
      method: 'PATCH',
      cookie: editor.cookie,
      body: { body: 'A changed body which has been altered after the review.' },
    })
    expect(edited.status).toBe(200)
    const editedData = (await edited.json()) as { item: { review_status: string; published_at: string | null } }
    expect(editedData.item.review_status).toBe('needs_review')
    expect(editedData.item.published_at).toBeNull()

    expect((await apiFetch('/api/content/gate-edit-revert')).status).toBe(404)
  })

  it('a learner cannot access any admin content endpoint', async () => {
    const learner = await registerUser({ email: 'gate-learner@example.test' })
    for (const [method, path] of [
      ['GET', '/api/admin/content'],
      ['POST', '/api/admin/content'],
      ['POST', '/api/admin/content/x/publish'],
      ['GET', '/api/admin/feedback'],
      ['GET', '/api/admin/audit'],
    ] as const) {
      const res = await apiFetch(path, { method, cookie: learner.cookie, body: method === 'POST' ? {} : undefined })
      expect(res.status).toBe(403)
    }
  })

  it('admin-only audit endpoint rejects editor and reviewer roles', async () => {
    const editor = await makeUser('gate-editor8@example.test', 'editor')
    const reviewer = await makeUser('gate-reviewer8@example.test', 'reviewer')
    expect((await apiFetch('/api/admin/audit', { cookie: editor.cookie })).status).toBe(403)
    expect((await apiFetch('/api/admin/audit', { cookie: reviewer.cookie })).status).toBe(403)
  })

  it('review decision requires a reviewer name', async () => {
    const editor = await makeUser('gate-editor9@example.test', 'editor')
    const reviewer = await makeUser('gate-reviewer9@example.test', 'reviewer')
    const created = await apiFetch('/api/admin/content', {
      method: 'POST',
      cookie: editor.cookie,
      body: { ...NEW_ITEM, slug: 'gate-noname' },
    })
    const { item } = (await created.json()) as { item: { id: string } }
    const res = await apiFetch(`/api/admin/content/${item.id}/review`, {
      method: 'POST',
      cookie: reviewer.cookie,
      body: { decision: 'approved', reviewerName: '' },
    })
    expect(res.status).toBe(400)
  })

  it('records a content_reviews row and an audit event on review', async () => {
    const editor = await makeUser('gate-editor10@example.test', 'editor')
    const reviewer = await makeUser('gate-reviewer10@example.test', 'reviewer')
    const created = await apiFetch('/api/admin/content', {
      method: 'POST',
      cookie: editor.cookie,
      body: { ...NEW_ITEM, slug: 'gate-audit' },
    })
    const { item } = (await created.json()) as { item: { id: string } }
    await apiFetch(`/api/admin/content/${item.id}/review`, {
      method: 'POST',
      cookie: reviewer.cookie,
      body: { decision: 'approved', reviewerName: 'Reviewer Name', sourceCheck: 'yes', notes: 'fine' },
    })

    const reviews = await env.DB.prepare('SELECT COUNT(*) AS n FROM content_reviews WHERE content_item_id = ?')
      .bind(item.id)
      .first<{ n: number }>()
    expect(reviews!.n).toBe(1)

    const events = await env.DB.prepare("SELECT COUNT(*) AS n FROM audit_events WHERE entity_id = ? AND action LIKE 'content.%'")
      .bind(item.id)
      .first<{ n: number }>()
    expect(events!.n).toBeGreaterThan(0)
  })
})
