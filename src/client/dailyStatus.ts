import type { PlayerProfile } from '../shared/types';

function yesterdayUtcDate(utcDate: string): string {
  const date = new Date(`${utcDate}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() - 1);
  return date.toISOString().slice(0, 10);
}

export function dailyStreakStatus(profile: PlayerProfile, utcDate: string): { label: string; clearedToday: boolean } {
  const clearedToday = profile.lastDailyClearDate === utcDate;
  const streak = profile.dailyClearStreak;

  if (clearedToday) {
    const days = streak === 1 ? '1 day' : `${streak} days`;
    return { label: `Daily streak: ${days} · cleared today`, clearedToday: true };
  }

  const yesterday = yesterdayUtcDate(utcDate);
  if (profile.lastDailyClearDate === yesterday && streak > 0) {
    const days = streak === 1 ? '1 day' : `${streak} days`;
    return { label: `Daily streak: ${days} · clear today to continue`, clearedToday: false };
  }

  if (streak > 0) {
    return { label: 'Daily streak: broken · start fresh today', clearedToday: false };
  }

  return { label: 'Daily streak: start today', clearedToday: false };
}

export function dailyLeaderboardStatus(rank: number | null, score: number | null): string {
  if (rank !== null && score !== null) {
    return `Today: #${rank} · ${score} score`;
  }
  return 'Today: not ranked yet';
}
