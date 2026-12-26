import { z } from 'zod'

const extraVideoSchema = z.object({
  kind: z.string().optional(),
  title: z.string().optional(),
  url: z.string().optional(),
  coverImage: z.string().optional(),
})

export const episodePayloadSchema = z.object({
  title: z.string().trim().min(1),
  titleEn: z.string(),
  description: z.string(),
  descriptionEn: z.string().optional(),
  coverImage: z.string().min(1),
  extraVideos: z.array(extraVideoSchema).optional(),
  totalEpisodes: z.number().int().nullable(),
  currentEpisodes: z.number().int().optional(),
  status: z.string(),
  category: z.array(z.string()),
  tags: z.array(z.string()),
  updateDay: z.string().optional(),
  premiereDate: z.string().nullable().optional(),
  hideCreator: z.boolean().optional(),
  customAuthors: z.array(z.string()).optional(),
  qqGroupLink: z.string().optional(),
  qqGroupNumber: z.string().optional(),
  changeSummary: z.string().optional(),
})

export const singleEpisodePayloadSchema = z.object({
  episodeNumber: z.number().int().min(1).optional(),
  episodeLabel: z.string().optional(),
  title: z.string().optional(),
  duration: z.string().optional(),
  coverImage: z.string().optional(),
  platformLinks: z.record(z.string(), z.any()).optional(),
  scheduledDate: z.string().nullable().optional(),
  isScheduled: z.boolean().optional(),
  noScheduledDate: z.boolean().optional(),
  releaseDate: z.string().nullable().optional(),
  linkReviewRevision: z.string().optional(),
})

export const singleEpisodeOrderSchema = z.object({
  episodeNumber: z.number().int().min(1),
  episodeLabel: z.string().optional(),
})
