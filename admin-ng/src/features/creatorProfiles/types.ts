export type CreatorProfileSocialLinks =
  | Record<string, string>
  | Map<string, string>
  | Array<[string, string]>

export interface CreatorProfileCreatorRef {
  _id: string
  accountId?: string
  username?: string
  email?: string
}

export interface CreatorProfilePendingChanges {
  displayName?: string
  avatar?: string
  bio?: string
  socialLinks?: CreatorProfileSocialLinks
  qqGroupLink?: string
}

export interface CreatorProfile {
  _id: string
  creatorId?: CreatorProfileCreatorRef | string | null
  displayName?: string
  avatar?: string
  bio?: string
  socialLinks?: CreatorProfileSocialLinks
  qqGroupLink?: string
  reviewStatus?: string
  reviewNote?: string
  pendingChanges?: CreatorProfilePendingChanges | null
  createdAt?: string
  updatedAt?: string
}

export interface CreatorProfilePayload {
  displayName: string
  avatar: string
  bio: string
  socialLinks: Record<string, string>
  qqGroupLink: string
}

export interface RejectCreatorProfilePayload {
  note: string
}
