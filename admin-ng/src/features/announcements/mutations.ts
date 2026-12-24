import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  createAnnouncement,
  deleteAnnouncement,
  sendAnnouncementEmail,
  sendAnnouncementNotification,
  updateAnnouncement,
} from './api'
import { announcementKeys } from './queries'
import type { AnnouncementPayload } from './types'

function useInvalidateAnnouncements() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: announcementKeys.all })
}

export function useCreateAnnouncement() {
  const invalidate = useInvalidateAnnouncements()
  return useMutation({
    mutationFn: (payload: AnnouncementPayload) => createAnnouncement(payload),
    onSuccess: invalidate,
  })
}

export function useUpdateAnnouncement() {
  const invalidate = useInvalidateAnnouncements()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: AnnouncementPayload }) =>
      updateAnnouncement(id, payload),
    onSuccess: invalidate,
  })
}

export function useDeleteAnnouncement() {
  const invalidate = useInvalidateAnnouncements()
  return useMutation({
    mutationFn: (id: string) => deleteAnnouncement(id),
    onSuccess: invalidate,
  })
}

export function useSendAnnouncementEmail() {
  const invalidate = useInvalidateAnnouncements()
  return useMutation({
    mutationFn: (id: string) => sendAnnouncementEmail(id),
    onSuccess: invalidate,
  })
}

export function useSendAnnouncementNotification() {
  const invalidate = useInvalidateAnnouncements()
  return useMutation({
    mutationFn: (id: string) => sendAnnouncementNotification(id),
    onSuccess: invalidate,
  })
}
