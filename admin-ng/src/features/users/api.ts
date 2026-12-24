import { http } from '../../api/http'
import {
  createAdminUserPayloadSchema,
  updateAdminUserAccessPayloadSchema,
  updateAdminUserRolePayloadSchema,
} from './schemas'
import type {
  AdminUser,
  AdminUserListResponse,
  CreateAdminUserPayload,
  UpdateAdminUserAccessPayload,
  UpdateAdminUserRolePayload,
} from './types'

const ADMIN_USERS_ENDPOINT = '/api/admin/users'
const ADMIN_USERS_PAGE_LIMIT = 200

// Walk the backend's page/limit/totalPages contract until every user is
// loaded, then filter/sort/paginate on the client.
export async function fetchAdminUsers(): Promise<AdminUser[]> {
  const records: AdminUser[] = []
  let page = 1
  let totalPages = 1
  do {
    const payload = await http.get<AdminUserListResponse>(ADMIN_USERS_ENDPOINT, {
      params: { page, limit: ADMIN_USERS_PAGE_LIMIT },
    })
    records.push(...(payload?.list || []))
    totalPages = Number(payload?.totalPages) || 1
    page += 1
  } while (page <= totalPages && page <= 100)
  return records
}

export function createAdminUser(payload: CreateAdminUserPayload): Promise<AdminUser> {
  return http.post<AdminUser>(
    '/api/admin/register',
    createAdminUserPayloadSchema.parse(payload),
  )
}

export function updateAdminUserRole(
  id: string,
  payload: UpdateAdminUserRolePayload,
): Promise<AdminUser> {
  return http.put<AdminUser>(
    `/api/admin/role/${encodeURIComponent(id)}`,
    updateAdminUserRolePayloadSchema.parse(payload),
  )
}

export function updateAdminUserAccess(
  id: string,
  payload: UpdateAdminUserAccessPayload,
): Promise<AdminUser> {
  return http.put<AdminUser>(
    `/api/admin/user-admin-access/${encodeURIComponent(id)}`,
    updateAdminUserAccessPayloadSchema.parse(payload),
  )
}

export function deleteAdminUser(id: string): Promise<{ message: string }> {
  return http.delete<{ message: string }>(
    `${ADMIN_USERS_ENDPOINT}/${encodeURIComponent(id)}`,
  )
}
