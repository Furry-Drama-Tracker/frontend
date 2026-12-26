export interface PendingCounts {
  episodes: number
  reports: number
  feedbacks: number
  friendLinks: number
  themes: number
}

export interface AutoCompleteResult {
  message: string
  updated: number
}

export interface CheckPremieresResult {
  message: string
  released: number
}
