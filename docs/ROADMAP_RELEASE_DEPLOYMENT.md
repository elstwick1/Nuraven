# NURAVEN — Roadmap, Release Gates & Deployment
Status: execution plan only. A deploy is not authorized until account, secrets, service limits, and target are reviewed.

## Roadmap
### Phase 0 — Repo and product readiness
- Inspect existing repo, package manager, app code, docs, current deployment, secrets, and git history.
- Reconcile this blueprint with existing docs; preserve working assets.
- Confirm brand/legal status and content boundaries.
- Deliver: repo audit, gap list, approved architecture, no destructive changes.

### Phase 1 — Public foundation
- Responsive landing, brand system, About/scope, content taxonomy, sample placeholder clearly marked.
- Add accessibility baseline, SEO metadata, privacy/status copy.
- Gate: build/lint/typecheck; review wording and mobile screens.

### Phase 2 — Content library
- Content list/detail, search/filter, source references, review metadata.
- Admin draft/review/publish workflow or documented manual content pipeline.
- Gate: draft visibility tests and content review.

### Phase 3 — Private learner workspace
- Auth integration only after Clerk/project setup approved.
- Learning plans/progress, journey checklist, private journal.
- Server-side owner checks, schema migrations, export/delete.
- Gate: auth/authorization/privacy test matrix.

### Phase 4 — Polish and launch candidate
- PWA manifest, accessibility, performance, error states, backups/restore notes, support/contact process.
- Security review and smoke tests.
- Gate: owner approves content, privacy, service settings, and release.

### Phase 5 — Deploy
- Build locally or in approved environment.
- Deploy Cloudflare Pages using dashboard or Wrangler CLI after account authorization.
- Verify URL, routes, assets, forms/API, headers, and mobile layout.
- Record deployment URL, commit, timestamp, test evidence, rollback method.
- Do not claim deploy succeeded until the deployment result and live smoke test are confirmed.

## Release checklist
- [ ] Requirements and scope approved
- [ ] Build, lint, typecheck pass
- [ ] Tests pass and are documented
- [ ] No secret or .env committed
- [ ] Dependencies and licenses reviewed
- [ ] Private data authorization tested
- [ ] Religious/sensitive content reviewed by qualified reviewer
- [ ] Privacy notice and delete/export workflow ready
- [ ] Mobile, keyboard, contrast, error states checked
- [ ] Cloudflare account/target and free-tier limits confirmed
- [ ] Owner explicitly approves production deployment
- [ ] Rollback and recovery documented

## Manual Cloudflare Pages deployment
Option A — Git integration:
1. User/authorized operator connects the GitHub repo to Cloudflare Pages.
2. Select branch and build settings; confirm framework-specific build command/output directory after repo audit.
3. Configure required environment variables in Cloudflare dashboard; never put secrets in repo.
4. Deploy preview first; inspect build logs and smoke test.
5. Promote to production only with explicit approval.

Option B — Direct upload / Wrangler:
1. Install Wrangler in approved environment; authenticate through Cloudflare's own login flow.
2. Run project build and verify output directory.
3. Deploy using documented Wrangler Pages command appropriate to current project.
4. Verify deployment and domain configuration; no domain purchase/registration without approval.

## Rollback
- Keep last known-good commit and deployment record.
- Roll back using Cloudflare Pages deployment controls or redeploy prior commit.
- For D1 schema changes: backup/export first, explicit approval, migration plan and rollback limitations documented.
- No production database mutation in one-shot workflow without approval.

## Cost and account policy
- Free-tier-first, but do not assume current provider quotas or commercial eligibility.
- Check current Cloudflare/Clerk plan terms before launch.
- Any paid plan, add-on, domain, registration, or provider lock-in requires user approval.
