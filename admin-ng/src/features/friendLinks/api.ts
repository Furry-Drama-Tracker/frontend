import { http } from '../../api/http'
import {
  friendLinkPayloadSchema,
  friendLinkReviewPayloadSchema,
} from './schemas'
import type {
  FriendLink,
  FriendLinkPayload,
  FriendLinkReviewPayload,
} from './types'

const FRIEND_LINKS_ENDPOINT = '/api/friend-links'

// The backend returns the complete list from /all, so the page
// filters/sorts/paginates it on the client.
export function fetchFriendLinks(): Promise<FriendLink[]> {
  return http.get<FriendLink[]>(`${FRIEND_LINKS_ENDPOINT}/all`)
}

export function createFriendLink(payload: FriendLinkPayload): Promise<FriendLink> {
  return http.post<FriendLink>(
    FRIEND_LINKS_ENDPOINT,
    friendLinkPayloadSchema.parse(payload),
  )
}

export function updateFriendLink(
  id: string,
  payload: FriendLinkPayload,
): Promise<FriendLink> {
  return http.put<FriendLink>(
    `${FRIEND_LINKS_ENDPOINT}/${encodeURIComponent(id)}`,
    friendLinkPayloadSchema.parse(payload),
  )
}

export function updateFriendLinkStatus(
  id: string,
  payload: FriendLinkReviewPayload,
): Promise<FriendLink> {
  return http.put<FriendLink>(
    `${FRIEND_LINKS_ENDPOINT}/${encodeURIComponent(id)}`,
    friendLinkReviewPayloadSchema.parse(payload),
  )
}

export function deleteFriendLink(id: string): Promise<{ message: string }> {
  return http.delete<{ message: string }>(
    `${FRIEND_LINKS_ENDPOINT}/${encodeURIComponent(id)}`,
  )
}
