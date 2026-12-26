export interface EpisodeVersionEntry {
  _id: string
  version: number
  createdAt: string
  changedBy?: { username?: string; accountId?: string }
  changeSummary?: string
  data: Record<string, unknown>
}

export interface EpisodeVersionDiff {
  field: string
  oldValue: unknown
  newValue: unknown
}
