import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  createAdminUser,
  deleteAdminUser,
  updateAdminUserAccess,
  updateAdminUserRole,
} from './api'
import { adminUserKeys } from './queries'
import type {
  CreateAdminUserPayload,
  UpdateAdminUserAccessPayload,
  UpdateAdminUserRolePayload,
} from './types'

function useInvalidateAdminUsers() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: adminUserKeys.all })
}

export function useCreateAdminUser() {
  const invalidate = useInvalidateAdminUsers()
  return useMutation({
    mutationFn: (payload: CreateAdminUserPayload) => createAdminUser(payload),
    onSuccess: invalidate,
  })
}

export function useUpdateAdminUserRole() {
  const invalidate = useInvalidateAdminUsers()
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string
      payload: UpdateAdminUserRolePayload
    }) => updateAdminUserRole(id, payload),
    onSuccess: invalidate,
  })
}

export function useUpdateAdminUserAccess() {
  const invalidate = useInvalidateAdminUsers()
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string
      payload: UpdateAdminUserAccessPayload
    }) => updateAdminUserAccess(id, payload),
    onSuccess: invalidate,
  })
}

export function useDeleteAdminUser() {
  const invalidate = useInvalidateAdminUsers()
  return useMutation({
    mutationFn: (id: string) => deleteAdminUser(id),
    onSuccess: invalidate,
  })
}
