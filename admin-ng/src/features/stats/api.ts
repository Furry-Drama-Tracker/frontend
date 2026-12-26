import { http } from '../../api/http'
import type {
  ActivityHeatmapItem,
  EpisodeLifecycleItem,
  RealtimeStats,
  StatsOverview,
  StatsPeriod,
} from './types'

const STATS_ENDPOINT = '/api/stats'

export function fetchStatsOverview(period?: StatsPeriod): Promise<StatsOverview> {
  return http.get<StatsOverview>(
    `${STATS_ENDPOINT}/overview`,
    period ? { params: { period } } : undefined,
  )
}

export function fetchRealtimeStats(): Promise<RealtimeStats> {
  return http.get<RealtimeStats>(`${STATS_ENDPOINT}/realtime`)
}

export function fetchActivityHeatmap(): Promise<ActivityHeatmapItem[]> {
  return http.get<ActivityHeatmapItem[]>(`${STATS_ENDPOINT}/activity-heatmap`)
}

export function fetchEpisodeLifecycle(): Promise<EpisodeLifecycleItem[]> {
  return http.get<EpisodeLifecycleItem[]>(`${STATS_ENDPOINT}/episode-lifecycle`)
}
