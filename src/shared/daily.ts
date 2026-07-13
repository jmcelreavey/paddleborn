import { DAILY_ACT_ROUNDS, GAME_RULESET_VERSION } from './constants';
import { SeededRng, dailySeedForDate } from './rng';
import type {
  ArenaRuleId,
  ContractId,
  DailyActCard,
  DailyExpedition,
  EnemyArchetypeId,
} from './types';

export interface CardMeta<T extends string> {
  id: T;
  name: string;
  summary: string;
}

export const ARENA_RULES: Record<ArenaRuleId, CardMeta<ArenaRuleId>> = {
  runeBumpers: {
    id: 'runeBumpers',
    name: 'Rune Wards',
    summary: 'Charged wards flank the court and return the ball with extra spite.',
  },
  warpGates: {
    id: 'warpGates',
    name: 'Warp Gates',
    summary: 'Paired gates yeet the ball mid-rally. Location services disabled.',
  },
  gravityWell: {
    id: 'gravityWell',
    name: 'Gravity Well',
    summary: 'A drifting well sucks every ball toward center court. Physics, but rude.',
  },
  stormCourt: {
    id: 'stormCourt',
    name: 'Storm Court',
    summary: 'Lightning gusts shove the ball when you least want it. Act of god, billed hourly.',
  },
};

export const ENEMY_ARCHETYPES: Record<EnemyArchetypeId, CardMeta<EnemyArchetypeId>> = {
  warden: {
    id: 'warden',
    name: 'Warden',
    summary: "The House's doorman. Raises a shield on schedule and blocks your point cold.",
  },
  splitter: {
    id: 'splitter',
    name: 'Splitter',
    summary: 'Cheats within policy. Splits the ball in two once a rally runs long.',
  },
  hexer: {
    id: 'hexer',
    name: 'Hexer',
    summary: 'Files disruptions as paperwork. Telegraphs a pulse, then jolts its paddle.',
  },
};

export const CONTRACTS: Record<ContractId, CardMeta<ContractId>> = {
  relicHunter: {
    id: 'relicHunter',
    name: 'Relic Hunter',
    summary: "Grab three power-ups this act. The House calls it 'salvage rights.'",
  },
  survivor: {
    id: 'survivor',
    name: 'Survivor',
    summary: 'Clear the act without losing HP. No refunds either way.',
  },
  speedClear: {
    id: 'speedClear',
    name: 'Speed Clear',
    summary: 'Finish the act under 90 seconds. The House hates a slow payer.',
  },
  glassCannon: {
    id: 'glassCannon',
    name: 'Glass Cannon',
    summary: 'Clear the act on one HP. No shields, no heals — one scratch ends you.',
  },
};

const ARENA_POOL = Object.keys(ARENA_RULES) as ArenaRuleId[];
const ENEMY_POOL = Object.keys(ENEMY_ARCHETYPES) as EnemyArchetypeId[];
const CONTRACT_POOL = Object.keys(CONTRACTS) as ContractId[];

export function buildDailyExpedition(utcDate: string): DailyExpedition {
  const seed = dailySeedForDate(utcDate, GAME_RULESET_VERSION);
  const rng = new SeededRng(seed);

  const acts: DailyActCard[] = DAILY_ACT_ROUNDS.map((roundsToClear) => ({
    arenaRule: rng.pick(ARENA_POOL),
    enemyArchetype: rng.pick(ENEMY_POOL),
    contract: rng.pick(CONTRACT_POOL),
    roundsToClear,
  }));

  return {
    seed,
    utcDate,
    rulesetVersion: GAME_RULESET_VERSION,
    acts,
  };
}

export function cardLabel<T extends string>(meta: CardMeta<T>): string {
  return meta.name;
}
