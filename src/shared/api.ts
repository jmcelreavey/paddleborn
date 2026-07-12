import type {
  ContractId,
  DailyExpedition,
  LeaderboardEntry,
  PlayerProfile,
  RewardBreakdown,
  RunMode,
  RunStartResponse,
  RunSubmission,
} from './types';

export type ApiError = {
  status: 'error';
  message: string;
};

export type InitResponse = {
  type: 'init';
  profile: PlayerProfile;
  daily: DailyExpedition;
  utcDate: string;
  dailyLeaderboard: {
    rank: number | null;
    score: number | null;
  };
};

export type ProfileResponse = {
  type: 'profile';
  profile: PlayerProfile;
};

export type StartRunRequest = {
  mode: RunMode;
};

export type StartRunResponse = RunStartResponse & { type: 'run-start' };

export type SubmitRunResponse = {
  type: 'submit-run';
  profile: PlayerProfile;
  rewards: RewardBreakdown;
  newAchievements: string[];
  daily: {
    score: number;
    actsCleared: number;
    contractsCompleted: number;
    completedContracts: ContractId[];
    personalBest: boolean;
  } | null;
};

export type PurchaseRequest = {
  itemType: 'paddle' | 'ball' | 'court' | 'familiar' | 'upgrade';
  itemId: string;
};

export type PurchaseResponse = {
  type: 'purchase';
  profile: PlayerProfile;
};

export type EquipRequest = {
  itemType: 'paddle' | 'ball' | 'court' | 'familiar';
  itemId: string;
};

export type EquipResponse = {
  type: 'equip';
  profile: PlayerProfile;
};

export type LeaderboardResponse = {
  type: 'leaderboard';
  utcDate: string;
  entries: LeaderboardEntry[];
  playerRank: number | null;
  playerScore: number | null;
};

export type SubmitRunRequest = RunSubmission;
