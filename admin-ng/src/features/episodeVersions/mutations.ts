import { useMutation, useQueryClient } from '@tanstack/react-query'
import { rollbackEpisodeVersion } from './api'
import { episodeVersionKeys } from './queries'

export function useRollbackEpisodeVersion() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ episodeId, version }: { episodeId: string; version: number }) =>
      rollbackEpisodeVersion(episodeId, version),
    onSuccess: (_data, variables) =>
      queryClient.invalidateQueries({
        queryKey: episodeVersionKeys.list(variables.episodeId),
      }),
  })
}
