import type { BallSkin, CourtSkin, FamiliarDef, PaddleSkin } from './items';
import { FAMILIARS } from './items';
import type { FamiliarId, PlayerProfile } from './types';

/**
 * Rotation model: one featured exclusive per UTC calendar day, cycling through 40 items.
 *
 * v1 ships 10 premium exclusives per category (40 total) on a fixed 40-day calendar.
 * One bounty per day keeps urgency high without weekly partial-progress state.
 */
export const DAILY_EXCLUSIVE_COUNT = 40;

export type DailyExclusiveKind = 'paddle' | 'ball' | 'court' | 'familiar';

export type DailyExclusiveId =
  | 'daily.exclusive.ledgerblade'
  | 'daily.exclusive.bailiff'
  | 'daily.exclusive.gavel'
  | 'daily.exclusive.debtor'
  | 'daily.exclusive.penitent'
  | 'daily.exclusive.foreclosure'
  | 'daily.exclusive.notice'
  | 'daily.exclusive.summons'
  | 'daily.exclusive.seizure'
  | 'daily.exclusive.receivership'
  | 'daily.exclusive.lien'
  | 'daily.exclusive.garnish'
  | 'daily.exclusive.warrant'
  | 'daily.exclusive.interest'
  | 'daily.exclusive.breach'
  | 'daily.exclusive.forfeit'
  | 'daily.exclusive.collateral'
  | 'daily.exclusive.contempt'
  | 'daily.exclusive.repossession'
  | 'daily.exclusive.usury'
  | 'daily.exclusive.clerk'
  | 'daily.exclusive.auditor'
  | 'daily.exclusive.holding'
  | 'daily.exclusive.chamber'
  | 'daily.exclusive.tribunal'
  | 'daily.exclusive.arraignment'
  | 'daily.exclusive.magistrate'
  | 'daily.exclusive.salvage'
  | 'daily.exclusive.escrow'
  | 'daily.exclusive.bankruptcy'
  | 'daily.exclusive.ledgerbat'
  | 'daily.exclusive.gavelkin'
  | 'daily.exclusive.scrollimp'
  | 'daily.exclusive.taxwisp'
  | 'daily.exclusive.lienling'
  | 'daily.exclusive.clerkowl'
  | 'daily.exclusive.garnetbat'
  | 'daily.exclusive.warrantling'
  | 'daily.exclusive.breachimp'
  | 'daily.exclusive.chambergeist';

export type DailyExclusiveDef = {
  id: DailyExclusiveId;
  kind: DailyExclusiveKind;
  name: string;
  summary: string;
  paddle?: PaddleSkin;
  ball?: BallSkin;
  court?: CourtSkin;
  familiar?: FamiliarDef;
};

