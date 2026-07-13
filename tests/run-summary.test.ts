import assert from 'node:assert/strict';
import test from 'node:test';
import {
  actBrief,
  failureAttribution,
  firstRunGoalLabel,
  formatRunStats,
  nextObjectiveHint,
} from '../src/shared/runSummary.ts';
import type { DailyActCard, PlayerProfile, ReplayedRunResult } from '../src/shared/types.ts';

const baseProfile: PlayerProfile = {
  userId: 'u1',
  username: 'tester',
  coins: 0,
  ownedPaddles: ['classic'],
  ownedBalls: ['classic'],
  ownedCourts: ['midnight'],
  ownedFamiliars: ['mossbit'],
  equippedPaddle: 'classic',
  equippedBall: 'classic',
  equippedCourt: 'midnight',
  equippedFamiliar: 'mossbit',
  upgrades: {},
  bestRound: 0,
  bestWinStreak: 0,
  dailyClearStreak: 0,
  lastDailyClearDate: null,
  totalRuns: 0,
  totalCoins: 0,
  totalFamiliarAbilityUses: 0,
  achievements: [],
  dailyArenaClears: [],
  dailyEnemyClears: [],
  dailyContractClears: [],
};

const baseResult: ReplayedRunResult = {
  completed: false,
  gameOver: true,
  actsCleared: 0,
  reachedRound: 2,
  bestWinStreakInRun: 2,
  score: 200,
  coinsEarned: 40,
  heatBonusCoins: 0,
  heatBonusScore: 0,
  contractCompleted: false,
  contractsCompleted: 0,
  completedContractActIndexes: [],
  failedGlassCannon: false,
  counters: {
    multiballUses: 0,
    creatureHits: 0,
    shieldBreaks: 0,
    noDamageRounds: 0,
    familiarAbilityUses: 0,
  },
};

const sampleAct: DailyActCard = {
  arenaRule: 'stormCourt',
  enemyArchetype: 'splitter',
  contract: 'survivor',
  roundsToClear: 2,
};

test('formatRunStats joins run metrics', () => {
  const line = formatRunStats({ ...baseResult, actsCleared: 1, bestWinStreakInRun: 4 });
  assert.match(line, /2 rounds won/);
  assert.match(line, /1 act cleared/);
  assert.match(line, /best streak x4/);
  assert.match(line, /40 run coins/);
});

test('failureAttribution explains glass cannon deaths', () => {
  const line = failureAttribution({
    result: { ...baseResult, failedGlassCannon: true },
    act: { ...sampleAct, contract: 'glassCannon' },
    rivalPoints: 3,
    hp: 0,
  });
  assert.equal(line, 'Glass Cannon contract: one scratch ended the run.');
});

test('failureAttribution names the scoring enemy', () => {
  const line = failureAttribution({
    result: baseResult,
    act: sampleAct,
    rivalPoints: 3,
    hp: 0,
  });
  assert.ok(line);
  assert.match(line, /Splitter landed 3 hits past you/);
  assert.match(line, /Contract \(Survivor\) still unpaid/);
});

test('nextObjectiveHint guides first runs', () => {
  const hint = nextObjectiveHint(baseResult, baseProfile, 'standard');
  assert.match(hint, /Win 2 rounds|Bank Rally Heat/);
});

test('nextObjectiveHint celebrates clears', () => {
  const hint = nextObjectiveHint(
    { ...baseResult, completed: true },
    { ...baseProfile, totalRuns: 5 },
    'daily',
  );
  assert.match(hint, /midnight UTC/);
});

test('actBrief summarizes arena and contract', () => {
  const line = actBrief(sampleAct, 0);
  assert.match(line, /Act 1:/);
  assert.match(line, /Storm Court/);
  assert.match(line, /Splitter/);
  assert.match(line, /Survivor/);
});

test('firstRunGoalLabel only shows for new players', () => {
  assert.equal(firstRunGoalLabel(baseProfile), 'First descent: win 2 rounds to clear Act 1');
  assert.equal(firstRunGoalLabel({ ...baseProfile, totalRuns: 1 }), null);
});
