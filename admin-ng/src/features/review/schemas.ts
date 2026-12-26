import { z } from 'zod'

export const approveReviewPayloadSchema = z.object({
  mediaReview: z.boolean(),
  note: z.string(),
  expectedUpdatedAt: z.number().optional(),
})

export const rejectReviewPayloadSchema = z.object({
  note: z.string().min(1),
  expectedUpdatedAt: z.number().optional(),
})

export const assignEditorPayloadSchema = z.object({
  editorId: z.string().min(1),
})

export const decideSingleLinkPayloadSchema = z.object({
  mediaReview: z.boolean(),
  revision: z.string().min(1),
  status: z.enum(['approved', 'rejected']),
  note: z.string(),
})
