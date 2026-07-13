import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { RunEngine } from '../src/shared/RunEngine.ts';
import { GAME_RULESET_VERSION, RUN_TRACE_VERSION } from '../src/shared/constants.ts';
import { buildDailyExpedition } from '../src/shared/daily.ts';
import { replayRun } from '../src/shared/runReplay.ts';
import type { FamiliarId, RunSession, RunTrace } from '../src/shared/types.ts';
import { claimRun } from '../src/server/services/settlement.ts';
import { applyPurchase, canPurchase, computeRewards, defaultProfile } from '../src/server/services/profile.ts';
import { BALL_SKINS, COURT_SKINS, FAMILIARS, PADDLE_SKINS, UPGRADES } from '../src/shared/items.ts';
import { ACHIEVEMENTS } from '../src/shared/achievements.ts';
import {
  FAMILIAR_ABILITY_FEEDBACK,
  FAMILIAR_ABILITY_IDS,
  familiarAbilityPresentationKey,
} from '../src/shared/familiarAbilities.ts';

const config = (equippedFamiliar: FamiliarId) => ({
  seed: 'parity-test',
  round: 1,
  baseHp: 3,
  equippedPaddle: 'classic',
  equippedBall: 'classic',
  equippedCourt: 'midnight',
  equippedFamiliar,
  upgrades: {},
  perkStacks: {},
});

test('familiar abilities produce visible run state', () => {
  const wispit = new RunEngine(config('wispit'));
  wispit.activateFamiliar();
  assert.equal(wispit.getRenderable().balls.length, 1);

  const mossbit = new RunEngine(config('mossbit'));
  mossbit.activateFamiliar();
  assert.equal(mossbit.getRenderable().timePoolActive, true);

  const bramblet = new RunEngine(config('bramblet'));
  bramblet.activateFamiliar();
  assert.equal(bramblet.snapshot().hasShield, true);

  const moonmote = new RunEngine(config('moonmote'));
  moonmote.activateFamiliar();
  assert.equal(moonmote.getRenderable().slowmoActive, true);

  const ledgerbat = new RunEngine(config('ledgerbat'));
  const coinsBefore = ledgerbat.snapshot().coins;
  ledgerbat.activateFamiliar();
  assert.ok(ledgerbat.snapshot().coins > coinsBefore);

  const gavelkin = new RunEngine(config('gavelkin'));
  gavelkin.activateFamiliar();
  assert.equal(gavelkin.getRenderable().ai.h, 40);
});

test('every familiar has a unique ability', () => {
  const abilityIds = Object.values(FAMILIARS).map((familiar) => familiar.abilityId);
  assert.equal(abilityIds.length, 35);
  assert.equal(new Set(abilityIds).size, 35);
});

test('familiar ability effect kinds and feedback are unique', () => {
  assert.equal(FAMILIAR_ABILITY_IDS.length, 35);
  const effectKinds = FAMILIAR_ABILITY_IDS.map((id) => FAMILIAR_ABILITY_FEEDBACK[id].effectKind);
  assert.equal(new Set(effectKinds).size, 35);

  const presentationKeys = FAMILIAR_ABILITY_IDS.map((id) => familiarAbilityPresentationKey(id));
  assert.equal(new Set(presentationKeys).size, 35);

  const visualKeys = FAMILIAR_ABILITY_IDS.map((id) => {
    const feedback = FAMILIAR_ABILITY_FEEDBACK[id];
    return [feedback.fx, feedback.frame, feedback.tint, feedback.size, feedback.anchor, feedback.hopScale].join('|');
  });
  assert.equal(new Set(visualKeys).size, 35);

  const sfxPitches = FAMILIAR_ABILITY_IDS.map((id) => FAMILIAR_ABILITY_FEEDBACK[id].sfxPitch);
  assert.equal(new Set(sfxPitches).size, 35);

  for (const familiar of Object.values(FAMILIARS)) {
    assert.equal(FAMILIAR_ABILITY_FEEDBACK[familiar.abilityId].effectKind.length > 0, true);
  }
});

