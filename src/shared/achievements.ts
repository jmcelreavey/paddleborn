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
  { id: 'round5', name: 'Still Breathing', desc: 'Reach round 5.', category: 'progression', iconAssetKey: 'ach.round5' },
  { id: 'round10', name: 'Pit Regular', desc: 'Reach round 10. Staff knows your face.', category: 'progression', iconAssetKey: 'ach.round10' },
  { id: 'round20', name: 'Ledger Legend', desc: 'Reach round 20.', category: 'progression', iconAssetKey: 'ach.round20' },
  { id: 'coinHoard', name: 'Grave Robber', desc: 'Hold 1000 coins at once.', category: 'progression', iconAssetKey: 'ach.coinHoard' },
  { id: 'maxUpgrades', name: 'Fully Inscribed', desc: 'Max every rune.', category: 'progression', iconAssetKey: 'ach.maxUpgrades' },
  { id: 'noDamage', name: 'Untouched', desc: 'Win a round without taking damage.', category: 'combat', iconAssetKey: 'ach.noDamage' },
  { id: 'multiball5', name: 'Ball Storm', desc: 'Trigger multiball five times in one run.', category: 'combat', iconAssetKey: 'ach.multiball5' },
  { id: 'creature10', name: 'Pest Control', desc: 'Hit ten creatures in one run.', category: 'combat', iconAssetKey: 'ach.creature10' },
  { id: 'shieldBreak3', name: 'Shield Breaker', desc: 'Break three shields in one run.', category: 'combat', iconAssetKey: 'ach.shieldBreak3' },
  { id: 'mossbitWin', name: 'Mossbit Apologist', desc: 'Win a run with Mossbit equipped.', category: 'familiar', iconAssetKey: 'ach.mossbitWin' },
  { id: 'wispitWin', name: 'Wispit Enabler', desc: 'Win a run with Wispit equipped.', category: 'familiar', iconAssetKey: 'ach.wispitWin' },
  { id: 'cindletWin', name: 'Cindlet Sponsor', desc: 'Win a run with Cindlet equipped.', category: 'familiar', iconAssetKey: 'ach.cindletWin' },
  { id: 'familiarUses20', name: 'Familiar Debt', desc: 'Use familiar abilities 20 times total.', category: 'familiar', iconAssetKey: 'ach.familiarUses20' },
  { id: 'paddleCollection', name: 'Arsenal', desc: 'Own every weapon skin.', category: 'collection', iconAssetKey: 'ach.paddleCollection' },
  { id: 'ballCollection', name: 'Orb Hoarder', desc: 'Own every orb skin.', category: 'collection', iconAssetKey: 'ach.ballCollection' },
  { id: 'courtCollection', name: 'Room Service', desc: 'Own every court skin.', category: 'collection', iconAssetKey: 'ach.courtCollection' },
  { id: 'fullInventory', name: 'Completionist', desc: 'Own every cosmetic and familiar.', category: 'collection', iconAssetKey: 'ach.fullInventory' },
  { id: 'dailyFirst', name: 'Curse Taker', desc: 'Complete your first daily run.', category: 'daily', iconAssetKey: 'ach.dailyFirst' },
  { id: 'arenaMaster', name: 'Rule Lawyer', desc: 'Clear every arena rule.', category: 'daily', iconAssetKey: 'ach.arenaMaster' },
  { id: 'enemyMaster', name: 'Staff Review', desc: 'Clear every enemy archetype.', category: 'daily', iconAssetKey: 'ach.enemyMaster' },
  { id: 'contractSpecialist', name: 'Fine Print', desc: 'Complete every contract type.', category: 'daily', iconAssetKey: 'ach.contractSpecialist' },
  { id: 'dailyStreak2', name: 'Two-Day Sentence', desc: 'Clear daily runs two days in a row.', category: 'streak', iconAssetKey: 'ach.dailyStreak2' },
  { id: 'dailyStreak3', name: 'Three-Day Sentence', desc: 'Clear daily runs three days in a row.', category: 'streak', iconAssetKey: 'ach.dailyStreak3' },
  { id: 'dailyStreak7', name: 'Week in the Hole', desc: 'Clear daily runs seven days in a row.', category: 'streak', iconAssetKey: 'ach.dailyStreak7' },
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
