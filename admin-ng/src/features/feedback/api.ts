import { http } from '../../api/http'
import { feedbackReplyPayloadSchema } from './schemas'
import type { Feedback, FeedbackPage, FeedbackQuery, FeedbackReplyPayload } from './types'

export function fetchFeedback(params: FeedbackQuery): Promise<FeedbackPage> {
  const query: Record<string, string | number> = {
    page: params.page,
    limit: params.limit,
  }
  if (params.status) query.status = params.status

  return http.get<FeedbackPage>('/api/feedback', { params: query })
}

export function replyFeedback(id: string, payload: FeedbackReplyPayload): Promise<Feedback> {
  return http.put<Feedback>(
    `/api/feedback/${encodeURIComponent(id)}`,
    feedbackReplyPayloadSchema.parse(payload),
  )
}
