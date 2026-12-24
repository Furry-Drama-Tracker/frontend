import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  createBanner,
  deleteBanner,
  updateBanner,
  updateBannerActive,
  updateWelcomeBanner,
} from './api'
import { bannerKeys } from './queries'
import type { BannerPayload } from './types'

function useInvalidateBanners() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: bannerKeys.list() })
}

export function useCreateBanner() {
  const invalidate = useInvalidateBanners()
  return useMutation({
    mutationFn: (payload: BannerPayload) => createBanner(payload),
    onSuccess: invalidate,
  })
}

export function useUpdateBanner() {
  const invalidate = useInvalidateBanners()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: BannerPayload }) =>
      updateBanner(id, payload),
    onSuccess: invalidate,
  })
}

export function useUpdateBannerActive() {
  const invalidate = useInvalidateBanners()
  return useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) =>
      updateBannerActive(id, active),
    onSuccess: invalidate,
  })
}

export function useDeleteBanner() {
  const invalidate = useInvalidateBanners()
  return useMutation({
    mutationFn: (id: string) => deleteBanner(id),
    onSuccess: invalidate,
  })
}

export function useUpdateWelcomeBanner() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (image: string) => updateWelcomeBanner(image),
    onSuccess: (data) => {
      queryClient.setQueryData(bannerKeys.welcome(), data)
      queryClient.invalidateQueries({ queryKey: bannerKeys.welcome() })
    },
  })
}
