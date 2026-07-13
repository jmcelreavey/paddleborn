import { Context } from 'hono';
import { Hono } from 'hono';
import { randomUUID } from 'node:crypto';
import { redis, reddit } from '@devvit/web/server';
import { LEADERBOARD_LIMIT, RUN_SESSION_TTL_MS } from '../../shared/constants';
import type {
  ApiError,
  EquipRequest,
  EquipResponse,
  InitResponse,
  LeaderboardResponse,
  ProfileResponse,
  PurchaseRequest,
  PurchaseResponse,
  StartRunRequest,
  StartRunResponse,
  SubmitRunRequest,
  SubmitRunResponse,
} from '../../shared/api';
import { buildDailyExpedition } from '../../shared/daily';
import { buildDailyExclusiveSnapshot, tryGrantDailyExclusive } from '../../shared/dailyExclusives';
import { GUEST_ID_HEADER, isValidGuestId } from '../../shared/guest';
import { utcDateString } from '../../shared/rng';
import { replayRun } from '../../shared/runReplay';
import type { LeaderboardEntry, PlayerProfile } from '../../shared/types';
import {
  applyEquip,
  applyPurchase,
  canPurchase,
  computeRewards,
  createRunSession,
  dailyBestKey,
  dailyFirstKey,
  evaluateAchievements,
  leaderboardKey,
  mergeGuestIntoProfile,
  parseProfile,
  parseRun,
  profileKey,
  profileWriteOptions,
  runKey,
  runClaimKey,
  runSettlementKey,
  runSettlementOwnerKey,
  serializeProfile,
  serializeRun,
  todayExpedition,
  updateDailyStreak,
  validateSubmission,
} from '../services/profile';
import { claimRun } from '../services/settlement';

export const api = new Hono();

type PlayerAuth = {
  userId: string;
  username: string;
  isGuest: boolean;
};

function error(c: Context, message: string, status: 400 | 401 | 403 | 404 | 409 | 500 = 400) {
  return c.json<ApiError>({ status: 'error', message }, status);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object';
}

function isSubmitRunRequest(value: unknown): value is SubmitRunRequest {
  if (!isRecord(value) || !isRecord(value.trace)) return false;
  return typeof value.runId === 'string' && typeof value.rulesetVersion === 'string' && typeof value.trace.version === 'number' && typeof value.trace.ticks === 'number' && Array.isArray(value.trace.events);
}

async function resolvePlayer(c: Context): Promise<PlayerAuth | { error: ReturnType<typeof error> }> {
  const username = await reddit.getCurrentUsername();
  if (username) {
    return { userId: username, username, isGuest: false };
  }
  const guestId = c.req.header(GUEST_ID_HEADER)?.trim();
  if (guestId && isValidGuestId(guestId)) {
    return { userId: `guest:${guestId}`, username: 'Guest', isGuest: true };
  }
  return { error: error(c, 'Sign in or refresh to play as guest', 401) };
}

async function resolveOptionalPlayer(c: Context): Promise<PlayerAuth | null> {
  const username = await reddit.getCurrentUsername();
  if (username) {
    return { userId: username, username, isGuest: false };
  }
  const guestId = c.req.header(GUEST_ID_HEADER)?.trim();
  if (guestId && isValidGuestId(guestId)) {
    return { userId: `guest:${guestId}`, username: 'Guest', isGuest: true };
  }
  return null;
}

function requireRegisteredPlayer(auth: PlayerAuth, c: Context) {
  if (auth.isGuest) {
    return error(c, 'Sign in to save progress', 403);
  }
  return null;
}

async function loadProfile(userId: string, username: string) {
  const raw = await redis.get(profileKey(userId));
  return parseProfile(raw, userId, username);
}

async function saveProfile(profile: PlayerProfile) {
  await redis.set(profileKey(profile.userId), serializeProfile(profile), profileWriteOptions(profile.userId));
}

type ProfileMutation = { profile: PlayerProfile } | { error: string };

async function mutateProfile(userId: string, username: string, mutate: (profile: PlayerProfile) => ProfileMutation): Promise<ProfileMutation> {
  const key = profileKey(userId);
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const tx = await redis.watch(key);
    const profile = parseProfile(await redis.get(key), userId, username);
    const outcome = mutate(profile);
    if ('error' in outcome) {
      await tx.unwatch();
      return outcome;
    }
    await tx.multi();
    await tx.set(key, serializeProfile(outcome.profile), profileWriteOptions(userId));
    const committed = await tx.exec();
    if (committed.length >= 1) return outcome;
  }
  return { error: 'Profile changed; retry' };
}

