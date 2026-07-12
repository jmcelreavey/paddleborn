type AudioMode = 'off' | 'menu' | 'run';

type HitVariant = {
  baseFreq: number;
  timbre: OscillatorType;
  pitchSpread?: number;
  duration?: number;
  volume?: number;
  glideFrom?: number;
  glideTime?: number;
  harmonic?: number;
  harmonicDelay?: number;
  noise?: number;
};

type RunTheme = {
  leads: readonly (readonly number[])[];
  basses: readonly (readonly number[])[];
  arps: readonly (readonly number[])[];
  leadTimbre: OscillatorType;
  bassTimbre: OscillatorType;
  arpTimbre: OscillatorType;
  leadGain: number;
  bassGain: number;
  arpGain: number;
  leadLength: number;
  bassLength: number;
  accentBeats: readonly number[];
  accentMultiplier: number;
  arpFromTier: number;
  harmonyFromTier: number;
  noiseFromTier: number;
  subBassFromTier: number;
};

const RUN_THEME_ROTATION_BEATS = 64;
const RUN_PHRASE_ROTATION_BEATS = 16;

// Five gameplay themes — distinct melodic/rhythmic identities, shared intensity scaling.
const RUN_THEMES: readonly RunTheme[] = [
  {
    // Rally Groove — original E-minor arcade pulse.
    leads: [
      [329.63, 392, 440, 493.88, 440, 392, 329.63, 293.66],
      [293.66, 329.63, 392, 440, 392, 349.23, 329.63, 293.66],
      [440, 493.88, 523.25, 493.88, 440, 392, 349.23, 329.63],
    ],
    basses: [
      [82.41, 82.41, 98, 98, 110, 110, 73.42, 82.41],
      [73.42, 82.41, 98, 110, 98, 82.41, 73.42, 65.41],
      [98, 110, 98, 82.41, 73.42, 82.41, 98, 110],
    ],
    arps: [
      [659.25, 783.99, 987.77, 783.99],
      [587.33, 739.99, 880, 739.99],
      [698.46, 880, 1046.5, 880],
    ],
    leadTimbre: 'square',
    bassTimbre: 'triangle',
    arpTimbre: 'square',
    leadGain: 0.036,
    bassGain: 0.06,
    arpGain: 0.03,
    leadLength: 0.7,
    bassLength: 0.9,
    accentBeats: [7],
    accentMultiplier: 1.25,
    arpFromTier: 3,
    harmonyFromTier: 2,
    noiseFromTier: 1,
    subBassFromTier: 5,
  },
  {
    // Crypt March — low descending minor, heavy quarter-note stomp.
    leads: [
      [220, 196, 174.61, 164.81, 146.83, 164.81, 196, 220],
      [196, 174.61, 164.81, 146.83, 130.81, 146.83, 164.81, 196],
      [164.81, 146.83, 130.81, 146.83, 164.81, 196, 220, 196],
    ],
    basses: [
      [55, 55, 65.41, 55, 49, 49, 55, 65.41],
      [49, 55, 65.41, 73.42, 65.41, 55, 49, 43.65],
      [65.41, 55, 49, 55, 65.41, 73.42, 65.41, 55],
    ],
    arps: [
      [440, 349.23, 293.66, 349.23],
      [392, 311.13, 261.63, 311.13],
      [349.23, 293.66, 246.94, 293.66],
    ],
    leadTimbre: 'sawtooth',
    bassTimbre: 'square',
    arpTimbre: 'triangle',
    leadGain: 0.032,
    bassGain: 0.07,
    arpGain: 0.024,
    leadLength: 0.85,
    bassLength: 1.0,
    accentBeats: [0, 4],
    accentMultiplier: 0.5,
    arpFromTier: 4,
    harmonyFromTier: 3,
    noiseFromTier: 2,
    subBassFromTier: 4,
  },
  {
    // Moonlit Spire — high pentatonic shimmer, flowing eighths.
    leads: [
      [587.33, 659.25, 783.99, 880, 783.99, 659.25, 587.33, 523.25],
      [523.25, 587.33, 659.25, 783.99, 659.25, 587.33, 523.25, 493.88],
      [659.25, 783.99, 880, 987.77, 880, 783.99, 659.25, 587.33],
    ],
    basses: [
      [73.42, 82.41, 98, 82.41, 73.42, 65.41, 73.42, 82.41],
      [65.41, 73.42, 82.41, 98, 82.41, 73.42, 65.41, 61.74],
      [82.41, 98, 110, 98, 82.41, 73.42, 82.41, 98],
    ],
    arps: [
      [1174.66, 1318.51, 1567.98, 1318.51],
      [1046.5, 1174.66, 1318.51, 1174.66],
      [1318.51, 1567.98, 1760, 1567.98],
    ],
    leadTimbre: 'sine',
    bassTimbre: 'triangle',
    arpTimbre: 'sine',
    leadGain: 0.028,
    bassGain: 0.045,
    arpGain: 0.022,
    leadLength: 0.9,
    bassLength: 0.8,
    accentBeats: [0, 2, 4, 6],
    accentMultiplier: 1.5,
    arpFromTier: 2,
    harmonyFromTier: 2,
    noiseFromTier: 3,
    subBassFromTier: 5,
  },
  {
    // Ember Strike — syncopated staccato, punchy saw bass with rests.
    leads: [
      [392, 392, 466.16, 392, 349.23, 349.23, 392, 523.25],
      [349.23, 392, 392, 466.16, 392, 349.23, 293.66, 349.23],
      [466.16, 392, 349.23, 392, 466.16, 523.25, 466.16, 392],
    ],
    basses: [
      [98, 0, 98, 73.42, 98, 0, 87.31, 98],
      [87.31, 0, 98, 87.31, 73.42, 0, 98, 87.31],
      [98, 73.42, 0, 98, 110, 0, 98, 73.42],
    ],
    arps: [
      [783.99, 932.33, 783.99, 587.33],
      [698.46, 830.61, 698.46, 523.25],
      [932.33, 783.99, 587.33, 698.46],
    ],
    leadTimbre: 'square',
    bassTimbre: 'sawtooth',
    arpTimbre: 'square',
    leadGain: 0.04,
    bassGain: 0.065,
    arpGain: 0.028,
    leadLength: 0.45,
    bassLength: 0.55,
    accentBeats: [3, 7],
    accentMultiplier: 1.33,
    arpFromTier: 3,
    harmonyFromTier: 1,
    noiseFromTier: 0,
    subBassFromTier: 5,
  },
  {
    // Void Labyrinth — sparse Phrygian pulse, deep sub movement.
    leads: [
      [261.63, 0, 277.18, 0, 261.63, 0, 246.94, 0],
      [220, 0, 233.08, 0, 220, 0, 207.65, 0],
      [246.94, 0, 261.63, 0, 277.18, 0, 261.63, 0],
    ],
    basses: [
      [65.41, 65.41, 69.3, 65.41, 61.74, 61.74, 65.41, 69.3],
      [55, 55, 58.27, 55, 51.91, 51.91, 55, 58.27],
      [61.74, 61.74, 65.41, 61.74, 58.27, 58.27, 61.74, 65.41],
    ],
    arps: [
      [523.25, 493.88, 466.16, 440],
      [440, 415.3, 392, 369.99],
      [493.88, 466.16, 440, 415.3],
    ],
    leadTimbre: 'triangle',
    bassTimbre: 'sine',
    arpTimbre: 'triangle',
    leadGain: 0.025,
    bassGain: 0.055,
    arpGain: 0.02,
    leadLength: 1.1,
    bassLength: 1.2,
    accentBeats: [0],
    accentMultiplier: 2,
    arpFromTier: 2,
    harmonyFromTier: 4,
    noiseFromTier: 1,
    subBassFromTier: 3,
  },
] as const;

