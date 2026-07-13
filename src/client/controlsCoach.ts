const COACH_KEY = 'paddleborn:controlsCoachSeen';

export function hasSeenControlsCoach(): boolean {
  try {
    return localStorage.getItem(COACH_KEY) === '1';
  } catch {
    return false;
  }
}

export function markControlsCoachSeen(): void {
  try {
    localStorage.setItem(COACH_KEY, '1');
  } catch {
    // Embedded contexts can deny storage; treat as seen for this session only.
  }
}

export const CONTROLS_COACH_LINES = [
  'Drag or touch the court to aim your paddle.',
  'Hold SLOW to read the bounce. Tap PET to fire your familiar.',
  'Score to the target before your HP runs out.',
] as const;
