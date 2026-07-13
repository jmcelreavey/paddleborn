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
    return { label: `Curse streak: ${days} · survived today`, clearedToday: true };
  }

  const yesterday = yesterdayUtcDate(utcDate);
  if (profile.lastDailyClearDate === yesterday && streak > 0) {
    const days = streak === 1 ? '1 day' : `${streak} days`;
    return { label: `Curse streak: ${days} · clear today or break it`, clearedToday: false };
  }

  if (streak > 0) {
    return { label: 'Curse streak: snapped · start over', clearedToday: false };
  }

  return { label: 'Curse streak: none yet', clearedToday: false };
}

export function dailyLeaderboardStatus(rank: number | null, score: number | null): string {
  if (rank !== null && score !== null) {
    return `Board: #${rank} · ${score} shame points`;
  }
  return 'Board: unranked · the pit waits';
}

export function formatRotationCountdown(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (hours > 0) return `${hours}h ${minutes}m`;
  const secs = seconds % 60;
  if (minutes > 0) return `${minutes}m ${secs}s`;
  return `${secs}s`;
}

export function formatExclusiveFeaturedAgain(daysUntil: number): string {
  const dayLabel = daysUntil === 1 ? 'day' : 'days';
  return `Featured again in ${daysUntil} ${dayLabel}`;
}