// Menu loop — slower tavern motif, distinct from combat.
const MENU_LEAD = [261.63, 293.66, 329.63, 392, 440, 392, 329.63, 293.66];
const MENU_BASS = [65.41, 73.42, 82.41, 98, 82.41, 73.42, 65.41, 55];
const MENU_ARP = [523.25, 659.25, 783.99, 659.25, 523.25, 440, 523.25, 659.25];

const WEAPON_HITS: Record<string, HitVariant[]> = {
  classic: [
    { baseFreq: 420, timbre: 'square', noise: 0.04 },
    { baseFreq: 455, timbre: 'triangle', harmonic: 1.5, harmonicDelay: 0.01 },
    { baseFreq: 390, timbre: 'square', glideFrom: 520, glideTime: 0.03, noise: 0.03 },
    { baseFreq: 440, timbre: 'sawtooth', duration: 0.08, volume: 0.1 },
  ],
  neon: [
    { baseFreq: 620, timbre: 'sine', harmonic: 2, harmonicDelay: 0.006 },
    { baseFreq: 680, timbre: 'triangle', glideFrom: 820, glideTime: 0.02 },
    { baseFreq: 590, timbre: 'square', harmonic: 1.33, harmonicDelay: 0.012 },
    { baseFreq: 710, timbre: 'sine', duration: 0.09, volume: 0.09 },
  ],
  inferno: [
    { baseFreq: 182, timbre: 'sawtooth', noise: 0.08, glideFrom: 240, glideTime: 0.04 },
    { baseFreq: 165, timbre: 'square', noise: 0.1, duration: 0.1 },
    { baseFreq: 198, timbre: 'sawtooth', harmonic: 1.5, noise: 0.06 },
    { baseFreq: 172, timbre: 'triangle', noise: 0.12, glideFrom: 130, glideTime: 0.05 },
  ],
  matrix: [
    { baseFreq: 172, timbre: 'sawtooth', noise: 0.05 },
    { baseFreq: 155, timbre: 'square', harmonic: 2, harmonicDelay: 0.015, noise: 0.04 },
    { baseFreq: 188, timbre: 'sawtooth', glideFrom: 120, glideTime: 0.03 },
    { baseFreq: 164, timbre: 'square', duration: 0.11, noise: 0.07 },
  ],
  royal: [
    { baseFreq: 523, timbre: 'sine', harmonic: 1.5, harmonicDelay: 0.008 },
    { baseFreq: 587, timbre: 'triangle', harmonic: 2, harmonicDelay: 0.01 },
    { baseFreq: 494, timbre: 'sine', glideFrom: 660, glideTime: 0.025 },
    { baseFreq: 554, timbre: 'triangle', duration: 0.1, harmonic: 1.33 },
  ],
  gold: [
    { baseFreq: 494, timbre: 'triangle', harmonic: 2, harmonicDelay: 0.01 },
    { baseFreq: 523, timbre: 'sine', harmonic: 1.5, harmonicDelay: 0.006 },
    { baseFreq: 466, timbre: 'square', harmonic: 2.5, harmonicDelay: 0.014 },
    { baseFreq: 554, timbre: 'triangle', glideFrom: 698, glideTime: 0.03 },
  ],
  aegis: [
    { baseFreq: 150, timbre: 'square', noise: 0.06, duration: 0.1 },
    { baseFreq: 132, timbre: 'triangle', noise: 0.08, glideFrom: 190, glideTime: 0.04 },
    { baseFreq: 165, timbre: 'square', harmonic: 1.25, noise: 0.05 },
    { baseFreq: 140, timbre: 'sawtooth', noise: 0.1, duration: 0.12 },
  ],
  twin: [
    { baseFreq: 700, timbre: 'square', harmonic: 1.25, harmonicDelay: 0.004 },
    { baseFreq: 760, timbre: 'triangle', harmonic: 0.8, harmonicDelay: 0.018 },
    { baseFreq: 680, timbre: 'square', duration: 0.06, harmonic: 1.5, harmonicDelay: 0.01 },
    { baseFreq: 820, timbre: 'square', harmonic: 1.33, harmonicDelay: 0.006 },
  ],
  scythe: [
    { baseFreq: 330, timbre: 'triangle', glideFrom: 480, glideTime: 0.05 },
    { baseFreq: 280, timbre: 'sawtooth', glideFrom: 420, glideTime: 0.06, noise: 0.04 },
    { baseFreq: 310, timbre: 'triangle', harmonic: 0.75, harmonicDelay: 0.02 },
    { baseFreq: 350, timbre: 'sawtooth', noise: 0.05, duration: 0.09 },
  ],
  lance: [
    { baseFreq: 392, timbre: 'triangle', glideFrom: 520, glideTime: 0.03 },
    { baseFreq: 440, timbre: 'sine', harmonic: 2, harmonicDelay: 0.008 },
    { baseFreq: 370, timbre: 'triangle', harmonic: 1.5, harmonicDelay: 0.012 },
    { baseFreq: 415, timbre: 'sine', glideFrom: 620, glideTime: 0.04, duration: 0.1 },
  ],
};

