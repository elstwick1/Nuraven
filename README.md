# NURAVEN — Faith, Knowledge & Meaningful Journeys

Private, mobile-first PWA for structured learning and journey preparation.
Planning package v1 + consolidated master blueprint v2 remain the canon; this
README now also documents the **implemented application (v0.1.0)**.

Brand/legal clearance **UNVERIFIED**. Rp0-first; no paid API/credits were used.

**Deployment (BYOK — owner's own Cloudflare account): LIVE.**
https://nuraven.pages.dev — Cloudflare Pages project `nuraven`, D1 `nuraven-production`
(see `docs/IMPLEMENTATION_STATUS.md` §6 for evidence and remaining gates).

## Start here (planning canon)
- [Master Blueprint V2](docs/NURAVEN_MASTER_BLUEPRINT_V2.md)
- [BRD + PRD V1](docs/BRD_PRD_V1.md)
- [Architecture, Data Model & API](docs/ARCHITECTURE_DATA_API.md)
- [UX, Customer Journey & Governance](docs/UX_CUSTOMER_JOURNEY_CONTENT_GOVERNANCE.md)
- [Roadmap, Release Gates & Cloudflare Pages Deployment](docs/ROADMAP_RELEASE_DEPLOYMENT.md)
- [OneShot Master System Prompt](docs/ONESHOT_MASTER_SYSTEM_PROMPT_AI_EXECUTOR.md)
- [Implementation status & test evidence](docs/IMPLEMENTATION_STATUS.md)

## What is implemented (v0.1.0)

| Area | Status |
|---|---|
| Hono + Vite + Cloudflare Pages app, SPA shell, design system | IMPLEMENTED |
| Public pages: landing, Tentang/status, Perpustakaan + detail, masukan | IMPLEMENTED |
| Auth: email+password (PBKDF2-SHA256, 50k iters), session cookies (hashed tokens) | IMPLEMENTED / TESTED |
| Learning plans, plan items, progress | IMPLEMENTED / TESTED |
| Journey plans, checklist templates, checklist items | IMPLEMENTED / TESTED |
| Private journal | IMPLEMENTED / TESTED |
| Export JSON, account deletion (typed confirmation) | IMPLEMENTED / TESTED |
| Admin content lifecycle + publish gate + review history + audit | IMPLEMENTED / TESTED |
| Rate limiting (D1 fixed window), CSRF origin check, CSP/security headers | IMPLEMENTED / TESTED |
| PWA manifest + service worker (shell only, never caches `/api/*`) | IMPLEMENTED |
| D1 migration + seed (honest labels, no published religious content) | IMPLEMENTED |
| Cloudflare Pages deployment | **BLOCKED — needs owner choice + approval** |
| Qualified religious content review | **NOT DONE — BLOCKED pending human reviewer** |
| Trademark/legal clearance | **UNVERIFIED** |

## Stack & architecture
- **Hono** (TypeScript) on **Cloudflare Pages** (`dist/_worker.js` + static assets from `public/`).
- **D1** (SQLite) for private relational data; **Zod** validation; no CMS, no external services, no AI.
- **Auth**: provider-neutral, own minimal implementation (no Clerk/third-party account needed).
  PBKDF2 iterations are capped at 50,000 to fit the Workers free-tier CPU budget — see `docs/SECURITY.md` notes in `src/lib/password.ts`.
- Frontend: dependency-free ES modules in `public/static/js/` (safe `html` tagged template escaping, hash-free path router), hand-written CSS.

## Data model
`users`, `sessions`, `content_items`, `content_reviews`, `learning_plans`, `plan_items`,
`journey_plans`, `checklist_templates`, `checklist_template_items`, `checklist_items`,
`journal_entries`, `feedback_reports`, `audit_events`, `rate_limits`
— see `migrations/0001_initial_schema.sql`.

Rules enforced in SQL/API: every private row is `user_id`-scoped; a public content
item must be `review_status='approved'` **and** `published_at IS NOT NULL` **and** have a
non-empty `reviewer_name`; `religious_sensitive` items additionally need ≥1 documented source.

## API overview (all JSON; errors `{error:{code,message,requestId}}`)
- Public: `GET /api/health`, `GET /api/content`, `GET /api/content/topics`, `GET /api/content/:slug`, `GET /api/checklist-templates`, `POST /api/feedback`
- Auth: `POST /api/auth/register` (only when `ALLOW_REGISTRATION=1`), `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `POST /api/auth/change-password`
- Workspace (auth required): `/api/learning-plans`, `/api/learning-plans/:id/items`, `/api/plan-items/:id`, `/api/journey-plans`, `/api/journey-plans/:id/checklist-items`, `/api/checklist-items/:id`, `/api/journal`, `/api/journal/:id`, `GET /api/account/export`, `DELETE /api/account`
- Admin (role gated): `/api/admin/content` (CRUD), `.../submit-review`, `.../review`, `.../publish`, `.../unpublish`, `.../archive`, `/api/admin/feedback`, `/api/admin/audit` (admin only)

## Local development
```bash
npm install
npm run build                                  # vite → dist/
npx wrangler d1 migrations apply nuraven-production --local
npx wrangler d1 execute nuraven-production --local --file=./seed.sql
pm2 start ecosystem.config.cjs                 # wrangler pages dev dist on :3000
npm run db:reset:local                         # reset + migrate + seed
```
Checks: `npm run typecheck`, `npm run lint`, `npm test` (58 tests), `npm run build`.

### Environment variables (bindings, never commit real values)
| Name | Purpose | Default |
|---|---|---|
| `DB` | D1 database binding | configured in `wrangler.jsonc` |
| `ALLOW_REGISTRATION` | `'1'` enables public sign-up | closed |
| `BOOTSTRAP_FIRST_USER_ADMIN` | `'1'` makes the first account admin | off |
| `ENVIRONMENT_NAME` | label returned by `/api/health` | `local` |

Copy `.env.example` → `.dev.vars` for local overrides (gitignored).

## Deployment (BYOK — owner Cloudflare account)
Cloudflare Pages project `nuraven`, production branch `main`, build `npm run build`,
output `dist`, D1 binding `DB` → `nuraven-production`
(`database_id` in `wrangler.jsonc`). Remote schema applied (`0001_initial_schema.sql`)
and seed imported (5 general items + 2 checklist templates; no religious item published).

```bash
npm run build
npx wrangler pages deploy dist --project-name nuraven --branch main
```

Production secrets (set via wrangler, never committed): `ENVIRONMENT_NAME=production`.
`ALLOW_REGISTRATION` and `BOOTSTRAP_FIRST_USER_ADMIN` are intentionally unset (sign-up closed).
See `docs/ROADMAP_RELEASE_DEPLOYMENT.md` for rollback and release gates.

## Status
Application code: IMPLEMENTED + TESTED (58/58 tests, typecheck, lint, build).
Deployment: LIVE on Cloudflare Pages via BYOK (owner's account) — see
`docs/IMPLEMENTATION_STATUS.md`. Not a public launch: qualified religious content review,
privacy/terms finalization and brand clearance remain pending.
