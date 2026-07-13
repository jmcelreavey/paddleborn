export type RunHudMetrics = {
  icon: number;
  heartGap: number;
  gap: number;
  coinGap: number;
  heatBarW: number;
  heatBarH: number;
  heatTextGap: number;
  coinFont: string;
  roundFont: string;
  streakFont: string;
  heatFont: string;
  expeditionFont: string;
  expeditionY: number;
};

/**
 * Desktop fills the tall HUD bar; portrait bumps further so FIT downscale stays readable.
 * `compact` means portrait — larger, not smaller.
 */
export function runHudMetrics(compact: boolean): RunHudMetrics {
  if (compact) {
    return {
      icon: 32,
      heartGap: 4,
      gap: 12,
      coinGap: 6,
      heatBarW: 58,
      heatBarH: 12,
      heatTextGap: 6,
      coinFont: '20px',
      roundFont: '18px',
      streakFont: '18px',
      heatFont: '17px',
      expeditionFont: '13px',
      expeditionY: 30,
    };
  }
  return {
    icon: 28,
    heartGap: 3,
    gap: 12,
    coinGap: 6,
    heatBarW: 64,
    heatBarH: 11,
    heatTextGap: 6,
    coinFont: '18px',
    roundFont: '17px',
    streakFont: '17px',
    heatFont: '16px',
    expeditionFont: '12px',
    expeditionY: 28,
  };
}