const POWERUP_ORBS: Record<string, HitVariant[]> = {
  grow: [
    { baseFreq: 280, timbre: 'triangle', glideFrom: 420, glideTime: 0.08, volume: 0.1 },
    { baseFreq: 310, timbre: 'sine', glideFrom: 480, glideTime: 0.09, harmonic: 1.5, harmonicDelay: 0.02 },
    { baseFreq: 260, timbre: 'square', glideFrom: 390, glideTime: 0.07, noise: 0.03 },
  ],
  multiball: [
    { baseFreq: 620, timbre: 'square', duration: 0.05, harmonic: 1.33, harmonicDelay: 0.004 },
    { baseFreq: 700, timbre: 'triangle', duration: 0.06, harmonic: 1.5, harmonicDelay: 0.006 },
    { baseFreq: 580, timbre: 'square', duration: 0.055, harmonic: 2, harmonicDelay: 0.01 },
  ],
  slowmo: [
    { baseFreq: 520, timbre: 'sine', glideFrom: 220, glideTime: 0.14, volume: 0.09 },
    { baseFreq: 480, timbre: 'triangle', glideFrom: 190, glideTime: 0.16, harmonic: 0.5, harmonicDelay: 0.03 },
    { baseFreq: 560, timbre: 'sine', glideFrom: 240, glideTime: 0.12, noise: 0.02 },
  ],
  shield: [
    { baseFreq: 180, timbre: 'square', noise: 0.06, duration: 0.1 },
    { baseFreq: 165, timbre: 'triangle', harmonic: 2, harmonicDelay: 0.012, noise: 0.04 },
    { baseFreq: 195, timbre: 'square', glideFrom: 260, glideTime: 0.04, duration: 0.09 },
  ],
  heart: [
    { baseFreq: 523, timbre: 'sine', harmonic: 1.5, harmonicDelay: 0.01, volume: 0.09 },
    { baseFreq: 494, timbre: 'triangle', harmonic: 2, harmonicDelay: 0.014 },
    { baseFreq: 554, timbre: 'sine', glideFrom: 659, glideTime: 0.05, duration: 0.1 },
  ],
};

