import { z } from 'zod'

export const resolveReportPayloadSchema = z.object({
  status: z.enum(['resolved', 'dismissed']),
  resolveNote: z.string(),
})