test('differentiated familiar abilities leave distinct run state', () => {
  const bogmaw = new RunEngine(config('bogmaw'));
  bogmaw.activateFamiliar();
  assert.equal(bogmaw.getRenderable().timePoolActive, true);
  assert.ok(bogmaw.snapshot().petCooldown > 0);

  const glint = new RunEngine(config('glint'));
  const coinsBefore = glint.snapshot().coins;
  glint.activateFamiliar();
  assert.ok(glint.snapshot().coins > coinsBefore);
  assert.ok(glint.getRenderable().powerUps.length >= 1);

  const murk = new RunEngine(config('murk'));
  murk.activateFamiliar();
  assert.equal(murk.snapshot().hasShield, true);
  assert.equal(murk.getRenderable().slowmoActive, true);

  const garnetbat = new RunEngine(config('garnetbat'));
  garnetbat.activateFamiliar();
  garnetbat.update(0, false);
  assert.ok(garnetbat.getRenderable().player.h > 80);

  const chambergeist = new RunEngine(config('chambergeist'));
  chambergeist.activateFamiliar();
  assert.equal(chambergeist.getRenderable().slowmoActive, true);
});

test('expanded catalog exposes paginated variety', () => {
  assert.equal(Object.keys(PADDLE_SKINS).length, 25);
  assert.equal(Object.keys(BALL_SKINS).length, 25);
  assert.equal(Object.keys(COURT_SKINS).length, 25);
  assert.equal(Object.keys(FAMILIARS).length, 35);
  assert.equal(Object.values(FAMILIARS).filter((f) => f.price >= 0).length, 25);
  assert.equal(UPGRADES.length, 6);
  assert.equal(new Set(UPGRADES.map((upgrade) => upgrade.iconAssetKey)).size, 6);
});

test('rune purchases use catalog prices and persist levels', () => {
  const profile = { ...defaultProfile('rune-buyer', 'Rune Buyer'), coins: 1_000 };
  const purchase = canPurchase(profile, 'upgrade', 'paddleReach');
  assert.deepEqual(purchase, { ok: true, price: 175 });
  const upgraded = applyPurchase(profile, 'upgrade', 'paddleReach', purchase.price);
  assert.equal(upgraded.coins, 825);
  assert.equal(upgraded.upgrades.paddleReach, 1);
});

test('new runes change paddle reach, Rally Heat, and familiar cooldown', () => {
  const engine = new RunEngine({
    ...config('mossbit'),
    upgrades: { paddleReach: 1, rallyHeat: 1, petCooldown: 1 },
  });
  engine.update(0, false);
  assert.equal(engine.getRenderable().player.h, 84);

  const player = engine.getRenderable().player;
  Reflect.get(engine, 'hitPaddles').call(engine, {
    x: player.x + player.w + 2,
    y: player.y + player.h / 2,
    vx: -10,
    vy: 0,
    r: 8,
  });
  assert.equal(engine.snapshot().rallyHeat, 1.2);

  assert.equal(engine.activateFamiliar(), true);
  assert.equal(engine.snapshot().petCooldown, 3.6);
});

test('power-ups apply their required effects', () => {
  const engine = new RunEngine(config('mossbit'));
  const applyPowerUp = Reflect.get(engine, 'applyPowerUp');
  applyPowerUp.call(engine, 'slowmo');
  assert.equal(engine.snapshot().slowmoActive, true);

  applyPowerUp.call(engine, 'shield');
  assert.equal(engine.snapshot().hasShield, true);

  const wispit = new RunEngine(config('wispit'));
  wispit.activateFamiliar();
  const before = wispit.getRenderable().balls.length;
  Reflect.get(wispit, 'applyPowerUp').call(wispit, 'multiball');
  assert.ok(wispit.getRenderable().balls.length > before);
});

test('critter collection events distinguish hits from expiry', () => {
  const engine = new RunEngine(config('mossbit'));
  const pickup = { x: 300, y: 200, type: 'shield', life: 2 };
  Reflect.get(engine, 'balls').push({ x: 300, y: 200, vx: 1, vy: 0, r: 8 });
  Reflect.get(engine, 'powerUps').push(pickup);
  Reflect.get(engine, 'updatePickups').call(engine, 0);
  const collections = engine.drainCritterCollections();
  assert.equal(collections.length, 1);
  assert.equal(collections[0]?.actor, pickup);
  assert.equal(collections[0]?.hostile, false);
  assert.equal(collections[0]?.label, 'SHIELD');
  assert.equal(collections[0]?.tone, 'buff');
  assert.deepEqual(engine.drainCritterCollections(), []);
});

