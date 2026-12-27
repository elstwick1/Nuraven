# NURAVEN — MASTER BUSINESS & PRODUCT BLUEPRINT v2

**Status:** Planning / blueprint. Not a launch authorization, legal clearance, religious endorsement, or production deployment.  
**Brand direction:** NURAVEN — *Faith, Knowledge & Meaningful Journeys* (working positioning; name/trademark clearance UNVERIFIED).  
**Operating constraint:** Rp0-first. No paid APIs, credits, domains, registrations, vendor lock-in, production migrations, or deployments without explicit approval.

## 1. Executive Summary

Nuraven is a faith-and-knowledge-centered digital ecosystem designed to help people prepare for meaningful journeys and structured learning. It can grow across educational content, journey preparation, academy/programs, and digital products. Its first product should solve a narrow, practical problem before attempting a broad marketplace or travel platform.

**V1 product:** private, mobile-first PWA for structured learning and journey preparation: user-created plans, preparation checklists, learning progress, private reflection journal, curated/reviewed resources, and print/export.  
**V1 is not:** a travel booking engine, payment processor, religious ruling/fatwa service, AI religious authority, public social network, or collection of sensitive passport/health/financial data.

Family travel business remains family-owned and separate. Nuraven may support it through content, digital tools, education, and partnership only with permission and clearly defined roles; do not imply ownership, exclusivity, or guaranteed revenue.

## 2. Vision, Mission, Principles

- **Vision:** make faith-informed learning and meaningful journeys easier to prepare for, understand, and reflect on.
- **Mission:** create trustworthy educational experiences and practical digital tools that connect knowledge, preparation, and lived experience.
- **Principles:** trust before growth; qualified review for religious content; privacy by default; user agency; transparent partnership; accessible design; evidence-based claims; simple MVP; reversible technology choices; zero-cost-first execution.
- **Brand promise (draft):** thoughtful knowledge and practical preparation for journeys that matter.
- **Tagline (draft):** Faith, Knowledge & Meaningful Journeys.

## 3. Brand & Portfolio Architecture

**Master brand:** NURAVEN.  
**Pillars:**
1. **Journeys** — preparation guides, itineraries/checklists, family and spiritual journey planning, reflection after journeys.
2. **Knowledge** — curated learning paths, articles, references, study resources, progress tracking.
3. **Academy** — cohorts, workshops, structured courses, educator-led programs (future; requires curriculum and instructor review).
4. **Digital** — PWA, downloadable guides, templates, tools, membership or partner products (future, validated before build).

Visual direction: premium, calm, serene, intellectual and warm; forest green, warm ivory, champagne gold; light/arch motif as a possible symbol; elegant serif headline plus modern readable sans-serif. Avoid generic AI gradients, excessive ornament, false heritage claims, and imagery that implies official religious endorsement.

Brand status register must track: name screening, domains, trademark search, copyright/IP, licenses, partner permissions, and public claims. Every item remains **UNVERIFIED** until supported by evidence. No claims of legal clearance or ownership based on a preliminary search.

## 4. Business Requirements (BRD)

### Business problem / opportunity
People preparing for meaningful trips or learning programs often rely on scattered messages, notes, generic checklists, and unstructured resources. A trusted, organized preparation and learning workspace can reduce missed steps and help users track readiness and progress.

### Target segments (hypotheses to validate)
- Individuals/families preparing for a meaningful trip.
- Learners seeking a structured, self-paced knowledge path.
- Educators/organizers who may later publish reviewed materials or programs.
- Family travel business as a potential partner/user, not assumed owner or exclusive customer.

### Business goals
- Validate a clear user problem and repeat usage with a small pilot.
- Establish trusted content governance and review process.
- Build a reusable product/IP foundation with low operating cost.
- Explore monetization only after evidence: paid downloadable guides, reviewed courses, partner referrals, optional membership, or B2B tools. No forecast or revenue guarantee without validated data.

### Success measures (initial hypotheses)
- Activation: user creates first plan/path and completes a first checklist or lesson.
- Readiness: percentage of active plans with checklist progress.
- Learning: lesson completion and return rate.
- Retention: users returning in 7/30 days.
- Trust: content review coverage, correction rate, support response time.
- Privacy/security: no critical incidents; deletion/export requests fulfilled.
- Cost: monthly operating cost within approved zero-cost/free-tier budget.
Targets to be set after baseline pilot; do not fabricate benchmark values.

