import type { FamiliarAbilityId } from './familiarAbilities';
import type { FamiliarId } from './types';
import type { BallSkin, CourtSkin, FamiliarDef, PaddleSkin } from './items';

/** Shop catalog expansion — merged into items.ts (25 per category target). */

function paddle(
  id: string,
  name: string,
  price: number,
  color: string,
  glow: string,
): PaddleSkin {
  return { id, name, price, assetKey: `paddle.${id}`, color, glow };
}

function ball(
  id: string,
  name: string,
  price: number,
  color: string,
  glow: string,
  trail = true,
): BallSkin {
  return { id, name, price, assetKey: `ball.${id}`, color, trail, glow };
}

function court(
  id: string,
  name: string,
  price: number,
  bg: string,
  grid: string,
  line: string,
): CourtSkin {
  return { id, name, price, assetKey: `court.${id}`, bg, grid, line };
}

function familiar(
  id: FamiliarId,
  name: string,
  price: number,
  abilityId: FamiliarAbilityId,
  abilitySummary: string,
  color: string,
): FamiliarDef {
  return {
    id,
    name,
    price,
    abilityId,
    abilitySummary,
    previewAssetKey: `familiar.${id}`,
    color,
  };
}

export const EXPANDED_PADDLE_SKINS: Record<string, PaddleSkin> = {
  rustbrand: paddle('rustbrand', 'Rust Brand', 275, '#c2410c', 'rgba(194,65,12,0.35)'),
  cobalt: paddle('cobalt', 'Cobalt Saber', 300, '#3b82f6', 'rgba(59,130,246,0.35)'),
  emberbrand: paddle('emberbrand', 'Ember Brand', 325, '#ea580c', 'rgba(234,88,12,0.4)'),
  frostbite: paddle('frostbite', 'Frostbite Glaive', 350, '#bae6fd', 'rgba(186,230,253,0.4)'),
  bonehook: paddle('bonehook', 'Bone Hook', 375, '#e7e5e4', 'rgba(231,229,228,0.35)'),
  venomlash: paddle('venomlash', 'Venom Lash', 400, '#84cc16', 'rgba(132,204,22,0.35)'),
  sanctum: paddle('sanctum', 'Sanctum Rod', 425, '#a78bfa', 'rgba(167,139,250,0.4)'),
  obsidian: paddle('obsidian', 'Obsidian Cleaver', 450, '#1e293b', 'rgba(148,163,184,0.35)'),
  chainwhip: paddle('chainwhip', 'Chain Whip', 475, '#94a3b8', 'rgba(148,163,184,0.35)'),
  reedbow: paddle('reedbow', 'Reed Bow', 500, '#65a30d', 'rgba(101,163,13,0.35)'),
  quarry: paddle('quarry', 'Quarry Pick', 525, '#78716c', 'rgba(120,113,108,0.35)'),
  vermin: paddle('vermin', 'Vermin Fang', 550, '#a3e635', 'rgba(163,230,53,0.35)'),
  oathkeeper: paddle('oathkeeper', 'Oathkeeper', 575, '#fcd34d', 'rgba(252,211,77,0.4)'),
  eclipse: paddle('eclipse', 'Eclipse Blade', 600, '#6366f1', 'rgba(99,102,241,0.4)'),
  bastion: paddle('bastion', 'Bastion Maul', 625, '#64748b', 'rgba(100,116,139,0.4)'),
};

