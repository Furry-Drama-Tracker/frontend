import { useQuery } from '@tanstack/react-query'
import { fetchAdminUsers } from './api'

export const adminUserKeys = {
  all: ['admin', 'admin-users'] as const,
}

export function useAdminUsersQuery() {
  return useQuery({
    queryKey: adminUserKeys.all,
    queryFn: fetchAdminUsers,
  })
}