### Scope
**MVP:** onboarding; account optional or Google auth only if required; dashboard; journey/learning plan CRUD; checklist CRUD; resource library with source and review metadata; progress; private notes/reflection; export/print; settings; feedback/report-content flow; admin content management with role-based access.

**Later:** partner portal; reviewed courses; downloadable premium products; group/family collaboration; analytics; payment/subscription; booking/referral integrations; multilingual content; AI-assisted summarization with source citations and qualified review. These require separate approval, risk assessment, and validation.

**Out of scope V1:** booking, ticketing, payments, visa/medical advice, religious rulings, AI fatwa, public user-generated content, social feed, location tracking, passport/ID storage, biometric data, emergency dispatch, or guarantees about travel providers.

## 5. Product Requirements (PRD)

### Personas
- **Planner:** wants a single place to organize preparation and see what's complete.
- **Learner:** wants a clear sequence of reviewed resources and progress.
- **Content editor/reviewer:** needs source metadata, draft/review/publish states, corrections and audit history.
- **Administrator/founder:** needs safe access control, product settings, content governance, and operational visibility without unnecessary user-data access.

### Core user stories
- As a planner, I can create a journey plan, add dates/notes/checklist items, and track completion.
- As a learner, I can choose a learning path, open resources, mark progress, and resume later.
- As a user, I can keep private reflections and export or delete them.
- As a user, I can see the source, reviewer status, and update date of educational content.
- As a user, I can report an error or request correction.
- As an editor, I can draft content, attach sources, request review, and publish only after approval.
- As an admin, I can manage roles and inspect audit events without exposing private journal contents by default.

### Functional requirements
- FR-01 Responsive mobile-first PWA and accessible navigation.
- FR-02 Create/read/update/archive plans and learning paths.
- FR-03 Checklist item CRUD, ordering, due date optional, completion state.
- FR-04 Resource catalog with title, type, language, source URL/citation, author/owner, review status, reviewed date, version and correction contact.
- FR-05 Progress tracking and resume state.
- FR-06 Private journal/notes, owner-only visibility, export and delete.
- FR-07 Authentication and server-side authorization if accounts are enabled.
- FR-08 Admin/editor roles, publishing workflow and audit trail.
- FR-09 Feedback and report/correction submission.
- FR-10 Data export and account deletion; retention policy disclosed.
- FR-11 Offline-friendly read access where feasible; no sensitive caching.
- FR-12 Clear status labels and no fake content, reviews, ratings or partner claims.

### Non-functional requirements
- Security: least privilege, server-side validation, secure sessions, CSRF/XSS protections as applicable, rate limiting, secret management, no secrets in client bundles.
- Privacy: collect minimum data; private-by-default; avoid sensitive travel/identity information; define retention/deletion; analytics opt-in or privacy-preserving.
- Accessibility: semantic HTML, keyboard operation, visible focus, contrast, labels, reduced-motion respect.
- Performance: lean mobile payloads, image optimization, cache public content only, graceful low-bandwidth use.
- Reliability: backups before production DB changes; documented restore process; error monitoring with minimal personal data.
- Maintainability: modular domain logic, typed contracts, migrations, tests, documentation.

## 6. UX Journey & Information Architecture

### Public journey
Discover Nuraven → understand trust/limitations → browse sample resources → choose “Prepare a journey” or “Start learning” → sign in only when saving progress is necessary → create first plan/path → guided checklist/lesson → dashboard/resume → feedback or export.

### Main navigation
Home / Dashboard / Journeys / Learning / Resources / Journal / Settings. Admin surfaces are role-gated and not shown to ordinary users.

### Key screens
1. Landing page: value proposition, pillars, how it works, trust/review policy, limitations, CTA.
2. Onboarding: choose intent, explain privacy, optional account, short setup.
3. Dashboard: active plan, next checklist, learning progress, recently reviewed resource.
4. Plan detail: summary, date range optional, checklist, notes, progress, export.
5. Learning path: sequence, resource cards, source/review labels, progress and resume.
6. Resource detail: content, citations/source, reviewer/date, correction link.
7. Journal: private entries, edit/delete/export; explicit privacy notice.
8. Settings: profile, privacy, export, delete account, notification preferences.
9. Admin content: drafts, sources, review queue, publish controls, correction history.

