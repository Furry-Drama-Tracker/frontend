import { z } from 'zod'

export const creatorProfilePayloadSchema = z.object({
  displayName: z.string(),
  avatar: z.string(),
  bio: z.string(),
  socialLinks: z.record(z.string(), z.string()),
  qqGroupLink: z.string(),
})

export const rejectCreatorProfilePayloadSchema = z.object({
  note: z.string(),
})
