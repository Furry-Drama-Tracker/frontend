import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { fetchFeedback } from './api'
import type { FeedbackQuery } from './types'

export const feedbackKeys = {
  all: ['admin', 'feedback'] as const,
  list: (params: FeedbackQuery) => [...feedbackKeys.all, 'list', params] as const,
}

export function useFeedbackQuery(params: FeedbackQuery) {
  return useQuery({
    queryKey: feedbackKeys.list(params),
    queryFn: () => fetchFeedback(params),
    placeholderData: keepPreviousData,
  })
}
