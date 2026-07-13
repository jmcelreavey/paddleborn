import {
  BALL_SKINS,
  COURT_SKINS,
  FAMILIARS,
  PADDLE_SKINS,
  STARTER_PROFILE_ITEMS,
  UPGRADES,
  upgradePrice,
} from '../../shared/items';
import { GAME_RULESET_VERSION, REWARD_CAPS, RUN_SESSION_TTL_MS, RUN_TICK_MS } from '../../shared/constants';
import { buildDailyExpedition } from '../../shared/daily';
import { utcDateString } from '../../shared/rng';
import type {
  DailyExpedition,
  PlayerProfile,
  ReplayedRunResult,
  RewardBreakdown,
  RunMode,
  RunSession,
  RunSimulationConfig,
  RunSubmission,
} from '../../shared/types';
import {
  ALL_ARENA_RULES,
  ALL_CONTRACTS,
  ALL_ENEMY_ARCHETYPES,
} from '../../shared/achievements';
import { isExclusiveInventoryId, resolveBallSkin, resolveCourtSkin, resolveFamiliar, resolvePaddleSkin, tryGrantDailyExclusive } from '../../shared/dailyExclusives';
import { GUEST_PROFILE_TTL_MS, isGuestUserId } from '../../shared/guest';

const PROFILE_PREFIX = 'profile:';
const RUN_PREFIX = 'run:';
const DAILY_FIRST_PREFIX = 'daily:first:';
const DAILY_BEST_PREFIX = 'daily:best:';
const LEADERBOARD_PREFIX = 'daily:board:';
const RUN_CLAIM_PREFIX = 'run:claim:';
const RUN_SETTLEMENT_PREFIX = 'run:settlement:';
const RUN_SETTLEMENT_OWNER_PREFIX = 'run:settlement-owner:';

export function profileKey(userId: string): string {
  return `${PROFILE_PREFIX}${userId}`;
}

export function runKey(runId: string): string {
  return `${RUN_PREFIX}${runId}`;
}

export function runClaimKey(runId: string): string {
  return `${RUN_CLAIM_PREFIX}${runId}`;
}

export function runSettlementKey(runId: string): string {
  return `${RUN_SETTLEMENT_PREFIX}${runId}`;
}

export function runSettlementOwnerKey(runId: string): string {
  return `${RUN_SETTLEMENT_OWNER_PREFIX}${runId}`;
}

export function leaderboardKey(utcDate: string): string {
  return `${LEADERBOARD_PREFIX}${utcDate}`;
}

export function dailyBestKey(userId: string, utcDate: string): string {
  return `${DAILY_BEST_PREFIX}${utcDate}:${userId}`;
}

export function dailyFirstKey(userId: string, utcDate: string): string {
  return `${DAILY_FIRST_PREFIX}${utcDate}:${userId}`;
}

