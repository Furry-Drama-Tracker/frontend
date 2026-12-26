export interface AuditLog {
  _id: string
  userName?: string
  adminName?: string
  action: string
  target?: string
  details?: string
  ip?: string
  createdAt: string
}

export interface AuditLogPage {
  logs: AuditLog[]
  total: number
  page: number
  totalPages: number
}

export interface AuditLogQuery {
  page: number
  limit: number
  action?: string
  admin?: string
}
