import { useQuery } from '@tanstack/react-query'
import { fetchThemes } from './api'

export const themeKeys = {
  all: ['admin', 'themes'] as const,
}

export function useThemesQuery() {
  return useQuery({
    queryKey: themeKeys.all,
    queryFn: fetchThemes,
  })
}
