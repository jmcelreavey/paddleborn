import { showLoginPrompt } from '@devvit/web/client';
import { isLoggedIn } from './guestSession';
import { gameState } from './state';

export function playerIsGuest(): boolean {
  return gameState.isGuest || !isLoggedIn();
}

export function promptLoginForSave(): void {
  if (!playerIsGuest()) return;
  showLoginPrompt();
}