export function defaultProfile(userId: string, username: string): PlayerProfile {
  return {
    userId,
    username,
    coins: 0,
    ownedPaddles: [...STARTER_PROFILE_ITEMS.ownedPaddles],
    ownedBalls: [...STARTER_PROFILE_ITEMS.ownedBalls],
    ownedCourts: [...STARTER_PROFILE_ITEMS.ownedCourts],
    ownedFamiliars: [...STARTER_PROFILE_ITEMS.ownedFamiliars],
    equippedPaddle: STARTER_PROFILE_ITEMS.equippedPaddle,
    equippedBall: STARTER_PROFILE_ITEMS.equippedBall,
    equippedCourt: STARTER_PROFILE_ITEMS.equippedCourt,
    equippedFamiliar: STARTER_PROFILE_ITEMS.equippedFamiliar,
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
}

export function parseProfile(raw: string | null | undefined, userId: string, username: string): PlayerProfile {
  if (!raw) return defaultProfile(userId, username);
  try {
    return { ...defaultProfile(userId, username), ...JSON.parse(raw) };
  } catch {
    return defaultProfile(userId, username);
  }
}

export function serializeProfile(profile: PlayerProfile): string {
  return JSON.stringify(profile);
}

function mergeUnique<T extends string>(left: T[], right: T[]): T[] {
  return [...new Set([...left, ...right])];
}

function mergeUpgrades(left: Record<string, number>, right: Record<string, number>): Record<string, number> {
  const merged = { ...left };
  for (const [key, level] of Object.entries(right)) {
    merged[key] = Math.max(merged[key] ?? 0, level);
  }
  return merged;
}

function mergeLastDailyClearDate(left: string | null, right: string | null): string | null {
  if (!left) return right;
  if (!right) return left;
  return left > right ? left : right;
}

function shouldAdoptGuestEquipment(profile: PlayerProfile): boolean {
  return profile.totalRuns === 0 && profile.coins === 0 && profile.achievements.length === 0;
}

/** Fold a guest session into a registered Reddit profile on first login. */
export function mergeGuestIntoProfile(registered: PlayerProfile, guest: PlayerProfile, utcDate?: string): PlayerProfile {
  const adoptGuestEquipment = shouldAdoptGuestEquipment(registered);
  let merged: PlayerProfile = {
    ...registered,
    coins: registered.coins + guest.coins,
    ownedPaddles: mergeUnique(registered.ownedPaddles, guest.ownedPaddles),
    ownedBalls: mergeUnique(registered.ownedBalls, guest.ownedBalls),
    ownedCourts: mergeUnique(registered.ownedCourts, guest.ownedCourts),
    ownedFamiliars: mergeUnique(registered.ownedFamiliars, guest.ownedFamiliars),
    equippedPaddle: adoptGuestEquipment ? guest.equippedPaddle : registered.equippedPaddle,
    equippedBall: adoptGuestEquipment ? guest.equippedBall : registered.equippedBall,
    equippedCourt: adoptGuestEquipment ? guest.equippedCourt : registered.equippedCourt,
    equippedFamiliar: adoptGuestEquipment ? guest.equippedFamiliar : registered.equippedFamiliar,
    upgrades: mergeUpgrades(registered.upgrades, guest.upgrades),
    bestRound: Math.max(registered.bestRound, guest.bestRound),
    bestWinStreak: Math.max(registered.bestWinStreak, guest.bestWinStreak),
    dailyClearStreak: Math.max(registered.dailyClearStreak, guest.dailyClearStreak),
    lastDailyClearDate: mergeLastDailyClearDate(registered.lastDailyClearDate, guest.lastDailyClearDate),
    totalRuns: registered.totalRuns + guest.totalRuns,
    totalCoins: registered.totalCoins + guest.totalCoins,
    totalFamiliarAbilityUses: registered.totalFamiliarAbilityUses + guest.totalFamiliarAbilityUses,
    achievements: mergeUnique(registered.achievements, guest.achievements),
    dailyArenaClears: mergeUnique(registered.dailyArenaClears, guest.dailyArenaClears),
    dailyEnemyClears: mergeUnique(registered.dailyEnemyClears, guest.dailyEnemyClears),
    dailyContractClears: mergeUnique(registered.dailyContractClears, guest.dailyContractClears),
  };
  // Guests can't claim exclusives mid-session. If they cleared today's curse, grant on login.
  if (utcDate && guest.lastDailyClearDate === utcDate) {
    merged = tryGrantDailyExclusive(merged, utcDate, true).profile;
  }
  return merged;
}

export function guestProfileExpiration(): Date {
  return new Date(Date.now() + GUEST_PROFILE_TTL_MS);
}

export function profileWriteOptions(userId: string): { expiration?: Date } {
  return isGuestUserId(userId) ? { expiration: guestProfileExpiration() } : {};
}

export { isGuestUserId };

export function createRunSession(
  runId: string,
  userId: string,
  mode: RunMode,
  seed: string,
  expedition: DailyExpedition | null,
  simulation: RunSimulationConfig
): RunSession {
  const startedAt = Date.now();
  return {
    runId,
    userId,
    mode,
    seed,
    expedition,
    rulesetVersion: GAME_RULESET_VERSION,
    simulation,
    startedAt,
    expiresAt: startedAt + RUN_SESSION_TTL_MS,
  };
}

export function serializeRun(session: RunSession): string {
  return JSON.stringify(session);
}

export function parseRun(raw: string | null | undefined): RunSession | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as RunSession;
  } catch {
    return null;
  }
}

export function maxCoinsForResult(mode: RunMode, result: ReplayedRunResult): number {
  const base = REWARD_CAPS.standardRunMaxCoins;
  const contractBonus = result.contractsCompleted * REWARD_CAPS.contractBonus;
  const actBonus = mode === 'daily' ? result.actsCleared * REWARD_CAPS.dailyActCompletion : 0;
  return base + contractBonus + actBonus + REWARD_CAPS.firstClearBonus + REWARD_CAPS.personalBestBonus;
}

export function validateSubmission(session: RunSession, submission: RunSubmission): string | null {
  if (session.runId !== submission.runId) return 'Run id mismatch';
  if (session.rulesetVersion !== submission.rulesetVersion) return 'Run ruleset mismatch';
  if (Date.now() > session.expiresAt) return 'Run session expired';
  const replayMs = submission.trace.ticks * RUN_TICK_MS;
  if (replayMs < 5000 || replayMs > RUN_SESSION_TTL_MS) return 'Invalid run duration';
  if (Date.now() - session.startedAt + 1_500 < replayMs) return 'Run submitted too quickly';
  return null;
}

