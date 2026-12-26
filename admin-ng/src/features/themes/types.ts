export interface Theme {
  _id: string
  name: string
  description?: string
  wallpaperUrl?: string
  wallpaperThumb?: string
  accentColor?: string
  themeType?: string
  isSystem?: boolean
  ownerId?: string
  status?: string
  reviewNote?: string
  isDefault?: boolean
  enabled?: boolean
  icons?: Record<string, unknown>
  createdAt?: string
  updatedAt?: string
}

export interface ThemePayload {
  name: string
  description: string
  wallpaperUrl: string
  wallpaperThumb: string
  accentColor: string
}

export interface ThemeCreatePayload extends ThemePayload {
  isSystem: boolean
}

export interface ThemeAdminPayload {
  isSystem?: boolean
  enabled?: boolean
  isDefault?: boolean
}

export interface MessageResponse {
  message: string
}