const CREATURE_ORBS: Record<string, HitVariant[]> = {
  ghost: [
    { baseFreq: 880, timbre: 'sine', glideFrom: 660, glideTime: 0.12, volume: 0.07 },
    { baseFreq: 740, timbre: 'triangle', glideFrom: 920, glideTime: 0.1, harmonic: 0.5, harmonicDelay: 0.04 },
    { baseFreq: 820, timbre: 'sine', duration: 0.11, harmonic: 1.33, harmonicDelay: 0.02 },
  ],
  demon: [
    { baseFreq: 140, timbre: 'sawtooth', noise: 0.1, glideFrom: 220, glideTime: 0.08 },
    { baseFreq: 165, timbre: 'square', noise: 0.12, duration: 0.12 },
    { baseFreq: 155, timbre: 'sawtooth', harmonic: 1.5, noise: 0.08, harmonicDelay: 0.015 },
  ],
  fairy: [
    { baseFreq: 1200, timbre: 'sine', harmonic: 2, harmonicDelay: 0.004, volume: 0.06 },
    { baseFreq: 1318, timbre: 'triangle', harmonic: 1.5, harmonicDelay: 0.006 },
    { baseFreq: 1046, timbre: 'sine', glideFrom: 1568, glideTime: 0.06, duration: 0.08 },
  ],
  blob: [
    { baseFreq: 200, timbre: 'triangle', glideFrom: 140, glideTime: 0.1, noise: 0.05 },
    { baseFreq: 175, timbre: 'sine', glideFrom: 120, glideTime: 0.12, harmonic: 0.75, harmonicDelay: 0.03 },
    { baseFreq: 190, timbre: 'triangle', noise: 0.07, duration: 0.11 },
  ],
};

const FAMILIAR_PETS: Record<string, HitVariant[]> = {
  mossbit: [
    { baseFreq: 220, timbre: 'triangle', duration: 0.08, volume: 0.08 },
    { baseFreq: 196, timbre: 'sine', harmonic: 1.5, harmonicDelay: 0.01, duration: 0.09 },
  ],
  wispit: [
    { baseFreq: 660, timbre: 'sine', glideFrom: 880, glideTime: 0.06, volume: 0.07 },
    { baseFreq: 740, timbre: 'triangle', harmonic: 1.33, harmonicDelay: 0.008, duration: 0.08 },
  ],
  cindlet: [
    { baseFreq: 310, timbre: 'sawtooth', noise: 0.06, duration: 0.07 },
    { baseFreq: 280, timbre: 'square', noise: 0.08, glideFrom: 420, glideTime: 0.04 },
  ],
  bramblet: [
    { baseFreq: 380, timbre: 'square', noise: 0.04, duration: 0.06 },
    { baseFreq: 340, timbre: 'triangle', harmonic: 1.25, harmonicDelay: 0.01, duration: 0.07 },
  ],
  moonmote: [
    { baseFreq: 494, timbre: 'sine', harmonic: 2, harmonicDelay: 0.01, volume: 0.08 },
    { baseFreq: 440, timbre: 'triangle', glideFrom: 554, glideTime: 0.05, duration: 0.1 },
  ],
  voltkit: [
    { baseFreq: 720, timbre: 'square', harmonic: 2, harmonicDelay: 0.003, duration: 0.05 },
    { baseFreq: 820, timbre: 'square', noise: 0.05, duration: 0.06 },
  ],
};

const FAMILIAR_ABILITIES: Record<string, HitVariant[]> = {
  timePool: [
    { baseFreq: 110, timbre: 'sine', glideFrom: 220, glideTime: 0.22, volume: 0.07, duration: 0.24 },
    { baseFreq: 98, timbre: 'triangle', glideFrom: 180, glideTime: 0.2, harmonic: 2, harmonicDelay: 0.05, duration: 0.22 },
  ],
  helperBall: [
    { baseFreq: 440, timbre: 'square', harmonic: 1.5, harmonicDelay: 0.006, duration: 0.08 },
    { baseFreq: 523, timbre: 'triangle', harmonic: 2, harmonicDelay: 0.01, duration: 0.09 },
    { baseFreq: 392, timbre: 'square', harmonic: 1.33, harmonicDelay: 0.004, duration: 0.07 },
  ],
  ballAcceleration: [
    { baseFreq: 260, timbre: 'sawtooth', glideFrom: 520, glideTime: 0.08, noise: 0.06 },
    { baseFreq: 310, timbre: 'square', glideFrom: 620, glideTime: 0.07, noise: 0.05 },
    { baseFreq: 280, timbre: 'sawtooth', harmonic: 2, harmonicDelay: 0.01, noise: 0.04 },
  ],
  shieldWard: [
    { baseFreq: 165, timbre: 'square', noise: 0.05, duration: 0.12 },
    { baseFreq: 196, timbre: 'triangle', harmonic: 2, harmonicDelay: 0.02, duration: 0.11 },
    { baseFreq: 175, timbre: 'square', glideFrom: 262, glideTime: 0.06, noise: 0.04 },
  ],
};

