import { keepPreviousData, useQuery } from '@tanstack/react-query'
import {
  fetchEpisodeTrash,
  fetchEpisodeVersions,
} from './api'

export const episodeTrashKeys = {
  all: ['admin', 'episode-trash'] as const,
  list: (params: { page: number; pageSize: number }) =>
    [...episodeTrashKeys.all, 'list', params] as const,
  versions: (id: string) => [...episodeTrashKeys.all, 'versions', id] as const,
}

export function useEpisodeTrashQuery(params: { page: number; pageSize: number }) {
  return useQuery({
    queryKey: episodeTrashKeys.list(params),
    queryFn: () => fetchEpisodeTrash(params),
    placeholderData: keepPreviousData,
  })
}

export function useEpisodeVersionsQuery(id: string | undefined) {
  return useQuery({
    queryKey: episodeTrashKeys.versions(id || ''),
    queryFn: () => fetchEpisodeVersions(id as string),
    enabled: !!id,
  })
}
