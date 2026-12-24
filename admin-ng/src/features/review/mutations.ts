import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  approveReview,
  assignReviewEditor,
  decideSingleLink,
  rejectReview,
  removeReviewEditor,
} from './api'
import { reviewKeys } from './queries'
import type {
  ApproveReviewPayload,
  DecideSingleLinkPayload,
  RejectReviewPayload,
} from './types'

function useInvalidateReviews() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: reviewKeys.all })
}

export function useApproveReview() {
  const invalidate = useInvalidateReviews()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: ApproveReviewPayload }) =>
      approveReview(id, payload),
    onSettled: invalidate,
  })
}

export function useRejectReview() {
  const invalidate = useInvalidateReviews()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: RejectReviewPayload }) =>
      rejectReview(id, payload),
    onSettled: invalidate,
  })
}

export function useAssignReviewEditor() {
  const invalidate = useInvalidateReviews()
  return useMutation({
    mutationFn: ({ episodeId, editorId }: { episodeId: string; editorId: string }) =>
      assignReviewEditor(episodeId, { editorId }),
    onSettled: invalidate,
  })
}

export function useRemoveReviewEditor() {
  const invalidate = useInvalidateReviews()
  return useMutation({
    mutationFn: ({ episodeId, editorId }: { episodeId: string; editorId: string }) =>
      removeReviewEditor(episodeId, editorId),
    onSettled: invalidate,
  })
}

export function useDecideSingleLink() {
  const invalidate = useInvalidateReviews()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: DecideSingleLinkPayload }) =>
      decideSingleLink(id, payload),
    onSettled: invalidate,
  })
}
