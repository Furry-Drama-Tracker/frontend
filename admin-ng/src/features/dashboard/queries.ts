import { useQuery } from '@tanstack/react-query'
import { fetchPendingCounts } from './api'

export const dashboardKeys = {
  all: ['admin', 'dashboard'] as const,
  pendingCounts: () => [...dashboardKeys.all, 'pending-counts'] as const,
}

export function usePendingCountsQuery(enabled = true) {
  return useQuery({
    queryKey: dashboardKeys.pendingCounts(),
    queryFn: fetchPendingCounts,
    enabled,
    // The dashboard used to refetch pending-count badges on every mount; the
    // default 10s staleTime would keep an old count after resolving an item.
    staleTime: 0,
  })
}
