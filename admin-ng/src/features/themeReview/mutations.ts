import { useMutation, useQueryClient } from '@tanstack/react-query'
import { reviewTheme } from './api'
import { themeReviewKeys } from './queries'
import type { ThemeReviewPayload } from './types'

export function useReviewTheme() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: ThemeReviewPayload }) =>
      reviewTheme(id, payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: themeReviewKeys.all }),
  })
}
