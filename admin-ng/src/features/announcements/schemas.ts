import { z } from 'zod'

// Final guard at the API boundary. The page performs the same title/content
// checks and converts the datetime-local fields before calling the API.
export const announcementPayloadSchema = z.object({
  title: z
    .string()
    .refine((value) => value.trim().length > 0, 'Announcement title is required'),
  titleEn: z.string().default(''),
  content: z
    .string()
    .refine((value) => value.trim().length > 0, 'Announcement content is required'),
  contentEn: z.string().default(''),
  type: z.enum(['info', 'warning', 'maintenance', 'update']).default('info'),
  showPopup: z.boolean().default(false),
  showBanner: z.boolean().default(false),
  sendNotification: z.boolean().default(false),
  sendEmail: z.boolean().default(false),
  dismissible: z.boolean().default(true),
  active: z.boolean().default(true),
  pinned: z.boolean().default(false),
  publishAt: z.string().optional(),
  expireAt: z.string().nullable(),
  link: z.string().default(''),
})
