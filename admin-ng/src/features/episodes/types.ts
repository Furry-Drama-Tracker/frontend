export interface ExtraVideo {
  kind?: string
  title?: string
  url?: string
  coverImage?: string
}

export interface Episode {
  _id: string
  title: string
  titleEn?: string
  description?: string
  descriptionEn?: string
  coverImage?: string
  extraVideos?: ExtraVideo[]
  totalEpisodes?: number | null
  currentEpisodes?: number
  status?: string
  category?: string[]
  tags?: string[]
  updateDay?: string
  premiereDate?: string | null
  hideCreator?: boolean
  customAuthors?: Array<string | { _id?: string; username?: string }>
  qqGroupLink?: string
  qqGroupNumber?: string
  updatedAt?: string
  reviewStatus?: string
  reviewNote?: string
  hasPendingChanges?: boolean
  pendingChanges?: Record<string, any>
  pendingChangeSummary?: string
  allowedEditors?: Array<{ _id: string; username?: string }>
  episodes?: SingleEpisode[]
  episodeMediaEnabled?: boolean
  singleLinkReviewEnabled?: boolean
}

export interface SingleEpisode {
  _id: string
  episodeNumber: number
  episodeLabel?: string
  episodeLabelCustom?: string
  title?: string
  duration?: string
  coverImage?: string
  platformLinks?: Record<string, string>
  scheduledDate?: string | null
  isScheduled?: boolean
  releaseDate?: string | null
  linkReview?: {
    revision?: string
    coverImage?: string | null
    links?: Record<string, string>
  }
  [key: string]: any
}

export interface EpisodeCreator {
  _id: string
  username?: string
  accountId?: string
}

export interface AdminEpisodePage {
  episodes: Episode[]
  page?: number
  limit?: number
  total: number
  totalPages?: number
}

export interface CreatorEpisodePage {
  list: Episode[]
  page?: number
  limit?: number
  total: number
  totalPages?: number
}

export interface AdminEpisodeQuery {
  page: number
  pageSize: number
  search?: string
}

export interface EpisodePayload {
  title: string
  titleEn: string
  description: string
  descriptionEn?: string
  coverImage: string
  extraVideos?: ExtraVideo[]
  totalEpisodes: number | null
  currentEpisodes?: number
  status: string
  category: string[]
  tags: string[]
  updateDay?: string
  premiereDate?: string | null
  hideCreator?: boolean
  customAuthors?: string[]
  qqGroupLink?: string
  qqGroupNumber?: string
  changeSummary?: string
}

export interface SingleEpisodePayload {
  episodeNumber?: number
  episodeLabel?: string
  title?: string
  duration?: string
  coverImage?: string
  platformLinks?: Record<string, string>
  scheduledDate?: string | null
  isScheduled?: boolean
  noScheduledDate?: boolean
  releaseDate?: string | null
  linkReviewRevision?: string
  [key: string]: any
}

export interface SingleEpisodeOrderUpdate {
  id: string
  episodeNumber: number
  episodeLabel?: string
}
