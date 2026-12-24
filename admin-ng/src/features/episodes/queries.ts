import { keepPreviousData, useQuery } from '@tanstack/react-query'
import {
  fetchAdminEpisodes,
  fetchAllCreatorEpisodes,
  fetchCreators,
  fetchEpisodeDetail,
} from './api'
import type { AdminEpisodeQuery, Episode } from './types'

export const episodeKeys = {
  all: ['admin', 'episodes'] as const,
  adminList: (params: AdminEpisodeQuery) => [...episodeKeys.all, 'admin-list', params] as const,
  myList: () => [...episodeKeys.all, 'my-list'] as const,
  detail: (id: string) => [...episodeKeys.all, 'detail', id] as const,
  creators: () => [...episodeKeys.all, 'creators'] as const,
}

export function useAdminEpisodesQuery(params: AdminEpisodeQuery, enabled: boolean) {
  return useQuery({
    queryKey: episodeKeys.adminList(params),
    queryFn: () => fetchAdminEpisodes(params),
    placeholderData: keepPreviousData,
    enabled,
  })
}

export function useMyEpisodesQuery(enabled: boolean) {
  return useQuery({
    queryKey: episodeKeys.myList(),
    queryFn: fetchAllCreatorEpisodes,
    enabled,
  })
}

export function useEpisodeDetailQuery(id: string | undefined) {
  return useQuery({
    queryKey: episodeKeys.detail(id || ''),
    queryFn: () => fetchEpisodeDetail(id as string),
    enabled: !!id,
  })
}

export function useEpisodeCreatorsQuery(enabled: boolean) {
  return useQuery({
    queryKey: episodeKeys.creators(),
    queryFn: fetchCreators,
    enabled,
  })
}

// The creator list is complete in memory, so its search mirrors the old UI's
// local filter (title, description or category contains the keyword).
export function filterCreatorEpisodes(episodes: Episode[], search: string): Episode[] {
  const keyword = search.trim().toLowerCase()
  if (!keyword) return episodes
  return episodes.filter((episode) => {
    const title = String(episode.title || '').toLowerCase()
    const description = String(episode.description || '').toLowerCase()
    const categories = Array.isArray(episode.category)
      ? episode.category.some((category) => String(category).toLowerCase().includes(keyword))
      : false
    return title.includes(keyword) || description.includes(keyword) || categories
  })
}