const EXCLUSIVE_PADDLES: Record<string, PaddleSkin> = {
  'daily.exclusive.ledgerblade': { id: 'daily.exclusive.ledgerblade', name: 'Ledger Blade', price: -1, assetKey: 'paddle.daily.ledgerblade', color: '#fcd34d', glow: 'rgba(252,211,77,0.45)' },
  'daily.exclusive.bailiff': { id: 'daily.exclusive.bailiff', name: "Bailiff's Rod", price: -1, assetKey: 'paddle.daily.bailiff', color: '#94a3b8', glow: 'rgba(148,163,184,0.4)' },
  'daily.exclusive.gavel': { id: 'daily.exclusive.gavel', name: 'Gavel Splitter', price: -1, assetKey: 'paddle.daily.gavel', color: '#c084fc', glow: 'rgba(192,132,252,0.4)' },
  'daily.exclusive.debtor': { id: 'daily.exclusive.debtor', name: "Debtor's Last Stand", price: -1, assetKey: 'paddle.daily.debtor', color: '#f5f5f4', glow: 'rgba(245,245,244,0.35)' },
  'daily.exclusive.penitent': { id: 'daily.exclusive.penitent', name: 'Penitent Spike', price: -1, assetKey: 'paddle.daily.penitent', color: '#fb923c', glow: 'rgba(251,146,60,0.45)' },
  'daily.exclusive.foreclosure': { id: 'daily.exclusive.foreclosure', name: 'Foreclosure Hammer', price: -1, assetKey: 'paddle.daily.foreclosure', color: '#4ade80', glow: 'rgba(74,222,128,0.4)' },
  'daily.exclusive.notice': { id: 'daily.exclusive.notice', name: 'Notice of Eviction', price: -1, assetKey: 'paddle.daily.notice', color: '#7dd3fc', glow: 'rgba(125,211,252,0.45)' },
  'daily.exclusive.summons': { id: 'daily.exclusive.summons', name: 'Summons Pike', price: -1, assetKey: 'paddle.daily.summons', color: '#f472b6', glow: 'rgba(244,114,182,0.4)' },
  'daily.exclusive.seizure': { id: 'daily.exclusive.seizure', name: 'Seizure Hook', price: -1, assetKey: 'paddle.daily.seizure', color: '#f87171', glow: 'rgba(248,113,113,0.4)' },
  'daily.exclusive.receivership': { id: 'daily.exclusive.receivership', name: 'Receivership Maul', price: -1, assetKey: 'paddle.daily.receivership', color: '#a3e635', glow: 'rgba(163,230,53,0.35)' },
};

const EXCLUSIVE_BALLS: Record<string, BallSkin> = {
  'daily.exclusive.lien': { id: 'daily.exclusive.lien', name: 'Lien Orb', price: -1, assetKey: 'ball.daily.lien', color: '#f87171', trail: true, glow: 'rgba(248,113,113,0.75)' },
  'daily.exclusive.garnish': { id: 'daily.exclusive.garnish', name: 'Garnished Pearl', price: -1, assetKey: 'ball.daily.garnish', color: '#fef3c7', trail: false, glow: 'rgba(254,243,199,0.55)' },
  'daily.exclusive.warrant': { id: 'daily.exclusive.warrant', name: 'Warrant Comet', price: -1, assetKey: 'ball.daily.warrant', color: '#fbbf24', trail: true, glow: 'rgba(251,191,36,0.75)' },
  'daily.exclusive.interest': { id: 'daily.exclusive.interest', name: 'Compound Interest', price: -1, assetKey: 'ball.daily.interest', color: '#e879f9', trail: true, glow: 'rgba(232,121,249,0.75)' },
  'daily.exclusive.breach': { id: 'daily.exclusive.breach', name: 'Contract Breach', price: -1, assetKey: 'ball.daily.breach', color: '#fb7185', trail: true, glow: 'rgba(251,113,133,0.7)' },
  'daily.exclusive.forfeit': { id: 'daily.exclusive.forfeit', name: 'Forfeit Void', price: -1, assetKey: 'ball.daily.forfeit', color: '#fca5a5', trail: true, glow: 'rgba(252,165,165,0.75)' },
  'daily.exclusive.collateral': { id: 'daily.exclusive.collateral', name: 'Collateral Damage', price: -1, assetKey: 'ball.daily.collateral', color: '#86efac', trail: true, glow: 'rgba(134,239,172,0.7)' },
  'daily.exclusive.contempt': { id: 'daily.exclusive.contempt', name: 'Contempt Core', price: -1, assetKey: 'ball.daily.contempt', color: '#dc2626', trail: true, glow: 'rgba(220,38,38,0.75)' },
  'daily.exclusive.repossession': { id: 'daily.exclusive.repossession', name: 'Repossession Eye', price: -1, assetKey: 'ball.daily.repossession', color: '#38bdf8', trail: true, glow: 'rgba(56,189,248,0.7)' },
  'daily.exclusive.usury': { id: 'daily.exclusive.usury', name: 'Usury Marble', price: -1, assetKey: 'ball.daily.usury', color: '#facc15', trail: true, glow: 'rgba(250,204,21,0.75)' },
};

