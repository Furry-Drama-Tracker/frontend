import { http } from '../../api/http'
import { announcementPayloadSchema } from './schemas'
import type {
  Announcement,
  AnnouncementPayload,
  AnnouncementSendResult,
} from './types'

const ANNOUNCEMENTS_ENDPOINT = '/api/announcements'

export function fetchAnnouncements(): Promise<Announcement[]> {
  return http.get<Announcement[]>(ANNOUNCEMENTS_ENDPOINT)
}

export function createAnnouncement(payload: AnnouncementPayload): Promise<Announcement> {
  return http.post<Announcement>(
    ANNOUNCEMENTS_ENDPOINT,
    announcementPayloadSchema.parse(payload),
  )
}

export function updateAnnouncement(
  id: string,
  payload: AnnouncementPayload,
): Promise<Announcement> {
  return http.put<Announcement>(
    `${ANNOUNCEMENTS_ENDPOINT}/${encodeURIComponent(id)}`,
    announcementPayloadSchema.parse(payload),
  )
}

export function deleteAnnouncement(id: string): Promise<{ message: string }> {
  return http.delete<{ message: string }>(
    `${ANNOUNCEMENTS_ENDPOINT}/${encodeURIComponent(id)}`,
  )
}

export function sendAnnouncementEmail(id: string): Promise<AnnouncementSendResult> {
  return http.post<AnnouncementSendResult>(
    `${ANNOUNCEMENTS_ENDPOINT}/${encodeURIComponent(id)}/send-email`,
    {},
  )
}

export function sendAnnouncementNotification(id: string): Promise<AnnouncementSendResult> {
  return http.post<AnnouncementSendResult>(
    `${ANNOUNCEMENTS_ENDPOINT}/${encodeURIComponent(id)}/send-notification`,
    {},
  )
}
