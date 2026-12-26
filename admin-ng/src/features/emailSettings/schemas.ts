import { z } from 'zod'

// Final guard at the API boundary. The test-email form sends every field as a
// string exactly as entered (port and fromName may be empty).
export const emailTestPayloadSchema = z.object({
  host: z.string(),
  port: z.string(),
  user: z.string(),
  pass: z.string(),
  fromName: z.string(),
  to: z.string(),
})
