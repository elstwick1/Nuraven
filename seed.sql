-- NURAVEN — seed data (local development / preview only)
-- HONESTY NOTE:
--   * No qualified religious reviewer exists yet. Therefore NO item with
--     sensitivity = 'religious_sensitive' is published in this seed.
--   * Published items below are GENERAL education/planning content that received an
--     INTERNAL editorial check only. reviewer_name is explicitly labelled as such;
--     it is not an independent or qualified religious review.
--   * These are original summaries written for this seed, not copied source material.

INSERT OR IGNORE INTO content_items
  (id, slug, title, summary, body, topic, audience, sensitivity, source_refs_json,
   review_status, reviewer_name, reviewed_at, version, published_at, correction_contact, author_name)
VALUES
(
  'c-0001', 'prepare-a-journey-plan',
  'Preparing a journey plan: the basics',
  'A calm, step-by-step way to turn a big trip into a clear, manageable checklist.',
  'A journey plan is simply a written answer to three questions: what needs to happen, when, and who is responsible.

Start by listing the phases: before departure, the days you travel, and the first days after arrival. Under each phase, write only the actions you can actually control. Anything that depends on another party (a provider, an agent, a family member) should be written as "confirm with ..." rather than assumed.

Then give each item one owner and, where useful, a date. Items without an owner are the ones that quietly get missed.

Finally, review the plan a week before travel and remove anything that no longer applies. A short, current checklist is more useful than a long, stale one.',
  'journeys', 'general', 'general',
  '[]',
  'approved', 'Internal editorial check (not an independent review)', '2026-01-01T00:00:00Z', 1,
  '2026-01-01T00:00:00Z', 'feedback@nuraven.invalid (placeholder — confirm contact before launch)', 'Nuraven editorial'
),
(
  'c-0002', 'learning-in-small-sessions',
  'Learning in small, repeatable sessions',
  'Why short, regular study sessions beat long, rare ones — and how to plan them.',
  'Consistent, short sessions are easier to sustain than rare long ones. A practical pattern is 20–30 minutes, three to four times a week, at the same time of day.

For each session, decide one small outcome in advance: read a section, write three lines of reflection, or review a previous note. Completing a small outcome keeps momentum and makes progress visible.

Keep a single place for your notes. Reflections you write in your own words are usually more valuable later than copied text.

If you miss a session, simply continue at the next one. The plan should serve you, not the other way round.',
  'learning', 'general', 'general',
  '[]',
  'approved', 'Internal editorial check (not an independent review)', '2026-01-01T00:00:00Z', 1,
  '2026-01-01T00:00:00Z', 'feedback@nuraven.invalid (placeholder — confirm contact before launch)', 'Nuraven editorial'
),
(
  'c-0003', 'keeping-private-notes-private',
  'Keeping your private notes private',
  'What "private by default" means in Nuraven, and what you should not store here.',
  'Private means: journal entries and plans belong to your account, are only returned to you when signed in, and are not listed publicly or shown to administrators by default.

Private also means you should keep sensitive documents out of any notes field. Do not store passport numbers, identity documents, payment card details, health records, or live location in Nuraven. Use a dedicated, secure service for those.

You can export your data at any time and delete your account from Settings. Deletion removes your plans, checklists and journal entries.',
  'privacy', 'general', 'general',
  '[]',
  'approved', 'Internal editorial check (not an independent review)', '2026-01-01T00:00:00Z', 1,
  '2026-01-01T00:00:00Z', 'feedback@nuraven.invalid (placeholder — confirm contact before launch)', 'Nuraven editorial'
),
(
  'c-0004', 'before-you-travel-a-checklist',
  'Before you travel: a general preparation checklist',
  'A general-purpose checklist template you can copy into your own journey plan and adapt.',
  'This is a general preparation checklist. It is not legal, medical, immigration, or religious advice. Always confirm requirements with official sources for your situation.

Copy these items into your own journey plan and edit them freely:

1. Confirm travel dates and the return date with everyone travelling.
2. Confirm document validity directly with the official issuing authority.
3. Write down the booking references and where each confirmation is stored.
4. Agree a simple family check-in routine for travel days.
5. Prepare a short packing list and review it a week before departure.
6. List any appointments or errands that must be completed before leaving.
7. Set aside a quiet block of time for rest before a long journey.',
  'journeys', 'general', 'general',
  '[]',
  'approved', 'Internal editorial check (not an independent review)', '2026-01-01T00:00:00Z', 1,
  '2026-01-01T00:00:00Z', 'feedback@nuraven.invalid (placeholder — confirm contact before launch)', 'Nuraven editorial'
),
(
  'c-0005', 'writing-a-reflection-entry',
  'Writing a short reflection entry',
  'A simple three-line structure for a private journal entry.',
  'A reflection does not need to be long. Three lines are enough:

1. What happened today?
2. What did I notice or learn?
3. What would I like to do differently?

Write in your own words and keep it honest rather than polished. The entry is private to your account and can be exported or deleted whenever you choose.',
  'reflection', 'general', 'general',
  '[]',
  'approved', 'Internal editorial check (not an independent review)', '2026-01-01T00:00:00Z', 1,
  '2026-01-01T00:00:00Z', 'feedback@nuraven.invalid (placeholder — confirm contact before launch)', 'Nuraven editorial'
),
(
  'c-0101', 'umrah-preparation-overview',
  'Umrah preparation overview (DRAFT — awaiting qualified review)',
  'Placeholder draft for a structured umrah preparation overview. NOT PUBLISHED: awaiting a qualified human reviewer.',
  'This item is intentionally unpublished. Religious/sensitive content must be written or checked by a qualified human reviewer with named sources, a review date and a correction path before it can be published.

Nuraven does not issue religious rulings and does not use automated systems to produce rulings. This draft exists only to demonstrate the review workflow in the admin area.',
  'journeys', 'general', 'religious_sensitive',
  '[{"label":"To be supplied by the qualified reviewer","url":""}]',
  'needs_review', NULL, NULL, 1,
  NULL, NULL, 'Nuraven editorial'
),
(
  'c-0102', 'step-by-step-worship-practice',
  'Step-by-step practice guide (DRAFT — awaiting qualified review)',
  'Placeholder draft for practice-related content. NOT PUBLISHED: requires qualified human review.',
  'This item is intentionally unpublished and unverified. It must not be shown as public content until a qualified reviewer has documented sources, scope and review date.',
  'learning', 'general', 'religious_sensitive',
  '[{"label":"To be supplied by the qualified reviewer","url":""}]',
  'draft', NULL, NULL, 1,
  NULL, NULL, 'Nuraven editorial'
);

-- Checklist templates (general planning templates; published=1 only for non-religious ones)
INSERT OR IGNORE INTO checklist_templates (id, title, category, version, published) VALUES
  ('t-0001', 'General journey preparation', 'journeys', 1, 1),
  ('t-0002', 'Learning plan starter', 'learning', 1, 1);

INSERT OR IGNORE INTO checklist_template_items (id, template_id, label, position) VALUES
  ('ti-0001', 't-0001', 'Confirm travel dates with everyone travelling', 0),
  ('ti-0002', 't-0001', 'Confirm document requirements with the official authority', 1),
  ('ti-0003', 't-0001', 'Save booking references in a single place', 2),
  ('ti-0004', 't-0001', 'Draft a packing list and review it a week before', 3),
  ('ti-0005', 't-0001', 'Arrange a quiet rest period before a long journey', 4),
  ('ti-0006', 't-0002', 'Choose one topic to study this month', 0),
  ('ti-0007', 't-0002', 'Schedule three short study sessions per week', 1),
  ('ti-0008', 't-0002', 'Write a short reflection after each session', 2);
