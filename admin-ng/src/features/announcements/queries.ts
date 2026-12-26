import { useQuery } from '@tanstack/react-query'
import { fetchAnnouncements } from './api'

export const announcementKeys = {
  all: ['admin', 'announcements'] as const,
}

export function useAnnouncementsQuery() {
  return useQuery({
    queryKey: announcementKeys.all,
    queryFn: fetchAnnouncements,
  })
}
