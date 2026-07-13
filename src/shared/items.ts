import type { FamiliarAbilityId } from './familiarAbilities';
import type { FamiliarId } from './types';
import {
  EXCLUSIVE_ONLY_FAMILIARS,
  EXPANDED_BALL_SKINS,
  EXPANDED_COURT_SKINS,
  EXPANDED_FAMILIARS,
  EXPANDED_PADDLE_SKINS,
} from './expandedCatalog';

export interface CosmeticItem {
  id: string;
  name: string;
  price: number;
  assetKey: string;
}

export interface PaddleSkin extends CosmeticItem {
  color: string;
  glow: string;
}

export interface BallSkin extends CosmeticItem {
  color: string;
  trail: boolean;
  glow: string;
}

export interface CourtSkin extends CosmeticItem {
  bg: string;
  grid: string;
  line: string;
}

export interface FamiliarDef {
  id: FamiliarId;
  name: string;
  price: number;
  abilityId: FamiliarAbilityId;
  abilitySummary: string;
  previewAssetKey: string;
  color: string;
}

export interface UpgradeDef {
  id: string;
  name: string;
  desc: string;
  iconAssetKey: string;
  basePrice: number;
  maxLevel: number;
  priceMult: number;
}

export const PADDLE_SKINS: Record<string, PaddleSkin> = {
  classic: {
    id: 'classic',
    name: 'Iron',
    price: 0,
    assetKey: 'paddle.classic',
    color: '#d4cfa8',
    glow: 'rgba(212,207,168,0.3)',
  },
  neon: {
    id: 'neon',
    name: 'Mithril',
    price: 150,
    assetKey: 'paddle.neon',
    color: '#6bb6ff',
    glow: 'rgba(107,182,255,0.3)',
  },
  inferno: {
    id: 'inferno',
    name: 'Battle Axe',
    price: 200,
    assetKey: 'paddle.inferno',
    color: '#f97316',
    glow: 'rgba(249,115,22,0.3)',
  },
  matrix: {
    id: 'matrix',
    name: 'War Hammer',
    price: 150,
    assetKey: 'paddle.matrix',
    color: '#22c55e',
    glow: 'rgba(34,197,94,0.3)',
  },
  royal: {
    id: 'royal',
    name: 'Arcane Staff',
    price: 200,
    assetKey: 'paddle.royal',
    color: '#a855f7',
    glow: 'rgba(168,85,247,0.3)',
  },
  gold: {
    id: 'gold',
    name: 'Gilded Blade',
    price: 500,
    assetKey: 'paddle.gold',
    color: '#fbbf24',
    glow: 'rgba(251,191,36,0.4)',
  },
  aegis: {
    id: 'aegis',
    name: 'Aegis',
    price: 300,
    assetKey: 'paddle.aegis',
    color: '#93c5fd',
    glow: 'rgba(147,197,253,0.35)',
  },
  twin: {
    id: 'twin',
    name: 'Twin Fangs',
    price: 350,
    assetKey: 'paddle.twin',
    color: '#f472b6',
    glow: 'rgba(244,114,182,0.35)',
  },
  scythe: {
    id: 'scythe',
    name: 'Bone Scythe',
    price: 450,
    assetKey: 'paddle.scythe',
    color: '#e7e5e4',
    glow: 'rgba(231,229,228,0.35)',
  },
  lance: {
    id: 'lance',
    name: 'Crystal Lance',
    price: 400,
    assetKey: 'paddle.lance',
    color: '#67e8f9',
    glow: 'rgba(103,232,249,0.4)',
  },
  ...EXPANDED_PADDLE_SKINS,
};

