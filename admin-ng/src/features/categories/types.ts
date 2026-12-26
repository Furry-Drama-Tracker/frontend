export interface Category {
  _id: string
  name: string
  nameEn?: string
  nameJa?: string
  order?: number
  createdAt?: string
}

export interface CategoryPayload {
  name: string
  nameEn: string
  order: number
}
