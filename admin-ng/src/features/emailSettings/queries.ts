import { useQuery } from '@tanstack/react-query'
import { fetchEmailConfig } from './api'

export const emailSettingsKeys = {
  all: ['admin', 'email-settings'] as const,
}

export function useEmailConfigQuery(enabled = true) {
  return useQuery({
    queryKey: emailSettingsKeys.all,
    queryFn: fetchEmailConfig,
    enabled,
  })
}
