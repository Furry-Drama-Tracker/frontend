import { http } from '../../api/http'
import {
  approveReviewPayloadSchema,
  assignEditorPayloadSchema,
  decideSingleLinkPayloadSchema,
  rejectReviewPayloadSchema,
} from './schemas'
import type {
  ApproveReviewPayload,
  AssignEditorPayload,
  DecideSingleLinkPayload,
  PagedReview,
  RejectReviewPayload,
  ReviewCreator,
  ReviewEpisode,
  ReviewPageParams,
  SingleLinkReview,
} from './types'

const REVIEW_PENDING_ENDPOINT = '/api/review/pending'
const REVIEW_LINKS_ENDPOINT = '/api/review/single-links'
const REVIEW_ALL_ENDPOINT = '/api/review/all'
const REVIEW_CREATORS_ENDPOINT = '/api/admin/creators'

function pageQuery(params: ReviewPageParams) {
  return { page: params.page, limit: params.pageSize }
}

export function fetchPendingReviews(params: ReviewPageParams): Promise<PagedReview<ReviewEpisode>> {
  return http.get<PagedReview<ReviewEpisode>>(REVIEW_PENDING_ENDPOINT, {
    params: pageQuery(params),
  })
}

export function fetchSingleLinkReviews(
  params: ReviewPageParams,
): Promise<PagedReview<SingleLinkReview>> {
  return http.get<PagedReview<SingleLinkReview>>(REVIEW_LINKS_ENDPOINT, {
    params: pageQuery(params),
  })
}

export function fetchAllReviews(params: ReviewPageParams): Promise<PagedReview<ReviewEpisode>> {
  return http.get<PagedReview<ReviewEpisode>>(REVIEW_ALL_ENDPOINT, {
    params: pageQuery(params),
  })
}

// The assignment dropdown needs every episode, not just the current table page.
export async function fetchAllAssignableReviews(): Promise<ReviewEpisode[]> {
  const all: ReviewEpisode[] = []
  let page = 1
  let totalPages = 1
  do {
    const result = await fetchAllReviews({ page, pageSize: 100 })
    all.push(...(result.list || []))
    totalPages = Number(result.totalPages) || 1
    page += 1
  } while (page <= totalPages && page <= 100)
  return all
}

export function fetchReviewCreators(): Promise<ReviewCreator[]> {
  return http.get<ReviewCreator[]>(REVIEW_CREATORS_ENDPOINT)
}

export function approveReview(id: string, payload: ApproveReviewPayload) {
  return http.put(`/api/review/approve/${encodeURIComponent(id)}`, approveReviewPayloadSchema.parse(payload))
}

export function rejectReview(id: string, payload: RejectReviewPayload) {
  return http.put(`/api/review/reject/${encodeURIComponent(id)}`, rejectReviewPayloadSchema.parse(payload))
}

export function assignReviewEditor(episodeId: string, payload: AssignEditorPayload) {
  return http.put(
    `/api/review/assign-editor/${encodeURIComponent(episodeId)}`,
    assignEditorPayloadSchema.parse(payload),
  )
}

export function removeReviewEditor(episodeId: string, editorId: string) {
  return http.put(
    `/api/review/remove-editor/${encodeURIComponent(episodeId)}`,
    assignEditorPayloadSchema.parse({ editorId }),
  )
}

export function decideSingleLink(id: string, payload: DecideSingleLinkPayload) {
  return http.put(
    `/api/review/single-links/${encodeURIComponent(id)}`,
    decideSingleLinkPayloadSchema.parse(payload),
  )
}
