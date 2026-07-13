import { reddit } from '@devvit/web/server';
import { ARENA_RULES, CONTRACTS, ENEMY_ARCHETYPES, buildDailyExpedition } from '../../shared/daily';
import { utcDateString } from '../../shared/rng';

/** Shown on first install and whenever moderators spin up a fresh playable post. */
export const DEFAULT_POST_TITLE = 'Paddleborn — the pit is open';

const TEMPLATE_PLACEHOLDER = /<%\s*name\s*%>/i;

export function assertPostTitle(title: string): string {
  if (TEMPLATE_PLACEHOLDER.test(title)) {
    throw new Error('Post title must not contain Devvit template placeholders');
  }
  if (!title.trim().startsWith('Paddleborn') && !title.trim().startsWith('Daily Curse')) {
    throw new Error('Post title must identify Paddleborn');
  }
  return title;
}

export function dailyPostKey(utcDate: string): string {
  return `dailyPost:${utcDate}`;
}

export function buildDailyPostTitle(utcDate: string): string {
  const expedition = buildDailyExpedition(utcDate);
  const act = expedition.acts[0];
  if (!act) return assertPostTitle(`Paddleborn Daily Curse — ${utcDate}`);
  const arena = ARENA_RULES[act.arenaRule].name;
  const enemy = ENEMY_ARCHETYPES[act.enemyArchetype].name;
  const contract = CONTRACTS[act.contract].name;
  return assertPostTitle(`Daily Curse ${utcDate} — ${arena} · ${contract} vs ${enemy}`);
}

/** Moderator menu posts use today's curse headline so playtests match the scheduler. */
export function buildPlaytestPostTitle(utcDate = utcDateString()): string {
  return buildDailyPostTitle(utcDate);
}

export const createPost = async (title?: string) => {
  const resolved = assertPostTitle(title ?? DEFAULT_POST_TITLE);
  return await reddit.submitCustomPost({
    title: resolved,
    entry: 'default',
  });
};

export const createDailyPost = async (utcDate = utcDateString()) => {
  return await createPost(buildDailyPostTitle(utcDate));
};

export const createPlaytestPost = async (utcDate = utcDateString()) => {
  return await createPost(buildPlaytestPostTitle(utcDate));
};
