export type AnnouncementType = 'info' | 'warning' | 'maintenance' | 'update'

export interface Announcement {
  _id: string
  title: string
  titleEn?: string
  content: string
  contentEn?: string
  type?: AnnouncementType
  showPopup?: boolean
  showBanner?: boolean
  sendNotification?: boolean
  sendEmail?: boolean
  dismissible?: boolean
  active?: boolean
  pinned?: boolean
  publishAt?: string | null
  expireAt?: string | null
  notificationSent?: boolean
  emailSent?: boolean
  emailSentAt?: string | null
  emailSentCount?: number
  link?: string
  createdAt?: string
  updatedAt?: string
}

export interface AnnouncementPayload {
  title: string
  titleEn: string
  content: string
  contentEn: string
  type: AnnouncementType
  showPopup: boolean
  showBanner: boolean
  sendNotification: boolean
  sendEmail: boolean
  dismissible: boolean
  active: boolean
  pinned: boolean
  publishAt?: string
  expireAt: string | null
  link: string
}

export interface AnnouncementSendResult {
  message?: string
  sent?: number
  count?: number
}
