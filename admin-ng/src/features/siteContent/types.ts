export interface SiteContent {
  _id: string
  key: string
  title: string
  content: string
  updatedAt?: string
  __v?: number
}

export interface SiteContentUpdatePayload {
  title: string
  content: string
}
