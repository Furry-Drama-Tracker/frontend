export type ReportStatus = 'pending' | 'resolved' | 'dismissed'

export interface ReportReporter {
  _id?: string
  accountId?: string
  username?: string
  email?: string
}

export interface Report {
  _id: string
  reporterId?: ReportReporter | string | null
  targetType: string
  targetId?: string
  reason: string
  description?: string
  status: ReportStatus | string
  resolvedBy?: string
  resolveNote?: string
  createdAt: string
  updatedAt?: string
  __v?: number
}

export interface ReportPage {
  reports: Report[]
  total: number
  page: number
  totalPages: number
}

export interface ReportQuery {
  page: number
  limit: number
  status?: string
}

export interface ResolveReportPayload {
  status: 'resolved' | 'dismissed'
  resolveNote: string
}
