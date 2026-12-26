import { http } from '../../api/http'
import { emailTestPayloadSchema } from './schemas'
import type {
  EmailConfigDocument,
  EmailTestPayload,
  EmailTestResponse,
} from './types'

const SITE_CONTENT_EMAIL_ENDPOINT = '/api/site-content/email'
const SITE_CONTENT_TEST_EMAIL_ENDPOINT = '/api/site-content/test-email'

export function fetchEmailConfig(): Promise<EmailConfigDocument> {
  return http.get<EmailConfigDocument>(SITE_CONTENT_EMAIL_ENDPOINT)
}

export function sendTestEmail(payload: EmailTestPayload): Promise<EmailTestResponse> {
  return http.post<EmailTestResponse>(
    SITE_CONTENT_TEST_EMAIL_ENDPOINT,
    emailTestPayloadSchema.parse(payload),
  )
}
