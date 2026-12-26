import { useMutation, useQueryClient } from '@tanstack/react-query'
import { updateSiteContent } from './api'
import { siteContentKeys } from './queries'
import type { SiteContentUpdatePayload } from './types'

export function useUpdateSiteContent() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ key, payload }: { key: string; payload: SiteContentUpdatePayload }) =>
      updateSiteContent(key, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: siteContentKeys.all })
    },
  })
}
