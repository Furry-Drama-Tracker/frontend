import { z } from 'zod'

// Final guard at the API boundary. Arco Form handles user-facing validation;
// this schema guarantees no malformed payload leaves the browser.
export const categoryPayloadSchema = z.object({
  name: z.string().trim().min(1, 'Category name is required'),
  nameEn: z.string().trim().default(''),
  order: z.number().int().min(0, 'Order must be a non-negative integer').default(0),
})
