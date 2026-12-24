import { z } from 'zod'

// Final guard at the API boundary. Field names/types match the payload the
// page has always sent to PUT /api/creator-profile/my-profile.
export const myCreatorProfilePayloadSchema = z.object({
  displayName: z.string(),
  avatar: z.string(),
  bio: z.string(),
  socialLinks: z.record(z.string(), z.string()),
  qqGroupLink: z.string(),
})