test('a deterministic run eventually resolves a score instead of reflecting forever', () => {
  const engine = new RunEngine(config('cindlet'));
  for (let frame = 0; frame < 4000; frame += 1) engine.update(1 / 60, false);
  const snapshot = engine.snapshot();
  assert.ok(snapshot.points > 0 || snapshot.hp < snapshot.maxHp);
});

test('Rally Heat caps, speeds threshold returns, pays player points, and resets after points', () => {
  const engine = new RunEngine(config('mossbit'));
  const hitPaddles = Reflect.get(engine, 'hitPaddles');
  const player = Reflect.get(engine, 'player');
  const returnBall = () => ({ x: player.x + player.w + 2, y: player.y + player.h / 2, vx: -10, vy: 0, r: 8 });

  hitPaddles.call(engine, returnBall());
  hitPaddles.call(engine, returnBall());
  const thresholdBall = returnBall();
  hitPaddles.call(engine, thresholdBall);
  assert.equal(engine.snapshot().rallyHeat, 3);
  assert.equal(engine.snapshot().rallyHeatBand, 1);
  assert.equal(thresholdBall.vx, 10.5);

  for (let hit = 0; hit < 2; hit += 1) hitPaddles.call(engine, returnBall());
  const secondBandBall = returnBall();
  hitPaddles.call(engine, secondBandBall);
  assert.equal(secondBandBall.vx, 11);

  for (let hit = 0; hit < 9; hit += 1) hitPaddles.call(engine, returnBall());
  assert.equal(engine.snapshot().rallyHeat, 12);
  assert.equal(engine.snapshot().rallyHeatMultiplier, 2);

  Reflect.get(engine, 'scoreAgainstAI').call(engine);
  const result = engine.result();
  assert.equal(result.heatBonusCoins, 10);
  assert.equal(result.heatBonusScore, 10);
  assert.equal(engine.snapshot().rallyHeat, 0);

  hitPaddles.call(engine, returnBall());
  Reflect.get(engine, 'scoreAgainstPlayer').call(engine);
  assert.equal(engine.snapshot().rallyHeat, 0);
  assert.equal(engine.result().heatBonusCoins, 10);
});

test('a scored multiball is replaced without clearing the other balls', () => {
  const engine = new RunEngine(config('wispit'));
  engine.activateFamiliar();
  const activeBall = engine.getRenderable().balls[0];
  assert.ok(activeBall);
  const scoredBall = { x: 809, y: 250, vx: 5, vy: 0, r: 8 };
  Reflect.get(engine, 'balls').push(scoredBall);

  Reflect.get(engine, 'updateBalls').call(engine, 0, false);

  const balls = engine.getRenderable().balls;
  assert.equal(engine.snapshot().points, 1);
  assert.equal(balls.length, 2);
  assert.ok(balls.includes(activeBall));
  assert.ok(!balls.includes(scoredBall));
});

test('pixel atlas covers catalog actors and animation states', () => {
  const atlas = JSON.parse(readFileSync(new URL('../public/assets/game/game-atlas.json', import.meta.url), 'utf8'));
  const frames = Reflect.get(atlas, 'frames');
  const size = Reflect.get(Reflect.get(atlas, 'meta'), 'size');
  for (const paddle of Object.values(PADDLE_SKINS)) for (const state of ['idle', 'strike', 'recover', 'slow', 'ability']) assert.ok(Reflect.has(frames, `${paddle.assetKey}.${state}`));
  for (const ball of Object.values(BALL_SKINS)) assert.ok(Reflect.has(frames, ball.assetKey));
  for (const court of Object.values(COURT_SKINS)) assert.ok(Reflect.has(frames, court.assetKey));
  for (const familiar of Object.values(FAMILIARS)) for (const state of ['idle', 'cheer', 'sad', 'active']) assert.ok(Reflect.has(frames, `${familiar.previewAssetKey}.${state}`));
  for (const achievement of ACHIEVEMENTS) assert.ok(Reflect.has(frames, achievement.iconAssetKey));
  for (const upgrade of UPGRADES) assert.ok(Reflect.has(frames, upgrade.iconAssetKey));
  for (const key of ['ui.logo', 'ui.menu.standard', 'ui.menu.daily', 'ui.menu.shop', 'ui.menu.board', 'ui.menu.trophy', 'ui.coin', 'ui.category.paddle', 'ui.category.ball', 'ui.category.court', 'ui.category.familiar', 'ui.category.upgrade']) assert.ok(Reflect.has(frames, key));
  for (const key of ['paddle.ai.idle', 'effect.contact', 'effect.score', 'effect.damage', 'effect.heat']) assert.ok(Reflect.has(frames, key));
  for (const key of ['powerup.grow', 'powerup.multiball', 'powerup.slowmo', 'powerup.shield', 'powerup.heart', 'creature.ghost', 'creature.demon', 'creature.fairy', 'creature.blob']) for (const state of ['idle', 'happy', 'angry']) assert.ok(Reflect.has(frames, `${key}.${state}`));
  for (const value of Object.values(frames)) {
    if (!value || typeof value !== 'object') assert.fail('Invalid atlas frame');
    const frame = Reflect.get(value, 'frame');
    assert.ok(Reflect.get(frame, 'x') + Reflect.get(frame, 'w') <= Reflect.get(size, 'w'));
    assert.ok(Reflect.get(frame, 'y') + Reflect.get(frame, 'h') <= Reflect.get(size, 'h'));
  }
});

