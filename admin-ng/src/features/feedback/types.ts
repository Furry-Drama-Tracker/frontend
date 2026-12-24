export type FeedbackStatus = 'pending' | 'read' | 'replied'

export interface Feedback {
  _id: string
  userId?: string
  username: string
  type: string
  content: string
  status: FeedbackStatus | string
  reply?: string
  createdAt: string
  __v?: number
}

export interface FeedbackPage {
  list: Feedback[]
  total: number
  page: number
  totalPages: number
}

export interface FeedbackQuery {
  page: number
  limit: number
  status?: string
}

export interface FeedbackReplyPayload {
  status: FeedbackStatus
  reply: string
}
