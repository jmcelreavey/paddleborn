import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DAILY_EXCLUSIVE_COUNT,
  DAILY_EXCLUSIVE_ROTATION,
  DAILY_EXCLUSIVES,
  addExclusiveToProfile,
  buildDailyExclusiveSnapshot,
  featuredDailyExclusive,
  featuredExclusiveIndex,
  tryGrantDailyExclusive,
} from '../src/shared/dailyExclusives.ts';
import { defaultProfile } from '../src/server/services/profile.ts';

test('daily exclusive rotation is deterministic by utc date', () => {
  const first = featuredDailyExclusive('2026-07-01');
  const repeat = featuredDailyExclusive('2026-07-01');
  const next = featuredDailyExclusive('2026-07-02');

  assert.equal(first.id, repeat.id);
  assert.notEqual(first.id, next.id);
  assert.equal(DAILY_EXCLUSIVE_ROTATION.length, DAILY_EXCLUSIVE_COUNT);
});

test('rotation cycles every 40 utc days', () => {
  const start = featuredExclusiveIndex('2026-01-01');
  const later = featuredExclusiveIndex('2026-02-10');
  assert.equal(start, later);
});

test('rotation includes all four exclusive kinds', () => {
  const kinds = new Set(DAILY_EXCLUSIVE_ROTATION.map((id) => DAILY_EXCLUSIVES[id].kind));
  assert.equal(kinds.size, 4);
  assert.equal(DAILY_EXCLUSIVE_ROTATION.length, 40);
});

test('grant is idempotent and only adds once', () => {
  const profile = defaultProfile('player', 'player');
  const utcDate = '2026-07-13';
  const featured = featuredDailyExclusive(utcDate);

  const first = tryGrantDailyExclusive(profile, utcDate, true);
  assert.ok(first.granted);
  assert.equal(first.granted?.id, featured.id);

  const second = tryGrantDailyExclusive(first.profile, utcDate, true);
  assert.equal(second.granted, null);
  assert.deepEqual(second.profile.ownedPaddles, first.profile.ownedPaddles);
  assert.deepEqual(second.profile.ownedBalls, first.profile.ownedBalls);
  assert.deepEqual(second.profile.ownedCourts, first.profile.ownedCourts);
  assert.deepEqual(second.profile.ownedFamiliars, first.profile.ownedFamiliars);
});

test('incomplete daily runs do not grant exclusives', () => {
  const profile = defaultProfile('player', 'player');
  const outcome = tryGrantDailyExclusive(profile, '2026-07-13', false);
  assert.equal(outcome.granted, null);
  assert.deepEqual(outcome.profile, profile);
});

test('addExclusiveToProfile is idempotent', () => {
  const profile = defaultProfile('player', 'player');
  const featured = featuredDailyExclusive('2026-07-13');
  const once = addExclusiveToProfile(profile, featured);
  const twice = addExclusiveToProfile(once, featured);
  assert.deepEqual(once, twice);
});

test('snapshot marks ownership for featured item', () => {
  const profile = defaultProfile('player', 'player');
  const utcDate = '2026-07-13';
  const featured = featuredDailyExclusive(utcDate);
  const locked = buildDailyExclusiveSnapshot(profile, utcDate, Date.parse(`${utcDate}T12:00:00.000Z`));
  assert.equal(locked.owned, false);
  assert.equal(locked.id, featured.id);
  assert.ok(locked.secondsUntilRotation > 0);

  const ownedProfile = addExclusiveToProfile(profile, featured);
  const unlocked = buildDailyExclusiveSnapshot(ownedProfile, utcDate, Date.parse(`${utcDate}T12:00:00.000Z`));
  assert.equal(unlocked.owned, true);
});
