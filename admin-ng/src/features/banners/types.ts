export interface Banner {
  _id: string
  title: string
  titleEn?: string
  titleJa?: string
  subtitle?: string
  subtitleEn?: string
  subtitleJa?: string
  image: string
  link?: string
  order?: number
  active?: boolean
  createdAt?: string
}

export interface BannerPayload {
  title: string
  titleEn: string
  subtitle: string
  subtitleEn: string
  image: string
  link: string
  order: number
  active: boolean
}

export interface BannerActivePayload {
  active: boolean
}

export interface WelcomeBanner {
  image: string
}
