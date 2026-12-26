export interface AdminUserDeviceInfo {
  deviceType?: string
  deviceModel?: string
  os?: string
  osVersion?: string
  browser?: string
  browserVersion?: string
  screenWidth?: number
  screenHeight?: number
  language?: string
  userAgent?: string
  carrier?: string
}

export interface AdminUser {
  _id: string
  accountId?: string
  username?: string
  email?: string
  avatar?: string
  role: string
  deviceInfo?: AdminUserDeviceInfo
  lastLoginAt?: string
  lastLoginIp?: string
  lastLoginRegion?: string
  createdAt?: string
  isEmailVerified?: boolean
}

export interface AdminUserListResponse {
  list: AdminUser[]
  page: number
  limit: number
  total: number
  totalPages: number
}

export type AdminUserRole = 'user' | 'creator' | 'admin' | 'superadmin'

export interface CreateAdminUserPayload {
  username: string
  email: string
  password: string
  role: 'admin' | 'creator'
}

export interface UpdateAdminUserRolePayload {
  role: AdminUserRole
}

export interface UpdateAdminUserAccessPayload {
  adminAccess: boolean
}
