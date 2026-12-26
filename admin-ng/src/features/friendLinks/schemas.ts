import { z } from 'zod'

export const friendLinkPayloadSchema = z.object({
  name: z.string().min(1),
  nameEn: z.string().optional(),
  url: z.string().min(1),
  logo: z.string().optional(),
  description: z.string().optional(),
  descriptionEn: z.string().optional(),
  order: z.number(),
  isActive: z.boolean(),
})

export const friendLinkReviewPayloadSchema = z.object({
  status: z.enum(['approved', 'rejected']),
})
