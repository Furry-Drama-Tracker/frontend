import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { fetchAuditLogs } from './api'
import type { AuditLogQuery } from './types'

export const auditLogKeys = {
  all: ['admin', 'audit-logs'] as const,
  list: (params: AuditLogQuery) => [...auditLogKeys.all, params] as const,
}

export function useAuditLogsQuery(params: AuditLogQuery) {
  return useQuery({
    queryKey: auditLogKeys.list(params),
    queryFn: () => fetchAuditLogs(params),
    placeholderData: keepPreviousData,
  })
}
