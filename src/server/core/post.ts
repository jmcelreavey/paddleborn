import { reddit } from '@devvit/web/server';
import { ARENA_RULES, CONTRACTS, ENEMY_ARCHETYPES, buildDailyExpedition } from '../../shared/daily';
import { utcDateString } from '../../shared/rng';

export function dailyPostKey(utcDate: string): string {
  return `dailyPost:${utcDate}`;
}

export function buildDailyPostTitle(utcDate: string): string {
  const expedition = buildDailyExpedition(utcDate);
  const act = expedition.acts[0];
  if (!act) return `Paddleborn Daily Ledger — ${utcDate}`;
  const arena = ARENA_RULES[act.arenaRule].name;
  const enemy = ENEMY_ARCHETYPES[act.enemyArchetype].name;
  const contract = CONTRACTS[act.contract].name;
  return `Daily Ledger ${utcDate} — ${arena} · ${contract} vs ${enemy}`;
}

export const createPost = async (title?: string) => {
  return await reddit.submitCustomPost({
    title: title ?? 'Paddleborn — roguelite Pong in the pit',
  });
};

export const createDailyPost = async (utcDate = utcDateString()) => {
  return await createPost(buildDailyPostTitle(utcDate));
};