async function playerLeaderboardStanding(username: string, utcDate: string) {
  const key = leaderboardKey(utcDate);
  const playerRow = await redis.zRank(key, username);
  if (playerRow === undefined || playerRow === null) {
    return { rank: null, score: null };
  }
  const playerScore = (await redis.zScore(key, username)) ?? null;
  const playerRank = await redis.zCard(key) - playerRow;
  return { rank: playerRank, score: playerScore };
}

api.get('/init', async (c) => {
  const auth = await resolvePlayer(c);
  if ('error' in auth) return auth.error;
  const { userId, username, isGuest } = auth;
  const utcDate = utcDateString();
  let profile = await loadProfile(userId, username);
  let guestMerged = false;

  if (!isGuest) {
    const guestId = c.req.header(GUEST_ID_HEADER)?.trim();
    if (guestId && isValidGuestId(guestId)) {
      const guestUserId = `guest:${guestId}`;
      const guestRaw = await redis.get(profileKey(guestUserId));
      if (guestRaw) {
        const guestProfile = parseProfile(guestRaw, guestUserId, 'Guest');
        profile = mergeGuestIntoProfile(profile, guestProfile, utcDate);
        await saveProfile(profile);
        await redis.del(profileKey(guestUserId));
        guestMerged = true;
      }
    }
  }

  if (!(await redis.get(profileKey(userId)))) {
    await saveProfile(profile);
  }

  const dailyLeaderboard = isGuest
    ? { rank: null, score: null }
    : await playerLeaderboardStanding(username, utcDate);
  return c.json<InitResponse>({
    type: 'init',
    profile,
    daily: buildDailyExpedition(utcDate),
    utcDate,
    isGuest,
    guestMerged: guestMerged || undefined,
    dailyLeaderboard,
    dailyExclusive: buildDailyExclusiveSnapshot(profile, utcDate),
  });
});

api.get('/profile', async (c) => {
  const auth = await resolvePlayer(c);
  if ('error' in auth) return auth.error;
  const profile = await loadProfile(auth.userId, auth.username);
  return c.json<ProfileResponse>({ type: 'profile', profile });
});

api.post('/run/start', async (c) => {
  const auth = await resolvePlayer(c);
  if ('error' in auth) return auth.error;
  const body = (await c.req.json()) as StartRunRequest;
  const profile = await loadProfile(auth.userId, auth.username);
  const runId = `run_${randomUUID()}`;
  const expedition = body.mode === 'daily' ? todayExpedition() : null;
  const seed = expedition?.seed ?? `standard:${Date.now()}`;
  const session = createRunSession(runId, auth.userId, body.mode, seed, expedition, {
    baseHp: 3,
    equippedPaddle: profile.equippedPaddle,
    equippedBall: profile.equippedBall,
    equippedCourt: profile.equippedCourt,
    equippedFamiliar: profile.equippedFamiliar,
    upgrades: { ...profile.upgrades },
  });
  await redis.set(runKey(runId), serializeRun(session), { expiration: new Date(session.expiresAt) });
  return c.json<StartRunResponse>({
    type: 'run-start',
    runId,
    mode: body.mode,
    seed,
    profile,
    expedition,
    expiresAt: session.expiresAt,
  });
});

