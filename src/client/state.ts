import type { InitResponse } from '../shared/api';
import type { PlayerProfile } from '../shared/types';
import type { ClientRunRuntime } from './runRuntime';

export interface GameBootData {
  init: InitResponse;
}

export const gameState: {
  boot: GameBootData | null;
  profile: PlayerProfile | null;
  isGuest: boolean;
  activeRunId: string | null;
  activeRun: ClientRunRuntime | null;
  runStartedAt: number;
} = {
  boot: null,
  profile: null,
  isGuest: false,
  activeRunId: null,
  activeRun: null,
  runStartedAt: 0,
};

export function setBootData(init: InitResponse) {
  gameState.boot = { init };
  gameState.profile = init.profile;
  gameState.isGuest = init.isGuest;
}

export function updateProfile(profile: PlayerProfile) {
  gameState.profile = profile;
  if (gameState.boot) {
    gameState.boot.init.profile = profile;
  }
}

export function clearActiveRun() {
  gameState.activeRun = null;
  gameState.activeRunId = null;
  gameState.runStartedAt = 0;
}
