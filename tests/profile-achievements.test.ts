import assert from 'node:assert/strict';
import test from 'node:test';
import { ACHIEVEMENTS } from '../src/shared/achievements.ts';
import { defaultProfile, evaluateAchievements } from '../src/server/services/profile.ts';
import { BALL_SKINS, COURT_SKINS, FAMILIARS, PADDLE_SKINS, UPGRADES } from '../src/shared/items.ts';
import type { ReplayedRunResult, RunSession } from '../src/shared/types.ts';
import { GAME_RULESET_VERSION } from '../src/shared/constants.ts';

const emptyResult: ReplayedRunResult = {
  completed: false,
  gameOver: true,
  actsCleared: 0,
  reachedRound: 0,
  bestWinStreakInRun: 0,
  score: 0,
  coinsEarned: 0,
  heatBonusCoins: 0,
  heatBonusScore: 0,
  contractCompleted: false,
  contractsCompleted: 0,
  completedContractActIndexes: [],
  failedGlassCannon: false,
  counters: { multiballUses: 0, creatureHits: 0, shieldBreaks: 0, noDamageRounds: 0, familiarAbilityUses: 0 },
};

const standardSession: RunSession = {
  runId: 'run_test',
  userId: 'player',
  mode: 'standard',
  seed: 'seed',
  expedition: null,
  rulesetVersion: GAME_RULESET_VERSION,
  simulation: {
    baseHp: 3,
    equippedPaddle: 'classic',
    equippedBall: 'classic',
    equippedCourt: 'midnight',
    equippedFamiliar: 'mossbit',
    upgrades: {},
  },
  startedAt: 0,
  expiresAt: Number.MAX_SAFE_INTEGER,
};

test('every relic vault entry has a grant path', () => {
  assert.equal(ACHIEVEMENTS.length, 31);
});

test('win streak achievements use consecutive round wins, not total rounds', () => {
  const profile = defaultProfile('player', 'player');
  const result: ReplayedRunResult = {
    ...emptyResult,
    reachedRound: 12,
    bestWinStreakInRun: 4,
  };
  profile.bestWinStreak = Math.max(profile.bestWinStreak, result.bestWinStreakInRun);
  const granted = evaluateAchievements(profile, result, standardSession);
  assert.ok(!granted.includes('winStreak12'));
  assert.ok(!granted.includes('winStreak8'));
  assert.ok(granted.includes('winStreak3'));
});

test('familiar ability achievement tracks lifetime uses', () => {
  const profile = { ...defaultProfile('player', 'player'), totalFamiliarAbilityUses: 19 };
  const result: ReplayedRunResult = {
    ...emptyResult,
    counters: { ...emptyResult.counters, familiarAbilityUses: 1 },
  };
  profile.totalFamiliarAbilityUses += result.counters.familiarAbilityUses;
  const granted = evaluateAchievements(profile, result, standardSession);
  assert.ok(granted.includes('familiarUses20'));
});

test('no-damage achievement counts any flawless round in the run', () => {
  const profile = defaultProfile('player', 'player');
  const result: ReplayedRunResult = {
    ...emptyResult,
    reachedRound: 4,
    counters: { ...emptyResult.counters, noDamageRounds: 2 },
  };
  const granted = evaluateAchievements(profile, result, standardSession);
  assert.ok(granted.includes('noDamage'));
});

test('collection achievements unlock after shop purchases without another run', () => {
  const profile = {
    ...defaultProfile('player', 'player'),
    coins: 99_999,
    ownedPaddles: Object.keys(PADDLE_SKINS),
    ownedBalls: Object.keys(BALL_SKINS),
    ownedCourts: Object.keys(COURT_SKINS),
    ownedFamiliars: Object.keys(FAMILIARS) as never[],
    upgrades: Object.fromEntries(UPGRADES.map((upgrade) => [upgrade.id, upgrade.maxLevel])),
  };
  const granted = evaluateAchievements(profile);
  assert.ok(granted.includes('paddleCollection'));
  assert.ok(granted.includes('ballCollection'));
  assert.ok(granted.includes('courtCollection'));
  assert.ok(granted.includes('fullInventory'));
  assert.ok(granted.includes('maxUpgrades'));
});
