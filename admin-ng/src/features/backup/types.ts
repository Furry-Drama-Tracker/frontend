export interface BackupImportPayload {
  data: unknown
  overwrite: boolean
}

export interface BackupImportResponse {
  message: string
  results: Record<string, number | string>
}
