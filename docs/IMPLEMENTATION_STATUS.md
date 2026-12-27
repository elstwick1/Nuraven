# NURAVEN — Implementation Status & Test Evidence (v0.1.0)

Status labels used: **IMPLEMENTED**, **TESTED**, **VERIFIED**, **UNVERIFIED**, **BLOCKED**, **NEEDS_APPROVAL**.

## 1. Repository audit (baseline before implementation)
- Repository: `https://github.com/elstwick1/nuraven`, default branch `main`.
- Baseline tree: `README.md` + 23 files in `docs/` only. **No application code, no
  `package.json`, no build config, no migrations, no CI, no deployment config.**
- No secrets, `.env`, or credentials were present in the repo.
- No Cloudflare project name was configured for this sandbox (`cloudflare_project_name` unset).
- Conclusion: greenfield implementation from the documented canon; existing docs were preserved
  unchanged (no overwrites/deletions).

### Conflicts reconciled
| Doc says | Reality / decision |
|---|---|
| `docs/16-...` suggests "Clerk Google sign-in (optional)" | Rp0-first: third-party auth would require an account/config. Implemented a provider-neutral minimal auth (PBKDF2 + hashed session cookies) with no external dependency. Clerk remains a documented future option. |
| `docs/ARCHITECTURE_DATA_API.md` suggests React + Zod | Chosen stack: Hono + TypeScript + Vite + Zod + D1, plain ES-module frontend (no framework bundle). Simpler, smaller, free-tier friendly. |
| BRD asks for "reviewer role with qualified human review" | No qualified reviewer exists. No religious item is published; seeds label review honestly as "Internal editorial check (not an independent review)". |
| Roadmap says "deploy after approval" | **Not deployed.** Two deploy paths exist in this environment; the owner must choose (see §6). |

## 2. Implemented surface
- **Backend (Hono, `src/`)**: `index.tsx` router/error boundary/security headers; `api/auth.ts`,
  `api/content.ts`, `api/workspace.ts`, `api/journal.ts`, `api/account.ts`, `api/feedback.ts`,
  `api/admin.ts`; `lib/{password,session,rate-limit,audit,middleware,validation,errors,ids}.ts`.
- **Data**: `migrations/0001_initial_schema.sql` (14 tables, FK cascades, indexes, CHECKs);
  `seed.sql` (5 published general items + 2 draft sensitive items + 2 checklist templates).
- **Frontend (`public/static/`)**: hand-written CSS design system; ES-module SPA
  (`app.js`, `core.js`, `session.js`, `views/{public,workspace,admin,common}.js`) with an
  escaping `html` tagged template, client-side router, toast region, focus styles, print styles.
- **PWA**: `manifest.webmanifest`, `sw.js` (shell-only cache; never caches `/api/*`), SVG icons.
- **Ops/dev**: `wrangler.jsonc`, `vitest.config.ts`, `ecosystem.config.cjs`, `scripts/lint.mjs`,
  `.env.example`, `.gitignore`.

## 3. Security & authorization controls (implemented)
- Passwords: PBKDF2-HMAC-SHA256, 50,000 iterations (free-tier CPU tradeoff, documented in code).
- Sessions: 32-byte random token in an HttpOnly/SameSite=Lax cookie; only SHA-256(token) stored.
- Ownership: every private query filters `user_id = <session user>`; cross-user access returns 404.
- Roles: `learner | editor | reviewer | admin`; editor ≠ reviewer; publish requires reviewer/admin.
- Publish gate in SQL + code: `approved` AND `reviewer_name` AND `reviewed_at`; sensitive items
  need ≥1 source; editing approved text reverts to `needs_review` and unpublishes.
- CSRF: same-origin `Origin`/`Sec-Fetch-Site` required on all state-changing API calls.
- Headers: CSP (self-only scripts), X-Frame-Options DENY, nosniff, Referrer-Policy, `no-store` on API.
- Rate limits (D1 fixed window) on register/login/change-password/feedback/account-delete.
- Audit log excludes journal bodies and secrets.

## 4. Tests actually run (environment: Cloudflare Workers pool via Miniflare, local)
| Command | Result |
|---|---|
| `npx tsc --noEmit` | PASS (0 errors) |
| `node scripts/lint.mjs` | PASS (no secret files/literals, no eval, no unsafe innerHTML) |
| `npx vitest run` | **PASS — 58/58 tests, 4 files** (`auth`, `ownership`, `publish-gate`, `workspace`) |
| `npm run build` | PASS — `dist/_worker.js` ~123 kB + static assets |
| Local D1 migrate + seed | PASS (28 statements) |
| Local smoke (`pm2` → wrangler pages dev :3000) | PASS — `/` 200, `/api/health` ok, `/api/content` 200 (5 items), `/static/css/app.css` 200, `/knowledge` 200 |

