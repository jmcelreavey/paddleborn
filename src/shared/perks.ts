export interface PerkDef {
  id: string;
  name: string;
  desc: string;
  icon: string;
  maxStacks: number;
}

export const PERKS: PerkDef[] = [
  { id: 'bigRacket', name: 'WIDE SWING', desc: '+20% paddle size.', icon: '[]', maxStacks: 5 },
  { id: 'slowBall', name: 'HEAVY BALL', desc: '-8% ball speed. More time to aim.', icon: '##', maxStacks: 5 },
  { id: 'powerUp', name: 'LUCKY STRIKE', desc: '+40% power-up rate.', icon: '+P', maxStacks: 3 },
  { id: 'greedy', name: 'GRAVE TOUCH', desc: '+30% coins.', icon: '$$', maxStacks: 3 },
  { id: 'secondWind', name: 'SECOND WIND', desc: 'Shield at start. One free mistake.', icon: 'SH', maxStacks: 1 },
  { id: 'tanky', name: 'THICK SKIN', desc: '+1 max HP.', icon: 'HP', maxStacks: 3 },
  { id: 'curveball', name: 'CURVEBALL', desc: 'Sharper paddle angles.', icon: '~~', maxStacks: 3 },
];

export function perkById(id: string): PerkDef | undefined {
  return PERKS.find((perk) => perk.id === id);
}
