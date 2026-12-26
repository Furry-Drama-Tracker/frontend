import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { fetchApiUsage } from './api'

export const apiUsageKeys = {
  all: ['admin', 'api-usage'] as const,
  list: (days: number) => [...apiUsageKeys.all, days] as const,
}

export function useApiUsageQuery(days: number) {
  return useQuery({
    queryKey: apiUsageKeys.list(days),
    queryFn: () => fetchApiUsage(days),
    placeholderData: keepPreviousData,
  })
}
