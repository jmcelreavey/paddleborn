import type { CreatureType, PowerUpType } from './types';

/** Shop ball skins — cosmetic inmates, flavor only. */
export const BALL_LORE: Record<string, string> = {
  classic: "House-standard. Cheerful, obedient, and quietly aware of where it's been.",
  comet: 'A dead star doing community service. Burns bright, resents every second.',
  plasma: "Someone's soul, improperly stored. Try not to let the shell crack.",
  ice: 'Frozen mid-scream. Slides fast because it would very much like to leave.',
  void: "A hole with opinions. Came up from beneath the keep and won't say why.",
  rune: 'It watches the rally and takes notes. The notes go into the Ledger.',
  moon: 'A borrowed crescent. The moon has not been told, and wants it back.',
  thorn: 'Alive, defensive, and growing. Whatever it becomes, it starts here.',
  mimic: "Pretends to be treasure. Correctly assumes you'll swing at it anyway.",
  ash: 'Cremation by committee. Still round, still rolling, still on the docket.',
  bloodpearl: 'A pearl that learned what interest looks like on the inside.',
  cobaltorb: 'Cold cobalt, filed under "miscellaneous." The House loves a category.',
  copper: 'The smallest coin the pit will accept. Spends itself every rally.',
  embercore: 'A furnace seed with no off switch. Warms the court and your regrets.',
  fossil: 'An eye that blinked once in the Permian and never got the memo to stop.',
  gale: 'A marble with a wind lease. Bounces like it is late for somewhere worse.',
  hatchling: 'Something is trying to get out. Management calls that "engagement."',
  inkdrop: 'A clause in liquid form. Touch it and the Ledger gets ideas.',
  jade: 'A seed the House planted in your sentence. It roots where you rally.',
  kiln: 'Fired twice: once in the kiln, once when the Warden noticed you.',
  lava: 'Molten and mobile. The out-of-bounds waiver does not cover this.',
  oracle: 'It already saw how this rally ends. It is not allowed to tell you.',
  prism: 'Splits light into colors the pit does not officially recognize.',
  quartz: 'A crystal heart with no pulse. Beats anyway when struck.',
  rustorb: 'Corroded on purpose. Oxidation is just another late fee.',
};

/** Shop paddle skins — requisitioned weapons. */
export const PADDLE_LORE: Record<string, string> = {
  classic: 'Balanced forged steel. Reliable through every rally.',
  neon: 'A light mithril blade built for fast, precise returns.',
  inferno: 'A brutal double axe with weight behind every strike.',
  matrix: 'A rune-bound hammer that rewards deliberate timing.',
  royal: 'A focused arcane conduit for controlled bursts of power.',
  gold: 'An ancient gilded blade, restored without losing its scars.',
  aegis: "A door that hits back. Its last owner is why it's dented.",
  twin: 'Two knives, one grudge. Splits the work and keeps all the blame.',
  scythe: "A reaper's day-off model. Still counts, still collects, still off the clock.",
  lance: "Grown, not forged, in a vein no one's allowed to visit twice.",
  rustbrand: 'Branded hot and returned. The mark still smokes on a clean hit.',
  cobalt: 'A saber the clerks sharpen between shifts. Blue, brisk, bureaucratic.',
  emberbrand: 'Heated iron with a grudge. Leaves a receipt in scorch marks.',
  frostbite: 'A glaive that numbs the net on contact. Thawing costs extra.',
  bonehook: 'Hooked from a debtor who stopped paying attention. Still curves.',
  venomlash: 'A whip that files complaints as venom. The pit backs the paperwork.',
  sanctum: 'A rod from a sealed room. Swings like it remembers the lock.',
  obsidian: 'Black glass that cuts angles and optimism with equal ease.',
  chainwhip: 'Chains you were already wearing, repurposed with enthusiasm.',
  reedbow: 'A bow strung with river reeds. Quiet until it is not.',
  quarry: 'A pick from a sentence that never broke rock, only spirits.',
  vermin: 'Fang of something small and unpaid. Bites back on the return.',
  oathkeeper: 'Sworn to balance the rally. The oath outlived the swearer.',
  eclipse: 'A blade that drinks light at the net. The House charges for the shade.',
  bastion: 'A maul built for doors that argue. Argues louder than most.',
};

