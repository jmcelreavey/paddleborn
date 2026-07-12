import type { FamiliarId } from './types';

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
  abilityId: 'timePool' | 'helperBall' | 'ballAcceleration' | 'shieldWard';
  abilitySummary: string;
  previewAssetKey: string;
  color: string;
}

export interface UpgradeDef {
  id: string;
  name: string;
  desc: string;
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
    name: 'Comet',
    price: 150,
    assetKey: 'ball.comet',
    color: '#fbbf24',
    trail: true,
    glow: 'rgba(251,191,36,0.7)',
  },
  plasma: {
    id: 'plasma',
    name: 'Plasma',
    price: 200,
    assetKey: 'ball.plasma',
    color: '#e879f9',
    trail: true,
    glow: 'rgba(232,121,249,0.7)',
  },
  ice: {
    id: 'ice',
    name: 'Ice',
    price: 200,
    assetKey: 'ball.ice',
    color: '#67e8f9',
    trail: true,
    glow: 'rgba(103,232,249,0.7)',
  },
  void: {
    id: 'void',
    name: 'Void',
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
    name: 'Enchanted',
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
    name: 'Frost Hall',
    price: 350,
    assetKey: 'court.frost',
    bg: '#102536',
    grid: 'rgba(120,210,240,0.16)',
    line: 'rgba(190,240,255,0.32)',
  },
  fungal: {
    id: 'fungal',
    name: 'Fungal Grotto',
    price: 375,
    assetKey: 'court.fungal',
    bg: '#17251a',
    grid: 'rgba(120,170,90,0.16)',
    line: 'rgba(205,145,235,0.28)',
  },
  celestial: {
    id: 'celestial',
    name: 'Star Sanctum',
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
};

export const FAMILIARS: Record<FamiliarId, FamiliarDef> = {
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
    abilityId: 'timePool',
    abilitySummary: 'A splinter of the stolen moon. Spreads a pale pool that slows nearby balls.',
    previewAssetKey: 'familiar.moonmote',
    color: '#c4b5fd',
  },
  voltkit: {
    id: 'voltkit',
    name: 'Voltkit',
    price: 575,
    abilityId: 'ballAcceleration',
    abilitySummary: 'A caged storm on a payment plan. Charges active balls with a crackling burst.',
    previewAssetKey: 'familiar.voltkit',
    color: '#fde047',
  },
};

export const UPGRADES: UpgradeDef[] = [
  {
    id: 'startHp',
    name: 'Vitality',
    desc: '+1 starting HP',
    basePrice: 200,
    maxLevel: 2,
    priceMult: 2,
  },
  {
    id: 'coinBoost',
    name: 'Coin Magnet',
    desc: '+10% coins',
    basePrice: 100,
    maxLevel: 5,
    priceMult: 1.5,
  },
  {
    id: 'powerupFreq',
    name: 'Fortune',
    desc: '+15% power-up rate',
    basePrice: 150,
    maxLevel: 3,
    priceMult: 1.8,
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
