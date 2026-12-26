export type ThemeReviewStatus = 'draft' | 'pending' | 'approved' | 'rejected'
export type ThemeReviewAction = 'approve' | 'reject'

export interface AdminTheme {
  _id: string
  name: string
  description?: string
  wallpaperUrl?: string
  wallpaperThumb?: string
  accentColor?: string
  themeType?: string
  isSystem?: boolean
  ownerId?: string
  status?: ThemeReviewStatus | string
  reviewNote?: string
  isDefault?: boolean
  enabled?: boolean
  createdAt: string
  updatedAt?: string
  icons?: Record<string, unknown>
  __v?: number
}

export interface ThemeReviewPayload {
  action: ThemeReviewAction
  note: string
  expectedUpdatedAt?: number
}