/** Shop court skins — rooms of the pit. */
export const COURT_LORE: Record<string, string> = {
  midnight: 'The intake hall. Cold stone, colder staff, a line that never shortens.',
  synthwave: "A green so pleasant it is clearly hiding the paperwork.",
  terminal: "Lit by whatever's glowing that shouldn't be. Rally by feel.",
  sunset: "The out-of-bounds is molten. Management files this under 'engagement.'",
  deep: 'No floor, no ceiling, no exit interview. Just the net and the drop.',
  frost: 'Debtors are kept fresh here. Some are still owed a thaw.',
  fungal: 'The spores keep score too. Try not to breathe the standings.',
  celestial: 'Stolen sky, franchised. The stars are props and they know it.',
  crypt: 'Season tickets. Every previous champion, seated permanently.',
  garnet: 'Seized gemstones on display. The chains are mostly decorative. Mostly.',
  wick: 'Tallow candles burn down your remaining patience. Wax drips count as commentary.',
  moor: 'Fog, reeds, and the feeling something is still reading your file.',
  rust: 'Corroded iron grating over a floor that was probably a floor once.',
  thorn: 'A cloister grown wrong. The thorns keep score in sap.',
  ink: 'Every contract ever signed pools here. Do not dip your paddle.',
  verdict: 'Brass scales over a pit. Management insists the drop is fair.',
  ash: 'A chapel of cold embers. Prayers here are filed, not answered.',
  storm: 'Open rafters and borrowed lightning. Thunder counts as applause.',
  bazaar: 'A black market under official hours. Every price is negotiable, none are fair.',
  canal: 'Sewer water, slow tide, fast rumors. The grate is the net.',
  echo: 'Every bounce comes back with commentary. Usually yours, slightly worse.',
  gravel: 'Loose stone that remembers every stumble. The Ledger adds a line per skid.',
  hollow: 'A rotunda with no center. The echo is the House clearing its throat.',
  pillar: 'Columns hold up a ceiling that already gave up. Rally between the receipts.',
  sigil: 'Runes on the floor keep tally. Stepping wrong still counts as consent.',
};

/** In-run power-up orbs — descriptions match RunEngine effects. */
export const POWERUP_LORE: Record<PowerUpType, string> = {
  grow: 'Bulks your paddle for six seconds. The House calls it "temporary leverage."',
  multiball: 'Splits your rally into a twin ball on contact. Chaos, but invoiced as one event.',
  slowmo: 'Bends rally time for four seconds. Enough to read the fine print mid-volley.',
  shield: 'A ward that eats your next lost point. One mistake, pre-approved.',
  heart: 'Restores one HP if you have room; otherwise pays coin interest on your stubbornness.',
};

/** In-run creature orbs — descriptions match RunEngine effects. */
export const CREATURE_LORE: Record<CreatureType, string> = {
  ghost: 'A debtor-light that pays fifteen coin when struck. Haunting is billable.',
  demon: 'A little hell that speeds every ball thirty percent. Shared suffering, no exemptions.',
  fairy: 'Grants one HP if you are hurt; otherwise mails twenty coin like a polite rebate.',
  blob: 'A filing error with five outcomes: coin, split, reverse, enemy shrink, or a speed boost.',
};

const BALL_FALLBACK = 'Another small inmate, serving its sentence one rally at a time.';
const PADDLE_FALLBACK = 'Requisitioned, balanced, and rented back to you at a markup.';
const COURT_FALLBACK = 'Another room of the pit with a fresh way to remind you the exit is theoretical.';

export function ballLore(id: string): string {
  return BALL_LORE[id] ?? BALL_FALLBACK;
}

export function paddleLore(id: string): string {
  return PADDLE_LORE[id] ?? PADDLE_FALLBACK;
}

export function courtLore(id: string): string {
  return COURT_LORE[id] ?? COURT_FALLBACK;
}

export function powerupLore(type: PowerUpType): string {
  return POWERUP_LORE[type];
}

export function creatureLore(type: CreatureType): string {
  return CREATURE_LORE[type];
}

export function isGenericBallLore(description: string): boolean {
  return description === BALL_FALLBACK;
}

export function isGenericPaddleLore(description: string): boolean {
  return description === PADDLE_FALLBACK;
}

export function isGenericCourtLore(description: string): boolean {
  return description === COURT_FALLBACK;
}