Test coverage by topic: registration/login/sessions/role guards; ownership & IDOR matrix for
plans, plan items, journeys, checklist items, journal; content visibility gate; full review
lifecycle incl. religious-source gate, edit-invalidates-approval, audit/review rows; validation
errors; export scope; account deletion confirmation; CSRF & security headers.

**Not run / not verified:** browser automation (E2E), screen-reader audit, Lighthouse/PWA
install audit on a real device, production D1 behaviour, load/performance testing.

## 5. Known limitations (honest)
- PBKDF2 50k iterations is below current OWASP guidance for high-value accounts.
- No email verification, no password reset flow (documented gap).
- No email notifications; no analytics.
- Offline mode serves the shell only; private data requires network.
- `reviewer_name` is self-asserted by a reviewer-role user; qualifications are not verified by
  the system and must be judged by the operator.
- Seed content is original general text; no religious content is published.

## 6. Deployment status — **DEPLOYED (BYOK, owner Cloudflare account)**

Owner selected the BYOK path (own Cloudflare account, API token entered in the Deploy panel)
and approved the GitHub push + Cloudflare deploy.

| Item | Value | Label |
|---|---|---|
| GitHub | https://github.com/elstwick1/Nuraven (`main`, commit `23a8c50` + this docs commit) | VERIFIED |
| Cloudflare Pages project | `nuraven` (production branch `main`) | VERIFIED |
| Production URL | https://nuraven.pages.dev | VERIFIED (smoke tested) |
| Latest deployment URL | https://9f4ea1bd.nuraven.pages.dev | VERIFIED |
| D1 database | `nuraven-production` — id `45fa7cda-de00-480e-bbcb-007586e440a5` | VERIFIED |
| Remote migration | `0001_initial_schema.sql` applied (28 statements) | VERIFIED |
| Seed import (remote) | 17 changes — 5 published general items, 2 draft religious_sensitive items (NOT published), 2 checklist templates | VERIFIED |
| Page secret | `ENVIRONMENT_NAME=production` (set via `wrangler pages secret put`) | VERIFIED (`/api/health`) |
| `ALLOW_REGISTRATION` / `BOOTSTRAP_FIRST_USER_ADMIN` | intentionally unset → public sign-up closed, no admin bootstrap | VERIFIED (register → 403) |

### Live smoke tests (2026-12-27, `curl` against https://nuraven.pages.dev)
| Check | Result |
|---|---|
| `GET /api/health` | 200 `{"ok":true,"service":"nuraven","environment":"production"}` PASS |
| `GET /api/content` | 200, 5 items (5 published general items) PASS |
| `GET /api/content/topics` | 200, journeys 2 / learning 1 / privacy 1 / reflection 1 PASS |
| `GET /api/checklist-templates` | 200, 2 templates + items PASS |
| `GET /api/content/umrah-preparation-overview` (draft, sensitive) | 404 — draft NOT leaked PASS |
| `GET /` and `/knowledge` | 200 text/html (SPA shell) PASS |
| `GET /static/css/app.css`, `/sw.js` | 200 PASS |
| Security headers | CSP, X-Frame-Options DENY, nosniff, Referrer-Policy, Permissions-Policy, `Cache-Control: no-store` on API PASS |
| `POST /api/auth/register` | 403 FORBIDDEN (sign-up closed) PASS |
| `POST /api/feedback` with cross-site `Origin` | 403 FORBIDDEN (CSRF origin check) PASS |
| Browser console on `/` | 0 console messages, correct page title PASS |

NOT verified on the live deployment: authenticated E2E in a browser, PWA install on a real
device, Lighthouse, screen reader, load testing, production D1 backup/restore drill.

### Still required before a public launch (NOT blockers for the private deployed site)
- Qualified human review for religious/sensitive content (currently unpublished drafts only).
- Privacy/terms page finalization; `correction_contact` placeholder is `nuraven.invalid`.
- `ALLOW_REGISTRATION` / `BOOTSTRAP_FIRST_USER_ADMIN` decision when the owner opens sign-up.
- Brand/trademark clearance; custom domain (not purchased).
- Rollback: Cloudflare Pages → Deployments → select previous deployment → "Rollback to this
  deployment"; D1 schema changes require a Time Travel bookmark (`wrangler d1 time-travel`).

## 7. Cost statement
Everything built runs on the Cloudflare free tier (Pages + D1). No paid service, domain,
registration, plan upgrade, or credit purchase was made. Vendor/plan limits were not re-verified
against current Cloudflare terms and remain **UNVERIFIED**.
