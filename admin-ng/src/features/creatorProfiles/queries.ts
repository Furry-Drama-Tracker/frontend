import { useQuery } from '@tanstack/react-query'
import { fetchCreatorProfiles } from './api'

export const creatorProfileKeys = {
  all: ['admin', 'creator-profiles-admin'] as const,
}

export function useCreatorProfilesQuery() {
  return useQuery({
    queryKey: creatorProfileKeys.all,
    queryFn: fetchCreatorProfiles,
  })
}