api.post('/run/submit', async (c) => {
  const auth = await resolvePlayer(c);
  if ('error' in auth) return auth.error;
  const payload: unknown = await c.req.json().catch(() => null);
  if (!isSubmitRunRequest(payload)) return error(c, 'Invalid run submission');
  const body = payload;
  const receiptKey = runSettlementKey(body.runId);
  const receiptOwner = await redis.get(runSettlementOwnerKey(body.runId));
  const existingReceipt = await redis.get(receiptKey);
  if (existingReceipt) {
    if (receiptOwner !== auth.userId) return error(c, 'Run session not found', 404);
    return c.body(existingReceipt, 200, { 'Content-Type': 'application/json' });
  }
  const session = parseRun(await redis.get(runKey(body.runId)));
  if (!session) return error(c, 'Run session not found', 404);
  if (session.userId !== auth.userId) return error(c, 'Run session does not belong to player', 403);
  const validationError = validateSubmission(session, body);
  if (validationError) return error(c, validationError);

  const replay = replayRun(session, body.trace);
  if ('error' in replay) return error(c, replay.error);
  const claim = await claimRun(redis, runClaimKey(body.runId), receiptKey, new Date(Date.now() + 5 * 60 * 1000));
  if (claim.state === 'settled') return c.body(claim.receipt, 200, { 'Content-Type': 'application/json' });
  if (claim.state === 'pending') {
    return error(c, 'Run settlement in progress', 409);
  }

  try {
    const utcDate = session.expedition?.utcDate ?? utcDateString();
    const profileStorageKey = profileKey(auth.userId);
    const firstKey = dailyFirstKey(auth.userId, utcDate);
    const bestKey = dailyBestKey(auth.userId, utcDate);
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const receiptOwnerKey = runSettlementOwnerKey(body.runId);
      const tx = await redis.watch(profileStorageKey, firstKey, bestKey, receiptKey, receiptOwnerKey);
      const storedReceipt = await redis.get(receiptKey);
      if (storedReceipt) {
        await tx.unwatch();
        return c.body(storedReceipt, 200, { 'Content-Type': 'application/json' });
      }
      const profile = parseProfile(await redis.get(profileStorageKey), auth.userId, auth.username);
      const hadFirstClear = Boolean(await redis.get(firstKey));
      const previousBest = Number((await redis.get(bestKey)) ?? '0');
      const rewards = computeRewards(profile, session, replay.result, utcDate, hadFirstClear, previousBest);
      let exclusiveGranted: ReturnType<typeof tryGrantDailyExclusive>['granted'] = null;
      let nextProfile = {
        ...profile,
        coins: profile.coins + rewards.totalAwarded,
        totalCoins: profile.totalCoins + rewards.totalAwarded,
        totalRuns: profile.totalRuns + 1,
        bestRound: Math.max(profile.bestRound, replay.result.reachedRound),
        bestWinStreak: Math.max(profile.bestWinStreak, replay.result.bestWinStreakInRun),
        totalFamiliarAbilityUses: profile.totalFamiliarAbilityUses + replay.result.counters.familiarAbilityUses,
      };

      if (session.mode === 'daily') {
        if (replay.result.completed) nextProfile = updateDailyStreak(nextProfile, utcDate);
        if (replay.result.completed && !auth.isGuest) {
          const grant = tryGrantDailyExclusive(nextProfile, utcDate, true);
          nextProfile = grant.profile;
          exclusiveGranted = grant.granted;
        }
        for (const act of session.expedition?.acts.slice(0, replay.result.actsCleared) ?? []) {
          if (!nextProfile.dailyArenaClears.includes(act.arenaRule)) nextProfile.dailyArenaClears = [...nextProfile.dailyArenaClears, act.arenaRule];
          if (!nextProfile.dailyEnemyClears.includes(act.enemyArchetype)) nextProfile.dailyEnemyClears = [...nextProfile.dailyEnemyClears, act.enemyArchetype];
        }
        for (const index of replay.result.completedContractActIndexes) {
          const contract = session.expedition?.acts[index]?.contract;
          if (contract && !nextProfile.dailyContractClears.includes(contract)) nextProfile.dailyContractClears = [...nextProfile.dailyContractClears, contract];
        }
      }

      const newAchievements = evaluateAchievements(nextProfile, replay.result, session);
      const response: SubmitRunResponse = {
        type: 'submit-run',
        profile: nextProfile,
        rewards,
        newAchievements,
        daily: session.mode === 'daily' ? {
          score: replay.result.score,
          actsCleared: replay.result.actsCleared,
          contractsCompleted: replay.result.contractsCompleted,
          completedContracts: replay.result.completedContractActIndexes.flatMap((index) => {
            const contract = session.expedition?.acts[index]?.contract;
            return contract ? [contract] : [];
          }),
          personalBest: replay.result.score > previousBest,
          exclusiveGranted: exclusiveGranted
            ? { id: exclusiveGranted.id, kind: exclusiveGranted.kind, name: exclusiveGranted.name }
            : null,
        } : null,
      };
      await tx.multi();
      let queuedCommands = 2;
      await tx.set(profileStorageKey, serializeProfile(nextProfile), profileWriteOptions(auth.userId));
      if (session.mode === 'daily' && !auth.isGuest) {
        if (!hadFirstClear && replay.result.completed) {
          await tx.set(firstKey, '1', { expiration: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000) });
          queuedCommands += 1;
        }
        if (replay.result.score > previousBest) {
          await tx.set(bestKey, String(replay.result.score), { expiration: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000) });
          await tx.zAdd(leaderboardKey(utcDate), { member: auth.username, score: replay.result.score });
          queuedCommands += 2;
        }
      }
      await tx.set(receiptKey, JSON.stringify(response), { expiration: new Date(Date.now() + RUN_SESSION_TTL_MS) });
      await tx.set(receiptOwnerKey, auth.userId, { expiration: new Date(Date.now() + RUN_SESSION_TTL_MS) });
      queuedCommands += 1;
      const settled = await tx.exec();
      if (settled.length >= queuedCommands) return c.json(response);
    }
    await redis.del(runClaimKey(body.runId));
    return error(c, 'Run settlement conflicted; retry submission', 409);
  } catch (reason) {
    await redis.del(runClaimKey(body.runId));
    const message = reason instanceof Error ? reason.message : 'Run settlement failed';
    return error(c, message, 500);
  }
});

