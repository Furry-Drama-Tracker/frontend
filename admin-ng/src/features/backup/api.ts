import { http } from '../../api/http'
import { backupImportPayloadSchema } from './schemas'
import type { BackupImportPayload, BackupImportResponse } from './types'

const BACKUP_EXPORT_ENDPOINT = '/api/backup/export'
const BACKUP_IMPORT_ENDPOINT = '/api/backup/import'

export function exportBackup(): Promise<Blob> {
  return http.get<Blob>(BACKUP_EXPORT_ENDPOINT, { responseType: 'blob' })
}

export function importBackup(payload: BackupImportPayload): Promise<BackupImportResponse> {
  return http.post<BackupImportResponse>(
    BACKUP_IMPORT_ENDPOINT,
    backupImportPayloadSchema.parse(payload),
  )
}
