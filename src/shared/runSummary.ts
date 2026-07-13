import { ARENA_RULES, CONTRACTS, ENEMY_ARCHETYPES } from './daily';
import type { DailyActCard, PlayerProfile, ReplayedRunResult, RunMode } from './types';

export type RunSummaryContext = {
  result: ReplayedRunResult;
  act: DailyActCard | undefined;
  rivalPoints: number;
  hp: number;
};

export function formatRunStats(result: ReplayedRunResult): string {
  const parts = [
    `${result.reachedRound} rounds won`,
    result.actsCleared > 0 ? `${result.actsCleared} act${result.actsCleared === 1 ? '' : 's'} cleared` : null,
    result.bestWinStreakInRun > 0 ? `best streak x${result.bestWinStreakInRun}` : null,
    `${result.coinsEarned} run coins`,
  ].filter((part): part is string => Boolean(part));
  return parts.join(' · ');
}

export function failureAttribution(ctx: RunSummaryContext): string | null {
  const { result, act, rivalPoints } = ctx;
  if (result.completed || !result.gameOver) return null;

  if (result.failedGlassCannon) {
    return 'Glass Cannon contract: one scratch ended the run.';
  }

  const enemy = act ? ENEMY_ARCHETYPES[act.enemyArchetype].name : 'The rival';
  const contract = act ? CONTRACTS[act.contract].name : null;
  const contractNote = contract && !result.contractCompleted
    ? ` Contract (${contract}) still unpaid.`
    : '';

  return `${enemy} scored ${rivalPoints} past you. HP ran out.${contractNote}`;
}

export function nextObjectiveHint(
  result: ReplayedRunResult,
  profile: PlayerProfile,
  mode: RunMode,
): string {
  if (result.completed) {
    if (mode === 'daily') return "Tomorrow's curse rotates at midnight UTC. Keep the streak alive.";
    return 'Descend again and push through all three acts.';
  }

  if (profile.totalRuns <= 2 && result.reachedRound < 3) {
    return 'Win 3 rounds in a row to clear your first act.';
  }

  if (result.actsCleared > 0) {
    const remaining = 3 - result.actsCleared;
    if (remaining > 0) {
      return `${remaining} act${remaining === 1 ? '' : 's'} left. Honor the contract before you spend HP.`;
    }
  }

  if (result.bestWinStreakInRun >= 3) {
    return `You hit a x${result.bestWinStreakInRun} rally. Stack Heat and protect HP next run.`;
  }

  if (mode === 'daily') {
    return 'Clear all three acts to claim today\'s bounty and post a score.';
  }

  return 'Grab power-ups, honor contracts, and bank Rally Heat before you spend HP.';
}

export function actBrief(act: DailyActCard, actIndex: number): string {
  const arena = ARENA_RULES[act.arenaRule].summary;
  const contract = CONTRACTS[act.contract].summary;
  return `Act ${actIndex + 1}: ${ARENA_RULES[act.arenaRule].name} · ${ENEMY_ARCHETYPES[act.enemyArchetype].name} · ${CONTRACTS[act.contract].name}. ${arena} ${contract}`;
}

export function firstRunGoalLabel(profile: PlayerProfile): string | null {
  if (profile.totalRuns > 0) return null;
  return 'First descent: win 3 rounds to clear Act 1';
}
