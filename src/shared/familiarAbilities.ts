/** One gameplay ability per familiar — no duplicates. */
export type FamiliarAbilityId =
  | 'timePool'
  | 'helperBall'
  | 'ballAcceleration'
  | 'shieldWard'
  | 'lunarSlow'
  | 'voltSurge'
  | 'coinAudit'
  | 'gavelJam'
  | 'emberRush'
  | 'bogSnare'
  | 'coalWard'
  | 'dewSplit'
  | 'heatSpike'
  | 'sandVeil'
  | 'coinMagnet'
  | 'hexShrink'
  | 'stormLens'
  | 'jinxReverse'
  | 'koboldCache'
  | 'latchGrow'
  | 'murkPhase'
  | 'nibbleBoost'
  | 'owlGlare'
  | 'puckCurve'
  | 'quillEcho'
  | 'ravelUnravel'
  | 'spindleBind'
  | 'scrollDuplicate'
  | 'taxDrain'
  | 'lienLock'
  | 'clerkServe'
  | 'garnetRush'
  | 'warrantFreeze'
  | 'breachLoophole'
  | 'chamberHalt';

export const FAMILIAR_ABILITY_IDS: FamiliarAbilityId[] = [
  'timePool',
  'helperBall',
  'ballAcceleration',
  'shieldWard',
  'lunarSlow',
  'voltSurge',
  'coinAudit',
  'gavelJam',
  'emberRush',
  'bogSnare',
  'coalWard',
  'dewSplit',
  'heatSpike',
  'sandVeil',
  'coinMagnet',
  'hexShrink',
  'stormLens',
  'jinxReverse',
  'koboldCache',
  'latchGrow',
  'murkPhase',
  'nibbleBoost',
  'owlGlare',
  'puckCurve',
  'quillEcho',
  'ravelUnravel',
  'spindleBind',
  'scrollDuplicate',
  'taxDrain',
  'lienLock',
  'clerkServe',
  'garnetRush',
  'warrantFreeze',
  'breachLoophole',
  'chamberHalt',
];

/** Distinct mechanical behavior — no two familiars share a kind. */
export type FamiliarAbilityEffectKind =
  | 'timePool'
  | 'spawnHelper'
  | 'boostBalls'
  | 'grantShield'
  | 'globalSlowmo'
  | 'boostChaos'
  | 'grantCoins'
  | 'shrinkAi'
  | 'boostAndHeat'
  | 'timePoolAndStun'
  | 'shieldAndGrow'
  | 'splitBall'
  | 'spikeHeat'
  | 'refillSlow'
  | 'coinsAndCache'
  | 'hexCurse'
  | 'slowmoAndBoost'
  | 'reverseBalls'
  | 'spawnPowerup'
  | 'growPaddle'
  | 'shieldAndSlowmo'
  | 'boostAndCoins'
  | 'disruptAi'
  | 'curveBalls'
  | 'dualHelpers'
  | 'timePoolAndShrink'
  | 'shieldAndShrink'
  | 'duplicateBalls'
  | 'drainRival'
  | 'shieldAndHeat'
  | 'forceServe'
  | 'boostAndGrow'
  | 'stunAi'
  | 'breachBoost'
  | 'stunAndSlowmo';

export type FamiliarAbilityFxKind =
  | 'contact'
  | 'score'
  | 'damage'
  | 'heat'
  | 'ability'
  | 'strike'
  | 'slash'
  | 'scorch';

export type FamiliarAbilityEffectFrame =
  | 'effect.contact'
  | 'effect.score'
  | 'effect.damage'
  | 'effect.heat';

export type FamiliarAbilityAnchor = 'self' | 'center' | 'rival' | 'net';

export type FamiliarAbilityFeedback = {
  effectKind: FamiliarAbilityEffectKind;
  frame: FamiliarAbilityEffectFrame;
  fx: FamiliarAbilityFxKind;
  tint: number;
  size: number;
  anchor: FamiliarAbilityAnchor;
  /** Multiplier on the familiar hop when the ability fires. */
  hopScale: number;
  /** Primary SFX pitch seed — must be unique across abilities. */
  sfxPitch: number;
};

