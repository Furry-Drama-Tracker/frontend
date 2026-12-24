import { useQuery } from '@tanstack/react-query'
import { fetchFriendLinks } from './api'

export const friendLinkKeys = {
  all: ['admin', 'friend-links'] as const,
}

export function useFriendLinksQuery() {
  return useQuery({
    queryKey: friendLinkKeys.all,
    queryFn: fetchFriendLinks,
  })
}
