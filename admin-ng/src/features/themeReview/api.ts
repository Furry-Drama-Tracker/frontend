import { http } from '../../api/http'
import { themeReviewPayloadSchema } from './schemas'
import type { AdminTheme, ThemeReviewPayload } from './types'

export function fetchThemes(): Promise<AdminTheme[]> {
  return http.get<AdminTheme[]>('/api/themes/all')
}

export function reviewTheme(id: string, payload: ThemeReviewPayload): Promise<AdminTheme> {
  return http.post<AdminTheme>(
    `/api/themes/${encodeURIComponent(id)}/review`,
    themeReviewPayloadSchema.parse(payload),
  )
}
