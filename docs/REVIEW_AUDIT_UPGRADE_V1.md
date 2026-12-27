# NURAVEN — Repo Audit, Review & Upgrade Plan
**Audit date:** 2026-12-27 | **Branch:** main | **Commit:** 2c0c228c752bf1d6db60873fbef3479110ecf195
**Scope:** repository tree, README, PRD, architecture, implementation-status evidence, package scripts, selected auth/session/security/config files. This is a remote source review, not a fresh local execution or penetration test.

## Executive verdict
**A substantial MVP codebase exists; it is not yet production-launch-ready.** The repository tree includes a Hono/TypeScript/Vite app, D1 migration and seed, public pages, auth/workspace/admin APIs, tests, PWA shell, and implementation evidence. README reports 58/58 tests, typecheck/lint/build and local smoke passing; those are prior-run evidence, not rerun in this audit. No Cloudflare deployment is verified.

## Strengths verified in source/tree
- Real app structure rather than documentation-only prototype.
- Public content and user-owned workspace records are separated.
- Tests target auth, ownership/IDOR, content publish gate, and workspace.
- Content publishing has review-state gates; sensitive items require sources.
- PWA shell cache excludes /api; API responses use no-store.
- MVP needs no AI service or paid external provider.
- README accurately flags deployment, qualified review and brand clearance as blocked/unverified.

## Priority findings / improvements
### P0 — before public production launch
1. **Auth maturity:** no email verification or password reset per implementation-status doc; PBKDF2 50,000 iterations is a documented free-tier compromise below current high-value-account guidance. Decide between low-risk invite-only pilot and managed/stronger auth after cost/config review. Do not silently raise CPU cost or buy a service.
2. **Admin bootstrap and registration:** verify ALLOW_REGISTRATION and BOOTSTRAP_FIRST_USER_ADMIN production behavior; ensure one-time admin bootstrap cannot be reopened or abused. Keep sign-up closed until reviewed.
3. **D1 production config:** wrangler.jsonc has local-dev-placeholder; real D1 ID, production config, backup and restore test are required. Never run remote migrations without approval and backup.
4. **Reviewer trust:** app enforces reviewer role and records reviewer name, but does not verify real-world qualifications. Manually verify reviewer credentials; publish no religious/sensitive claims until independently reviewed.
5. **Legal/privacy:** add and review Terms, Privacy Notice, data retention, contact/support, content disclaimer, account deletion behavior and Indonesian-market legal checks. Do not claim compliance or trademark clearance.
6. **Operations:** define backup schedule, D1 restore drill, incident response, admin recovery, monitoring/alerting and rollback. No production operations are evidenced.

### P1 — high-value quality enhancements
- Add email verification and safe password reset if self-managed auth remains: token expiry, one-use storage, rate limits, enumeration-safe responses and tests.
- Add session revocation controls, expiry cleanup and admin recovery procedure.
- Add security tests for registration bootstrap race, brute force, session fixation/rotation, malformed/missing Origin, cookie flags, admin privilege changes, draft leakage, export/delete lifecycle.
- Review same-origin writes: current logic allows writes with no Origin and no Sec-Fetch-Site header. Assess compatibility; prefer rejecting missing browser provenance for cookie-authenticated writes or using synchronizer token/stronger scheme, with tests.
- Confirm rate-limit correctness under concurrency/shared D1 and failure behavior.
- Add automated accessibility checks, real-browser E2E, 360px/320px layout checks, keyboard/screen-reader review, Lighthouse/PWA install test.
- Add dependency audit and license inventory; pin/refresh dependencies in controlled PRs.
- Add error/request ID visibility, admin audit search/filter and safe export formats if useful.

### P2 — product/market enhancement
- Guided first-run onboarding: choose learning goal, create first plan, explain privacy/status.
- Empty-state examples and editable checklist templates, progress recap, accessible print/export.
- Content source cards with source type, author, reviewed-by label, date, version and correction path.
- Landing CTA: “Join pilot / request access” rather than fake signup or booking.
- Feedback form and small private pilot before growth claims or monetization.
- Keep journey prep and Islamic learning clearly separated into reviewed content areas; no automated fatwa, booking, payment, passport/health collection or public journal in v1.

## Release gates
- **G0 Code review:** repository scan, threat model, secrets scan, dependency review.
- **G1 Local quality:** typecheck, lint, tests, build, migrations + seed, smoke, E2E and accessibility evidence.
- **G2 Preview:** separate D1, closed registration, no sensitive/published religious content, security headers and mobile smoke.
- **G3 Pilot:** privacy/terms approved, admin/reviewer procedure, backups and rollback tested, support contact and feedback path.
- **G4 Public release:** production DB configured/backed up; owner approves deploy; content independently reviewed; legal/brand status accurate.

## Status snapshot
| Item | Status |
|---|---|
| App source in repo | IMPLEMENTED (tree confirms) |
| Prior test evidence | REPORTED PASS in docs; not rerun during this audit |
| Current commit | VERIFIED from Git tree |
| Production D1 ID/config | BLOCKED / placeholder |
| Cloudflare deployment | NOT DEPLOYED per README |
| Qualified religious reviewer | BLOCKED / not identified |
| Trademark/legal clearance | UNVERIFIED |
| Production readiness | NOT READY |

## Recommended execution order
1. Run tests and security/accessibility/dependency audit from clean checkout.
2. Resolve auth and admin bootstrap decision; close registration by default.
3. Complete legal/privacy/ops checklists and reviewer process.
4. Provision preview D1 and run migrations only after backup/approval.
5. Deploy preview, verify, invite small pilot, collect feedback.
6. Production release only after owner approval and all gates pass.
