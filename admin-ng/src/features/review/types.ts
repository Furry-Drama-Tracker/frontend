export interface ReviewEpisode {
  _id: string
  title: string
  titleEn?: string
  description?: string
  coverImage?: string
  totalEpisodes?: number | null
  currentEpisodes?: number
  status?: string
  category?: string[]
  tags?: string[]
  views?: number
  createdBy?: { _id?: string; username?: string }
  updatedAt?: string
  reviewStatus?: string
  reviewNote?: string
  hasPendingChanges?: boolean
  pendingChanges?: Record<string, any>
  pendingChangeSummary?: string
  extraVideos?: any[]
  allowedEditors?: Array<{ _id: string; username?: string }>
}

export interface PagedReview<T> {
  list: T[]
  page?: number
  limit?: number
  total: number
  totalPages?: number
}

export interface SingleLinkReview {
  _id: string
  seriesTitle?: string
  episodeLabel?: string
  episodeNumber?: number | string
  title?: string
  coverImage?: string
  platformLinks?: Record<string, string>
  linkReview: {
    revision: string
    coverImage?: string | null
    links?: Record<string, string>
  }
}

export interface ReviewCreator {
  _id: string
  username?: string
  accountId?: string
}

export interface ReviewPageParams {
  page: number
  pageSize: number
}

export interface ApproveReviewPayload {
  mediaReview: boolean
  note: string
  expectedUpdatedAt?: number
}

export interface RejectReviewPayload {
  note: string
  expectedUpdatedAt?: number
}

export interface AssignEditorPayload {
  editorId: string
}

export interface DecideSingleLinkPayload {
  mediaReview: boolean
  revision: string
  status: 'approved' | 'rejected'
  note: string
}
