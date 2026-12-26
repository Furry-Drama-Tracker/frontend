import { useMutation, useQueryClient } from '@tanstack/react-query'
import { checkPremieres, runAutoComplete } from './api'
import { dashboardKeys } from './queries'
import { statsKeys } from '../stats/queries'
import { episodeKeys } from '../episodes/queries'
import { reviewKeys } from '../review/queries'

function useInvalidateAfterAutoStatus() {
  const queryClient = useQueryClient()
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: dashboardKeys.all }),
      queryClient.invalidateQueries({ queryKey: statsKeys.all }),
      queryClient.invalidateQueries({ queryKey: episodeKeys.all }),
      queryClient.invalidateQueries({ queryKey: reviewKeys.all }),
    ])
}

export function useAutoCompleteEpisodes() {
  const invalidate = useInvalidateAfterAutoStatus()
  return useMutation({
    mutationFn: runAutoComplete,
    onSuccess: invalidate,
  })
}

export function useCheckPremieres() {
  const invalidate = useInvalidateAfterAutoStatus()
  return useMutation({
    mutationFn: checkPremieres,
    onSuccess: invalidate,
  })
}
