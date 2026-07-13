import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_POST_TITLE,
  assertPostTitle,
  buildDailyPostTitle,
  buildPlaytestPostTitle,
} from '../src/server/core/post.ts';

test('default post title is Paddleborn branded without template placeholders', () => {
  assert.match(DEFAULT_POST_TITLE, /^Paddleborn/);
  assert.doesNotMatch(DEFAULT_POST_TITLE, /<%\s*name\s*%>/i);
  assert.equal(assertPostTitle(DEFAULT_POST_TITLE), DEFAULT_POST_TITLE);
});

test('daily and playtest titles include curse details without template placeholders', () => {
  const utcDate = '2026-07-13';
  const daily = buildDailyPostTitle(utcDate);
  const playtest = buildPlaytestPostTitle(utcDate);
  assert.equal(daily, playtest);
  assert.match(daily, /^Daily Curse 2026-07-13 — /);
  assert.doesNotMatch(daily, /<%/);
  assert.throws(() => assertPostTitle('<% name %>'), /template placeholders/);
});
