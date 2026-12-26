import { http } from '../../api/http'
import { resolveReportPayloadSchema } from './schemas'
import type { Report, ReportPage, ReportQuery, ResolveReportPayload } from './types'

export function fetchReports(params: ReportQuery): Promise<ReportPage> {
  const query: Record<string, string | number> = {
    page: params.page,
    limit: params.limit,
  }
  if (params.status) query.status = params.status

  return http.get<ReportPage>('/api/reports/list', { params: query })
}

export function resolveReport(id: string, payload: ResolveReportPayload): Promise<Report> {
  return http.put<Report>(
    `/api/reports/resolve/${encodeURIComponent(id)}`,
    resolveReportPayloadSchema.parse(payload),
  )
}
