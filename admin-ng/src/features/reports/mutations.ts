import { useMutation, useQueryClient } from '@tanstack/react-query'
import { resolveReport } from './api'
import { reportKeys } from './queries'
import type { ResolveReportPayload } from './types'

export function useResolveReport() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: ResolveReportPayload }) =>
      resolveReport(id, payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: reportKeys.all }),
  })
}
