import { useMutation, useQueryClient } from '@tanstack/react-query'
import { purgeEpisode, restoreEpisode } from './api'
import { episodeTrashKeys } from './queries'

function useInvalidateEpisodeTrash() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: episodeTrashKeys.all })
}

export function useRestoreEpisode() {
  const invalidate = useInvalidateEpisodeTrash()
  return useMutation({
    mutationFn: (id: string) => restoreEpisode(id),
    onSuccess: invalidate,
  })
}

export function usePurgeEpisode() {
  const invalidate = useInvalidateEpisodeTrash()
  return useMutation({
    mutationFn: (id: string) => purgeEpisode(id),
    onSuccess: invalidate,
  })
}
