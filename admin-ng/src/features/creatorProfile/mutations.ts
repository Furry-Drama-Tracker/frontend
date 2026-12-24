import { useMutation, useQueryClient } from '@tanstack/react-query'
import { updateMyCreatorProfile } from './api'
import { creatorProfileKeys } from './queries'
import type { MyCreatorProfilePayload } from './types'

export function useUpdateMyCreatorProfile() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: MyCreatorProfilePayload) => updateMyCreatorProfile(payload),
    onSuccess: (data) => {
      queryClient.setQueryData(creatorProfileKeys.myProfile, data)
      queryClient.invalidateQueries({ queryKey: creatorProfileKeys.myProfile })
    },
  })
}
