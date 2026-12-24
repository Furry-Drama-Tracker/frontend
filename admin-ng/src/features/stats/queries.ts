import { keepPreviousData, useQuery } from '@tanstack/react-query'
import {
  fetchActivityHeatmap,
  fetchEpisodeLifecycle,
  fetchRealtimeStats,
  fetchStatsOverview,
} from './api'
import type { StatsPeriod } from './types'

export const statsKeys = {
  all: ['admin', 'stats'] as const,
  overview: (period?: StatsPeriod) => [...statsKeys.all, 'overview', period ?? null] as const,
  realtime: () => [...statsKeys.all, 'realtime'] as const,
  activityHeatmap: () => [...statsKeys.all, 'activity-heatmap'] as const,
  episodeLifecycle: () => [...statsKeys.all, 'episode-lifecycle'] as const,
}

export function useStatsOverviewQuery(period?: StatsPeriod) {
  return useQuery({
    queryKey: statsKeys.overview(period),
    queryFn: () => fetchStatsOverview(period),
    placeholderData: keepPreviousData,
  })
}

export function useRealtimeStatsQuery() {
  return useQuery({
    queryKey: statsKeys.realtime(),
    queryFn: fetchRealtimeStats,
    // The analytics card refreshed /api/stats/realtime every 30s even while the
    // tab was in the background; keep that realtime behaviour.
    staleTime: 0,
    refetchInterval: 30_000,
    refetchIntervalInBackground: true,
  })
}

export function useActivityHeatmapQuery() {
  return useQuery({
    queryKey: statsKeys.activityHeatmap(),
    queryFn: fetchActivityHeatmap,
  })
}

export function useEpisodeLifecycleQuery() {
  return useQuery({
    queryKey: statsKeys.episodeLifecycle(),
    queryFn: fetchEpisodeLifecycle,
  })
}
