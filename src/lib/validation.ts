import { z } from 'zod'

/** Shared input validation schemas. All user input is validated server-side. */

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, 'Email is required.')
  .max(254, 'Email is too long.')
  .email('Enter a valid email address.')

export const registerSchema = z.object({
  email: emailSchema,
  password: z.string().min(10, 'Password must be at least 10 characters.').max(200),
  displayName: z.string().trim().max(80).optional().default(''),
})

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Password is required.').max(200),
})

const isoDate = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD.')
  .refine((v) => !Number.isNaN(Date.parse(`${v}T00:00:00Z`)), 'Enter a real date.')

/* ---------- Learning plans ---------- */

export const createLearningPlanSchema = z.object({
  title: z.string().trim().min(1, 'Title is required.').max(160),
  description: z.string().trim().max(2000).optional().default(''),
})

export const updateLearningPlanSchema = z
  .object({
    title: z.string().trim().min(1).max(160).optional(),
    description: z.string().trim().max(2000).optional(),
    archived: z.boolean().optional(),
  })
  .refine((v) => Object.keys(v).length > 0, 'Nothing to update.')

export const createPlanItemSchema = z.object({
  title: z.string().trim().min(1, 'Title is required.').max(200),
  contentItemId: z.string().trim().min(1).max(64).nullable().optional(),
})

export const updatePlanItemSchema = z
  .object({
    title: z.string().trim().min(1).max(200).optional(),
    completed: z.boolean().optional(),
    position: z.number().int().min(0).max(10000).optional(),
  })
  .refine((v) => Object.keys(v).length > 0, 'Nothing to update.')

/* ---------- Journey plans + checklist ---------- */

export const createJourneyPlanSchema = z.object({
  title: z.string().trim().min(1, 'Title is required.').max(160),
  destinationCategory: z.string().trim().max(80).optional().default(''),
  startDate: isoDate.nullable().optional(),
  endDate: isoDate.nullable().optional(),
  notes: z.string().trim().max(4000).optional().default(''),
  templateId: z.string().trim().max(64).nullable().optional(),
})

export const updateJourneyPlanSchema = z
  .object({
    title: z.string().trim().min(1).max(160).optional(),
    destinationCategory: z.string().trim().max(80).optional(),
    startDate: isoDate.nullable().optional(),
    endDate: isoDate.nullable().optional(),
    notes: z.string().trim().max(4000).optional(),
    archived: z.boolean().optional(),
  })
  .refine((v) => Object.keys(v).length > 0, 'Nothing to update.')

export const createChecklistItemSchema = z.object({
  label: z.string().trim().min(1, 'Label is required.').max(200),
})

export const updateChecklistItemSchema = z
  .object({
    label: z.string().trim().min(1).max(200).optional(),
    completed: z.boolean().optional(),
    position: z.number().int().min(0).max(10000).optional(),
  })
  .refine((v) => Object.keys(v).length > 0, 'Nothing to update.')

/* ---------- Journal ---------- */

export const createJournalSchema = z.object({
  title: z.string().trim().max(160).optional().default(''),
  body: z.string().trim().min(1, 'Write something first.').max(10000),
})

export const updateJournalSchema = z
  .object({
    title: z.string().trim().max(160).optional(),
    body: z.string().trim().min(1).max(10000).optional(),
  })
  .refine((v) => Object.keys(v).length > 0, 'Nothing to update.')

/* ---------- Feedback ---------- */

export const feedbackSchema = z.object({
  category: z.enum(['general', 'correction', 'content_error', 'accessibility', 'privacy', 'other']).default('general'),
  message: z.string().trim().min(5, 'Please describe the issue.').max(4000),
  contentItemId: z.string().trim().max(64).nullable().optional(),
})

/* ---------- Admin content ---------- */

export const createContentSchema = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(3)
    .max(80)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and hyphens.'),
  title: z.string().trim().min(3).max(200),
  summary: z.string().trim().max(600).optional().default(''),
  body: z.string().trim().min(10).max(30000),
  topic: z.string().trim().min(2).max(60).default('general'),
  audience: z.string().trim().max(60).default('general'),
  sensitivity: z.enum(['general', 'religious_sensitive']).default('general'),
  sourceRefs: z
    .array(z.object({ label: z.string().trim().min(1).max(300), url: z.string().trim().max(500).optional().default('') }))
    .max(20)
    .optional()
    .default([]),
  correctionContact: z.string().trim().max(200).optional().default(''),
})

export const updateContentSchema = z
  .object({
    title: z.string().trim().min(3).max(200).optional(),
    summary: z.string().trim().max(600).optional(),
    body: z.string().trim().min(10).max(30000).optional(),
    topic: z.string().trim().min(2).max(60).optional(),
    audience: z.string().trim().max(60).optional(),
    sensitivity: z.enum(['general', 'religious_sensitive']).optional(),
    sourceRefs: z
      .array(z.object({ label: z.string().trim().min(1).max(300), url: z.string().trim().max(500).optional().default('') }))
      .max(20)
      .optional(),
    correctionContact: z.string().trim().max(200).optional(),
  })
  .refine((v) => Object.keys(v).length > 0, 'Nothing to update.')

export const reviewDecisionSchema = z.object({
  decision: z.enum(['approved', 'rejected', 'changes_requested']),
  reviewerName: z.string().trim().min(2, 'Reviewer name is required.').max(120),
  sourceCheck: z.string().trim().max(1000).optional().default(''),
  notes: z.string().trim().max(2000).optional().default(''),
})

/** Parse a JSON body with a schema; throws a VALIDATION_ERROR with a safe message. */
export function parseWith<T extends z.ZodTypeAny>(schema: T, data: unknown): z.infer<T> {
  const result = schema.safeParse(data)
  if (!result.success) {
    const first = result.error.issues[0]
    throw new ValidationError(first ? `${first.path.join('.') || 'request'}: ${first.message}` : 'Invalid request.')
  }
  return result.data
}

import { HttpError } from './errors'
export class ValidationError extends HttpError {
  constructor(message: string) {
    super('VALIDATION_ERROR', message)
  }
}
