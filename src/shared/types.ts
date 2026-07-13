export type RunMode = 'standard' | 'daily';

export type PowerUpType = 'grow' | 'multiball' | 'slowmo' | 'shield' | 'heart';
export type CreatureType = 'ghost' | 'demon' | 'fairy' | 'blob';
export type FamiliarId =
  | 'mossbit' | 'wispit' | 'cindlet' | 'bramblet' | 'moonmote' | 'voltkit'
  | 'ledgerbat' | 'gavelkin'
  | 'ashling' | 'bogmaw' | 'coaleye' | 'dewdrop' | 'emberling' | 'fennec' | 'glint' | 'hexrat'
  | 'irisk' | 'jinx' | 'kobold' | 'latchling' | 'murk' | 'niblet' | 'owlet' | 'puck' | 'quill'
  | 'ravel' | 'spindle'
  | 'scrollimp' | 'taxwisp' | 'lienling' | 'clerkowl' | 'garnetbat' | 'warrantling' | 'breachimp' | 'chambergeist';

export type ArenaRuleId = 'runeBumpers' | 'warpGates' | 'gravityWell' | 'stormCourt';
export type EnemyArchetypeId = 'warden' | 'splitter' | 'hexer';
export type ContractId = 'relicHunter' | 'survivor' | 'speedClear' | 'glassCannon';

export interface DailyActCard {
  arenaRule: ArenaRuleId;
  enemyArchetype: EnemyArchetypeId;
  contract: ContractId;
  roundsToClear: number;
}

export interface DailyExpedition {
  seed: string;
  utcDate: string;
  rulesetVersion: string;
  acts: DailyActCard[];
}

export interface PlayerProfile {
  userId: string;
  username: string;
  coins: number;
  ownedPaddles: string[];
  ownedBalls: string[];
  ownedCourts: string[];
  ownedFamiliars: FamiliarId[];
  equippedPaddle: string;
  equippedBall: string;
  equippedCourt: string;
  equippedFamiliar: FamiliarId;
  upgrades: Record<string, number>;
  bestRound: number;
  bestWinStreak: number;
  dailyClearStreak: number;
  lastDailyClearDate: string | null;
  totalRuns: number;
  totalCoins: number;
  totalFamiliarAbilityUses: number;
  achievements: string[];
  dailyArenaClears: ArenaRuleId[];
  dailyEnemyClears: EnemyArchetypeId[];
  dailyContractClears: ContractId[];
}

export interface RunSession {
  runId: string;
  userId: string;
  mode: RunMode;
  seed: string;
  expedition: DailyExpedition | null;
  rulesetVersion: string;
  simulation: RunSimulationConfig;
  startedAt: number;
  expiresAt: number;
}

export interface RunSimulationConfig {
  baseHp: number;
  equippedPaddle: string;
  equippedBall: string;
  equippedCourt: string;
  equippedFamiliar: FamiliarId;
  upgrades: Record<string, number>;
}

export type RunInputEvent =
  | { tick: number; type: 'target'; targetY: number }
  | { tick: number; type: 'slow'; active: boolean }
  | { tick: number; type: 'familiar' }
  | { tick: number; type: 'perk'; perkId: string }
  | { tick: number; type: 'retire' };

export interface RunTrace {
  version: number;
  ticks: number;
  events: RunInputEvent[];
}

export interface RunSubmissionCounters {
  multiballUses: number;
  creatureHits: number;
  shieldBreaks: number;
  noDamageRounds: number;
  familiarAbilityUses: number;
}

export interface RunSubmission {
  runId: string;
  rulesetVersion: string;
  trace: RunTrace;
}

export interface ReplayedRunResult {
  completed: boolean;
  gameOver: boolean;
  actsCleared: number;
  reachedRound: number;
  bestWinStreakInRun: number;
  score: number;
  coinsEarned: number;
  heatBonusCoins: number;
  heatBonusScore: number;
  contractCompleted: boolean;
  contractsCompleted: number;
  completedContractActIndexes: number[];
  failedGlassCannon: boolean;
  counters: RunSubmissionCounters;
}

export interface RunStartResponse {
  runId: string;
  mode: RunMode;
  seed: string;
  profile: PlayerProfile;
  expedition: DailyExpedition | null;
  expiresAt: number;
}

export interface RewardBreakdown {
  runCoins: number;
  runCompletion: number;
  actCompletion: number;
  contractBonus: number;
  firstClearBonus: number;
  personalBestBonus: number;
  totalAwarded: number;
}

export interface LeaderboardEntry {
  username: string;
  score: number;
  rank: number;
}