type WeaponAbilityKind = 'slow' | 'ability';

const WEAPON_ABILITIES: Record<string, Record<WeaponAbilityKind, HitVariant[]>> = {
  classic: {
    slow: [
      { baseFreq: 320, timbre: 'triangle', glideFrom: 220, glideTime: 0.1 },
      { baseFreq: 280, timbre: 'sine', glideFrom: 190, glideTime: 0.12 },
    ],
    ability: [
      { baseFreq: 440, timbre: 'square', harmonic: 1.5, harmonicDelay: 0.01 },
      { baseFreq: 392, timbre: 'triangle', glideFrom: 523, glideTime: 0.05 },
    ],
  },
  neon: {
    slow: [
      { baseFreq: 520, timbre: 'sine', glideFrom: 780, glideTime: 0.08 },
      { baseFreq: 590, timbre: 'triangle', harmonic: 2, harmonicDelay: 0.008 },
    ],
    ability: [
      { baseFreq: 740, timbre: 'square', harmonic: 2, harmonicDelay: 0.004 },
      { baseFreq: 660, timbre: 'sine', glideFrom: 880, glideTime: 0.04 },
    ],
  },
  inferno: {
    slow: [
      { baseFreq: 180, timbre: 'sawtooth', noise: 0.06, glideFrom: 120, glideTime: 0.1 },
      { baseFreq: 165, timbre: 'square', noise: 0.08, duration: 0.1 },
    ],
    ability: [
      { baseFreq: 220, timbre: 'sawtooth', noise: 0.1, glideFrom: 320, glideTime: 0.06 },
      { baseFreq: 198, timbre: 'square', noise: 0.08, harmonic: 1.5, harmonicDelay: 0.015 },
    ],
  },
  matrix: {
    slow: [
      { baseFreq: 155, timbre: 'square', noise: 0.05, glideFrom: 110, glideTime: 0.11 },
      { baseFreq: 172, timbre: 'sawtooth', noise: 0.04, duration: 0.1 },
    ],
    ability: [
      { baseFreq: 220, timbre: 'square', noise: 0.06, harmonic: 2, harmonicDelay: 0.01 },
      { baseFreq: 188, timbre: 'sawtooth', glideFrom: 280, glideTime: 0.05 },
    ],
  },
  royal: {
    slow: [
      { baseFreq: 440, timbre: 'sine', glideFrom: 330, glideTime: 0.12 },
      { baseFreq: 392, timbre: 'triangle', harmonic: 0.75, harmonicDelay: 0.03 },
    ],
    ability: [
      { baseFreq: 587, timbre: 'sine', harmonic: 1.5, harmonicDelay: 0.008 },
      { baseFreq: 523, timbre: 'triangle', glideFrom: 698, glideTime: 0.05 },
    ],
  },
  gold: {
    slow: [
      { baseFreq: 466, timbre: 'triangle', glideFrom: 350, glideTime: 0.1 },
      { baseFreq: 440, timbre: 'sine', harmonic: 2, harmonicDelay: 0.012 },
    ],
    ability: [
      { baseFreq: 554, timbre: 'triangle', harmonic: 2, harmonicDelay: 0.008 },
      { baseFreq: 494, timbre: 'sine', glideFrom: 659, glideTime: 0.05 },
    ],
  },
  aegis: {
    slow: [
      { baseFreq: 140, timbre: 'square', noise: 0.05, duration: 0.11 },
      { baseFreq: 132, timbre: 'triangle', glideFrom: 180, glideTime: 0.1 },
    ],
    ability: [
      { baseFreq: 175, timbre: 'square', noise: 0.06, harmonic: 1.25, harmonicDelay: 0.015 },
      { baseFreq: 165, timbre: 'triangle', noise: 0.05, duration: 0.1 },
    ],
  },
  twin: {
    slow: [
      { baseFreq: 680, timbre: 'square', harmonic: 1.25, harmonicDelay: 0.006 },
      { baseFreq: 720, timbre: 'triangle', harmonic: 0.8, harmonicDelay: 0.02 },
    ],
    ability: [
      { baseFreq: 820, timbre: 'square', harmonic: 1.33, harmonicDelay: 0.004 },
      { baseFreq: 760, timbre: 'triangle', harmonic: 1.5, harmonicDelay: 0.01 },
    ],
  },
  scythe: {
    slow: [
      { baseFreq: 280, timbre: 'triangle', glideFrom: 420, glideTime: 0.09 },
      { baseFreq: 310, timbre: 'sawtooth', glideFrom: 380, glideTime: 0.1, noise: 0.03 },
    ],
    ability: [
      { baseFreq: 350, timbre: 'sawtooth', glideFrom: 480, glideTime: 0.06, noise: 0.04 },
      { baseFreq: 330, timbre: 'triangle', harmonic: 0.75, harmonicDelay: 0.02 },
    ],
  },
  lance: {
    slow: [
      { baseFreq: 392, timbre: 'triangle', glideFrom: 520, glideTime: 0.08 },
      { baseFreq: 370, timbre: 'sine', harmonic: 1.5, harmonicDelay: 0.012 },
    ],
    ability: [
      { baseFreq: 440, timbre: 'sine', harmonic: 2, harmonicDelay: 0.008 },
      { baseFreq: 415, timbre: 'triangle', glideFrom: 620, glideTime: 0.05 },
    ],
  },
};

