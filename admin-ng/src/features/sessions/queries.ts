import { useQuery } from '@tanstack/react-query'
import { fetchAdminSessions } from './api'

export const adminSessionKeys = {
  all: ['admin', 'sessions'] as const,
}

export function useAdminSessionsQuery() {
  return useQuery({
    queryKey: adminSessionKeys.all,
    queryFn: fetchAdminSessions,
  })
}
