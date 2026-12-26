import { http } from '../../api/http'
import type { EpisodeVersion, TrashPage } from './types'

export function fetchEpisodeTrash(params: { page: number; pageSize: number }): Promise<TrashPage> {
  return http.get<TrashPage>('/api/episode-trash', {
    params: { page: params.page, limit: params.pageSize },
  })
}

export function restoreEpisode(id: string): Promise<unknown> {
  return http.put(`/api/episode-trash/${encodeURIComponent(id)}/restore`, {})
}

export function purgeEpisode(id: string): Promise<{ message: string }> {
  return http.delete<{ message: string }>(`/api/episode-trash/${encodeURIComponent(id)}`)
}

export function fetchEpisodeVersions(id: string): Promise<EpisodeVersion[]> {
  return http.get<EpisodeVersion[]>(`/api/episode-trash/${encodeURIComponent(id)}/versions`)
}
