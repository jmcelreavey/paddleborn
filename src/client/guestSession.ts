import { context } from '@devvit/web/client';
import { GUEST_ID_HEADER } from '../shared/guest';

const STORAGE_KEY = 'paddleborn:guestId';

export function isLoggedIn(): boolean {
  return Boolean(context.userId);
}

function getOrCreateGuestId(): string {
  try {
    const existing = sessionStorage.getItem(STORAGE_KEY);
    if (existing) return existing;
    const id = `guest_${crypto.randomUUID()}`;
    sessionStorage.setItem(STORAGE_KEY, id);
    return id;
  } catch {
    return `guest_${crypto.randomUUID()}`;
  }
}

export function guestRequestHeaders(): Record<string, string> {
  if (isLoggedIn()) return {};
  return { [GUEST_ID_HEADER]: getOrCreateGuestId() };
}
