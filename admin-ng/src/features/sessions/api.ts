import { http } from '../../api/http'
import type { AdminSession } from './types'

const SESSIONS_ENDPOINT = '/api/user-sessions'

// The backend returns every session in one array; the page filters by account
// locally.
export function fetchAdminSessions(): Promise<AdminSession[]> {
  return http.get<AdminSession[]>(`${SESSIONS_ENDPOINT}/all`)
}

export function deleteAdminSession(id: string): Promise<{ message: string }> {
  return http.delete<{ message: string }>(
    `${SESSIONS_ENDPOINT}/admin/${encodeURIComponent(id)}`,
    { data: {} },
  )
}

export function deleteAllAdminUserSessions(
  userId: string,
): Promise<{ message: string }> {
  return http.delete<{ message: string }>(
    `${SESSIONS_ENDPOINT}/admin/user/${encodeURIComponent(userId)}/all`,
    { data: {} },
  )
}