export const FAMILIAR_ABILITY_FEEDBACK: Record<FamiliarAbilityId, FamiliarAbilityFeedback> = {
  timePool: { effectKind: 'timePool', frame: 'effect.contact', fx: 'ability', tint: 0x34d399, size: 64, anchor: 'net', hopScale: 1, sfxPitch: 110 },
  helperBall: { effectKind: 'spawnHelper', frame: 'effect.score', fx: 'score', tint: 0xa78bfa, size: 52, anchor: 'self', hopScale: 1.1, sfxPitch: 440 },
  ballAcceleration: { effectKind: 'boostBalls', frame: 'effect.heat', fx: 'strike', tint: 0xe04050, size: 58, anchor: 'center', hopScale: 1.25, sfxPitch: 260 },
  shieldWard: { effectKind: 'grantShield', frame: 'effect.score', fx: 'ability', tint: 0x86efac, size: 70, anchor: 'self', hopScale: 0.85, sfxPitch: 165 },
  lunarSlow: { effectKind: 'globalSlowmo', frame: 'effect.contact', fx: 'slash', tint: 0xc4b5fd, size: 72, anchor: 'center', hopScale: 0.7, sfxPitch: 130 },
  voltSurge: { effectKind: 'boostChaos', frame: 'effect.heat', fx: 'strike', tint: 0xfde047, size: 62, anchor: 'center', hopScale: 1.4, sfxPitch: 680 },
  coinAudit: { effectKind: 'grantCoins', frame: 'effect.score', fx: 'score', tint: 0xfbbf24, size: 48, anchor: 'self', hopScale: 1.05, sfxPitch: 880 },
  gavelJam: { effectKind: 'shrinkAi', frame: 'effect.damage', fx: 'slash', tint: 0xcbd5e1, size: 56, anchor: 'rival', hopScale: 1.15, sfxPitch: 140 },
  emberRush: { effectKind: 'boostAndHeat', frame: 'effect.heat', fx: 'heat', tint: 0xf97316, size: 60, anchor: 'center', hopScale: 1.3, sfxPitch: 300 },
  bogSnare: { effectKind: 'timePoolAndStun', frame: 'effect.damage', fx: 'scorch', tint: 0x22c55e, size: 68, anchor: 'net', hopScale: 0.9, sfxPitch: 95 },
  coalWard: { effectKind: 'shieldAndGrow', frame: 'effect.score', fx: 'ability', tint: 0x78716c, size: 66, anchor: 'self', hopScale: 1.2, sfxPitch: 155 },
  dewSplit: { effectKind: 'splitBall', frame: 'effect.contact', fx: 'contact', tint: 0x67e8f9, size: 54, anchor: 'center', hopScale: 1.1, sfxPitch: 587 },
  heatSpike: { effectKind: 'spikeHeat', frame: 'effect.heat', fx: 'heat', tint: 0xfb7185, size: 50, anchor: 'center', hopScale: 1.35, sfxPitch: 420 },
  sandVeil: { effectKind: 'refillSlow', frame: 'effect.contact', fx: 'slash', tint: 0xfbbf24, size: 58, anchor: 'self', hopScale: 0.8, sfxPitch: 330 },
  coinMagnet: { effectKind: 'coinsAndCache', frame: 'effect.score', fx: 'score', tint: 0xfde047, size: 56, anchor: 'self', hopScale: 1.15, sfxPitch: 1046 },
  hexShrink: { effectKind: 'hexCurse', frame: 'effect.damage', fx: 'scorch', tint: 0xa855f7, size: 64, anchor: 'rival', hopScale: 1.2, sfxPitch: 360 },
  stormLens: { effectKind: 'slowmoAndBoost', frame: 'effect.contact', fx: 'ability', tint: 0x38bdf8, size: 74, anchor: 'center', hopScale: 0.95, sfxPitch: 150 },
  jinxReverse: { effectKind: 'reverseBalls', frame: 'effect.damage', fx: 'slash', tint: 0xe879f9, size: 60, anchor: 'center', hopScale: 1.45, sfxPitch: 520 },
  koboldCache: { effectKind: 'spawnPowerup', frame: 'effect.score', fx: 'score', tint: 0xf59e0b, size: 52, anchor: 'self', hopScale: 1, sfxPitch: 392 },
  latchGrow: { effectKind: 'growPaddle', frame: 'effect.contact', fx: 'ability', tint: 0x94a3b8, size: 68, anchor: 'self', hopScale: 1.25, sfxPitch: 196 },
  murkPhase: { effectKind: 'shieldAndSlowmo', frame: 'effect.contact', fx: 'scorch', tint: 0x6366f1, size: 70, anchor: 'self', hopScale: 0.65, sfxPitch: 105 },
  nibbleBoost: { effectKind: 'boostAndCoins', frame: 'effect.score', fx: 'contact', tint: 0x86efac, size: 46, anchor: 'center', hopScale: 1.05, sfxPitch: 494 },
  owlGlare: { effectKind: 'disruptAi', frame: 'effect.damage', fx: 'slash', tint: 0xcbd5e1, size: 58, anchor: 'rival', hopScale: 0.9, sfxPitch: 280 },
  puckCurve: { effectKind: 'curveBalls', frame: 'effect.contact', fx: 'strike', tint: 0xf472b6, size: 54, anchor: 'center', hopScale: 1.3, sfxPitch: 620 },
  quillEcho: { effectKind: 'dualHelpers', frame: 'effect.score', fx: 'score', tint: 0xfcd34d, size: 62, anchor: 'self', hopScale: 1.2, sfxPitch: 523 },
  ravelUnravel: { effectKind: 'timePoolAndShrink', frame: 'effect.damage', fx: 'ability', tint: 0xc4b5fd, size: 66, anchor: 'net', hopScale: 1.1, sfxPitch: 240 },
  spindleBind: { effectKind: 'shieldAndShrink', frame: 'effect.score', fx: 'scorch', tint: 0xfda4af, size: 64, anchor: 'rival', hopScale: 1, sfxPitch: 175 },
  scrollDuplicate: { effectKind: 'duplicateBalls', frame: 'effect.contact', fx: 'contact', tint: 0xfef3c7, size: 72, anchor: 'center', hopScale: 1.35, sfxPitch: 554 },
  taxDrain: { effectKind: 'drainRival', frame: 'effect.damage', fx: 'slash', tint: 0xa5f3fc, size: 50, anchor: 'rival', hopScale: 0.85, sfxPitch: 220 },
  lienLock: { effectKind: 'shieldAndHeat', frame: 'effect.heat', fx: 'heat', tint: 0xfca5a5, size: 60, anchor: 'self', hopScale: 1.15, sfxPitch: 185 },
  clerkServe: { effectKind: 'forceServe', frame: 'effect.score', fx: 'strike', tint: 0xe2e8f0, size: 48, anchor: 'self', hopScale: 1.05, sfxPitch: 660 },
  garnetRush: { effectKind: 'boostAndGrow', frame: 'effect.heat', fx: 'heat', tint: 0xfb7185, size: 66, anchor: 'center', hopScale: 1.5, sfxPitch: 290 },
  warrantFreeze: { effectKind: 'stunAi', frame: 'effect.damage', fx: 'slash', tint: 0x94a3b8, size: 70, anchor: 'rival', hopScale: 0.75, sfxPitch: 120 },
  breachLoophole: { effectKind: 'breachBoost', frame: 'effect.heat', fx: 'strike', tint: 0xf97316, size: 64, anchor: 'rival', hopScale: 1.4, sfxPitch: 340 },
  chamberHalt: { effectKind: 'stunAndSlowmo', frame: 'effect.contact', fx: 'ability', tint: 0xa78bfa, size: 76, anchor: 'center', hopScale: 0.6, sfxPitch: 88 },
};

export function familiarAbilityPresentationKey(abilityId: FamiliarAbilityId): string {
  const feedback = FAMILIAR_ABILITY_FEEDBACK[abilityId];
  return [
    feedback.effectKind,
    feedback.frame,
    feedback.fx,
    feedback.tint.toString(16),
    feedback.size,
    feedback.anchor,
    feedback.hopScale,
    feedback.sfxPitch,
  ].join('|');
}