api.post('/shop/purchase', async (c) => {
  const auth = await resolvePlayer(c);
  if ('error' in auth) return auth.error;
  const guestError = requireRegisteredPlayer(auth, c);
  if (guestError) return guestError;
  const body = (await c.req.json()) as PurchaseRequest;
  const outcome = await mutateProfile(auth.userId, auth.username, (profile) => {
    const check = canPurchase(profile, body.itemType, body.itemId);
    if (!check.ok) return { error: check.message ?? 'Purchase rejected' };
    const nextProfile = applyPurchase(profile, body.itemType, body.itemId, check.price);
    evaluateAchievements(nextProfile);
    return { profile: nextProfile };
  });
  if ('error' in outcome) return error(c, outcome.error);
  return c.json<PurchaseResponse>({ type: 'purchase', profile: outcome.profile });
});

api.post('/shop/equip', async (c) => {
  const auth = await resolvePlayer(c);
  if ('error' in auth) return auth.error;
  const guestError = requireRegisteredPlayer(auth, c);
  if (guestError) return guestError;
  const body = (await c.req.json()) as EquipRequest;
  const outcome = await mutateProfile(auth.userId, auth.username, (profile) => {
    const nextProfile = applyEquip(profile, body.itemType, body.itemId);
    return nextProfile ? { profile: nextProfile } : { error: 'Item not owned' };
  });
  if ('error' in outcome) return error(c, outcome.error);
  return c.json<EquipResponse>({ type: 'equip', profile: outcome.profile });
});

async function respondLeaderboard(c: Context, username: string | null, utcDate: string) {
  const raw = await redis.zRange(leaderboardKey(utcDate), 0, LEADERBOARD_LIMIT - 1, { by: 'rank', reverse: true });
  const entries: LeaderboardEntry[] = raw.map((row, index) => ({
    username: row.member,
    score: row.score,
    rank: index + 1,
  }));
  const playerRow = username ? await redis.zRank(leaderboardKey(utcDate), username) : null;
  const playerScore = playerRow === null || playerRow === undefined ? null : (await redis.zScore(leaderboardKey(utcDate), username!)) ?? null;
  const playerRank = playerRow === undefined || playerRow === null ? null : await redis.zCard(leaderboardKey(utcDate)) - playerRow;
  return c.json<LeaderboardResponse>({
    type: 'leaderboard',
    utcDate,
    entries,
    playerRank,
    playerScore,
  });
}

api.get('/leaderboard', async (c) => {
  const auth = await resolveOptionalPlayer(c);
  return respondLeaderboard(c, auth && !auth.isGuest ? auth.username : null, utcDateString());
});

api.get('/leaderboard/:date', async (c) => {
  const auth = await resolveOptionalPlayer(c);
  return respondLeaderboard(c, auth && !auth.isGuest ? auth.username : null, c.req.param('date') || utcDateString());
});
