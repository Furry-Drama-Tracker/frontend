import { z } from 'zod'

// Final guard at the API boundary. The page serializes the about / settings /
// i18n form objects into the `content` string before saving.
export const siteContentUpdatePayloadSchema = z.object({
  title: z.string(),
  content: z.string(),
})
