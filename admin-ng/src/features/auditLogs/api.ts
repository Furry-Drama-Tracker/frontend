import { http } from '../../api/http'
import type { AuditLogPage, AuditLogQuery } from './types'

export function fetchAuditLogs(params: AuditLogQuery): Promise<AuditLogPage> {
  const query: Record<string, string | number> = {
    page: params.page,
    limit: params.limit,
  }
  if (params.action) query.action = params.action
  if (params.admin) query.admin = params.admin

  return http.get<AuditLogPage>('/api/audit-logs', { params: query })
}
