# NURAVEN — Architecture, Data Model & API Contract
Status: proposed architecture; verify implementation before claiming shipped.

## Principles
Mobile-first PWA; simple modular monolith; provider-neutral interfaces; server-side authorization; minimum data; secure defaults; Rp0-first; no secrets in source control. Avoid microservices until measurable need exists.

## Proposed stack
- UI: TypeScript + React + Vite (or framework chosen by build agent after checking repo).
- Hosting: Cloudflare Pages for static PWA; Pages Functions or Workers for API where needed.
- Database: Cloudflare D1 if private relational data is required; start with static/local prototype only if auth and persistence are not configured.
- Auth: Clerk Google sign-in only after user config approval; otherwise gated demo or no-auth public content. Never fake production auth.
- File assets: static assets initially; R2 only if approved and needed.
- Validation: Zod or equivalent; migrations checked into repo.
- Tests: unit + API authorization + smoke + build/lint/typecheck.
- No GitHub Actions/CI-CD required. Document manual build and deploy steps.
- No paid provider or production service activation without explicit approval.

## Logical components
1. Public site / marketing pages
2. Content catalog and article/module renderer
3. Private learner workspace
4. Journey checklist and plan manager
5. Reflection journal (private)
6. Admin content lifecycle
7. API / server functions
8. Auth adapter and role/ownership policy
9. Export/print service
10. Logging, error handling, privacy operations

## Data model (suggested)
- users: id, auth_provider_subject, role, created_at, status
- content_items: id, slug, title, summary, body, topic, audience, source_refs_json, review_status, reviewer_id nullable, reviewed_at nullable, version, published_at nullable, created_at, updated_at
- learning_plans: id, user_id, title, description nullable, created_at, updated_at
- plan_items: id, plan_id, content_item_id nullable, custom_title, position, completed_at nullable
- journey_plans: id, user_id, title, destination_category nullable, start_date nullable, end_date nullable, notes nullable, created_at, updated_at
- checklist_templates: id, title, category, version, published, created_at
- checklist_items: id, template_id nullable, journey_plan_id nullable, user_id, label, position, completed_at nullable
- journal_entries: id, user_id, title nullable, body, created_at, updated_at
- audit_events: id, actor_id nullable, action, entity_type, entity_id, created_at; exclude journal contents and secrets

## Data rules
- User-owned tables include user_id or derive ownership through verified parent relation.
- Enforce ownership in API/server functions on every read/write.
- Role values: learner, editor, reviewer, admin; least privilege.
- Public content only when review_status=approved AND published_at is set.
- Review status enum: draft, needs_review, approved, rejected, archived.
- Journal private by default; admin cannot casually browse private content.
- Do not store passport number, payment card, precise live location, medical information, or unnecessary travel details.

## API contract (REST-like; implementation may use framework-native routes)
- GET /api/content?topic=&q=&page= — published content only
- GET /api/content/:slug — published content; admin/editor can inspect drafts through protected route
- POST /api/learning-plans — create own plan
- GET /api/learning-plans — list own plans
- PATCH /api/learning-plans/:id — update own plan
- DELETE /api/learning-plans/:id — delete own plan
- POST /api/journey-plans — create own plan
- GET/PATCH/DELETE /api/journey-plans/:id — ownership required
- POST /api/journey-plans/:id/checklist-items — add own checklist item
- PATCH/DELETE /api/checklist-items/:id — ownership via parent or user_id
- GET/POST /api/journal — own entries only
- PATCH/DELETE /api/journal/:id — own entry only
- POST /api/export — export current user's allowed data
- Admin content endpoints: create/update/review/publish/archive; reviewer/admin role checks.

## Error format
{ "error": { "code": "VALIDATION_ERROR|UNAUTHORIZED|FORBIDDEN|NOT_FOUND|CONFLICT|INTERNAL", "message": "Safe user-facing text", "requestId": "opaque-id" } }
Never expose stack traces, tokens, provider secrets, or private record contents in errors.

## Security checklist
- Verify auth token/session server-side.
- Deny by default; role and ownership checks per endpoint.
- Validate input and limit payload sizes.
- Rate-limit auth and write routes where supported.
- CSRF/CORS policy appropriate to deployment; secure cookies where used.
- Secrets via provider environment/secret store; never commit .env.
- Content Security Policy and security headers.
- Avoid logging personal journal content.
- Data export/delete process documented.
- Dependency review and lockfile; no abandoned/unnecessary packages.

## Architecture decision records
ADR-001: PWA-first, no native app in v1.
ADR-002: Modular monolith, not microservices.
ADR-003: Content approval lifecycle; sensitive content never self-publishes.
ADR-004: Cloudflare-first hosting; provider choices remain gated by free-tier and account readiness.
ADR-005: Family travel business remains separate; partnership only by agreement.