export const BALL_SKINS: Record<string, BallSkin> = {
  classic: {
    id: 'classic',
    name: 'Pearl',
    price: 0,
    assetKey: 'ball.classic',
    color: '#f8fafc',
    trail: false,
    glow: 'rgba(248,250,252,0.4)',
  },
  comet: {
    id: 'comet',
    name: 'Dead Comet',
    price: 150,
    assetKey: 'ball.comet',
    color: '#fbbf24',
    trail: true,
    glow: 'rgba(251,191,36,0.7)',
  },
  plasma: {
    id: 'plasma',
    name: 'Bottled Soul',
    price: 200,
    assetKey: 'ball.plasma',
    color: '#e879f9',
    trail: true,
    glow: 'rgba(232,121,249,0.7)',
  },
  ice: {
    id: 'ice',
    name: 'Scream Block',
    price: 200,
    assetKey: 'ball.ice',
    color: '#67e8f9',
    trail: true,
    glow: 'rgba(103,232,249,0.7)',
  },
  void: {
    id: 'void',
    name: 'Bottom Hole',
    price: 500,
    assetKey: 'ball.void',
    color: '#e04050',
    trail: true,
    glow: 'rgba(224,64,80,0.8)',
  },
  rune: {
    id: 'rune',
    name: 'Rune Eye',
    price: 275,
    assetKey: 'ball.rune',
    color: '#fb7185',
    trail: true,
    glow: 'rgba(251,113,133,0.65)',
  },
  moon: {
    id: 'moon',
    name: 'Moon Pearl',
    price: 325,
    assetKey: 'ball.moon',
    color: '#ddd6fe',
    trail: true,
    glow: 'rgba(221,214,254,0.7)',
  },
  thorn: {
    id: 'thorn',
    name: 'Thorn Seed',
    price: 300,
    assetKey: 'ball.thorn',
    color: '#86efac',
    trail: true,
    glow: 'rgba(134,239,172,0.65)',
  },
  mimic: {
    id: 'mimic',
    name: 'Mimic',
    price: 550,
    assetKey: 'ball.mimic',
    color: '#fca5a5',
    trail: true,
    glow: 'rgba(252,165,165,0.75)',
  },
  ...EXPANDED_BALL_SKINS,
};