export const EXPANDED_BALL_SKINS: Record<string, BallSkin> = {
  ash: ball('ash', 'Ash Pearl', 175, '#d6d3d1', 'rgba(214,211,209,0.55)', false),
  bloodpearl: ball('bloodpearl', 'Blood Pearl', 225, '#f87171', 'rgba(248,113,113,0.7)'),
  cobaltorb: ball('cobaltorb', 'Cobalt Orb', 250, '#60a5fa', 'rgba(96,165,250,0.7)'),
  copper: ball('copper', 'Copper Penny', 275, '#d97706', 'rgba(217,119,6,0.65)'),
  embercore: ball('embercore', 'Ember Core', 300, '#fb923c', 'rgba(251,146,60,0.75)'),
  fossil: ball('fossil', 'Fossil Eye', 325, '#a8a29e', 'rgba(168,162,158,0.6)', false),
  gale: ball('gale', 'Gale Marble', 350, '#38bdf8', 'rgba(56,189,248,0.7)'),
  hatchling: ball('hatchling', 'Hatchling', 375, '#fbbf24', 'rgba(251,191,36,0.7)'),
  inkdrop: ball('inkdrop', 'Ink Drop', 400, '#818cf8', 'rgba(129,140,248,0.7)'),
  jade: ball('jade', 'Jade Seed', 425, '#4ade80', 'rgba(74,222,128,0.65)'),
  kiln: ball('kiln', 'Kiln Stone', 450, '#f97316', 'rgba(249,115,22,0.75)'),
  lava: ball('lava', 'Lava Glob', 475, '#ef4444', 'rgba(239,68,68,0.8)'),
  oracle: ball('oracle', 'Oracle Eye', 500, '#c084fc', 'rgba(192,132,252,0.75)'),
  prism: ball('prism', 'Prism Shard', 525, '#e879f9', 'rgba(232,121,249,0.75)'),
  quartz: ball('quartz', 'Quartz Heart', 550, '#f0abfc', 'rgba(240,171,252,0.65)', false),
  rustorb: ball('rustorb', 'Rust Orb', 575, '#b45309', 'rgba(180,83,9,0.7)'),
};

export const EXPANDED_COURT_SKINS: Record<string, CourtSkin> = {
  bazaar: court('bazaar', 'Black Bazaar', 325, '#1a1410', 'rgba(180,120,40,0.14)', 'rgba(240,190,90,0.28)'),
  canal: court('canal', 'Sewer Canal', 350, '#0f1a18', 'rgba(40,90,80,0.14)', 'rgba(80,160,140,0.26)'),
  echo: court('echo', 'Echo Gallery', 375, '#12121f', 'rgba(80,80,140,0.14)', 'rgba(160,160,220,0.28)'),
  gravel: court('gravel', 'Gravel Yard', 400, '#181614', 'rgba(100,90,70,0.12)', 'rgba(180,160,120,0.24)'),
  hollow: court('hollow', 'Hollow Rotunda', 425, '#141018', 'rgba(90,60,120,0.14)', 'rgba(180,120,220,0.26)'),
  pillar: court('pillar', 'Pillar Hall', 450, '#101820', 'rgba(60,90,110,0.14)', 'rgba(140,180,200,0.28)'),
  sigil: court('sigil', 'Sigil Court', 475, '#1a1028', 'rgba(120,80,180,0.16)', 'rgba(220,180,255,0.3)'),
};

