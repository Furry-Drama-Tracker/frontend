import { keepPreviousData, useQuery } from '@tanstack/react-query'
import {
  fetchAllAssignableReviews,
  fetchAllReviews,
  fetchPendingReviews,
  fetchReviewCreators,
  fetchSingleLinkReviews,
} from './api'
import type { ReviewPageParams } from './types'

export const reviewKeys = {
  all: ['admin', 'reviews'] as const,
  pending: (params: ReviewPageParams) => [...reviewKeys.all, 'pending', params] as const,
  links: (params: ReviewPageParams) => [...reviewKeys.all, 'single-links', params] as const,
  episodes: (params: ReviewPageParams) => [...reviewKeys.all, 'all', params] as const,
  assignable: () => [...reviewKeys.all, 'assignable'] as const,
  creators: () => [...reviewKeys.all, 'creators'] as const,
}

export function usePendingReviewsQuery(params: ReviewPageParams, enabled: boolean) {
  return useQuery({
    queryKey: reviewKeys.pending(params),
    queryFn: () => fetchPendingReviews(params),
    placeholderData: keepPreviousData,
    enabled,
  })
}

export function useSingleLinkReviewsQuery(params: ReviewPageParams) {
  return useQuery({
    queryKey: reviewKeys.links(params),
    queryFn: () => fetchSingleLinkReviews(params),
    placeholderData: keepPreviousData,
  })
}

export function useAllReviewsQuery(params: ReviewPageParams, enabled: boolean) {
  return useQuery({
    queryKey: reviewKeys.episodes(params),
    queryFn: () => fetchAllReviews(params),
    placeholderData: keepPreviousData,
    enabled,
  })
}

export function useAssignableReviewsQuery(enabled: boolean) {
  return useQuery({
    queryKey: reviewKeys.assignable(),
    queryFn: fetchAllAssignableReviews,
    enabled,
  })
}

export function useReviewCreatorsQuery() {
  return useQuery({
    queryKey: reviewKeys.creators(),
    queryFn: fetchReviewCreators,
  })
}
