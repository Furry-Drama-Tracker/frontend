import { http } from '../../api/http'
import { categoryPayloadSchema } from './schemas'
import type { Category, CategoryPayload } from './types'

const CATEGORIES_ENDPOINT = '/api/categories'

export function fetchCategories(): Promise<Category[]> {
  return http.get<Category[]>(CATEGORIES_ENDPOINT)
}

export function createCategory(payload: CategoryPayload): Promise<Category> {
  return http.post<Category>(CATEGORIES_ENDPOINT, categoryPayloadSchema.parse(payload))
}

export function updateCategory(id: string, payload: CategoryPayload): Promise<Category> {
  return http.put<Category>(
    `${CATEGORIES_ENDPOINT}/${encodeURIComponent(id)}`,
    categoryPayloadSchema.parse(payload),
  )
}

export function deleteCategory(id: string): Promise<{ message: string }> {
  return http.delete<{ message: string }>(`${CATEGORIES_ENDPOINT}/${encodeURIComponent(id)}`)
}