class GameAudio {
  private context?: AudioContext;
  private master?: GainNode;
  private filter?: BiquadFilterNode;
  private mode: AudioMode = 'off';
  private intensity = 0;
  private step = 0;
  private phrase = 0;
  private themeIndex = 0;
  private timer: number | undefined;
  private sources = new Set<AudioScheduledSourceNode>();
  private muted = this.readMuted();
  private lastHitVariant = new Map<string, number>();

  get isMuted() {
    return this.muted;
  }

  async unlock() {
    if (this.muted) return;
    const shouldRestart = !this.context || this.context.state !== 'running';
    if (!this.context) {
      this.context = new AudioContext();
      this.master = this.context.createGain();
      this.master.gain.value = 0.26;
      this.filter = this.context.createBiquadFilter();
      this.filter.type = 'lowpass';
      this.filter.frequency.value = 1400;
      this.filter.Q.value = 0.6;
      this.master.connect(this.filter);
      this.filter.connect(this.context.destination);
    }
    if (this.context.state === 'suspended') await this.context.resume();
    if (shouldRestart) this.restartMusic();
  }

  setMode(mode: AudioMode) {
    if (this.mode === mode) return;
    this.mode = mode;
    this.step = 0;
    this.phrase = 0;
    this.themeIndex = 0;
    this.applyBrightness();
    this.restartMusic();
  }

  setIntensity(value: number) {
    const next = Math.max(0, Math.min(5, Math.floor(value)));
    if (next === this.intensity) return;
    this.intensity = next;
    this.applyBrightness();
  }

  toggleMute() {
    this.muted = !this.muted;
    try { localStorage.setItem('paddleborn:muted', String(this.muted)); } catch { /* Storage can be unavailable in embedded contexts. */ }
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.26;
    if (this.muted) this.stopMusic();
    else void this.unlock();
    return this.muted;
  }

  ui() {
    this.voice(560, 0.045, 'square', 0.05);
    this.voice(840, 0.035, 'square', 0.035, { delay: 0.035 });
  }

  hit(weaponId: string, heatBand: number, ballSpeed = 5) {
    const variants = WEAPON_HITS[weaponId] ?? WEAPON_HITS.classic!;
    let index = Math.floor(Math.random() * variants.length);
    const last = this.lastHitVariant.get(weaponId);
    if (last !== undefined && variants.length > 1 && index === last) index = (index + 1) % variants.length;
    this.lastHitVariant.set(weaponId, index);
    const variant = variants[index]!;

    const h = Math.max(0, Math.min(4, heatBand));
    const speedT = Math.min(1, Math.max(0, (ballSpeed - 4) / 12));
    const t = Math.min(1, h / 4 + speedT * 0.4);
    const spread = 1 + (variant.pitchSpread ?? 0.04) * (Math.random() * 2 - 1);
    const pitch = variant.baseFreq * (1 + t * 1.15) * spread;
    const duration = (variant.duration ?? 0.07) + t * 0.06;
    const volume = (variant.volume ?? 0.12) + t * 0.06;

    if (variant.noise) this.noise(variant.noise + speedT * 0.012, 0.05 + t * 0.09);
    this.voice(pitch, duration, variant.timbre, volume, {
      glideFrom: variant.glideFrom ? variant.glideFrom * (1 + t * 0.2) : pitch * (0.75 - t * 0.14),
      glideTime: variant.glideTime ?? 0.01 + t * 0.04,
    });
    if (variant.harmonic) {
      this.voice(pitch * variant.harmonic, duration * 0.85, 'triangle', volume * 0.55, { delay: variant.harmonicDelay ?? 0.008 });
    }
    if (h >= 1 || speedT > 0.25) this.voice(pitch * 1.5, duration * 0.85, 'triangle', 0.05 + t * 0.05, { delay: 0.008 });
    if (h >= 2 || speedT > 0.45) this.voice(pitch * 2, duration * 0.75, 'square', 0.03 + t * 0.05, { delay: 0.012 });
    if (h >= 3 || speedT > 0.65) this.voice(pitch * 3, 0.05, 'square', 0.04 + speedT * 0.03, { delay: 0.02, glideFrom: pitch * 2.2, glideTime: 0.04 });
    if (h >= 4 || speedT > 0.85) {
      this.voice(pitch * 4, 0.04, 'square', 0.03, { delay: 0.03 });
      this.voice(pitch * 5, 0.05, 'triangle', 0.025 + speedT * 0.02, { delay: 0.05 });
    }
  }

  enemyHit() {
    this.voice(190, 0.06, 'triangle', 0.06, { glideFrom: 150, glideTime: 0.03 });
  }

