import { http } from '../../api/http'
import { myCreatorProfilePayloadSchema } from './schemas'
import type { CreatorProfile, MyCreatorProfilePayload } from './types'

const MY_CREATOR_PROFILE_ENDPOINT = '/api/creator-profile/my-profile'

export function fetchMyCreatorProfile(): Promise<CreatorProfile> {
  return http.get<CreatorProfile>(MY_CREATOR_PROFILE_ENDPOINT)
}

export function updateMyCreatorProfile(
  payload: MyCreatorProfilePayload,
): Promise<CreatorProfile> {
  return http.put<CreatorProfile>(
    MY_CREATOR_PROFILE_ENDPOINT,
    myCreatorProfilePayloadSchema.parse(payload),
  )
}
