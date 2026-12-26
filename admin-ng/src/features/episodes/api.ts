import { http } from '../../api/http'
import {
  episodePayloadSchema,
  singleEpisodeOrderSchema,
  singleEpisodePayloadSchema,
} from './schemas'
import type {
  AdminEpisodePage,
  AdminEpisodeQuery,
  CreatorEpisodePage,
  Episode,
  EpisodeCreator,
  EpisodePayload,
  SingleEpisodeOrderUpdate,
  SingleEpisodePayload,
} from './types'

const EPISODES_ENDPOINT = '/api/episodes'
const CREATORS_ENDPOINT = '/api/admin/creators'

export function fetchAdminEpisodes(params: AdminEpisodeQuery): Promise<AdminEpisodePage> {
  const query: Record<string, string | number> = {
    page: params.page,
    limit: params.pageSize,
    sort: 'latest',
    order: 'desc',
  }
  if (params.search) query.search = params.search
  return http.get<AdminEpisodePage>(EPISODES_ENDPOINT, { params: query })
}

// Creator pages use the full list (the UI filters and paginates locally).
export async function fetchAllCreatorEpisodes(): Promise<Episode[]> {
  const all: Episode[] = []
  let page = 1
  let totalPages = 1
  do {
    const result = await http.get<CreatorEpisodePage>('/api/creator/my-episodes', {
      params: { page, limit: 100 },
    })
    all.push(...(result.list || []))
    totalPages = Number(result.totalPages) || 1
    page += 1
  } while (page <= totalPages && page <= 100)
  return all
}

export function fetchEpisodeDetail(id: string): Promise<Episode> {
  return http.get<Episode>(`${EPISODES_ENDPOINT}/${encodeURIComponent(id)}`, {
    params: { manage: 1 },
  })
}

export function fetchCreators(): Promise<EpisodeCreator[]> {
  return http.get<EpisodeCreator[]>(CREATORS_ENDPOINT)
}

export function createEpisode(payload: EpisodePayload): Promise<Episode> {
  return http.post<Episode>(EPISODES_ENDPOINT, episodePayloadSchema.parse(payload))
}

export function updateEpisode(id: string, payload: EpisodePayload): Promise<Episode> {
  return http.put<Episode>(
    `${EPISODES_ENDPOINT}/${encodeURIComponent(id)}`,
    episodePayloadSchema.parse(payload),
  )
}

export function deleteEpisode(id: string): Promise<{ message: string }> {
  return http.delete<{ message: string }>(`${EPISODES_ENDPOINT}/${encodeURIComponent(id)}`)
}

export function resubmitEpisode(id: string): Promise<unknown> {
  return http.post(`/api/episodes/${encodeURIComponent(id)}/resubmit`, {})
}

export function createSingleEpisode(
  episodeId: string,
  payload: SingleEpisodePayload,
): Promise<unknown> {
  return http.post(
    `/api/episodes/${encodeURIComponent(episodeId)}/episodes`,
    singleEpisodePayloadSchema.parse(payload),
  )
}

export function updateSingleEpisode(
  singleId: string,
  payload: SingleEpisodePayload,
): Promise<unknown> {
  return http.put(
    `/api/episodes/single/${encodeURIComponent(singleId)}`,
    singleEpisodePayloadSchema.parse(payload),
  )
}

export function deleteSingleEpisode(singleId: string): Promise<unknown> {
  return http.delete(`/api/episodes/single/${encodeURIComponent(singleId)}`)
}

// Reorder requests are sent in small batches to keep the backend load bounded.
export async function reorderSingleEpisodes(updates: SingleEpisodeOrderUpdate[]): Promise<void> {
  for (let i = 0; i < updates.length; i += 5) {
    await Promise.all(
      updates.slice(i, i + 5).map(({ id, episodeNumber, episodeLabel }) =>
        http.put(`/api/episodes/single/${encodeURIComponent(id)}`, {
          ...singleEpisodeOrderSchema.parse({ episodeNumber, episodeLabel }),
        }),
      ),
    )
  }
}
