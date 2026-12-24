import { http } from '../../api/http'
import {
  creatorProfilePayloadSchema,
  rejectCreatorProfilePayloadSchema,
} from './schemas'
import type {
  CreatorProfile,
  CreatorProfilePayload,
  RejectCreatorProfilePayload,
} from './types'

const CREATOR_PROFILES_ENDPOINT = '/api/admin/creator-profiles'

// The backend returns the complete profile list without pagination.
export function fetchCreatorProfiles(): Promise<CreatorProfile[]> {
  return http.get<CreatorProfile[]>(CREATOR_PROFILES_ENDPOINT)
}

export function updateCreatorProfile(
  id: string,
  payload: CreatorProfilePayload,
): Promise<CreatorProfile> {
  return http.put<CreatorProfile>(
    `${CREATOR_PROFILES_ENDPOINT}/${encodeURIComponent(id)}`,
    creatorProfilePayloadSchema.parse(payload),
  )
}

export function approveCreatorProfile(id: string): Promise<CreatorProfile> {
  return http.put<CreatorProfile>(
    `${CREATOR_PROFILES_ENDPOINT}/${encodeURIComponent(id)}/approve`,
    {},
  )
}

export function rejectCreatorProfile(
  id: string,
  payload: RejectCreatorProfilePayload,
): Promise<CreatorProfile> {
  return http.put<CreatorProfile>(
    `${CREATOR_PROFILES_ENDPOINT}/${encodeURIComponent(id)}/reject`,
    rejectCreatorProfilePayloadSchema.parse(payload),
  )
}
