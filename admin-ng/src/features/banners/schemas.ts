import { z } from 'zod'

export const bannerPayloadSchema = z.object({
  title: z.string().refine((value) => value.trim().length > 0, 'Banner title is required'),
  titleEn: z.string().default(''),
  subtitle: z.string().default(''),
  subtitleEn: z.string().default(''),
  image: z.string().refine((value) => value.trim().length > 0, 'Banner image is required'),
  link: z.string().default(''),
  order: z.number().int().min(0, 'Order must be a non-negative integer').default(0),
  active: z.boolean().default(true),
})

export const bannerActivePayloadSchema = z.object({
  active: z.boolean(),
})

export const welcomeBannerPayloadSchema = z.object({
  image: z.string(),
})