const EXCLUSIVE_COURTS: Record<string, CourtSkin> = {
  'daily.exclusive.clerk': { id: 'daily.exclusive.clerk', name: "Clerk's Office", price: -1, assetKey: 'court.daily.clerk', bg: '#1c1917', grid: 'rgba(120,113,108,0.14)', line: 'rgba(214,211,209,0.24)' },
  'daily.exclusive.auditor': { id: 'daily.exclusive.auditor', name: 'Auditor Pit', price: -1, assetKey: 'court.daily.auditor', bg: '#1a1410', grid: 'rgba(180,83,9,0.14)', line: 'rgba(251,146,60,0.28)' },
  'daily.exclusive.holding': { id: 'daily.exclusive.holding', name: 'Holding Cell', price: -1, assetKey: 'court.daily.holding', bg: '#111827', grid: 'rgba(75,85,99,0.16)', line: 'rgba(156,163,175,0.28)' },
  'daily.exclusive.chamber': { id: 'daily.exclusive.chamber', name: "Debtor's Chamber", price: -1, assetKey: 'court.daily.chamber', bg: '#2e1065', grid: 'rgba(167,139,250,0.16)', line: 'rgba(221,214,254,0.3)' },
  'daily.exclusive.tribunal': { id: 'daily.exclusive.tribunal', name: 'Tribunal Loft', price: -1, assetKey: 'court.daily.tribunal', bg: '#1a0f14', grid: 'rgba(140,60,80,0.14)', line: 'rgba(240,120,140,0.28)' },
  'daily.exclusive.arraignment': { id: 'daily.exclusive.arraignment', name: 'Arraignment Dock', price: -1, assetKey: 'court.daily.arraignment', bg: '#141820', grid: 'rgba(80,100,130,0.14)', line: 'rgba(180,200,230,0.28)' },
  'daily.exclusive.magistrate': { id: 'daily.exclusive.magistrate', name: 'Magistrate Bench', price: -1, assetKey: 'court.daily.magistrate', bg: '#18120a', grid: 'rgba(120,90,40,0.14)', line: 'rgba(220,180,100,0.3)' },
  'daily.exclusive.salvage': { id: 'daily.exclusive.salvage', name: 'Salvage Yard', price: -1, assetKey: 'court.daily.salvage', bg: '#1c1814', grid: 'rgba(100,80,50,0.14)', line: 'rgba(200,160,90,0.26)' },
  'daily.exclusive.escrow': { id: 'daily.exclusive.escrow', name: 'Escrow Vault', price: -1, assetKey: 'court.daily.escrow', bg: '#0f1a14', grid: 'rgba(50,120,80,0.14)', line: 'rgba(120,220,160,0.28)' },
  'daily.exclusive.bankruptcy': { id: 'daily.exclusive.bankruptcy', name: 'Bankruptcy Pit', price: -1, assetKey: 'court.daily.bankruptcy', bg: '#120a18', grid: 'rgba(90,40,120,0.16)', line: 'rgba(200,120,240,0.28)' },
};

const EXCLUSIVE_FAMILIAR_IDS = [
  'daily.exclusive.ledgerbat',
  'daily.exclusive.gavelkin',
  'daily.exclusive.scrollimp',
  'daily.exclusive.taxwisp',
  'daily.exclusive.lienling',
  'daily.exclusive.clerkowl',
  'daily.exclusive.garnetbat',
  'daily.exclusive.warrantling',
  'daily.exclusive.breachimp',
  'daily.exclusive.chambergeist',
] as const;

const EXCLUSIVE_FAMILIAR_MAP: Record<(typeof EXCLUSIVE_FAMILIAR_IDS)[number], FamiliarId> = {
  'daily.exclusive.ledgerbat': 'ledgerbat',
  'daily.exclusive.gavelkin': 'gavelkin',
  'daily.exclusive.scrollimp': 'scrollimp',
  'daily.exclusive.taxwisp': 'taxwisp',
  'daily.exclusive.lienling': 'lienling',
  'daily.exclusive.clerkowl': 'clerkowl',
  'daily.exclusive.garnetbat': 'garnetbat',
  'daily.exclusive.warrantling': 'warrantling',
  'daily.exclusive.breachimp': 'breachimp',
  'daily.exclusive.chambergeist': 'chambergeist',
};

