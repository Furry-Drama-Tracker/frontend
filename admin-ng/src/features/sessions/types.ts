export interface SessionDeviceInfo {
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
}

export interface AdminSession {
  _id: string
  deviceInfo?: SessionDeviceInfo
  ip?: string
  isActive?: boolean
  loginAt?: string
  lastActiveAt?: string
  logoutAt?: string
  isCurrent?: boolean
  username?: string
  userRole?: string
  userId?: string
  adminUsername?: string
  adminRole?: string
}