export const COURT_SKINS: Record<string, CourtSkin> = {
  midnight: {
    id: 'midnight',
    name: 'Stone Keep',
    price: 0,
    assetKey: 'court.midnight',
    bg: '#1a1520',
    grid: 'rgba(70,55,30,0.12)',
    line: 'rgba(100,80,50,0.2)',
  },
  synthwave: {
    id: 'synthwave',
    name: 'Bewitched Floor',
    price: 200,
    assetKey: 'court.synthwave',
    bg: '#0d1a12',
    grid: 'rgba(40,70,30,0.12)',
    line: 'rgba(60,110,50,0.2)',
  },
  terminal: {
    id: 'terminal',
    name: 'Gloom Cave',
    price: 150,
    assetKey: 'court.terminal',
    bg: '#1a1408',
    grid: 'rgba(60,50,20,0.15)',
    line: 'rgba(100,80,30,0.2)',
  },
  sunset: {
    id: 'sunset',
    name: 'Lava Pit',
    price: 200,
    assetKey: 'court.sunset',
    bg: '#1e0a0a',
    grid: 'rgba(80,30,20,0.12)',
    line: 'rgba(150,60,30,0.2)',
  },
  deep: {
    id: 'deep',
    name: 'Abyss',
    price: 300,
    assetKey: 'court.deep',
    bg: '#0a0f1a',
    grid: 'rgba(30,50,80,0.12)',
    line: 'rgba(50,80,120,0.2)',
  },
  frost: {
    id: 'frost',
    name: 'Frozen Ledger',
    price: 350,
    assetKey: 'court.frost',
    bg: '#102536',
    grid: 'rgba(120,210,240,0.16)',
    line: 'rgba(190,240,255,0.32)',
  },
  fungal: {
    id: 'fungal',
    name: 'Spore Gallery',
    price: 375,
    assetKey: 'court.fungal',
    bg: '#17251a',
    grid: 'rgba(120,170,90,0.16)',
    line: 'rgba(205,145,235,0.28)',
  },
  celestial: {
    id: 'celestial',
    name: 'Stolen Sanctum',
    price: 500,
    assetKey: 'court.celestial',
    bg: '#10152f',
    grid: 'rgba(105,120,220,0.18)',
    line: 'rgba(250,220,120,0.3)',
  },
  crypt: {
    id: 'crypt',
    name: 'Bone Crypt',
    price: 425,
    assetKey: 'court.crypt',
    bg: '#201c20',
    grid: 'rgba(155,145,135,0.14)',
    line: 'rgba(225,215,195,0.26)',
  },
  garnet: {
    id: 'garnet',
    name: 'Ruby Vault',
    price: 325,
    assetKey: 'court.garnet',
    bg: '#1a0a12',
    grid: 'rgba(120,40,50,0.14)',
    line: 'rgba(220,80,90,0.28)',
  },
  wick: {
    id: 'wick',
    name: 'Tallow Gallery',
    price: 275,
    assetKey: 'court.wick',
    bg: '#18120a',
    grid: 'rgba(90,70,30,0.14)',
    line: 'rgba(240,190,90,0.28)',
  },
  moor: {
    id: 'moor',
    name: 'Bleak Moor',
    price: 300,
    assetKey: 'court.moor',
    bg: '#101820',
    grid: 'rgba(60,90,70,0.12)',
    line: 'rgba(120,160,130,0.24)',
  },
  rust: {
    id: 'rust',
    name: 'Rust Atrium',
    price: 350,
    assetKey: 'court.rust',
    bg: '#1a140e',
    grid: 'rgba(100,60,30,0.14)',
    line: 'rgba(180,100,50,0.26)',
  },
  thorn: {
    id: 'thorn',
    name: 'Thorn Cloister',
    price: 375,
    assetKey: 'court.thorn',
    bg: '#0f1a0c',
    grid: 'rgba(50,90,40,0.14)',
    line: 'rgba(120,180,80,0.26)',
  },
  ink: {
    id: 'ink',
    name: 'Ink Well',
    price: 400,
    assetKey: 'court.ink',
    bg: '#0a0c18',
    grid: 'rgba(50,40,90,0.14)',
    line: 'rgba(140,110,220,0.28)',
  },
  verdict: {
    id: 'verdict',
    name: 'Balance Pit',
    price: 450,
    assetKey: 'court.verdict',
    bg: '#141018',
    grid: 'rgba(100,90,40,0.14)',
    line: 'rgba(240,210,100,0.3)',
  },
  ash: {
    id: 'ash',
    name: 'Ash Chapel',
    price: 475,
    assetKey: 'court.ash',
    bg: '#181614',
    grid: 'rgba(90,80,70,0.14)',
    line: 'rgba(200,180,150,0.26)',
  },
  storm: {
    id: 'storm',
    name: 'Storm Loft',
    price: 550,
    assetKey: 'court.storm',
    bg: '#0c1428',
    grid: 'rgba(40,70,120,0.16)',
    line: 'rgba(120,190,255,0.32)',
  },
  ...EXPANDED_COURT_SKINS,
};

