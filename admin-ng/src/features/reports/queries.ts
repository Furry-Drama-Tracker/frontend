import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { fetchReports } from './api'
import type { ReportQuery } from './types'

export const reportKeys = {
  all: ['admin', 'reports'] as const,
  list: (params: ReportQuery) => [...reportKeys.all, 'list', params] as const,
}

export function useReportsQuery(params: ReportQuery) {
  return useQuery({
    queryKey: reportKeys.list(params),
    queryFn: () => fetchReports(params),
    placeholderData: keepPreviousData,
  })
}
