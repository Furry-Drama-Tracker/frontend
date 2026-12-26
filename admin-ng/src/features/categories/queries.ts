import { useQuery } from '@tanstack/react-query'
import { fetchCategories } from './api'

export const categoryKeys = {
  all: ['admin', 'categories'] as const,
}

export function useCategoriesQuery() {
  return useQuery({
    queryKey: categoryKeys.all,
    queryFn: fetchCategories,
  })
}
