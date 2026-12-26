export interface ApiUsage {
  dailyTotals: Record<string, number>
  topEndpoints: Array<[string, number]>
  raw?: unknown[]
}
