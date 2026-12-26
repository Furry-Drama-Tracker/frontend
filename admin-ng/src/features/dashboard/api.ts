import { http } from '../../api/http'
import type { AutoCompleteResult, CheckPremieresResult, PendingCounts } from './types'

export function fetchPendingCounts(): Promise<PendingCounts> {
  return http.get<PendingCounts>('/api/admin/pending-counts')
}

export function runAutoComplete(): Promise<AutoCompleteResult> {
  return http.post<AutoCompleteResult>('/api/auto-status/auto-complete', {})
}

export function checkPremieres(): Promise<CheckPremieresResult> {
  return http.post<CheckPremieresResult>('/api/auto-status/check-premieres', {})
}
