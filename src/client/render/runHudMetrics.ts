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
      icon: 38,
      heartGap: 5,
      gap: 14,
      coinGap: 7,
      heatBarW: 66,
      heatBarH: 15,
      heatTextGap: 7,
      coinFont: '24px',
      roundFont: '22px',
      streakFont: '22px',
      heatFont: '20px',
      expeditionFont: '15px',
      expeditionY: 36,
    };
  }
  return {
    icon: 34,
    heartGap: 4,
    gap: 14,
    coinGap: 7,
    heatBarW: 72,
    heatBarH: 14,
    heatTextGap: 7,
    coinFont: '22px',
    roundFont: '20px',
    streakFont: '20px',
    heatFont: '18px',
    expeditionFont: '14px',
    expeditionY: 34,
  };
}