### UX principles
Use calm hierarchy, plain language, clear completion states, no manipulative urgency, no false religious authority, no hidden upsells, and explain why any personal data is requested.

## 7. Technical Architecture

### Recommended Rp0-first baseline
- **Frontend:** TypeScript + React or an existing repo-compatible framework; responsive PWA.
- **Hosting/API:** Cloudflare Pages and Workers (or Pages Functions if suitable).
- **Database:** Cloudflare D1 relational data for MVP, only after reviewing existing repo and free-tier/current limits.
- **Files:** R2 only if necessary; public reviewed assets separated from private user content.
- **Auth:** Clerk Google-only only if account management materially benefits MVP; alternatively a carefully reviewed minimal auth design. Never store passwords directly. Do not enable production auth before configuration and security review.
- **AI:** none in MVP. Later provider-neutral BYOK/adapter approach; no vendor-specific hard-coded dependency, no AI religious authority.
- **Email/notifications:** optional and deferred until a verified free provider and consent-based use case exist.

### Logical layers
1. Presentation: screens, components, accessible UI state.
2. Application: use cases, validation, permission checks, workflow orchestration.
3. Domain: Plan, ChecklistItem, LearningPath, Resource, Progress, JournalEntry, UserRole, ReviewRecord.
4. Data: repository interfaces, D1 implementation, migrations.
5. External adapters: auth, storage, analytics, email; disabled by default until approved.
6. Governance: audit events, content review, correction process, privacy controls.

### System flow
Browser/PWA → Worker API → auth/session validation → role and ownership check → application service → input validation → D1 repository → response DTO. Public reviewed resources may be cached; user plans/journals must not be publicly cached.

### Environment separation
Local/dev → preview/staging → production. Separate credentials and database bindings. Production migration/deployment requires explicit approval, backup, migration review, and rollback plan.

## 8. Data Model (initial)

- **users**: id, auth_provider_subject, display_name nullable, created_at, updated_at, status.
- **user_preferences**: user_id, locale, timezone nullable, privacy/notification preferences.
- **plans**: id, owner_user_id, title, plan_type, start_date nullable, end_date nullable, status, notes nullable, created_at, updated_at, archived_at nullable.
- **checklist_items**: id, plan_id, owner_user_id, title, description nullable, position, due_date nullable, completed_at nullable, created_at, updated_at.
- **learning_paths**: id, title, description, language, visibility, status, version, created_at, updated_at.
- **path_items**: id, path_id, resource_id, position, required_flag.
- **resources**: id, title, resource_type, language, content_or_url, source_reference, rights_status, review_status, reviewer_id nullable, reviewed_at nullable, version, correction_contact nullable, created_at, updated_at.
- **user_progress**: id, user_id, path_id, resource_id nullable, state, completed_at nullable, updated_at.
- **journal_entries**: id, owner_user_id, title nullable, body, created_at, updated_at; private by default.
- **content_reviews**: id, resource_id, reviewer_id, decision, notes, source_check, created_at.
- **feedback_reports**: id, reporter_user_id nullable, resource_id nullable, category, message, status, created_at, resolved_at nullable.
- **audit_events**: id, actor_user_id, action, entity_type, entity_id, minimal metadata, created_at.

Use UUID/opaque IDs, foreign keys, indexes on owner/status and relevant relations, timestamps, and migrations. Do not log journal body or sensitive fields. Data model must be adjusted after repo audit and threat modeling.

## 9. API & CRUD Contract (illustrative; finalize with implementation)

