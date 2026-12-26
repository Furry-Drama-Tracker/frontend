import { useQuery } from '@tanstack/react-query'
import { fetchEpisodeVersionDiff, fetchEpisodeVersions } from './api'

export const episodeVersionKeys = {
  all: ['admin', 'episode-versions'] as const,
  list: (episodeId: string) => [...episodeVersionKeys.all, 'list', episodeId] as const,
  diff: (episodeId: string, fromVersion: number, toVersion: number) =>
    [...episodeVersionKeys.all, 'diff', episodeId, fromVersion, toVersion] as const,
}

export function useEpisodeVersionsQuery(episodeId: string) {
  return useQuery({
    queryKey: episodeVersionKeys.list(episodeId),
    queryFn: () => fetchEpisodeVersions(episodeId),
  })
}

export function useEpisodeVersionDiffQuery(
  episodeId: string,
  fromVersion?: number,
  toVersion?: number,
) {
  return useQuery({
    queryKey: episodeVersionKeys.diff(episodeId, fromVersion || 0, toVersion || 0),
    queryFn: () => fetchEpisodeVersionDiff(episodeId, fromVersion as number, toVersion as number),
    enabled: fromVersion !== undefined && toVersion !== undefined,
  })
}
