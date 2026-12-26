import { http } from '../../api/http'
import type { EpisodeVersionDiff, EpisodeVersionEntry } from './types'

export async function fetchEpisodeVersions(episodeId: string): Promise<EpisodeVersionEntry[]> {
  const payload = await http.get<{ versions?: EpisodeVersionEntry[] }>(
    `/api/versions/${encodeURIComponent(episodeId)}`,
  )
  return payload?.versions || []
}

export function fetchEpisodeVersionDiff(
  episodeId: string,
  fromVersion: number,
  toVersion: number,
): Promise<EpisodeVersionDiff[]> {
  return http.get<EpisodeVersionDiff[]>(
    `/api/versions/${encodeURIComponent(episodeId)}/diff/${fromVersion}/${toVersion}`,
  )
}

export function rollbackEpisodeVersion(episodeId: string, version: number): Promise<unknown> {
  return http.post(
    `/api/versions/${encodeURIComponent(episodeId)}/rollback/${version}`,
  )
}
