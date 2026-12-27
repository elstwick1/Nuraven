import { env, applyD1Migrations } from 'cloudflare:test'
import type { D1Migration } from '@cloudflare/vitest-pool-workers/config'

declare module 'cloudflare:test' {
  interface ProvidedEnv extends Env {
    TEST_MIGRATIONS: D1Migration[]
  }
}

// Apply migrations once per test-file worker (isolatedStorage resets data per test).
await applyD1Migrations(env.DB, env.TEST_MIGRATIONS)

// Seed the general (non-religious) checklist templates used by journey plans.
// Mirrors the template section of seed.sql; no religious content is seeded.
await env.DB.prepare(
  `INSERT OR IGNORE INTO checklist_templates (id, title, category, version, published) VALUES
    ('t-0001', 'General journey preparation', 'journeys', 1, 1),
    ('t-0002', 'Learning plan starter', 'learning', 1, 1)`,
).run()
await env.DB.prepare(
  `INSERT OR IGNORE INTO checklist_template_items (id, template_id, label, position) VALUES
    ('ti-0001', 't-0001', 'Confirm travel dates with everyone travelling', 0),
    ('ti-0002', 't-0001', 'Confirm document requirements with the official authority', 1),
    ('ti-0006', 't-0002', 'Choose one topic to study this month', 0),
    ('ti-0007', 't-0002', 'Schedule three short study sessions per week', 1)`,
).run()
