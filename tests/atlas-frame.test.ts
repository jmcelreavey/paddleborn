import assert from 'node:assert/strict';
import { test } from 'node:test';
import { categoryFallbackFrame, countAnimFrameIndices } from '../src/shared/atlasFrameUtils.ts';

test('categoryFallbackFrame maps missing keys to same-category defaults', () => {
  assert.equal(categoryFallbackFrame('paddle.inferno.idle'), 'paddle.classic.idle');
  assert.equal(categoryFallbackFrame('ball.comet'), 'ball.classic');
  assert.equal(categoryFallbackFrame('powerup.grow.idle'), 'powerup.grow.idle');
  assert.equal(categoryFallbackFrame('creature.blob.idle'), 'creature.ghost.idle');
  assert.equal(categoryFallbackFrame('familiar.mossbit.idle'), 'familiar.wispit.idle');
});

test('countAnimFrameIndices stops at first missing suffix', () => {
  const frames = new Set(['paddle.inferno.idle', 'paddle.inferno.idle_1']);
  const has = (frame: string) => frames.has(frame);
  assert.equal(countAnimFrameIndices(has, 'paddle.inferno.idle', 4), 2);
  assert.equal(countAnimFrameIndices(has, 'paddle.missing.idle', 4), 0);
});
