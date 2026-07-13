export const GUEST_ID_HEADER = 'x-guest-id';

/** Client-generated session id sent when Reddit identity is unavailable. */
export const GUEST_ID_PATTERN = /^guest_[0-9a-f-]{36}$/;

export const GUEST_PROFILE_TTL_MS = 24 * 60 * 60 * 1000;

export function isGuestUserId(userId: string): boolean {
  return userId.startsWith('guest:');
}

export function isValidGuestId(guestId: string): boolean {
  return GUEST_ID_PATTERN.test(guestId);
}