test('weapon presentation does not change paddle collision geometry', () => {
  const engine = new RunEngine(config('mossbit'));
  const player = Reflect.get(engine, 'player');
  const geometry = { x: player.x, y: player.y, w: player.w, h: player.h };
  Reflect.get(engine, 'hitPaddles').call(engine, { x: player.x + player.w, y: player.y + player.h / 2, vx: -5, vy: 0, r: 8 });
  assert.deepEqual({ x: player.x, y: player.y, w: player.w, h: player.h }, geometry);
});

test('replay rejects an invalid perk trace and produces the same result twice', () => {
  const expedition = buildDailyExpedition('2026-07-11');
  const session: RunSession = {
    runId: 'run_test_1',
    userId: 'tester',
    mode: 'daily',
    seed: expedition.seed,
    expedition,
    rulesetVersion: GAME_RULESET_VERSION,
    simulation: {
      baseHp: 3,
      equippedPaddle: 'classic',
      equippedBall: 'classic',
      equippedCourt: 'midnight',
      equippedFamiliar: 'cindlet',
      upgrades: {},
    },
    startedAt: 0,
    expiresAt: Number.MAX_SAFE_INTEGER,
  };
  const invalid = replayRun(session, {
    version: RUN_TRACE_VERSION,
    ticks: 1,
    events: [{ tick: 0, type: 'perk', perkId: 'bigRacket' }],
  });
  assert.ok('error' in invalid);

  const outOfOrder = replayRun(session, {
    version: RUN_TRACE_VERSION,
    ticks: 4,
    events: [
      { tick: 2, type: 'target', targetY: 120 },
      { tick: 1, type: 'target', targetY: 160 },
    ],
  });
  assert.deepEqual(outOfOrder, { error: 'Invalid input timing' });

  const trace: RunTrace = { version: RUN_TRACE_VERSION, ticks: 54_000, events: [{ tick: 0, type: 'target', targetY: 0 }] };
  const first = replayRun(session, trace);
  const second = replayRun(session, trace);
  if ('error' in first) assert.fail(first.error);
  assert.deepEqual(first, second);
});

test('a daily run keeps one engine state through draft and act transitions', () => {
  const expedition = buildDailyExpedition('2026-07-11');
  // Pin the first two acts to a non-Glass-Cannon contract so the HP assertion is
  // independent of the daily seed (Glass Cannon forces starting HP to 1).
  for (const index of [0, 1]) {
    const act = expedition.acts[index];
    if (act) expedition.acts[index] = { ...act, contract: 'survivor' };
  }
  const engine = new RunEngine({ ...config('mossbit'), mode: 'daily', expedition });
  const scoreAgainstAI = Reflect.get(engine, 'scoreAgainstAI');
  for (let point = 0; point < 3; point += 1) scoreAgainstAI.call(engine);
  assert.equal(engine.snapshot().waitingDraft, true);
  const firstPerk = engine.draftOptions()[0];
  assert.ok(firstPerk);
  assert.equal(engine.choosePerk(firstPerk ?? ''), true);
  assert.equal(engine.snapshot().actsCleared, 0);

  for (let point = 0; point < 3; point += 1) scoreAgainstAI.call(engine);
  const secondPerk = engine.draftOptions()[0];
  assert.ok(secondPerk);
  assert.equal(engine.choosePerk(secondPerk ?? ''), true);
  const snapshot = engine.snapshot();
  assert.equal(snapshot.actsCleared, 1);
  assert.equal(snapshot.actIndex, 1);
  assert.equal(snapshot.hp, engine.currentAct?.contract === 'glassCannon' ? 1 : snapshot.maxHp);
});