const EXCLUSIVE_FAMILIARS = Object.fromEntries(
  EXCLUSIVE_FAMILIAR_IDS.map((id) => [id, FAMILIARS[EXCLUSIVE_FAMILIAR_MAP[id]]!]),
) as Record<(typeof EXCLUSIVE_FAMILIAR_IDS)[number], FamiliarDef>;

/** Fixed rotation — interleaved kinds, index = utc day ordinal mod 40. */
export const DAILY_EXCLUSIVE_ROTATION: DailyExclusiveId[] = [
  'daily.exclusive.ledgerblade',
  'daily.exclusive.lien',
  'daily.exclusive.clerk',
  'daily.exclusive.ledgerbat',
  'daily.exclusive.bailiff',
  'daily.exclusive.garnish',
  'daily.exclusive.auditor',
  'daily.exclusive.gavelkin',
  'daily.exclusive.gavel',
  'daily.exclusive.warrant',
  'daily.exclusive.holding',
  'daily.exclusive.scrollimp',
  'daily.exclusive.debtor',
  'daily.exclusive.interest',
  'daily.exclusive.chamber',
  'daily.exclusive.taxwisp',
  'daily.exclusive.penitent',
  'daily.exclusive.breach',
  'daily.exclusive.tribunal',
  'daily.exclusive.lienling',
  'daily.exclusive.foreclosure',
  'daily.exclusive.forfeit',
  'daily.exclusive.arraignment',
  'daily.exclusive.clerkowl',
  'daily.exclusive.notice',
  'daily.exclusive.collateral',
  'daily.exclusive.magistrate',
  'daily.exclusive.garnetbat',
  'daily.exclusive.summons',
  'daily.exclusive.contempt',
  'daily.exclusive.salvage',
  'daily.exclusive.warrantling',
  'daily.exclusive.seizure',
  'daily.exclusive.repossession',
  'daily.exclusive.escrow',
  'daily.exclusive.breachimp',
  'daily.exclusive.receivership',
  'daily.exclusive.usury',
  'daily.exclusive.bankruptcy',
  'daily.exclusive.chambergeist',
];

