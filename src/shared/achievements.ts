import type { ArenaRuleId, ContractId, EnemyArchetypeId } from './types';

export interface AchievementDef {
  id: string;
  name: string;
  desc: string;
  category:
    | 'progression'
    | 'combat'
    | 'familiar'
    | 'collection'
    | 'daily'
    | 'hidden'
    | 'streak';
  iconAssetKey: string;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'firstWin', name: 'First Blood', desc: 'Win your first round.', category: 'progression', iconAssetKey: 'ach.firstWin' },
  { id: 'round5', name: 'Warm Up', desc: 'Reach round 5 in a run.', category: 'progression', iconAssetKey: 'ach.round5' },
  { id: 'round10', name: 'Veteran', desc: 'Reach round 10 in a run.', category: 'progression', iconAssetKey: 'ach.round10' },
  { id: 'round20', name: 'Legend', desc: 'Reach round 20 in a run.', category: 'progression', iconAssetKey: 'ach.round20' },
  { id: 'coinHoard', name: 'Coin Hoard', desc: 'Hold 1000 coins at once.', category: 'progression', iconAssetKey: 'ach.coinHoard' },
  { id: 'maxUpgrades', name: 'Fully Loaded', desc: 'Max every upgrade.', category: 'progression', iconAssetKey: 'ach.maxUpgrades' },
  { id: 'noDamage', name: 'Untouched', desc: 'Win a round without taking damage.', category: 'combat', iconAssetKey: 'ach.noDamage' },
  { id: 'multiball5', name: 'Ball Storm', desc: 'Trigger multiball five times in one run.', category: 'combat', iconAssetKey: 'ach.multiball5' },
  { id: 'creature10', name: 'Creature Caller', desc: 'Hit ten creatures in one run.', category: 'combat', iconAssetKey: 'ach.creature10' },
  { id: 'shieldBreak3', name: 'Shield Breaker', desc: 'Break three shields in one run.', category: 'combat', iconAssetKey: 'ach.shieldBreak3' },
  { id: 'mossbitWin', name: 'Mossbit Master', desc: 'Win a run with Mossbit equipped.', category: 'familiar', iconAssetKey: 'ach.mossbitWin' },
  { id: 'wispitWin', name: 'Wispit Master', desc: 'Win a run with Wispit equipped.', category: 'familiar', iconAssetKey: 'ach.wispitWin' },
  { id: 'cindletWin', name: 'Cindlet Master', desc: 'Win a run with Cindlet equipped.', category: 'familiar', iconAssetKey: 'ach.cindletWin' },
  { id: 'familiarUses20', name: 'Companion Bond', desc: 'Use familiar abilities 20 times total.', category: 'familiar', iconAssetKey: 'ach.familiarUses20' },
  { id: 'paddleCollection', name: 'Armory', desc: 'Own every paddle skin.', category: 'collection', iconAssetKey: 'ach.paddleCollection' },
  { id: 'ballCollection', name: 'Orb Collector', desc: 'Own every ball skin.', category: 'collection', iconAssetKey: 'ach.ballCollection' },
  { id: 'courtCollection', name: 'Court Cartographer', desc: 'Own every court skin.', category: 'collection', iconAssetKey: 'ach.courtCollection' },
  { id: 'fullInventory', name: 'Completionist', desc: 'Own every cosmetic and familiar.', category: 'collection', iconAssetKey: 'ach.fullInventory' },
  { id: 'dailyFirst', name: 'Daily Diver', desc: 'Complete your first daily run.', category: 'daily', iconAssetKey: 'ach.dailyFirst' },
  { id: 'arenaMaster', name: 'Arena Scholar', desc: 'Clear every arena rule.', category: 'daily', iconAssetKey: 'ach.arenaMaster' },
  { id: 'enemyMaster', name: 'Archetype Hunter', desc: 'Clear every enemy archetype.', category: 'daily', iconAssetKey: 'ach.enemyMaster' },
  { id: 'contractSpecialist', name: 'Contract Specialist', desc: 'Complete every contract type.', category: 'daily', iconAssetKey: 'ach.contractSpecialist' },
  { id: 'dailyStreak2', name: 'Two-Day Trek', desc: 'Clear daily runs two days in a row.', category: 'streak', iconAssetKey: 'ach.dailyStreak2' },
  { id: 'dailyStreak3', name: 'Three-Day Trek', desc: 'Clear daily runs three days in a row.', category: 'streak', iconAssetKey: 'ach.dailyStreak3' },
  { id: 'dailyStreak7', name: 'Week Warrior', desc: 'Clear daily runs seven days in a row.', category: 'streak', iconAssetKey: 'ach.dailyStreak7' },
  { id: 'winStreak3', name: 'Hot Streak', desc: 'Win three rounds in a row.', category: 'streak', iconAssetKey: 'ach.winStreak3' },
  { id: 'winStreak5', name: 'On Fire', desc: 'Win five rounds in a row.', category: 'streak', iconAssetKey: 'ach.winStreak5' },
  { id: 'winStreak8', name: 'Unstoppable', desc: 'Win eight rounds in a row.', category: 'streak', iconAssetKey: 'ach.winStreak8' },
  { id: 'winStreak12', name: 'Mythic Rally', desc: 'Win twelve rounds in a row.', category: 'streak', iconAssetKey: 'ach.winStreak12' },
  { id: 'glassHero', name: 'Glass Hero', desc: 'Complete a Glass Cannon contract.', category: 'hidden', iconAssetKey: 'ach.glassHero' },
  { id: 'speedDemon', name: 'Speed Demon', desc: 'Complete a Speed Clear contract.', category: 'hidden', iconAssetKey: 'ach.speedDemon' },
];

export const ALL_ARENA_RULES: ArenaRuleId[] = ['runeBumpers', 'warpGates', 'gravityWell', 'stormCourt'];
export const ALL_ENEMY_ARCHETYPES: EnemyArchetypeId[] = ['warden', 'splitter', 'hexer'];
export const ALL_CONTRACTS: ContractId[] = ['relicHunter', 'survivor', 'speedClear', 'glassCannon'];

export function achievementById(id: string): AchievementDef | undefined {
  return ACHIEVEMENTS.find((achievement) => achievement.id === id);
}