const NEW_SHOP_FAMILIAR_DEFS: Array<[FamiliarId, string, number, FamiliarAbilityId, string, string]> = [
  ['ashling', 'Ashling', 300, 'emberRush', 'A soot sprite on parole. Charges balls with spite and lights Rally Heat.', '#f97316'],
  ['bogmaw', 'Bogmaw', 325, 'bogSnare', 'A marsh maw that owes the tide. Pools the net and snares the rival paddle briefly.', '#22c55e'],
  ['coaleye', 'Coaleye', 350, 'coalWard', 'A coal-eyed imp with a garnishment lien. Blocks one loss and puffs you up.', '#78716c'],
  ['dewdrop', 'Dewdrop', 375, 'dewSplit', 'A dew bead that never evaporates. Splits your rally ball into twins.', '#67e8f9'],
  ['emberling', 'Emberling', 400, 'heatSpike', 'A pocket furnace with attitude. Spikes Rally Heat without asking permission.', '#fb7185'],
  ['fennec', 'Fennec', 425, 'sandVeil', 'A desert fox spirit billing by the hour. Refills your Slow meter on retainer.', '#fbbf24'],
  ['glint', 'Glint', 450, 'coinMagnet', 'A coin-gremlin with perfect timing. Pulls petty cash and magnetizes a nearby power-up.', '#fde047'],
  ['hexrat', 'Hexrat', 475, 'hexShrink', 'A hex-marked rat familiar. Shrinks, scrambles, and hex-pulses the rival paddle.', '#a855f7'],
  ['irisk', 'Irisk', 500, 'stormLens', 'A storm iris in a jar. Slows the court while your returns punch through.', '#38bdf8'],
  ['jinx', 'Jinx', 525, 'jinxReverse', 'A jinx imp with excellent paperwork. Reverses every ball mid-rally on a dare.', '#e879f9'],
  ['kobold', 'Kobold', 550, 'koboldCache', 'A tunnel kobold with a side hustle. Stashes a power-up where you would trip on it.', '#f59e0b'],
  ['latchling', 'Latchling', 575, 'latchGrow', 'A latch imp that locks outcomes. Extends your paddle like overreach policy.', '#94a3b8'],
  ['murk', 'Murk', 600, 'murkPhase', 'A murk wisp from the intake queue. Phases you behind a ward while time drags.', '#6366f1'],
  ['niblet', 'Niblet', 625, 'nibbleBoost', 'A nibbling sprite with a quota. Nudges balls faster and pockets snack money.', '#86efac'],
  ['owlet', 'Owlet', 650, 'owlGlare', 'A clerk owl with a gavel feather. Stares down enemy focus until it cracks.', '#cbd5e1'],
  ['puck', 'Puck', 675, 'puckCurve', 'A puckish ember with no permit. Bends ball arcs toward creative angles.', '#f472b6'],
  ['quill', 'Quill', 700, 'quillEcho', 'A quill imp that audits rallies. Echoes two backup balls into the docket.', '#fcd34d'],
  ['ravel', 'Ravel', 725, 'ravelUnravel', 'A frayed thread spirit. Unravels enemy size and nets momentum at once.', '#c4b5fd'],
  ['spindle', 'Spindle', 750, 'spindleBind', 'A spindle imp that spins fate. Shields you while binding the enemy small.', '#fda4af'],
];

export const EXPANDED_FAMILIARS: Record<string, FamiliarDef> = Object.fromEntries(
  NEW_SHOP_FAMILIAR_DEFS.map(([id, name, price, abilityId, abilitySummary, color]) => [
    id,
    familiar(id, name, price, abilityId, abilitySummary, color),
  ]),
);

/** Daily-exclusive-only familiars (price -1, not in coin shop). */
export const EXCLUSIVE_ONLY_FAMILIARS: Record<string, FamiliarDef> = {
  scrollimp: familiar('scrollimp', 'Scrollimp', -1, 'scrollDuplicate', 'A scroll imp that notarizes rallies. Duplicates every ball with hostile copies.', '#fef3c7'),
  taxwisp: familiar('taxwisp', 'Taxwisp', -1, 'taxDrain', 'A wisp that itemizes every bounce. Deducts a rival point or mails you a rebate.', '#a5f3fc'),
  lienling: familiar('lienling', 'Lienling', -1, 'lienLock', 'A lien sprite with tiny chains. Blocks one loss and seizes Rally Heat interest.', '#fca5a5'),
  clerkowl: familiar('clerkowl', 'Clerkowl', -1, 'clerkServe', 'An owl clerk with stamp wings. Forces an immediate serve when dockets stall.', '#e2e8f0'),
  garnetbat: familiar('garnetbat', 'Garnetbat', -1, 'garnetRush', 'A garnet-winged bat auditor. Charges balls and swells your paddle mid-rush.', '#fb7185'),
  warrantling: familiar('warrantling', 'Warrantling', -1, 'warrantFreeze', 'A warrant imp with a badge. Freezes enemy movement under injunction.', '#94a3b8'),
  breachimp: familiar('breachimp', 'Breachimp', -1, 'breachLoophole', 'A breach imp that ignores fine print. Shatters enemy wards and punches through.', '#f97316'),
  chambergeist: familiar('chambergeist', 'Chambergeist', -1, 'chamberHalt', 'A chamber ghost in velvet chains. Stuns the rival and drags rally time.', '#c4b5fd'),
};