export const DAILY_EXCLUSIVE_SUMMARIES: Record<DailyExclusiveId, { name: string; summary: string; kind: DailyExclusiveKind }> = {
  'daily.exclusive.ledgerblade': { kind: 'paddle', name: 'Ledger Blade', summary: 'Forged from overdue tabs. Cuts through excuses, not interest.' },
  'daily.exclusive.bailiff': { kind: 'paddle', name: "Bailiff's Rod", summary: 'Enforces court order with prejudice and a dented badge.' },
  'daily.exclusive.gavel': { kind: 'paddle', name: 'Gavel Splitter', summary: 'Two strikes, one ruling. The House loves a split decision.' },
  'daily.exclusive.debtor': { kind: 'paddle', name: "Debtor's Last Stand", summary: 'Final appeal in steel. Usually denied.' },
  'daily.exclusive.penitent': { kind: 'paddle', name: 'Penitent Spike', summary: 'Self-flagellation as a service plan. Hurts on contact.' },
  'daily.exclusive.foreclosure': { kind: 'paddle', name: 'Foreclosure Hammer', summary: 'Seizes rallies with extreme prejudice and a green stamp.' },
  'daily.exclusive.notice': { kind: 'paddle', name: 'Notice of Eviction', summary: 'Certified, sealed, and aimed at your side of the court.' },
  'daily.exclusive.summons': { kind: 'paddle', name: 'Summons Pike', summary: 'Delivered at speed. Appearance is mandatory; survival is not.' },
  'daily.exclusive.seizure': { kind: 'paddle', name: 'Seizure Hook', summary: 'Grabs rallies by the collar and hauls them into discovery.' },
  'daily.exclusive.receivership': { kind: 'paddle', name: 'Receivership Maul', summary: 'The court takes control. Your paddle is now a manager.' },
  'daily.exclusive.lien': { kind: 'ball', name: 'Lien Orb', summary: 'Attaches to your score until the House gets paid.' },
  'daily.exclusive.garnish': { kind: 'ball', name: 'Garnished Pearl', summary: 'They took ten percent off the top. You get what is left.' },
  'daily.exclusive.warrant': { kind: 'ball', name: 'Warrant Comet', summary: 'Signed, sealed, and inbound at an unreasonable velocity.' },
  'daily.exclusive.interest': { kind: 'ball', name: 'Compound Interest', summary: 'Grows while you rally. The math is never in your favor.' },
  'daily.exclusive.breach': { kind: 'ball', name: 'Contract Breach', summary: 'Fine print made spherical. Penalties apply on bounce.' },
  'daily.exclusive.forfeit': { kind: 'ball', name: 'Forfeit Void', summary: 'You waived your rights by serving. It smiles anyway.' },
  'daily.exclusive.collateral': { kind: 'ball', name: 'Collateral Damage', summary: 'Something you owned, now something that hits back.' },
  'daily.exclusive.contempt': { kind: 'ball', name: 'Contempt Core', summary: 'Held in contempt of court and proud of it.' },
  'daily.exclusive.repossession': { kind: 'ball', name: 'Repossession Eye', summary: 'It sees what you still owe and accelerates collection.' },
  'daily.exclusive.usury': { kind: 'ball', name: 'Usury Marble', summary: 'Rates that would make a demon blush. Compounds on contact.' },
  'daily.exclusive.clerk': { kind: 'court', name: "Clerk's Office", summary: 'Stamp queues, fluorescent dread, and a net for paperwork.' },
  'daily.exclusive.auditor': { kind: 'court', name: 'Auditor Pit', summary: 'Every rally itemized. Discrepancies are your problem.' },
  'daily.exclusive.holding': { kind: 'court', name: 'Holding Cell', summary: 'No windows, no appeals, excellent acoustics for shame.' },
  'daily.exclusive.chamber': { kind: 'court', name: "Debtor's Chamber", summary: 'Purple velvet guilt. The bench always rules against you.' },
  'daily.exclusive.tribunal': { kind: 'court', name: 'Tribunal Loft', summary: 'Three judges, one net, zero sympathy.' },
  'daily.exclusive.arraignment': { kind: 'court', name: 'Arraignment Dock', summary: 'Enter your plea before the first serve. Guilty is faster.' },
  'daily.exclusive.magistrate': { kind: 'court', name: 'Magistrate Bench', summary: 'Gold trim, iron rulings, and a gavel that never rests.' },
  'daily.exclusive.salvage': { kind: 'court', name: 'Salvage Yard', summary: 'Repossessed rallies piled in the corner. Yours is next.' },
  'daily.exclusive.escrow': { kind: 'court', name: 'Escrow Vault', summary: 'Your points are held in trust. Release fee: everything.' },
  'daily.exclusive.bankruptcy': { kind: 'court', name: 'Bankruptcy Pit', summary: 'Fresh start, same net. The discharge paperwork is endless.' },
  'daily.exclusive.ledgerbat': { kind: 'familiar', name: 'Ledgerbat', summary: 'Flaps through receipts and spits spare balls when the audit fails.' },
  'daily.exclusive.gavelkin': { kind: 'familiar', name: 'Gavelkin', summary: 'Tiny judge, oversized gavel, zero tolerance for lost points.' },
  'daily.exclusive.scrollimp': { kind: 'familiar', name: 'Scrollimp', summary: 'Notarizes every rally. Spits backup balls when clauses misfire.' },
  'daily.exclusive.taxwisp': { kind: 'familiar', name: 'Taxwisp', summary: 'Itemizes every bounce. Pools time while calculating your bill.' },
  'daily.exclusive.lienling': { kind: 'familiar', name: 'Lienling', summary: 'Tiny chains, big claims. Blocks one loss, then attaches interest.' },
  'daily.exclusive.clerkowl': { kind: 'familiar', name: 'Clerkowl', summary: 'Stamp wings and a docket backlog. Adds balls when the queue overflows.' },
  'daily.exclusive.garnetbat': { kind: 'familiar', name: 'Garnetbat', summary: 'Audits velocity with garnet wings. Charges balls with compound speed.' },
  'daily.exclusive.warrantling': { kind: 'familiar', name: 'Warrantling', summary: 'Serves protective injunctions with a badge and bad attitude.' },
  'daily.exclusive.breachimp': { kind: 'familiar', name: 'Breachimp', summary: 'Ignores fine print. Boosts balls through loopholes at your peril.' },
  'daily.exclusive.chambergeist': { kind: 'familiar', name: 'Chambergeist', summary: 'Velvet chains and a slow pool. Reads your sentence mid-rally.' },
};

