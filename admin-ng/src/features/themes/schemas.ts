import { z } from 'zod'

export const themePayloadSchema = z.object({
  name: z
    .string()
    .refine((value) => value.trim().length > 0, 'Theme name is required')
    .refine((value) => value.length <= 30, 'Theme name must be at most 30 characters'),
  description: z.string().max(200, 'Theme description must be at most 200 characters'),
  wallpaperUrl: z.string().min(1, 'Theme wallpaper is required'),
  wallpaperThumb: z.string(),
  accentColor: z.string(),
})

export const themeCreatePayloadSchema = themePayloadSchema.extend({
  isSystem: z.boolean(),
})

export const themeAdminPayloadSchema = z.object({
  isSystem: z.boolean().optional(),
  enabled: z.boolean().optional(),
  isDefault: z.boolean().optional(),
})
