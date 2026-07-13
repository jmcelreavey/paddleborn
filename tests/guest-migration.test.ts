import assert from 'node:assert/strict';
import test from 'node:test';
import { exclusiveOwned, featuredDailyExclusive } from '../src/shared/dailyExclusives.ts';
import { defaultProfile, mergeGuestIntoProfile } from '../src/server/services/profile.ts';

test('mergeGuestIntoProfile unions cosmetics and sums economy stats', () => {
  const registered = defaultProfile('player', 'player');
  const guest = {
    ...defaultProfile('guest:guest_00000000-0000-4000-8000-000000000001', 'Guest'),
    coins: 120,
    ownedBalls: ['classic', 'comet'],
    ownedPaddles: ['classic', 'neon'],
    equippedBall: 'comet',
    equippedPaddle: 'neon',
    upgrades: { paddleWidth: 2 },
    bestRound: 4,
    totalRuns: 3,
    achievements: ['winStreak3'],
    dailyClearStreak: 2,
    lastDailyClearDate: '2026-07-12',
  };

  const merged = mergeGuestIntoProfile(registered, guest);

  assert.equal(merged.coins, 120);
  assert.ok(merged.ownedBalls.includes('comet'));
  assert.ok(merged.ownedPaddles.includes('neon'));
  assert.equal(merged.equippedBall, 'comet');
  assert.equal(merged.equippedPaddle, 'neon');
  assert.equal(merged.upgrades.paddleWidth, 2);
  assert.equal(merged.bestRound, 4);
  assert.equal(merged.totalRuns, 3);
  assert.deepEqual(merged.achievements, ['winStreak3']);
  assert.equal(merged.dailyClearStreak, 2);
  assert.equal(merged.lastDailyClearDate, '2026-07-12');
});

test('mergeGuestIntoProfile keeps registered equipment when account already has progress', () => {
  const registered = {
    ...defaultProfile('player', 'player'),
    coins: 40,
    totalRuns: 2,
    equippedBall: 'plasma',
    ownedBalls: ['classic', 'plasma'],
  };
  const guest = {
    ...defaultProfile('guest:guest_00000000-0000-4000-8000-000000000002', 'Guest'),
    coins: 80,
    equippedBall: 'comet',
    ownedBalls: ['classic', 'comet'],
  };

  const merged = mergeGuestIntoProfile(registered, guest);

  assert.equal(merged.coins, 120);
  assert.equal(merged.equippedBall, 'plasma');
  assert.ok(merged.ownedBalls.includes('comet'));
});

test('mergeGuestIntoProfile re-grants today exclusive after guest clear', () => {
  const utcDate = '2026-07-13';
  const registered = defaultProfile('player', 'player');
  const guest = {
    ...defaultProfile('guest:guest_00000000-0000-4000-8000-000000000003', 'Guest'),
    lastDailyClearDate: utcDate,
    dailyClearStreak: 1,
  };

  const merged = mergeGuestIntoProfile(registered, guest, utcDate);
  const featured = featuredDailyExclusive(utcDate);
  assert.ok(exclusiveOwned(merged, featured), 'guest clear should unlock today exclusive on login');
});