function buildExclusive(id: DailyExclusiveId): DailyExclusiveDef {
  const meta = DAILY_EXCLUSIVE_SUMMARIES[id];
  switch (meta.kind) {
    case 'paddle':
      return { id, kind: meta.kind, name: meta.name, summary: meta.summary, paddle: EXCLUSIVE_PADDLES[id]! };
    case 'ball':
      return { id, kind: meta.kind, name: meta.name, summary: meta.summary, ball: EXCLUSIVE_BALLS[id]! };
    case 'court':
      return { id, kind: meta.kind, name: meta.name, summary: meta.summary, court: EXCLUSIVE_COURTS[id]! };
    case 'familiar':
      return {
        id,
        kind: meta.kind,
        name: meta.name,
        summary: meta.summary,
        familiar: EXCLUSIVE_FAMILIARS[id as keyof typeof EXCLUSIVE_FAMILIARS],
      };
  }
}

export const DAILY_EXCLUSIVES: Record<DailyExclusiveId, DailyExclusiveDef> = Object.fromEntries(
  DAILY_EXCLUSIVE_ROTATION.map((id) => [id, buildExclusive(id)]),
) as Record<DailyExclusiveId, DailyExclusiveDef>;

export function isDailyExclusiveId(itemId: string): itemId is DailyExclusiveId {
  return itemId.startsWith('daily.exclusive.');
}

export function utcDayOrdinal(utcDate: string): number {
  return Math.floor(Date.parse(`${utcDate}T00:00:00.000Z`) / 86_400_000);
}

export function featuredExclusiveIndex(utcDate: string): number {
  const ordinal = utcDayOrdinal(utcDate);
  return ((ordinal % DAILY_EXCLUSIVE_COUNT) + DAILY_EXCLUSIVE_COUNT) % DAILY_EXCLUSIVE_COUNT;
}

export function featuredDailyExclusive(utcDate: string): DailyExclusiveDef {
  const id = DAILY_EXCLUSIVE_ROTATION[featuredExclusiveIndex(utcDate)]!;
  return DAILY_EXCLUSIVES[id];
}

export function nextRotationUtcDate(utcDate: string): string {
  const next = new Date(`${utcDate}T00:00:00.000Z`);
  next.setUTCDate(next.getUTCDate() + 1);
  return next.toISOString().slice(0, 10);
}

export function secondsUntilRotation(now = Date.now(), utcDate = new Date(now).toISOString().slice(0, 10)): number {
  const nextMidnight = Date.parse(`${nextRotationUtcDate(utcDate)}T00:00:00.000Z`);
  return Math.max(0, Math.floor((nextMidnight - now) / 1000));
}

export function daysUntilExclusive(id: DailyExclusiveId, utcDate: string): number {
  const todayIndex = featuredExclusiveIndex(utcDate);
  const targetIndex = DAILY_EXCLUSIVE_ROTATION.indexOf(id);
  if (targetIndex < 0) return DAILY_EXCLUSIVE_COUNT;
  if (targetIndex === todayIndex) return 0;
  return (targetIndex - todayIndex + DAILY_EXCLUSIVE_COUNT) % DAILY_EXCLUSIVE_COUNT;
}