- `GET /api/me` — current user/session profile.
- `GET /api/plans` / `POST /api/plans` — list/create own plans.
- `GET /api/plans/:id` / `PATCH /api/plans/:id` / `DELETE /api/plans/:id` — owner-scoped plan operations; archive preferred over destructive delete where user expects recovery.
- `POST /api/plans/:id/checklist` / `PATCH /api/checklist/:id` / `DELETE /api/checklist/:id` — verify plan ownership on every call.
- `GET /api/learning-paths` / `GET /api/learning-paths/:id` — published content only for public users.
- `PUT /api/progress/:resourceId` — upsert own progress.
- `GET /api/journal` / `POST /api/journal` / `PATCH /api/journal/:id` / `DELETE /api/journal/:id` — owner-only, no admin browse by default.
- `POST /api/feedback` — rate-limited feedback/correction.
- `GET /api/export` and `DELETE /api/account` — authenticated, re-confirm destructive action.
- Admin: `/api/admin/resources`, `/api/admin/reviews`, `/api/admin/publish` — admin/editor role only, publish requires review state.

Use typed request/response schemas, pagination, consistent errors, server-side authorization, idempotency where appropriate, and versioned API contracts. Never trust client-supplied owner IDs or role claims.

## 10. Content, Religious Review & IP Governance

- Separate general planning content from religious instruction and rulings.
- Religious/fiqh content requires named qualified reviewer, documented sources, review date, scope, and correction process before publication.
- Never present AI output as a fatwa, scholarly consensus, or verified religious guidance.
- Preserve attribution, license and permission evidence for every third-party resource/media.
- Do not use family business name, images, stories, testimonials, personal data, or materials without explicit permission.
- Maintain a content register: ID, title, author, source, license, reviewer, status (DRAFT/IN_REVIEW/APPROVED/PUBLISHED/NEEDS_CORRECTION/RETIRED), version and audit trail.
- Status labels: FACT, OBSERVATION, HYPOTHESIS, UNVERIFIED, BLOCKED where helpful.

## 11. Security, Privacy & Compliance Checklist

- Threat model and data inventory before implementation.
- Minimize data collection; no passport, identity document, payment card, health record, precise location, or biometric collection in MVP.
- Enforce owner scoping and role authorization in server code and test it.
- Validate/normalize all input; parameterized queries; output escaping; secure headers; rate limits.
- Protect secrets in environment bindings; rotate if exposed; never commit `.env`.
- Secure auth callbacks, session lifecycle, CSRF protections, and logout.
- Journal is private, not indexed, not shared by default, and excluded from analytics/logs.
- Provide clear privacy notice, export/delete workflow, retention schedule, and contact for correction/privacy concerns.
- Review Indonesian privacy and consumer obligations with qualified counsel before collecting real user data or monetizing; this blueprint is not legal advice.
- Back up database before migrations; verify restore; document incident response and rollback.

## 12. Roadmap & Gates

### Phase 0 — Repo and evidence audit
Inspect code, existing docs, dependencies, secrets, branch, current deployment, and repo structure. Preserve working features. Produce gap report and confirmed/unverified register. **Gate:** baseline understood; no secrets exposed.

### Phase 1 — Discovery & validation
Interview/observe a small target-user pilot; validate preparation/learning pain, alternatives, willingness to return/pay, and family-partner boundaries. Test low-fidelity flow. **Gate:** evidence supports a focused MVP.

### Phase 2 — Canon & requirements
Approve brand wording, MVP scope, content review rules, privacy policy outline, roles, acceptance criteria, and risk register. **Gate:** unresolved decisions marked, not silently assumed.

### Phase 3 — UX/UI prototype
Mobile-first screens, design tokens, accessibility review, responsive prototype, usability checks. **Gate:** users can create plan/path and understand content trust status.

### Phase 4 — Foundation
Project structure, environment config, typed schemas, migrations, auth decision, CI not required unless explicitly chosen, tests and security baseline. **Gate:** dev/preview works, no production changes.

### Phase 5 — MVP implementation
Plans/checklists, learning/resource catalog, progress, private journal, export/delete, admin review workflow, feedback. **Gate:** feature acceptance tests and ownership/role tests pass.

### Phase 6 — Content readiness & QA
Review all educational/religious content, sources/licenses, accessibility, performance, security, privacy, mobile/low-bandwidth behavior. **Gate:** no critical/high unresolved defects; review records complete.

### Phase 7 — Pilot
Small opt-in pilot, consent, support and correction workflow, baseline metrics, cost monitoring. **Gate:** user value and safe operation evidenced.

