const FALLBACK_FRAME = 'ui.category.upgrade';

/** Category-appropriate default when a skin frame is missing from the atlas. */
export function categoryFallbackFrame(frame: string): string {
  if (frame.startsWith('paddle.')) return 'paddle.classic.idle';
  if (frame.startsWith('ball.')) return 'ball.classic';
  if (frame.startsWith('powerup.')) return 'powerup.grow.idle';
  if (frame.startsWith('creature.')) return 'creature.ghost.idle';
  if (frame.startsWith('familiar.')) return 'familiar.wispit.idle';
  if (frame.startsWith('court.')) return 'court.midnight';
  return FALLBACK_FRAME;
}

export function countAnimFrameIndices(hasFrame: (frame: string) => boolean, base: string, max = 8): number {
  if (!hasFrame(base)) return 0;
  let count = 1;
  for (let index = 1; index < max; index += 1) {
    if (!hasFrame(`${base}_${index}`)) break;
    count += 1;
  }
  return count;
}
