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

  return `${enemy} landed ${rivalPoints} hit${rivalPoints === 1 ? '' : 's'} past you. HP ran out.${contractNote}`;
}

export function nextObjectiveHint(
  result: ReplayedRunResult,
  profile: PlayerProfile,
  mode: RunMode,
): string {
  if (result.completed) {
    if (mode === 'daily') return "Tomorrow's curse flips at midnight UTC. Don't break the streak.";
    return 'Descend again. See how deep you can go.';
  }

  if (profile.totalRuns <= 2 && result.reachedRound < 2) {
    return 'Win 2 rounds to clear Act 1.';
  }

  if (result.actsCleared > 0) {
    const remaining = 3 - result.actsCleared;
    if (remaining > 0) {
      return `${remaining} act${remaining === 1 ? '' : 's'} left. Mind the contract.`;
    }
  }

  if (result.bestWinStreakInRun >= 3) {
    return `x${result.bestWinStreakInRun} streak. Bank Heat, guard HP.`;
  }

  if (mode === 'daily') {
    return "Clear three acts for today's bounty.";
  }

  return "Bank Rally Heat. Don't spend HP stupidly.";
}

export function actBrief(act: DailyActCard, actIndex: number): string {
  const arena = ARENA_RULES[act.arenaRule].summary;
  const contract = CONTRACTS[act.contract].summary;
  return `Act ${actIndex + 1}: ${ARENA_RULES[act.arenaRule].name} · ${ENEMY_ARCHETYPES[act.enemyArchetype].name} · ${CONTRACTS[act.contract].name}. ${arena} ${contract}`;
}

export function firstRunGoalLabel(profile: PlayerProfile): string | null {
  if (profile.totalRuns > 0) return null;
  return 'First descent: win 2 rounds to clear Act 1';
}
