import { useMutation } from '@tanstack/react-query'
import { sendTestEmail } from './api'
import type { EmailTestPayload } from './types'

export function useSendTestEmail() {
  return useMutation({
    mutationFn: (payload: EmailTestPayload) => sendTestEmail(payload),
  })
}
