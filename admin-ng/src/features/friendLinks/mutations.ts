import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  createFriendLink,
  deleteFriendLink,
  updateFriendLink,
  updateFriendLinkStatus,
} from './api'
import { friendLinkKeys } from './queries'
import type {
  FriendLinkPayload,
  FriendLinkReviewPayload,
} from './types'

function useInvalidateFriendLinks() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: friendLinkKeys.all })
}

export function useCreateFriendLink() {
  const invalidate = useInvalidateFriendLinks()
  return useMutation({
    mutationFn: (payload: FriendLinkPayload) => createFriendLink(payload),
    onSuccess: invalidate,
  })
}

export function useUpdateFriendLink() {
  const invalidate = useInvalidateFriendLinks()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: FriendLinkPayload }) =>
      updateFriendLink(id, payload),
    onSuccess: invalidate,
  })
}

export function useUpdateFriendLinkStatus() {
  const invalidate = useInvalidateFriendLinks()
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string
      payload: FriendLinkReviewPayload
    }) => updateFriendLinkStatus(id, payload),
    onSuccess: invalidate,
  })
}

export function useDeleteFriendLink() {
  const invalidate = useInvalidateFriendLinks()
  return useMutation({
    mutationFn: (id: string) => deleteFriendLink(id),
    onSuccess: invalidate,
  })
}
