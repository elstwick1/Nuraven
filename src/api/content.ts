import { Hono } from 'hono'
import { notFound } from '../lib/errors'

/**
 * Public content API — published items ONLY.
 * Visibility rule (enforced in SQL):
 *   review_status = 'approved' AND published_at IS NOT NULL AND reviewer_name IS NOT NULL
 * Draft / needs_review / rejected / archived items are never returned here.
 */
export const PUBLIC_VISIBLE_SQL =
  "review_status = 'approved' AND published_at IS NOT NULL AND reviewer_name IS NOT NULL AND reviewer_name <> ''"

const content = new Hono<{ Bindings: Env }>()

interface ContentRow {
  id: string
  slug: string
  title: string
  summary: string
  body: string
  topic: string
  audience: string
  sensitivity: string
  source_refs_json: string
  review_status: string
  reviewer_name: string | null
  reviewed_at: string | null
  version: number
  published_at: string | null
  correction_contact: string | null
  author_name: string | null
}

function toPublicDto(row: ContentRow) {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    summary: row.summary,
    topic: row.topic,
    audience: row.audience,
    sensitivity: row.sensitivity,
    sourceRefs: safeJsonArray(row.source_refs_json),
    reviewStatus: row.review_status,
    reviewerName: row.reviewer_name,
    reviewedAt: row.reviewed_at,
    version: row.version,
    publishedAt: row.published_at,
    correctionContact: row.correction_contact,
    authorName: row.author_name,
  }
}

function safeJsonArray(value: string): unknown[] {
  try {
    const parsed = JSON.parse(value)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

content.get('/', async (c) => {
  const q = (c.req.query('q') ?? '').trim().slice(0, 100)
  const topic = (c.req.query('topic') ?? '').trim().slice(0, 60)

  const clauses: string[] = [PUBLIC_VISIBLE_SQL]
  const params: unknown[] = []

  if (topic && topic !== 'all') {
    clauses.push('topic = ?')
    params.push(topic)
  }
  if (q) {
    clauses.push('(title LIKE ? OR summary LIKE ?)')
    params.push(`%${q}%`, `%${q}%`)
  }

  const rows = await c.env.DB.prepare(
    `SELECT * FROM content_items WHERE ${clauses.join(' AND ')} ORDER BY published_at DESC LIMIT 100`,
  )
    .bind(...params)
    .all<ContentRow>()

  return c.json({ items: (rows.results ?? []).map(toPublicDto) })
})

content.get('/topics', async (c) => {
  const rows = await c.env.DB.prepare(
    `SELECT topic, COUNT(*) AS count FROM content_items WHERE ${PUBLIC_VISIBLE_SQL} GROUP BY topic ORDER BY topic`,
  ).all<{ topic: string; count: number }>()
  return c.json({ topics: rows.results ?? [] })
})

content.get('/:slug', async (c) => {
  const slug = c.req.param('slug')
  const row = await c.env.DB.prepare(`SELECT * FROM content_items WHERE slug = ? AND ${PUBLIC_VISIBLE_SQL}`)
    .bind(slug)
    .first<ContentRow>()
  if (!row) throw notFound('This resource is not available.')
  return c.json({ item: { ...toPublicDto(row), body: row.body } })
})

export default content
