export interface TrashEpisode {
  _id: string
  title: string
  titleEn?: string
  coverImage?: string
  trashReason?: 'rejected' | 'deleted' | string
  trashNote?: string
  trashBy?: { username?: string }
  trashAt?: string
}

export interface TrashPage {
  list: TrashEpisode[]
  page: number
  limit: number
  total: number
  totalPages: number
}

export interface EpisodeVersion {
  _id: string
  version: number
  changeSummary?: string
  changedBy?: { username?: string }
  createdAt?: string
}
