import { z } from 'zod'

// Final guard at the API boundary. Arco Form handles user-facing validation;
// these schemas guarantee no malformed payload leaves the browser.
export const createAdminUserPayloadSchema = z.object({
  username: z.string().min(1),
  email: z.string().email(),
  password: z.string().min(1),
  role: z.enum(['admin', 'creator']),
})

export const updateAdminUserRolePayloadSchema = z.object({
  role: z.enum(['user', 'creator', 'admin', 'superadmin']),
})

export const updateAdminUserAccessPayloadSchema = z.object({
  adminAccess: z.boolean(),
})