export function computeRewards(
  _profile: PlayerProfile,
  session: RunSession,
  result: ReplayedRunResult,
  _utcDate: string,
  hadFirstClear: boolean,
  previousBest: number
): RewardBreakdown {
  const runCoins = Math.min(result.coinsEarned, maxCoinsForResult(session.mode, result));
  const runCompletion = session.mode === 'daily' && result.completed ? REWARD_CAPS.dailyRunCompletion : 0;
  let actCompletion = 0;
  let contractBonus = 0;
  let firstClearBonus = 0;
  let personalBestBonus = 0;

  if (session.mode === 'daily') {
    actCompletion = result.actsCleared * REWARD_CAPS.dailyActCompletion;
    contractBonus = result.contractsCompleted * REWARD_CAPS.contractBonus;
    if (!hadFirstClear && result.completed) firstClearBonus = REWARD_CAPS.firstClearBonus;
    if (result.score > previousBest) personalBestBonus = REWARD_CAPS.personalBestBonus;
  }

  const totalAwarded = runCoins + runCompletion + actCompletion + contractBonus + firstClearBonus + personalBestBonus;
  return {
    runCoins,
    runCompletion,
    actCompletion,
    contractBonus,
    firstClearBonus,
    personalBestBonus,
    totalAwarded,
  };
}

export function updateDailyStreak(profile: PlayerProfile, utcDate: string): PlayerProfile {
  const yesterday = new Date(`${utcDate}T00:00:00.000Z`);
  yesterday.setUTCDate(yesterday.getUTCDate() - 1);
  const yesterdayStr = yesterday.toISOString().slice(0, 10);

  if (profile.lastDailyClearDate === utcDate) {
    return profile;
  }

  if (profile.lastDailyClearDate === yesterdayStr) {
    return { ...profile, dailyClearStreak: profile.dailyClearStreak + 1, lastDailyClearDate: utcDate };
  }

  return { ...profile, dailyClearStreak: 1, lastDailyClearDate: utcDate };
}

export function evaluateAchievements(
  profile: PlayerProfile,
  result?: ReplayedRunResult,
  session?: RunSession,
): string[] {
  const unlocked = new Set(profile.achievements);
  const newly: string[] = [];

  const grant = (id: string) => {
    if (!unlocked.has(id)) {
      unlocked.add(id);
      newly.push(id);
    }
  };

  if (result && session) {
    if (result.reachedRound >= 1) grant('firstWin');
    if (result.reachedRound >= 5) grant('round5');
    if (result.reachedRound >= 10) grant('round10');
    if (result.reachedRound >= 20) grant('round20');

    if (result.counters.noDamageRounds > 0) grant('noDamage');
    if (result.counters.multiballUses >= 5) grant('multiball5');
    if (result.counters.creatureHits >= 10) grant('creature10');
    if (result.counters.shieldBreaks >= 3) grant('shieldBreak3');

    const wonRun = session.mode === 'daily' ? result.completed : result.reachedRound >= 3;
    if (profile.equippedFamiliar === 'mossbit' && wonRun) grant('mossbitWin');
    if (profile.equippedFamiliar === 'wispit' && wonRun) grant('wispitWin');
    if (profile.equippedFamiliar === 'cindlet' && wonRun) grant('cindletWin');

    if (session.mode === 'daily') {
      if (result.completed) grant('dailyFirst');
      if (result.completedContractActIndexes.some((index) => session.expedition?.acts[index]?.contract === 'glassCannon')) {
        grant('glassHero');
      }
      if (result.completedContractActIndexes.some((index) => session.expedition?.acts[index]?.contract === 'speedClear')) {
        grant('speedDemon');
      }
    }
  }

  if (profile.coins >= 1000) grant('coinHoard');

  const maxedUpgrades = UPGRADES.every((upgrade) => (profile.upgrades[upgrade.id] ?? 0) >= upgrade.maxLevel);
  if (maxedUpgrades) grant('maxUpgrades');

  if (profile.totalFamiliarAbilityUses >= 20) grant('familiarUses20');

  if (Object.keys(PADDLE_SKINS).every((id) => profile.ownedPaddles.includes(id))) grant('paddleCollection');
  if (Object.keys(BALL_SKINS).every((id) => profile.ownedBalls.includes(id))) grant('ballCollection');
  if (Object.keys(COURT_SKINS).every((id) => profile.ownedCourts.includes(id))) grant('courtCollection');
  if (
    Object.keys(PADDLE_SKINS).every((id) => profile.ownedPaddles.includes(id)) &&
    Object.keys(BALL_SKINS).every((id) => profile.ownedBalls.includes(id)) &&
    Object.keys(COURT_SKINS).every((id) => profile.ownedCourts.includes(id)) &&
    Object.keys(FAMILIARS).every((id) => profile.ownedFamiliars.includes(id as never))
  ) {
    grant('fullInventory');
  }

  if (profile.dailyArenaClears.length >= ALL_ARENA_RULES.length) grant('arenaMaster');
  if (profile.dailyEnemyClears.length >= ALL_ENEMY_ARCHETYPES.length) grant('enemyMaster');
  if (profile.dailyContractClears.length >= ALL_CONTRACTS.length) grant('contractSpecialist');

  if (profile.dailyClearStreak >= 2) grant('dailyStreak2');
  if (profile.dailyClearStreak >= 3) grant('dailyStreak3');
  if (profile.dailyClearStreak >= 7) grant('dailyStreak7');
  if (profile.bestWinStreak >= 3) grant('winStreak3');
  if (profile.bestWinStreak >= 5) grant('winStreak5');
  if (profile.bestWinStreak >= 8) grant('winStreak8');
  if (profile.bestWinStreak >= 12) grant('winStreak12');

  profile.achievements = [...unlocked];
  return newly;
}