export function exclusiveKindForId(itemId: string): DailyExclusiveKind | null {
  if (!isDailyExclusiveId(itemId)) return null;
  return DAILY_EXCLUSIVE_SUMMARIES[itemId].kind;
}

export function resolvePaddleSkin(id: string): PaddleSkin | undefined {
  return EXCLUSIVE_PADDLES[id];
}

export function resolveBallSkin(id: string): BallSkin | undefined {
  return EXCLUSIVE_BALLS[id];
}

export function resolveCourtSkin(id: string): CourtSkin | undefined {
  return EXCLUSIVE_COURTS[id];
}

export function resolveFamiliar(id: string): FamiliarDef | undefined {
  return FAMILIARS[id as FamiliarId];
}

export function exclusiveInventoryId(exclusive: DailyExclusiveDef): string {
  if (exclusive.kind === 'familiar') return exclusive.familiar!.id;
  return exclusive.id;
}

export function isExclusiveInventoryId(itemId: string): boolean {
  if (isDailyExclusiveId(itemId)) return true;
  return Object.values(EXCLUSIVE_FAMILIAR_MAP).includes(itemId as FamiliarId);
}

export function exclusiveOwned(profile: PlayerProfile, exclusive: DailyExclusiveDef): boolean {
  switch (exclusive.kind) {
    case 'paddle':
      return profile.ownedPaddles.includes(exclusive.id);
    case 'ball':
      return profile.ownedBalls.includes(exclusive.id);
    case 'court':
      return profile.ownedCourts.includes(exclusive.id);
    case 'familiar':
      return profile.ownedFamiliars.includes(exclusive.familiar!.id);
    default:
      return false;
  }
}

export function addExclusiveToProfile(profile: PlayerProfile, exclusive: DailyExclusiveDef): PlayerProfile {
  if (exclusiveOwned(profile, exclusive)) return profile;
  switch (exclusive.kind) {
    case 'paddle':
      return { ...profile, ownedPaddles: [...profile.ownedPaddles, exclusive.id] };
    case 'ball':
      return { ...profile, ownedBalls: [...profile.ownedBalls, exclusive.id] };
    case 'court':
      return { ...profile, ownedCourts: [...profile.ownedCourts, exclusive.id] };
    case 'familiar':
      return { ...profile, ownedFamiliars: [...profile.ownedFamiliars, exclusive.familiar!.id] };
    default:
      return profile;
  }
}

export function tryGrantDailyExclusive(
  profile: PlayerProfile,
  utcDate: string,
  completed: boolean,
): { profile: PlayerProfile; granted: DailyExclusiveDef | null } {
  if (!completed) return { profile, granted: null };
  const featured = featuredDailyExclusive(utcDate);
  if (exclusiveOwned(profile, featured)) return { profile, granted: null };
  return { profile: addExclusiveToProfile(profile, featured), granted: featured };
}

export type DailyExclusiveSnapshot = {
  id: DailyExclusiveId;
  kind: DailyExclusiveKind;
  name: string;
  summary: string;
  owned: boolean;
  featuredToday: boolean;
  daysUntilFeatured: number;
  secondsUntilRotation: number;
  nextUtcDate: string;
};

export function buildDailyExclusiveSnapshot(profile: PlayerProfile, utcDate: string, now = Date.now()): DailyExclusiveSnapshot {
  const featured = featuredDailyExclusive(utcDate);
  return {
    id: featured.id,
    kind: featured.kind,
    name: featured.name,
    summary: featured.summary,
    owned: exclusiveOwned(profile, featured),
    featuredToday: true,
    daysUntilFeatured: 0,
    secondsUntilRotation: secondsUntilRotation(now, utcDate),
    nextUtcDate: nextRotationUtcDate(utcDate),
  };
}
