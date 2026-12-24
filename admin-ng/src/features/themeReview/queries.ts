import { useQuery } from '@tanstack/react-query'
import { fetchThemes } from './api'

export const themeReviewKeys = {
  all: ['admin', 'themes'] as const,
  list: () => [...themeReviewKeys.all, 'list'] as const,
}

export function useThemesQuery() {
  return useQuery({
    queryKey: themeReviewKeys.list(),
    queryFn: fetchThemes,
  })
}
