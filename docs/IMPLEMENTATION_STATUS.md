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

## 6. Deployment status
- **BLOCKED / NEEDS_APPROVAL.** Nothing was deployed. Two path options exist for this project:
  (a) Genspark-managed hosted deploy, (b) the owner's own Cloudflare account via Wrangler (BYOK).
  The owner must choose a path and approve production deployment.
- Required before production: `wrangler.jsonc` `database_id` for the real D1 (BYOK path),
  `ALLOW_REGISTRATION` / `BOOTSTRAP_FIRST_USER_ADMIN` decision, privacy/terms copy,
  qualified content review, trademark clearance.

## 7. Cost statement
Everything built runs on the Cloudflare free tier (Pages + D1). No paid service, domain,
registration, plan upgrade, or credit purchase was made. Vendor/plan limits were not re-verified
against current Cloudflare terms and remain **UNVERIFIED**.