### Phase 8 — Launch decision
Prepare release notes, rollback, privacy/terms, support, approved budget, and explicit deployment approval. **Gate:** founder approves launch; do not deploy automatically.

### Phase 9 — Productization & growth
Only after validation: paid guides/courses, partner support, membership, booking/referral integration, or multi-user features. Each gets separate PRD, economics, legal/content review and approval.

## 13. Risks & Mitigations

- **Religious misinformation:** qualified review, source provenance, correction process, no AI fatwa.
- **Brand/legal conflict:** name clearance UNVERIFIED; conduct proper search and counsel before launch.
- **Partner/ownership ambiguity:** written scope, permission, revenue/lead handling, data access, and branding agreements.
- **Privacy breach:** data minimization, private-by-default, server authorization, no sensitive documents, backups and incident plan.
- **Scope creep:** lock MVP; defer booking/payments/social/AI.
- **Low adoption:** discovery, pilot, track actual behavior, revise or stop.
- **Vendor/free-tier changes:** adapter design, cost checks, exportability, no unapproved paid dependencies.
- **Content licensing:** asset register and documented rights; remove disputed content promptly.

## 14. Acceptance Criteria

- User can create, edit, archive and view own plan; cannot access another user's plan.
- Checklist CRUD and completion persist reliably.
- Learning resource shows source, rights/review status and revision date.
- User progress resumes across sessions when signed in.
- Journal content is private and excluded from public APIs, admin browse, analytics and logs.
- User can export and delete account/data under documented rules.
- Admin/editor cannot publish content without approved review state.
- API input validation, auth, ownership, rate limiting and error states are tested.
- PWA is usable on narrow mobile screens, keyboard and screen-reader basics reviewed.
- No paid service, production migration, domain, public launch, or external partnership executed without explicit approval.
- Final report lists implementation evidence, test results, known gaps, cost, and deployment status honestly.

## 15. Genspark / Build Agent Execution Contract

1. Audit the repository first and read existing documentation; do not overwrite or delete existing work without review.
2. Produce an inventory and gap analysis, then reconcile this blueprint with actual code and repository canon.
3. Build docs before code: BRD, PRD, architecture, roadmap, UX journey, UI spec, data model, API contracts, security/privacy, content governance, partnership boundaries, risks, test plan, release checklist, and master execution prompt.
4. Use Cloudflare-first and Rp0-first; verify current limits and capabilities before selecting providers. Do not use paid services or consume credits without approval.
5. Keep AI absent from MVP; later integration must be provider-neutral/BYOK and never an authority for religious rulings.
6. Implement incrementally with tests, review existing dependencies, avoid unnecessary frameworks, and maintain mobile-first quality.
7. Do not deploy, change production data, purchase, register, or publish without explicit approval.
8. Report files changed, tests actually run and results, commit SHA only if created, deployment only if verified, cost, blockers, and next gate. Never claim completion without evidence.

## 16. Canonical Documentation Map

- `README.md` — project summary, scope and navigation.
- `docs/NURAVEN_MASTER_BLUEPRINT_V2.md` — consolidated master plan (this document).
- Existing focused docs should remain the source for detailed brand, PRD, architecture, UX, data/API, provider, security/privacy, governance, operations, roadmap, clearance and execution prompt topics. Reconcile overlaps; mark superseded drafts clearly rather than deleting history.

## 17. Current Status Register

| Area | Status | Notes |
|---|---|---|
| Brand positioning | DRAFT | NURAVEN direction retained; wording may evolve |
| Trademark/name clearance | UNVERIFIED | Not legal clearance |
| MVP scope | PROPOSED | Private learning + journey preparation PWA |
| Family travel partnership | BOUNDARY DEFINED, AGREEMENT UNVERIFIED | Family-owned business remains separate |
| Religious content review | REQUIRED / NOT YET EVIDENCED | Qualified review before publication |
| Architecture | PROPOSED | Confirm against repo and current Cloudflare limits |
| Budget | Rp0-first | No spend or paid service without approval |
| Production launch | BLOCKED pending gates | No deployment authorization in this document |

---

*Prepared as a planning blueprint. It is not legal, religious, travel, or financial advice and does not certify repository implementation or production readiness.*
