import { http } from '../../api/http'
import {
  themeAdminPayloadSchema,
  themeCreatePayloadSchema,
  themePayloadSchema,
} from './schemas'
import type {
  MessageResponse,
  Theme,
  ThemeAdminPayload,
  ThemeCreatePayload,
  ThemePayload,
} from './types'

const THEMES_ENDPOINT = '/api/themes'

export function fetchThemes(): Promise<Theme[]> {
  return http.get<Theme[]>(`${THEMES_ENDPOINT}/all`)
}

export function createTheme(payload: ThemeCreatePayload): Promise<Theme> {
  return http.post<Theme>(THEMES_ENDPOINT, themeCreatePayloadSchema.parse(payload))
}

export function updateTheme(id: string, payload: ThemePayload): Promise<Theme> {
  return http.put<Theme>(
    `${THEMES_ENDPOINT}/${encodeURIComponent(id)}`,
    themePayloadSchema.parse(payload),
  )
}

export function adminUpdateTheme(id: string, payload: ThemeAdminPayload): Promise<Theme> {
  return http.put<Theme>(
    `${THEMES_ENDPOINT}/${encodeURIComponent(id)}/admin`,
    themeAdminPayloadSchema.parse(payload),
  )
}

export function deleteTheme(id: string): Promise<MessageResponse> {
  return http.delete<MessageResponse>(`${THEMES_ENDPOINT}/${encodeURIComponent(id)}`)
}