export const FAMILIARS: Record<string, FamiliarDef> = {
  mossbit: {
    id: 'mossbit',
    name: 'Mossbit',
    price: 0,
    abilityId: 'timePool',
    abilitySummary: 'A bog-sprite paying off a flood. Pools time near the net so balls crawl through it.',
    previewAssetKey: 'familiar.mossbit',
    color: '#34d399',
  },
  wispit: {
    id: 'wispit',
    name: 'Wispit',
    price: 250,
    abilityId: 'helperBall',
    abilitySummary: 'A ghost light that never found the exit. Spits an extra ball from your paddle.',
    previewAssetKey: 'familiar.wispit',
    color: '#a78bfa',
  },
  cindlet: {
    id: 'cindlet',
    name: 'Cindlet',
    price: 400,
    abilityId: 'ballAcceleration',
    abilitySummary: 'An ember with a temper and a tab. Hurls active balls faster on command.',
    previewAssetKey: 'familiar.cindlet',
    color: '#e04050',
  },
  bramblet: {
    id: 'bramblet',
    name: 'Bramblet',
    price: 475,
    abilityId: 'shieldWard',
    abilitySummary: 'A thornling that owes a debt in blood. Grows a ward that eats your next lost point.',
    previewAssetKey: 'familiar.bramblet',
    color: '#86efac',
  },
  moonmote: {
    id: 'moonmote',
    name: 'Moonmote',
    price: 525,
    abilityId: 'lunarSlow',
    abilitySummary: 'A splinter of the stolen moon. Bends rally time until everything drags.',
    previewAssetKey: 'familiar.moonmote',
    color: '#c4b5fd',
  },
  voltkit: {
    id: 'voltkit',
    name: 'Voltkit',
    price: 575,
    abilityId: 'voltSurge',
    abilitySummary: 'A caged storm on a payment plan. Crackles balls forward with unstable voltage.',
    previewAssetKey: 'familiar.voltkit',
    color: '#fde047',
  },
  ledgerbat: {
    id: 'ledgerbat',
    name: 'Ledgerbat',
    price: -1,
    abilityId: 'coinAudit',
    abilitySummary: 'A winged receipt that audits rallies mid-flight. Pays you in backdated coin.',
    previewAssetKey: 'familiar.ledgerbat',
    color: '#fbbf24',
  },
  gavelkin: {
    id: 'gavelkin',
    name: 'Gavelkin',
    price: -1,
    abilityId: 'gavelJam',
    abilitySummary: 'A tiny judge with a gavel and no patience. Shrinks the enemy paddle for contempt.',
    previewAssetKey: 'familiar.gavelkin',
    color: '#cbd5e1',
  },
  ...EXPANDED_FAMILIARS,
  ...EXCLUSIVE_ONLY_FAMILIARS,
};

export const UPGRADES: UpgradeDef[] = [
  {
    id: 'startHp',
    name: 'Stubborn Heart',
    desc: '+1 starting HP. Deny the obvious a little longer.',
    iconAssetKey: 'rune.vitality',
    basePrice: 200,
    maxLevel: 2,
    priceMult: 2,
  },
  {
    id: 'coinBoost',
    name: 'Grave Robber',
    desc: '+10% coins. Greed is a coping mechanism.',
    iconAssetKey: 'rune.coinMagnet',
    basePrice: 100,
    maxLevel: 5,
    priceMult: 1.5,
  },
  {
    id: 'powerupFreq',
    name: 'House Favor',
    desc: '+15% power-up rate. The pit drops crumbs on purpose.',
    iconAssetKey: 'rune.fortune',
    basePrice: 150,
    maxLevel: 3,
    priceMult: 1.8,
  },
  {
    id: 'paddleReach',
    name: 'Long Arm',
    desc: '+5% paddle reach. The House always gets its cut.',
    iconAssetKey: 'rune.paddleReach',
    basePrice: 175,
    maxLevel: 4,
    priceMult: 1.65,
  },
  {
    id: 'rallyHeat',
    name: 'Fever Clause',
    desc: '+20% Rally Heat per return. Fine print, now flammable.',
    iconAssetKey: 'rune.rallyHeat',
    basePrice: 225,
    maxLevel: 3,
    priceMult: 1.8,
  },
  {
    id: 'petCooldown',
    name: 'Short Leash',
    desc: '-10% familiar cooldown. Affection, industrialized.',
    iconAssetKey: 'rune.petCooldown',
    basePrice: 250,
    maxLevel: 3,
    priceMult: 1.85,
  },
];

export function upgradePrice(id: string, level: number): number {
  const def = UPGRADES.find((u) => u.id === id);
  if (!def) return 0;
  return Math.round(def.basePrice * Math.pow(def.priceMult, level));
}

export const STARTER_PROFILE_ITEMS = {
  ownedPaddles: ['classic'],
  ownedBalls: ['classic'],
  ownedCourts: ['midnight'],
  ownedFamiliars: ['mossbit'] as FamiliarId[],
  equippedPaddle: 'classic',
  equippedBall: 'classic',
  equippedCourt: 'midnight',
  equippedFamiliar: 'mossbit' as FamiliarId,
};
