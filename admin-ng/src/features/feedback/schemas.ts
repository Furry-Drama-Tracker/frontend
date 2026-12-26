import { z } from 'zod'

export const feedbackReplyPayloadSchema = z.object({
  status: z.enum(['pending', 'read', 'replied']),
  reply: z.string(),
})
