import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  approveCreatorProfile,
  rejectCreatorProfile,
  updateCreatorProfile,
} from './api'
import { creatorProfileKeys } from './queries'
import type { CreatorProfilePayload } from './types'

type ReviewCreatorProfileVariables =
  | { id: string; action: 'approve' }
  | { id: string; action: 'reject'; note: string }

function useInvalidateCreatorProfiles() {
  const queryClient = useQueryClient()
  return () =>
    queryClient.invalidateQueries({ queryKey: creatorProfileKeys.all })
}

export function useUpdateCreatorProfile() {
  const invalidate = useInvalidateCreatorProfiles()
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string
      payload: CreatorProfilePayload
    }) => updateCreatorProfile(id, payload),
    onSuccess: invalidate,
  })
}

export function useReviewCreatorProfile() {
  const invalidate = useInvalidateCreatorProfiles()
  return useMutation({
    mutationFn: (variables: ReviewCreatorProfileVariables) =>
      variables.action === 'approve'
        ? approveCreatorProfile(variables.id)
        : rejectCreatorProfile(variables.id, { note: variables.note }),
    onSuccess: invalidate,
  })
}
