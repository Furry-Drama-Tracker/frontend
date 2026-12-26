import { useMutation, useQueryClient } from '@tanstack/react-query'
import { deleteAdminSession, deleteAllAdminUserSessions } from './api'
import { adminSessionKeys } from './queries'

type AdminLogoutSessionVariables =
  | { type: 'session'; id: string }
  | { type: 'user'; userId: string }

export function useAdminLogoutSession() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (variables: AdminLogoutSessionVariables) =>
      variables.type === 'session'
        ? deleteAdminSession(variables.id)
        : deleteAllAdminUserSessions(variables.userId),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: adminSessionKeys.all }),
  })
}
