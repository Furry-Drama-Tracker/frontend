import { http } from '../../api/http'
import type { ApiUsage } from './types'

export function fetchApiUsage(days: number): Promise<ApiUsage> {
  return http.get<ApiUsage>('/api/rss/api-usage', { params: { days } })
}
