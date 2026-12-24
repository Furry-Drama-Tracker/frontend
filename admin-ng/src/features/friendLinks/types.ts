export interface FriendLink {
  _id: string
  name: string
  nameEn?: string
  nameJa?: string
  url: string
  logo?: string
  description?: string
  descriptionEn?: string
  descriptionJa?: string
  order?: number
  isActive?: boolean
  status?: string
  applicantId?: string | null
  createdAt?: string
  updatedAt?: string
}

export interface FriendLinkPayload {
  name: string
  nameEn?: string
  url: string
  logo?: string
  description?: string
  descriptionEn?: string
  order: number
  isActive: boolean
}

export interface FriendLinkReviewPayload {
  status: 'approved' | 'rejected'
}
