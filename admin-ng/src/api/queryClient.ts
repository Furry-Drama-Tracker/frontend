import { QueryClient } from '@tanstack/react-query'

// Shared TanStack Query client for admin-ng.
//
// - Reads get one retry for network/5xx failures; mutations never retry, so a
//   lost response can never silently repeat a write.
// - Data is briefly reused across route transitions, but window focus does not
//   refetch in the middle of an admin editing a form.
const shouldRetryQuery = (failureCount: number, error: any) => {
  if (failureCount >= 1) return false
  if (!error?.response) return true
  return error.response.status >= 500
}

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 10_000,
      refetchOnWindowFocus: false,
      retry: shouldRetryQuery,
    },
    mutations: {
      retry: false,
    },
  },
})
