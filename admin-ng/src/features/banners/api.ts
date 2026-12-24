import { http } from '../../api/http'
import {
  bannerActivePayloadSchema,
  bannerPayloadSchema,
  welcomeBannerPayloadSchema,
} from './schemas'
import type { Banner, BannerPayload, WelcomeBanner } from './types'

const BANNERS_ENDPOINT = '/api/banners'

export function fetchBanners(): Promise<Banner[]> {
  return http.get<Banner[]>(`${BANNERS_ENDPOINT}/all`)
}

export function createBanner(payload: BannerPayload): Promise<Banner> {
  return http.post<Banner>(BANNERS_ENDPOINT, bannerPayloadSchema.parse(payload))
}

export function updateBanner(id: string, payload: BannerPayload): Promise<Banner> {
  return http.put<Banner>(
    `${BANNERS_ENDPOINT}/${encodeURIComponent(id)}`,
    bannerPayloadSchema.parse(payload),
  )
}

export function updateBannerActive(id: string, active: boolean): Promise<Banner> {
  return http.put<Banner>(
    `${BANNERS_ENDPOINT}/${encodeURIComponent(id)}`,
    bannerActivePayloadSchema.parse({ active }),
  )
}

export function deleteBanner(id: string): Promise<{ message: string }> {
  return http.delete<{ message: string }>(
    `${BANNERS_ENDPOINT}/${encodeURIComponent(id)}`,
  )
}

export function fetchWelcomeBanner(): Promise<WelcomeBanner> {
  return http.get<WelcomeBanner>(`${BANNERS_ENDPOINT}/welcome`)
}

export function updateWelcomeBanner(image: string): Promise<WelcomeBanner> {
  return http.put<WelcomeBanner>(
    `${BANNERS_ENDPOINT}/welcome`,
    welcomeBannerPayloadSchema.parse({ image }),
  )
}
