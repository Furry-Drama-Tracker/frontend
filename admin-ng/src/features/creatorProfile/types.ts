export type CreatorProfileSocialLinks =
  | Record<string, string>
  | Map<string, string>
  | Array<[string, string]>

export interface CreatorProfilePendingChanges {
  displayName?: string
  avatar?: string
  bio?: string
  socialLinks?: CreatorProfileSocialLinks
  qqGroupLink?: string
}

export interface CreatorProfile {
  _id: string
  creatorId: string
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
  __v?: number
}

export interface MyCreatorProfilePayload {
  displayName: string
  avatar: string
  bio: string
  socialLinks: Record<string, string>
  qqGroupLink: string
}