test('round target holds at base early, steps up with depth, and caps', () => {
  const engine = new RunEngine(config('mossbit'));
  const refresh = Reflect.get(engine, 'refreshDerivedStats');
  assert.equal(engine.snapshot().pointsNeeded, 3);

  Reflect.set(engine, 'totalRoundsWon', 2);
  refresh.call(engine, false);
  assert.equal(engine.snapshot().pointsNeeded, 3);

  Reflect.set(engine, 'totalRoundsWon', 6);
  refresh.call(engine, false);
  assert.equal(engine.snapshot().pointsNeeded, 5);

  Reflect.set(engine, 'totalRoundsWon', 100);
  refresh.call(engine, false);
  assert.equal(engine.snapshot().pointsNeeded, 7);
});

test('AI prediction stays off at run start and ramps in deep runs', () => {
  const engine = new RunEngine(config('mossbit'));
  const refresh = Reflect.get(engine, 'refreshDerivedStats');
  assert.equal(Reflect.get(engine, 'aiPredict'), 0);

  Reflect.set(engine, 'totalRoundsWon', 8);
  refresh.call(engine, false);
  assert.equal(Reflect.get(engine, 'aiPredict'), 0);

  Reflect.set(engine, 'totalRoundsWon', 20);
  refresh.call(engine, false);
  assert.ok(Reflect.get(engine, 'aiPredict') > 0);
  assert.ok(Reflect.get(engine, 'aiPredict') <= 1);
});

test('endurance keeps the paddle full early and shrinks it to a floor deep', () => {
  const engine = new RunEngine(config('mossbit'));
  const refresh = Reflect.get(engine, 'refreshDerivedStats');
  assert.equal(Reflect.get(engine, 'paddleHeight'), 80);

  Reflect.set(engine, 'totalRoundsWon', 8);
  refresh.call(engine, false);
  assert.equal(Reflect.get(engine, 'paddleHeight'), 80);

  Reflect.set(engine, 'totalRoundsWon', 1000);
  refresh.call(engine, false);
  assert.equal(Reflect.get(engine, 'paddleHeight'), 48);
});

test('run score weights Rally Heat above plain coins', () => {
  const engine = new RunEngine(config('mossbit'));
  Reflect.set(engine, 'heatBonusScore', 10);
  Reflect.set(engine, 'coins', 0);
  assert.equal(engine.result().score, 30);
});

test('a run claim is idempotent and returns its stored receipt', async () => {
  const values = new Map<string, string>();
  const store = {
    async get(key: string) {
      return values.get(key);
    },
    async set(key: string, value: string, options?: { nx?: boolean }) {
      if (options?.nx && values.has(key)) return '';
      values.set(key, value);
      return 'OK';
    },
  };
  const first = await claimRun(store, 'claim:one', 'receipt:one', new Date(Date.now() + 60_000));
  assert.deepEqual(first, { state: 'claimed' });
  values.set('receipt:one', '{"type":"submit-run"}');
  const retry = await claimRun(store, 'claim:one', 'receipt:one', new Date(Date.now() + 60_000));
  assert.deepEqual(retry, { state: 'settled', receipt: '{"type":"submit-run"}' });
});

test('Glass Cannon starts at one HP and ends after damage', () => {
  const expedition = buildDailyExpedition('2026-07-12');
  const firstAct = expedition.acts[0];
  if (!firstAct) throw new Error('Expected a first daily act');
  expedition.acts[0] = { ...firstAct, contract: 'glassCannon' };
  const engine = new RunEngine({ ...config('mossbit'), mode: 'daily', expedition });
  assert.equal(engine.snapshot().hp, 1);
  Reflect.get(engine, 'scoreAgainstPlayer').call(engine);
  assert.equal(engine.snapshot().gameOver, true);
});

