# NURAVEN — Business Requirements & Product Requirements (V1)
Status: PLANNING / UNVERIFIED. Not a launch approval.

## Product definition
NURAVEN — Faith, Knowledge & Meaningful Journeys. A serene, premium, mobile-first private learning and journey-preparation PWA. Initial product supports structured knowledge, trip/umrah preparation checklists, personal learning progress, private reflection, vetted resource links, and printable/exportable plans.

## Business requirements
- Build a reusable digital IP/product, not a one-off demo.
- Rp0-first: free tiers and open standards; no purchase, paid API, domain, registration, or lock-in without explicit approval.
- Partner/family travel business remains independently owned. Nuraven is a potential content/tool/support partner only under explicit agreement.
- Religious content must be reviewed by qualified people before public release; product must not present itself as a religious authority.
- Keep v1 simple enough for a solo founder to operate and maintain.
- Build an accessible, privacy-conscious foundation that can later support content, academy, and digital products.

## Goals / non-goals
Goals: private account space, content library, learning plan, progress, journey-preparation checklist, reflection journal, export/print, admin content workflow, responsive PWA.
Non-goals v1: travel booking, payments, itinerary marketplace, collecting passport/identity/health data, AI fatwa, automated religious rulings, public social feed, partner ownership claims, native mobile app.

## Personas
1. Learner / traveler: wants calm, clear preparation and learning.
2. Returning learner: needs saved progress, plans, and notes.
3. Content editor: drafts and organizes resources.
4. Reviewer: checks sensitive/religious content and marks review status.
5. Admin/founder: manages access, content lifecycle, and operational health.

## Functional requirements
- Public landing page with accurate positioning, privacy summary, and clear product status.
- Sign-in only if private workspace features are enabled; use managed auth provider only after account/config approval.
- Learning modules: title, description, topic, audience, source references, review status, version, publish date.
- Journey plans: user-created title, date range optional, destination category optional; no passport or itinerary PII.
- Checklists: create/edit/reorder/check/uncheck; template copy; local/private user ownership.
- Progress: module completion and checklist state.
- Reflection journal: private entries, edit/delete, export; never public by default.
- Search/filter content; accessible empty/loading/error states.
- Admin: draft/review/publish/archive workflow with role checks.
- Export/print: readable printable plan and user data export.
- Privacy: delete account/data workflow documented; minimal logs; no analytics requiring consent in v1.

## Acceptance criteria
- Mobile-first layout usable at 360px wide and desktop.
- Keyboard accessible, visible focus, semantic headings/forms, contrast-conscious palette.
- Every private record is authorized server-side by owner; UI-only protection is insufficient.
- Draft/review content cannot appear as public/published content.
- CRUD operations have validation, loading, success, failure, and empty states.
- No fabricated religious authority, source, partnership, booking, or legal status claims.
- Build/lint/typecheck/test pass; deployment only after explicit production configuration approval.
- PWA installability and offline behavior are documented; do not claim offline sync unless implemented and tested.

## MVP scope priority
P0: brand/landing, responsive shell, content taxonomy, reviewed resource pages, privacy and status copy.
P1: auth and private dashboard, learning plans/progress, checklists.
P2: private journal, export/print, admin review workflow.
P3: search, accessibility polish, PWA metadata, operational monitoring.

## Risks / mitigations
- Religious misinformation: review gates, source references, disclaimers, no AI rulings.
- Partner/ownership confusion: written boundaries and neutral language.
- Sensitive data exposure: data minimization, ownership checks, export/delete.
- Free-tier limits: avoid promises of scale; document limits and migration path.
- Scope creep: booking/payment/community excluded from v1.