  score() {
    for (const [index, frequency] of [523.25, 659.25, 783.99, 1046.5].entries()) this.voice(frequency, 0.1, 'square', 0.07, { delay: index * 0.06 });
  }

  damage() {
    this.voice(150, 0.2, 'sawtooth', 0.13, { glideFrom: 240, glideTime: 0.18 });
    this.noise(0.14, 0.12);
  }

  shieldBreak() {
    this.voice(220, 0.1, 'square', 0.11);
    this.voice(110, 0.16, 'triangle', 0.08, { delay: 0.04, glideFrom: 150, glideTime: 0.12 });
    this.noise(0.07, 0.07);
  }

  familiar() {
    for (const [index, frequency] of [392, 523.25, 659.25].entries()) this.voice(frequency, 0.12, 'triangle', 0.07, { delay: index * 0.05 });
  }

  collectOrb(kind: 'powerup' | 'creature', type: string, hostile: boolean) {
    const map = kind === 'powerup' ? POWERUP_ORBS : CREATURE_ORBS;
    const variants = map[type] ?? Object.values(map)[0]!;
    this.playVariantSet(`orb:${kind}:${type}`, variants);
    if (hostile) this.noise(0.06, 0.06);
  }

  familiarPet(familiarId: string) {
    const variants = FAMILIAR_PETS[familiarId] ?? FAMILIAR_PETS.mossbit!;
    this.playVariantSet(`pet:${familiarId}`, variants);
  }

  familiarAbility(abilityId: string) {
    const variants = FAMILIAR_ABILITIES[abilityId] ?? FAMILIAR_ABILITIES.timePool!;
    this.playVariantSet(`ability:${abilityId}`, variants, 0.08);
  }

  weaponAbility(weaponId: string, kind: WeaponAbilityKind) {
    const weapon = WEAPON_ABILITIES[weaponId] ?? WEAPON_ABILITIES.classic!;
    const variants = weapon[kind];
    this.playVariantSet(`weapon:${weaponId}:${kind}`, variants, 0.09);
  }

  collect(hostile: boolean) {
    if (hostile) {
      this.voice(150, 0.13, 'sawtooth', 0.1, { glideFrom: 230, glideTime: 0.1 });
      this.noise(0.08, 0.08);
    } else {
      this.voice(698.46, 0.06, 'square', 0.06);
      this.voice(1046.5, 0.09, 'square', 0.05, { delay: 0.05 });
    }
  }

  private playVariantSet(key: string, variants: HitVariant[], volumeBoost = 0) {
    let index = Math.floor(Math.random() * variants.length);
    const last = this.lastHitVariant.get(key);
    if (last !== undefined && variants.length > 1 && index === last) index = (index + 1) % variants.length;
    this.lastHitVariant.set(key, index);
    const variant = variants[index]!;
    const spread = 1 + (variant.pitchSpread ?? 0.04) * (Math.random() * 2 - 1);
    const pitch = variant.baseFreq * spread;
    const duration = variant.duration ?? 0.08;
    const volume = (variant.volume ?? 0.08) + volumeBoost;
    if (variant.noise) this.noise(variant.noise, 0.05 + volumeBoost * 0.4);
    const voiceOptions: { glideFrom?: number; glideTime?: number } = {};
    if (variant.glideFrom !== undefined) voiceOptions.glideFrom = variant.glideFrom * spread;
    if (variant.glideTime !== undefined) voiceOptions.glideTime = variant.glideTime;
    this.voice(pitch, duration, variant.timbre, volume, voiceOptions);
    if (variant.harmonic) {
      this.voice(pitch * variant.harmonic, duration * 0.85, 'triangle', volume * 0.55, { delay: variant.harmonicDelay ?? 0.008 });
    }
  }

  private applyBrightness() {
    if (!this.filter || !this.context) return;
    const tier = this.mode === 'menu' ? 0.25 : this.intensity / 5;
    const cutoff = this.mode === 'menu' ? 1100 + tier * 600 : 900 + tier * 9000;
    this.filter.frequency.setTargetAtTime(cutoff, this.context.currentTime, 0.25);
  }

  private restartMusic() {
    this.stopMusic();
    if (!this.context || this.muted || this.mode === 'off') return;
    this.scheduleBeat();
  }

  private scheduleBeat() {
    if (!this.context || this.context.state !== 'running' || this.muted || this.mode === 'off') return;

    if (this.mode === 'menu') {
      this.scheduleMenuBeat();
      return;
    }
    this.scheduleRunBeat();
  }

  private scheduleMenuBeat() {
    if (!this.context || this.context.state !== 'running' || this.muted || this.mode !== 'menu') return;
    const interval = 430;
    const beat = interval / 1000;
    const i = this.step % 8;
    const lead = MENU_LEAD[i] ?? 330;
    const bass = MENU_BASS[i] ?? 65;

    this.voice(bass, beat * 1.1, 'sine', 0.05);
    this.voice(lead, beat * 0.85, 'triangle', 0.03);
    if (this.step % 2 === 0) this.voice(MENU_ARP[this.step % MENU_ARP.length] ?? 523.25, beat * 0.55, 'sine', 0.018);
    if (this.step % 4 === 2) this.voice(lead * 0.5, beat * 1.4, 'sine', 0.02);

    this.step += 1;
    this.timer = window.setTimeout(() => this.scheduleBeat(), interval);
  }

