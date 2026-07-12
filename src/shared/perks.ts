export interface PerkDef {
  id: string;
  name: string;
  desc: string;
  icon: string;
  maxStacks: number;
}

export const PERKS: PerkDef[] = [
  { id: 'bigRacket', name: 'BIG RACKET', desc: '+20% paddle size', icon: '[]', maxStacks: 5 },
  { id: 'slowBall', name: 'HEAVY BALL', desc: '-8% ball speed', icon: '##', maxStacks: 5 },
  { id: 'powerUp', name: 'LUCKY STRIKE', desc: '+40% power-up rate', icon: '+P', maxStacks: 3 },
  { id: 'greedy', name: 'GOLDEN TOUCH', desc: '+30% coins', icon: '$$', maxStacks: 3 },
  { id: 'secondWind', name: 'SECOND WIND', desc: 'Shield at start', icon: 'SH', maxStacks: 1 },
  { id: 'tanky', name: 'TANK', desc: '+1 max HP', icon: 'HP', maxStacks: 3 },
  { id: 'curveball', name: 'CURVEBALL', desc: 'Sharper angles', icon: '~~', maxStacks: 3 },
];

export function perkById(id: string): PerkDef | undefined {
  return PERKS.find((perk) => perk.id === id);
}