export function canPurchase(profile: PlayerProfile, itemType: PurchaseItemType, itemId: string): { ok: boolean; price: number; message?: string } {
  if (isExclusiveInventoryId(itemId)) {
    return { ok: false, price: 0, message: 'Daily exclusive — clear the curse to claim' };
  }
  if (itemType === 'upgrade') {
    const level = profile.upgrades[itemId] ?? 0;
    const def = UPGRADES.find((u) => u.id === itemId);
    if (!def) return { ok: false, price: 0, message: 'Unknown upgrade' };
    if (level >= def.maxLevel) return { ok: false, price: 0, message: 'Upgrade maxed' };
    const price = upgradePrice(itemId, level);
    if (profile.coins < price) return { ok: false, price, message: 'Not enough coins' };
    return { ok: true, price };
  }

  const catalog = itemCatalog(itemType, itemId);
  if (!catalog) return { ok: false, price: 0, message: 'Unknown item' };
  if (owned(profile, itemType, itemId)) return { ok: false, price: catalog.price, message: 'Already owned' };
  if (profile.coins < catalog.price) return { ok: false, price: catalog.price, message: 'Not enough coins' };
  return { ok: true, price: catalog.price };
}

export type PurchaseItemType = 'paddle' | 'ball' | 'court' | 'familiar' | 'upgrade';

function itemCatalog(itemType: PurchaseItemType, itemId: string) {
  switch (itemType) {
    case 'paddle':
      return PADDLE_SKINS[itemId] ?? resolvePaddleSkin(itemId);
    case 'ball':
      return BALL_SKINS[itemId] ?? resolveBallSkin(itemId);
    case 'court':
      return COURT_SKINS[itemId] ?? resolveCourtSkin(itemId);
    case 'familiar':
      return FAMILIARS[itemId as keyof typeof FAMILIARS] ?? resolveFamiliar(itemId);
    default:
      return undefined;
  }
}

function owned(profile: PlayerProfile, itemType: PurchaseItemType, itemId: string): boolean {
  switch (itemType) {
    case 'paddle':
      return profile.ownedPaddles.includes(itemId);
    case 'ball':
      return profile.ownedBalls.includes(itemId);
    case 'court':
      return profile.ownedCourts.includes(itemId);
    case 'familiar':
      return profile.ownedFamiliars.includes(itemId as never);
    default:
      return false;
  }
}

export function applyPurchase(profile: PlayerProfile, itemType: PurchaseItemType, itemId: string, price: number): PlayerProfile {
  const next = { ...profile, coins: profile.coins - price };
  if (itemType === 'upgrade') {
    next.upgrades = { ...profile.upgrades, [itemId]: (profile.upgrades[itemId] ?? 0) + 1 };
    return next;
  }
  if (itemType === 'paddle') next.ownedPaddles = [...profile.ownedPaddles, itemId];
  if (itemType === 'ball') next.ownedBalls = [...profile.ownedBalls, itemId];
  if (itemType === 'court') next.ownedCourts = [...profile.ownedCourts, itemId];
  if (itemType === 'familiar') next.ownedFamiliars = [...profile.ownedFamiliars, itemId as never];
  return next;
}

export function applyEquip(profile: PlayerProfile, itemType: Exclude<PurchaseItemType, 'upgrade'>, itemId: string): PlayerProfile | null {
  if (!owned(profile, itemType, itemId)) return null;
  const next = { ...profile };
  if (itemType === 'paddle') next.equippedPaddle = itemId;
  if (itemType === 'ball') next.equippedBall = itemId;
  if (itemType === 'court') next.equippedCourt = itemId;
  if (itemType === 'familiar') next.equippedFamiliar = itemId as never;
  return next;
}

export function todayExpedition(): DailyExpedition {
  return buildDailyExpedition(utcDateString());
}
