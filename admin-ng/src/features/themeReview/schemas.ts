import { z } from 'zod'

export const themeReviewPayloadSchema = z.object({
  action: z.enum(['approve', 'reject']),
  note: z.string(),
  expectedUpdatedAt: z.number().int().optional(),
})
