export const GAME_RULESET_VERSION = '2.4.0';

export const COURT_WIDTH = 800;
export const COURT_HEIGHT = 500;
export const AI_BASE_HEIGHT = 80;

// Difficulty curve tuning (see openspec change deepen-difficulty-curve).
// Round target: first 3 rounds stay at BASE, then +1 every STEP rounds up to MAX.
export const ROUND_POINTS_BASE = 3;
export const ROUND_POINTS_STEP = 3;
export const ROUND_POINTS_MAX = 7;
// Predictive AI aim ramps in only after aim error has floored.
export const AI_PREDICT_START_ROUND = 10;
export const AI_PREDICT_PER_ROUND = 0.08;
// Endurance: player paddle shrinks past the threshold, down to a floor fraction.
export const ENDURANCE_SHRINK_START_ROUND = 8;
export const ENDURANCE_SHRINK_PER_ROUND = 0.02;
export const ENDURANCE_SHRINK_FLOOR = 0.6;
// Rally Heat counts for more on the ranking score than plain coins.
export const HEAT_SCORE_WEIGHT = 3;

export const RUN_SESSION_TTL_MS = 45 * 60 * 1000;
export const RUN_TICK_MS = 1000 / 60;
/** ~30 min at 60fps — endurance runs must force-terminal before this or submit rejects. */
export const MAX_RUN_TICKS = 108_000;
export const MAX_RUN_TRACE_EVENTS = 15_000;
/** Hard cap on simultaneous balls (powerup / splitter / familiar helpers). */
export const MAX_BALLS = 4;
/** Standard runs may cash out from draft after this many round wins. */
export const STANDARD_RETIRE_MIN_ROUNDS = 3;
export const RUN_TRACE_VERSION = 1;
export const LEADERBOARD_LIMIT = 25;

export const DAILY_ACT_ROUNDS = [2, 2, 3] as const;

export const REWARD_CAPS = {
  standardRunMaxCoins: 500,
  dailyActCompletion: 80,
  dailyRunCompletion: 120,
  contractBonus: 60,
  firstClearBonus: 100,
  personalBestBonus: 50,
  maxDailyScore: 9999,
} as const;
