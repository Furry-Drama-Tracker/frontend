import { http } from '../../api/http'
import { siteContentUpdatePayloadSchema } from './schemas'
import type { SiteContent, SiteContentUpdatePayload } from './types'

const SITE_CONTENT_ENDPOINT = '/api/site-content'

export function fetchSiteContents(): Promise<SiteContent[]> {
  return http.get<SiteContent[]>(`${SITE_CONTENT_ENDPOINT}/`)
}

export function updateSiteContent(
  key: string,
  payload: SiteContentUpdatePayload,
): Promise<SiteContent> {
  return http.put<SiteContent>(
    `${SITE_CONTENT_ENDPOINT}/${encodeURIComponent(key)}`,
    siteContentUpdatePayloadSchema.parse(payload),
  )
}