  private scheduleRunBeat() {
    if (!this.context || this.context.state !== 'running' || this.muted || this.mode !== 'run') return;
    const tier = this.intensity;
    const interval = [320, 280, 240, 205, 175, 150][Math.min(5, tier)] ?? 320;
    const beat = interval / 1000;
    const i = this.step % 8;

    if (this.step > 0 && this.step % RUN_THEME_ROTATION_BEATS === 0) {
      this.themeIndex = (this.themeIndex + 1) % RUN_THEMES.length;
      this.phrase = 0;
    } else if (this.step > 0 && this.step % RUN_PHRASE_ROTATION_BEATS === 0) {
      const rotatingTheme = RUN_THEMES[this.themeIndex] ?? RUN_THEMES[0]!;
      this.phrase = (this.phrase + 1) % rotatingTheme.leads.length;
    }

    const theme = RUN_THEMES[this.themeIndex] ?? RUN_THEMES[0]!;
    const leadPhrase = theme.leads[this.phrase] ?? theme.leads[0]!;
    const bassPhrase = theme.basses[this.phrase % theme.basses.length] ?? theme.basses[0]!;
    const arpPhrase = theme.arps[this.phrase % theme.arps.length] ?? theme.arps[0]!;
    const lead = leadPhrase[i] ?? 0;
    const bass = bassPhrase[i] ?? 0;

    if (bass > 0) this.voice(bass, beat * theme.bassLength, theme.bassTimbre, theme.bassGain);
    if (lead > 0) this.voice(lead, beat * theme.leadLength, theme.leadTimbre, theme.leadGain);
    if (lead > 0 && theme.accentBeats.includes(i)) {
      this.voice(lead * theme.accentMultiplier, beat * 0.35, theme.leadTimbre, theme.leadGain * 0.55);
    }

    if (tier >= theme.noiseFromTier && this.step % 2 === 1) this.noise(0.02 + tier * 0.006, 0.03);
    if (tier >= theme.harmonyFromTier && lead > 0) this.voice(lead * 2, beat * 0.34, theme.leadTimbre, 0.016);
    if (tier >= theme.arpFromTier) {
      const arp = arpPhrase[this.step % arpPhrase.length] ?? 660;
      if (arp > 0) this.voice(arp, beat * 0.28, theme.arpTimbre, theme.arpGain);
    }
    if (tier >= 4 && this.step % 2 === 0) this.noise(0.05, 0.05);
    if (tier >= theme.subBassFromTier && this.step % 4 === 0 && bass > 0) {
      this.voice(bass / 2, beat * 1.2, 'sawtooth', 0.05);
    }

    this.step += 1;
    this.timer = window.setTimeout(() => this.scheduleBeat(), interval);
  }

  private stopMusic() {
    if (this.timer !== undefined) window.clearTimeout(this.timer);
    this.timer = undefined;
    for (const source of this.sources) {
      try { source.stop(); } catch { /* A completed source cannot be stopped twice. */ }
    }
    this.sources.clear();
  }

  private voice(frequency: number, duration: number, type: OscillatorType, volume: number, options: { delay?: number; glideFrom?: number; glideTime?: number } = {}) {
    if (!this.context || this.context.state !== 'running' || !this.master || this.muted) return;
    const start = this.context.currentTime + (options.delay ?? 0);
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    oscillator.type = type;
    if (options.glideFrom !== undefined) {
      oscillator.frequency.setValueAtTime(options.glideFrom, start);
      oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, frequency), start + Math.max(0.005, options.glideTime ?? 0.02));
    } else {
      oscillator.frequency.setValueAtTime(frequency, start);
    }
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain);
    gain.connect(this.master);
    this.sources.add(oscillator);
    oscillator.onended = () => this.sources.delete(oscillator);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.02);
  }

  private noise(duration: number, volume: number) {
    if (!this.context || this.context.state !== 'running' || !this.master || this.muted) return;
    const sampleCount = Math.max(1, Math.floor(this.context.sampleRate * duration));
    const buffer = this.context.createBuffer(1, sampleCount, this.context.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let index = 0; index < samples.length; index += 1) samples[index] = Math.random() * 2 - 1;
    const source = this.context.createBufferSource();
    const gain = this.context.createGain();
    source.buffer = buffer;
    gain.gain.setValueAtTime(volume, this.context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, this.context.currentTime + duration);
    source.connect(gain);
    gain.connect(this.master);
    this.sources.add(source);
    source.onended = () => this.sources.delete(source);
    source.start();
  }

  private readMuted() {
    try { return localStorage.getItem('paddleborn:muted') === 'true'; } catch { return false; }
  }
}

export const gameAudio = new GameAudio();
