import { useQuery } from '@tanstack/react-query'
import { fetchMyCreatorProfile } from './api'

export const creatorProfileKeys = {
  myProfile: ['admin', 'creator-profile', 'my-profile'] as const,
}

export function useMyCreatorProfileQuery(enabled = true) {
  return useQuery({
    queryKey: creatorProfileKeys.myProfile,
    queryFn: fetchMyCreatorProfile,
    enabled,
  })
}