test('a completed daily run receives the configured completion reward', () => {
  const expedition = buildDailyExpedition('2026-07-11');
  const profile = defaultProfile('qa', 'qa');
  const session: RunSession = {
    runId: 'run_rewards',
    userId: 'qa',
    mode: 'daily',
    seed: expedition.seed,
    expedition,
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
  const rewards = computeRewards(profile, session, {
    completed: true,
    gameOver: false,
    actsCleared: 3,
    reachedRound: 7,
    bestWinStreakInRun: 4,
    score: 4_000,
    coinsEarned: 50,
    heatBonusCoins: 0,
    heatBonusScore: 0,
    contractCompleted: true,
    contractsCompleted: 1,
    completedContractActIndexes: [2],
    failedGlassCannon: false,
    counters: { multiballUses: 0, creatureHits: 0, shieldBreaks: 0, noDamageRounds: 0, familiarAbilityUses: 0 },
  }, '2026-07-11', false, 0);
  assert.equal(rewards.runCompletion, 120);
  assert.equal(rewards.firstClearBonus, 100);
});

test('Glass Cannon blocks shields and converts heals to coin', () => {
  const expedition = buildDailyExpedition('2026-07-12');
  const firstAct = expedition.acts[0];
  if (!firstAct) throw new Error('Expected a first daily act');
  expedition.acts[0] = { ...firstAct, contract: 'glassCannon' };
  const engine = new RunEngine({ ...config('mossbit'), mode: 'daily', expedition });
  assert.equal(engine.snapshot().maxHp, 1);
  assert.equal(engine.snapshot().hp, 1);

  const shield = Reflect.get(engine, 'applyPowerUp').call(engine, 'shield');
  assert.equal(engine.snapshot().hasShield, false);
  assert.equal(shield.label, '+COINS');

  const beforeCoins = engine.snapshot().coins;
  Reflect.get(engine, 'applyPowerUp').call(engine, 'heart');
  assert.equal(engine.snapshot().hp, 1);
  assert.equal(engine.snapshot().maxHp, 1);
  assert.ok(engine.snapshot().coins > beforeCoins);
});

test('multiball respects MAX_BALLS cap', () => {
  const engine = new RunEngine(config('wispit'));
  Reflect.set(engine, 'waitingForBall', false);
  Reflect.set(engine, 'balls', [
    { x: 400, y: 250, vx: 5, vy: 1, r: 8 },
    { x: 410, y: 240, vx: -4, vy: -1, r: 6 },
    { x: 390, y: 260, vx: 3, vy: 2, r: 6 },
    { x: 420, y: 230, vx: -2, vy: 1, r: 6 },
  ]);
  Reflect.get(engine, 'applyPowerUp').call(engine, 'multiball');
  assert.equal(engine.getRenderable().balls.length, 4);
});

test('standard runs can retire from draft after enough rounds', () => {
  const engine = new RunEngine(config('mossbit'));
  Reflect.set(engine, 'waitingDraft', true);
  Reflect.set(engine, 'totalRoundsWon', 3);
  assert.equal(engine.retireRun(), true);
  assert.equal(engine.snapshot().completed, true);
  assert.equal(engine.isTerminal(), true);
});

test('warpGates teleport any active ball, not only balls[0]', () => {
  const expedition = buildDailyExpedition('2026-07-12');
  const firstAct = expedition.acts[0];
  if (!firstAct) throw new Error('Expected a first daily act');
  expedition.acts[0] = { ...firstAct, arenaRule: 'warpGates' };
  const engine = new RunEngine({ ...config('mossbit'), mode: 'daily', expedition });
  Reflect.set(engine, 'waitingForBall', false);
  Reflect.set(engine, 'warpTimer', 0);
  Reflect.set(engine, 'balls', [
    { x: 100, y: 100, vx: 3, vy: 1, r: 8 },
    { x: 280, y: 120, vx: -3, vy: 0, r: 6 },
  ]);
  Reflect.get(engine, 'tickDailyArena').call(engine, 0);
  const balls = engine.getRenderable().balls;
  assert.equal(balls[1]?.x, 520);
  assert.equal(balls[1]?.y, 380);
});
