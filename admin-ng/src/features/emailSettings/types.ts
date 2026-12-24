export interface EmailConfigDocument {
  key: string
  title: string
  content: string
  _id?: string
  updatedAt?: string
  __v?: number
}

export interface EmailConfig {
  host: string
  port: string
  user: string
  fromName: string
  enabled: boolean
}

export interface EmailTestPayload {
  host: string
  port: string
  user: string
  pass: string
  fromName: string
  to: string
}

export interface EmailTestResponse {
  message: string
}
