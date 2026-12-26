import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  createEpisode,
  createSingleEpisode,
  deleteEpisode,
  deleteSingleEpisode,
  reorderSingleEpisodes,
  resubmitEpisode,
  updateEpisode,
  updateSingleEpisode,
} from './api'
import { episodeKeys } from './queries'
import type {
  EpisodePayload,
  SingleEpisodeOrderUpdate,
  SingleEpisodePayload,
} from './types'

function useInvalidateEpisodes() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: episodeKeys.all })
}

export function useCreateEpisode() {
  const invalidate = useInvalidateEpisodes()
  return useMutation({
    mutationFn: (payload: EpisodePayload) => createEpisode(payload),
    onSettled: invalidate,
  })
}

export function useUpdateEpisode() {
  const invalidate = useInvalidateEpisodes()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: EpisodePayload }) =>
      updateEpisode(id, payload),
    onSettled: invalidate,
  })
}

export function useDeleteEpisode() {
  const invalidate = useInvalidateEpisodes()
  return useMutation({
    mutationFn: (id: string) => deleteEpisode(id),
    onSettled: invalidate,
  })
}

export function useResubmitEpisode() {
  const invalidate = useInvalidateEpisodes()
  return useMutation({
    mutationFn: (id: string) => resubmitEpisode(id),
    onSettled: invalidate,
  })
}

export function useCreateSingleEpisode() {
  const invalidate = useInvalidateEpisodes()
  return useMutation({
    mutationFn: ({ episodeId, payload }: { episodeId: string; payload: SingleEpisodePayload }) =>
      createSingleEpisode(episodeId, payload),
    onSettled: invalidate,
  })
}

export function useUpdateSingleEpisode() {
  const invalidate = useInvalidateEpisodes()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: SingleEpisodePayload }) =>
      updateSingleEpisode(id, payload),
    onSettled: invalidate,
  })
}

export function useDeleteSingleEpisode() {
  const invalidate = useInvalidateEpisodes()
  return useMutation({
    mutationFn: (id: string) => deleteSingleEpisode(id),
    onSettled: invalidate,
  })
}

export function useReorderSingleEpisodes() {
  const invalidate = useInvalidateEpisodes()
  return useMutation({
    mutationFn: (updates: SingleEpisodeOrderUpdate[]) => reorderSingleEpisodes(updates),
    onSettled: invalidate,
  })
}
