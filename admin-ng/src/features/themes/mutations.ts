import { useMutation, useQueryClient } from '@tanstack/react-query'
import { adminUpdateTheme, createTheme, deleteTheme, updateTheme } from './api'
import { themeKeys } from './queries'
import type {
  ThemeAdminPayload,
  ThemeCreatePayload,
  ThemePayload,
} from './types'

function useInvalidateThemes() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: themeKeys.all })
}

export function useCreateTheme() {
  const invalidate = useInvalidateThemes()
  return useMutation({
    mutationFn: (payload: ThemeCreatePayload) => createTheme(payload),
    onSuccess: invalidate,
  })
}

export function useUpdateTheme() {
  const invalidate = useInvalidateThemes()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: ThemePayload }) =>
      updateTheme(id, payload),
    onSuccess: invalidate,
  })
}

export function useAdminUpdateTheme() {
  const invalidate = useInvalidateThemes()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: ThemeAdminPayload }) =>
      adminUpdateTheme(id, payload),
    onSuccess: invalidate,
  })
}

export function useDeleteTheme() {
  const invalidate = useInvalidateThemes()
  return useMutation({
    mutationFn: (id: string) => deleteTheme(id),
    onSuccess: invalidate,
  })
}
