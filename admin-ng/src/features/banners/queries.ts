import { useQuery } from '@tanstack/react-query'
import { fetchBanners, fetchWelcomeBanner } from './api'

export const bannerKeys = {
  all: ['admin', 'banners'] as const,
  list: () => [...bannerKeys.all, 'list'] as const,
  welcome: () => [...bannerKeys.all, 'welcome'] as const,
}

export function useBannersQuery() {
  return useQuery({
    queryKey: bannerKeys.list(),
    queryFn: fetchBanners,
  })
}

export function useWelcomeBannerQuery() {
  return useQuery({
    queryKey: bannerKeys.welcome(),
    queryFn: fetchWelcomeBanner,
  })
}
