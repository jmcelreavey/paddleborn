/** Weapon silhouette / strike family — mirrors tools/build-pixel-atlas.mjs WEAPON_SKINS. */
export type WeaponKind =
  | 'sword'
  | 'greatsword'
  | 'rapier'
  | 'axe'
  | 'hammer'
  | 'staff'
  | 'shield'
  | 'daggers'
  | 'scythe'
  | 'lance';

const WEAPON_KIND_BY_PADDLE_ID: Record<string, WeaponKind> = {
  classic: 'sword',
  neon: 'rapier',
  inferno: 'axe',
  matrix: 'hammer',
  royal: 'staff',
  gold: 'greatsword',
  aegis: 'shield',
  twin: 'daggers',
  scythe: 'scythe',
  lance: 'lance',
  ai: 'sword',
  rustbrand: 'sword',
  cobalt: 'rapier',
  emberbrand: 'axe',
  frostbite: 'lance',
  bonehook: 'scythe',
  venomlash: 'daggers',
  sanctum: 'staff',
  obsidian: 'hammer',
  chainwhip: 'sword',
  reedbow: 'rapier',
  quarry: 'hammer',
  vermin: 'daggers',
  oathkeeper: 'greatsword',
  eclipse: 'staff',
  bastion: 'shield',
  // Daily exclusives — same families as atlas WEAPON_SKINS.
  ledgerblade: 'greatsword',
  bailiff: 'staff',
  gavel: 'daggers',
  debtor: 'scythe',
  penitent: 'axe',
  foreclosure: 'hammer',
  notice: 'lance',
  summons: 'rapier',
  seizure: 'scythe',
  receivership: 'hammer',
};

/** Resolve strike/idle family from paddle skin id (shop or daily exclusive). */
export function weaponKindForPaddleId(paddleId: string): WeaponKind {
  // Real exclusives are `daily.exclusive.ledgerblade`; older traces used `daily.ledgerblade`.
  const bare = paddleId
    .replace(/^daily\.exclusive\./, '')
    .replace(/^daily\./, '');
  return WEAPON_KIND_BY_PADDLE_ID[bare] ?? WEAPON_KIND_BY_PADDLE_ID[paddleId] ?? 'sword';
}
