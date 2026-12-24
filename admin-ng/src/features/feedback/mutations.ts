import { useMutation, useQueryClient } from '@tanstack/react-query'
import { replyFeedback } from './api'
import { feedbackKeys } from './queries'
import type { FeedbackReplyPayload } from './types'

export function useReplyFeedback() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: FeedbackReplyPayload }) =>
      replyFeedback(id, payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: feedbackKeys.all }),
  })
}
