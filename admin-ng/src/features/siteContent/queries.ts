import { useQuery } from '@tanstack/react-query'
import { fetchSiteContents } from './api'

export const siteContentKeys = {
  all: ['admin', 'site-content'] as const,
}

export function useSiteContentsQuery(enabled = true) {
  return useQuery({
    queryKey: siteContentKeys.all,
    queryFn: fetchSiteContents,
    enabled,
  })
}
