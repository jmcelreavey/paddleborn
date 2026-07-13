import { FAMILIAR_ABILITY_FEEDBACK, type FamiliarAbilityId } from '../shared/familiarAbilities';

type AudioMode = 'off' | 'menu' | 'defeat' | 'victory' | 'run';

type SetModeOptions = {
  /** Keep current playback when already in this mode (menu navigation). */
  continue?: boolean;
};

type AmbientTheme = {
  leads: readonly number[];
  basses: readonly number[];
  arps: readonly number[];
  leadTimbre: OscillatorType;
  bassTimbre: OscillatorType;
  arpTimbre: OscillatorType;
  leadGain: number;
  bassGain: number;
  arpGain: number;
  leadLength: number;
  bassLength: number;
  interval: number;
  maxBeats: number;
  fadeBeats: number;
  accentBeats?: readonly number[];
  accentMultiplier?: number;
};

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

const RUN_PHRASE_ROTATION_BEATS = 16;

// Gameplay themes — distinct melodic/rhythmic identities, shared intensity scaling.
// No bundled MP3/loops: Web Audio only (no music API keys / local synth toolchain in this env).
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
  {
    // Bailiff Bounce — bureaucratic ticking: dry square taps over a stomping root.
    leads: [
      [349.23, 0, 349.23, 392, 0, 349.23, 311.13, 0],
      [311.13, 0, 349.23, 0, 392, 349.23, 0, 311.13],
      [392, 349.23, 0, 415.3, 0, 392, 349.23, 0],
    ],
    basses: [
      [87.31, 87.31, 0, 87.31, 73.42, 73.42, 0, 87.31],
      [73.42, 73.42, 0, 87.31, 65.41, 65.41, 0, 73.42],
      [98, 87.31, 0, 98, 87.31, 73.42, 0, 87.31],
    ],
    arps: [
      [698.46, 0, 783.99, 0],
      [659.25, 0, 698.46, 0],
      [783.99, 0, 830.61, 0],
    ],
    leadTimbre: 'square',
    bassTimbre: 'triangle',
    arpTimbre: 'square',
    leadGain: 0.034,
    bassGain: 0.062,
    arpGain: 0.022,
    leadLength: 0.4,
    bassLength: 0.7,
    accentBeats: [1, 5],
    accentMultiplier: 1.4,
    arpFromTier: 2,
    harmonyFromTier: 3,
    noiseFromTier: 1,
    subBassFromTier: 4,
  },
  {
    // Interest Accrued — climbing minor thirds that never quite resolve (compound interest vibes).
    leads: [
      [246.94, 293.66, 311.13, 369.99, 392, 369.99, 311.13, 293.66],
      [220, 261.63, 277.18, 329.63, 349.23, 329.63, 277.18, 261.63],
      [277.18, 329.63, 349.23, 415.3, 440, 415.3, 349.23, 329.63],
    ],
    basses: [
      [61.74, 61.74, 65.41, 73.42, 73.42, 65.41, 61.74, 55],
      [55, 55, 61.74, 65.41, 65.41, 61.74, 55, 49],
      [65.41, 65.41, 73.42, 82.41, 82.41, 73.42, 65.41, 61.74],
    ],
    arps: [
      [493.88, 554.37, 622.25, 739.99],
      [440, 493.88, 554.37, 659.25],
      [554.37, 622.25, 698.46, 830.61],
    ],
    leadTimbre: 'sawtooth',
    bassTimbre: 'sine',
    arpTimbre: 'triangle',
    leadGain: 0.03,
    bassGain: 0.05,
    arpGain: 0.026,
    leadLength: 0.75,
    bassLength: 1.05,
    accentBeats: [3, 7],
    accentMultiplier: 1.2,
    arpFromTier: 1,
    harmonyFromTier: 2,
    noiseFromTier: 3,
    subBassFromTier: 5,
  },
] as const;

// Ambient themes — play once (or a few phrases) then fade; run mode keeps looping.
const AMBIENT_THEMES: Record<'menu' | 'defeat' | 'victory', AmbientTheme> = {
  menu: {
    // Ledger lounge — brass-tinged Dorian bed; past-due tavern, not heroic fanfare.
    // Phrase A (beats 0–7) settles; phrase B (8–15 via step wrap) leans into the chain motif.
    leads: [293.66, 349.23, 392, 440, 415.3, 369.99, 329.63, 293.66],
    basses: [73.42, 73.42, 65.41, 65.41, 82.41, 82.41, 55, 73.42],
    arps: [587.33, 0, 698.46, 0, 659.25, 0, 554.37, 0],
    leadTimbre: 'triangle',
    bassTimbre: 'sine',
    arpTimbre: 'square',
    leadGain: 0.032,
    bassGain: 0.05,
    arpGain: 0.014,
    leadLength: 0.9,
    bassLength: 1.2,
    interval: 480,
    maxBeats: 40,
    fadeBeats: 8,
    accentBeats: [0, 3],
    accentMultiplier: 1.15,
  },
  defeat: {
    // Debt unpaid — descending A-minor lament, sparse and low.
    leads: [220, 207.65, 196, 174.61, 164.81, 146.83, 130.81, 123.47],
    basses: [55, 55, 49, 49, 41.2, 41.2, 38.89, 36.71],
    arps: [0, 220, 0, 196, 0, 174.61, 0, 164.81],
    leadTimbre: 'sine',
    bassTimbre: 'triangle',
    arpTimbre: 'sine',
    leadGain: 0.028,
    bassGain: 0.042,
    arpGain: 0.012,
    leadLength: 1.2,
    bassLength: 1.4,
    interval: 520,
    maxBeats: 24,
    fadeBeats: 6,
    accentBeats: [7],
    accentMultiplier: 0.85,
  },
  victory: {
    // Ledger settled — brief ascending fanfare, then silence.
    leads: [392, 440, 523.25, 659.25, 783.99, 880, 783.99, 659.25],
    basses: [98, 98, 130.81, 130.81, 164.81, 164.81, 196, 196],
    arps: [523.25, 659.25, 783.99, 1046.5, 783.99, 659.25, 523.25, 392],
    leadTimbre: 'square',
    bassTimbre: 'triangle',
    arpTimbre: 'triangle',
    leadGain: 0.038,
    bassGain: 0.05,
    arpGain: 0.022,
    leadLength: 0.7,
    bassLength: 0.85,
    interval: 380,
    maxBeats: 20,
    fadeBeats: 6,
    accentBeats: [3, 7],
    accentMultiplier: 1.35,
  },
};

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
  rustbrand: [
    { baseFreq: 210, timbre: 'sawtooth', noise: 0.06, glideFrom: 280, glideTime: 0.04 },
    { baseFreq: 195, timbre: 'square', noise: 0.05, duration: 0.09 },
  ],
  cobalt: [
    { baseFreq: 640, timbre: 'sine', harmonic: 2, harmonicDelay: 0.006 },
    { baseFreq: 700, timbre: 'triangle', glideFrom: 840, glideTime: 0.025 },
  ],
  emberbrand: [
    { baseFreq: 200, timbre: 'sawtooth', noise: 0.09, glideFrom: 260, glideTime: 0.05 },
    { baseFreq: 175, timbre: 'square', noise: 0.07 },
  ],
  frostbite: [
    { baseFreq: 880, timbre: 'sine', glideFrom: 660, glideTime: 0.08 },
    { baseFreq: 740, timbre: 'triangle', harmonic: 1.5, harmonicDelay: 0.01 },
  ],
  bonehook: [
    { baseFreq: 300, timbre: 'triangle', glideFrom: 450, glideTime: 0.05 },
    { baseFreq: 270, timbre: 'sawtooth', noise: 0.04 },
  ],
  venomlash: [
    { baseFreq: 520, timbre: 'square', harmonic: 1.25, harmonicDelay: 0.008 },
    { baseFreq: 480, timbre: 'triangle', noise: 0.03 },
  ],
  sanctum: [
    { baseFreq: 494, timbre: 'sine', harmonic: 2, harmonicDelay: 0.01 },
    { baseFreq: 440, timbre: 'triangle', glideFrom: 587, glideTime: 0.05 },
  ],
  obsidian: [
    { baseFreq: 140, timbre: 'square', noise: 0.08, duration: 0.1 },
    { baseFreq: 165, timbre: 'sawtooth', noise: 0.06 },
  ],
  chainwhip: [
    { baseFreq: 360, timbre: 'sawtooth', glideFrom: 520, glideTime: 0.04, noise: 0.05 },
    { baseFreq: 330, timbre: 'square', duration: 0.07 },
  ],
  reedbow: [
    { baseFreq: 587, timbre: 'triangle', harmonic: 1.33, harmonicDelay: 0.01 },
    { baseFreq: 523, timbre: 'sine', glideFrom: 698, glideTime: 0.04 },
  ],
  quarry: [
    { baseFreq: 165, timbre: 'square', noise: 0.07 },
    { baseFreq: 148, timbre: 'triangle', noise: 0.05, glideFrom: 220, glideTime: 0.05 },
  ],
  vermin: [
    { baseFreq: 720, timbre: 'square', harmonic: 1.5, harmonicDelay: 0.004 },
    { baseFreq: 680, timbre: 'triangle', duration: 0.06 },
  ],
  oathkeeper: [
    { baseFreq: 466, timbre: 'triangle', harmonic: 2, harmonicDelay: 0.01 },
    { baseFreq: 523, timbre: 'sine', glideFrom: 659, glideTime: 0.05 },
  ],
  eclipse: [
    { baseFreq: 220, timbre: 'sine', glideFrom: 330, glideTime: 0.1 },
    { baseFreq: 196, timbre: 'triangle', harmonic: 0.75, harmonicDelay: 0.03 },
  ],
  bastion: [
    { baseFreq: 155, timbre: 'square', noise: 0.06, duration: 0.11 },
    { baseFreq: 132, timbre: 'triangle', glideFrom: 190, glideTime: 0.04 },
  ],
};

const BALL_HITS: Record<string, HitVariant[]> = {
  classic: [{ baseFreq: 1046, timbre: 'sine', volume: 0.04, duration: 0.05 }],
  comet: [{ baseFreq: 880, timbre: 'triangle', glideFrom: 660, glideTime: 0.06, volume: 0.045 }],
  plasma: [{ baseFreq: 740, timbre: 'sine', harmonic: 1.5, harmonicDelay: 0.008, volume: 0.04 }],
  ice: [{ baseFreq: 1200, timbre: 'sine', volume: 0.035, duration: 0.06 }],
  void: [{ baseFreq: 180, timbre: 'sawtooth', noise: 0.05, volume: 0.05 }],
  rune: [{ baseFreq: 620, timbre: 'square', harmonic: 2, harmonicDelay: 0.006, volume: 0.04 }],
  moon: [{ baseFreq: 494, timbre: 'sine', harmonic: 2, harmonicDelay: 0.01, volume: 0.04 }],
  thorn: [{ baseFreq: 420, timbre: 'triangle', noise: 0.03, volume: 0.04 }],
  mimic: [{ baseFreq: 330, timbre: 'square', noise: 0.06, volume: 0.045 }],
  ash: [{ baseFreq: 392, timbre: 'triangle', volume: 0.035 }],
  bloodpearl: [{ baseFreq: 220, timbre: 'sawtooth', noise: 0.04, volume: 0.04 }],
  cobaltorb: [{ baseFreq: 880, timbre: 'sine', volume: 0.038 }],
  copper: [{ baseFreq: 523, timbre: 'triangle', volume: 0.04 }],
  embercore: [{ baseFreq: 280, timbre: 'sawtooth', noise: 0.05, volume: 0.045 }],
  fossil: [{ baseFreq: 350, timbre: 'triangle', volume: 0.035 }],
  gale: [{ baseFreq: 988, timbre: 'sine', glideFrom: 740, glideTime: 0.07, volume: 0.038 }],
  hatchling: [{ baseFreq: 659, timbre: 'square', harmonic: 1.33, volume: 0.04 }],
  inkdrop: [{ baseFreq: 554, timbre: 'sine', harmonic: 2, volume: 0.038 }],
  jade: [{ baseFreq: 480, timbre: 'triangle', volume: 0.04 }],
  kiln: [{ baseFreq: 310, timbre: 'sawtooth', noise: 0.04, volume: 0.042 }],
  lava: [{ baseFreq: 196, timbre: 'square', noise: 0.06, volume: 0.05 }],
  oracle: [{ baseFreq: 698, timbre: 'sine', harmonic: 1.5, volume: 0.04 }],
  prism: [{ baseFreq: 784, timbre: 'triangle', harmonic: 2, harmonicDelay: 0.006, volume: 0.038 }],
  quartz: [{ baseFreq: 1174, timbre: 'sine', volume: 0.032 }],
  rustorb: [{ baseFreq: 260, timbre: 'triangle', noise: 0.03, volume: 0.04 }],
  'daily.exclusive.lien': [{ baseFreq: 230, timbre: 'sawtooth', noise: 0.05, volume: 0.045 }],
  'daily.exclusive.garnish': [{ baseFreq: 880, timbre: 'sine', volume: 0.035 }],
  'daily.exclusive.warrant': [{ baseFreq: 740, timbre: 'triangle', glideFrom: 980, glideTime: 0.05 }],
  'daily.exclusive.interest': [{ baseFreq: 392, timbre: 'square', harmonic: 1.5, volume: 0.04 }],
  'daily.exclusive.breach': [{ baseFreq: 520, timbre: 'square', harmonic: 2, volume: 0.04 }],
  'daily.exclusive.forfeit': [{ baseFreq: 280, timbre: 'sawtooth', noise: 0.06 }],
  'daily.exclusive.collateral': [{ baseFreq: 440, timbre: 'triangle', volume: 0.04 }],
  'daily.exclusive.contempt': [{ baseFreq: 196, timbre: 'square', noise: 0.07, volume: 0.05 }],
  'daily.exclusive.repossession': [{ baseFreq: 988, timbre: 'sine', volume: 0.038 }],
  'daily.exclusive.usury': [{ baseFreq: 330, timbre: 'sawtooth', harmonic: 2, volume: 0.045 }],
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
  ledgerbat: [
    { baseFreq: 494, timbre: 'triangle', harmonic: 1.5, duration: 0.07 },
    { baseFreq: 440, timbre: 'sine', glideFrom: 587, glideTime: 0.05 },
  ],
  gavelkin: [
    { baseFreq: 165, timbre: 'square', noise: 0.05, duration: 0.08 },
    { baseFreq: 196, timbre: 'triangle', harmonic: 2, harmonicDelay: 0.015 },
  ],
  ashling: [{ baseFreq: 300, timbre: 'sawtooth', noise: 0.05, duration: 0.07 }],
  bogmaw: [{ baseFreq: 210, timbre: 'triangle', duration: 0.08 }],
  coaleye: [{ baseFreq: 175, timbre: 'square', noise: 0.05, duration: 0.08 }],
  dewdrop: [{ baseFreq: 740, timbre: 'sine', glideFrom: 880, glideTime: 0.05 }],
  emberling: [{ baseFreq: 290, timbre: 'sawtooth', noise: 0.06 }],
  fennec: [{ baseFreq: 392, timbre: 'triangle', duration: 0.08 }],
  glint: [{ baseFreq: 880, timbre: 'square', harmonic: 1.33, duration: 0.05 }],
  hexrat: [{ baseFreq: 380, timbre: 'square', noise: 0.04 }],
  irisk: [{ baseFreq: 820, timbre: 'square', noise: 0.04, duration: 0.05 }],
  jinx: [{ baseFreq: 660, timbre: 'sine', harmonic: 2, harmonicDelay: 0.008 }],
  kobold: [{ baseFreq: 440, timbre: 'square', harmonic: 1.5, duration: 0.07 }],
  latchling: [{ baseFreq: 180, timbre: 'square', noise: 0.05 }],
  murk: [{ baseFreq: 220, timbre: 'sine', glideFrom: 330, glideTime: 0.1 }],
  niblet: [{ baseFreq: 523, timbre: 'triangle', duration: 0.07 }],
  owlet: [{ baseFreq: 350, timbre: 'triangle', harmonic: 1.25 }],
  puck: [{ baseFreq: 620, timbre: 'square', harmonic: 2, duration: 0.05 }],
  quill: [{ baseFreq: 494, timbre: 'sine', harmonic: 1.5, duration: 0.08 }],
  ravel: [{ baseFreq: 280, timbre: 'triangle', glideFrom: 420, glideTime: 0.08 }],
  spindle: [{ baseFreq: 196, timbre: 'triangle', harmonic: 2, harmonicDelay: 0.02 }],
  scrollimp: [{ baseFreq: 587, timbre: 'square', harmonic: 1.33, duration: 0.07 }],
  taxwisp: [{ baseFreq: 110, timbre: 'sine', glideFrom: 220, glideTime: 0.15 }],
  lienling: [{ baseFreq: 200, timbre: 'square', noise: 0.04 }],
  clerkowl: [{ baseFreq: 330, timbre: 'triangle', duration: 0.08 }],
  garnetbat: [{ baseFreq: 520, timbre: 'sawtooth', noise: 0.05 }],
  warrantling: [{ baseFreq: 170, timbre: 'square', noise: 0.05 }],
  breachimp: [{ baseFreq: 310, timbre: 'sawtooth', glideFrom: 480, glideTime: 0.06 }],
  chambergeist: [{ baseFreq: 98, timbre: 'sine', glideFrom: 180, glideTime: 0.18 }],
};

const FAMILIAR_ABILITIES: Record<string, HitVariant[]> = {
  timePool: [
    { baseFreq: 110, timbre: 'sine', glideFrom: 220, glideTime: 0.22, volume: 0.07, duration: 0.24 },
    { baseFreq: 98, timbre: 'triangle', glideFrom: 180, glideTime: 0.2, harmonic: 2, harmonicDelay: 0.05, duration: 0.22 },
  ],
  helperBall: [
    { baseFreq: 440, timbre: 'square', harmonic: 1.5, harmonicDelay: 0.006, duration: 0.08 },
    { baseFreq: 523, timbre: 'triangle', harmonic: 2, harmonicDelay: 0.01, duration: 0.09 },
  ],
  ballAcceleration: [
    { baseFreq: 260, timbre: 'sawtooth', glideFrom: 520, glideTime: 0.08, noise: 0.06 },
    { baseFreq: 310, timbre: 'square', glideFrom: 620, glideTime: 0.07, noise: 0.05 },
  ],
  shieldWard: [
    { baseFreq: 165, timbre: 'square', noise: 0.05, duration: 0.12 },
    { baseFreq: 196, timbre: 'triangle', harmonic: 2, harmonicDelay: 0.02, duration: 0.11 },
  ],
  lunarSlow: [
    { baseFreq: 130, timbre: 'sine', glideFrom: 260, glideTime: 0.28, harmonic: 2, harmonicDelay: 0.04, duration: 0.26 },
    { baseFreq: 116, timbre: 'triangle', glideFrom: 200, glideTime: 0.24, volume: 0.07, duration: 0.24 },
  ],
  voltSurge: [
    { baseFreq: 680, timbre: 'square', noise: 0.08, harmonic: 2, harmonicDelay: 0.003, duration: 0.06 },
    { baseFreq: 820, timbre: 'sawtooth', glideFrom: 1040, glideTime: 0.05, noise: 0.07 },
  ],
  coinAudit: [
    { baseFreq: 880, timbre: 'square', harmonic: 1.5, harmonicDelay: 0.008, duration: 0.07 },
    { baseFreq: 988, timbre: 'triangle', harmonic: 2, harmonicDelay: 0.012, duration: 0.08 },
  ],
  gavelJam: [
    { baseFreq: 140, timbre: 'square', noise: 0.06, duration: 0.1 },
    { baseFreq: 120, timbre: 'triangle', glideFrom: 90, glideTime: 0.08, duration: 0.09 },
  ],
  emberRush: [
    { baseFreq: 300, timbre: 'sawtooth', glideFrom: 480, glideTime: 0.07, noise: 0.05 },
    { baseFreq: 350, timbre: 'square', harmonic: 1.33, harmonicDelay: 0.01, noise: 0.04 },
  ],
  bogSnare: [
    { baseFreq: 95, timbre: 'sine', glideFrom: 190, glideTime: 0.26, duration: 0.28 },
    { baseFreq: 88, timbre: 'triangle', glideFrom: 160, glideTime: 0.22, harmonic: 2, harmonicDelay: 0.06 },
  ],
  coalWard: [
    { baseFreq: 155, timbre: 'square', noise: 0.06, duration: 0.11 },
    { baseFreq: 220, timbre: 'triangle', glideFrom: 280, glideTime: 0.06, harmonic: 2, harmonicDelay: 0.02 },
  ],
  dewSplit: [
    { baseFreq: 587, timbre: 'sine', harmonic: 2, harmonicDelay: 0.01, duration: 0.09 },
    { baseFreq: 659, timbre: 'triangle', harmonic: 1.5, harmonicDelay: 0.008, duration: 0.08 },
  ],
  heatSpike: [
    { baseFreq: 420, timbre: 'sawtooth', glideFrom: 660, glideTime: 0.06, noise: 0.05 },
    { baseFreq: 480, timbre: 'square', harmonic: 2, harmonicDelay: 0.005, noise: 0.04 },
  ],
  sandVeil: [
    { baseFreq: 330, timbre: 'sine', glideFrom: 440, glideTime: 0.12, duration: 0.14 },
    { baseFreq: 294, timbre: 'triangle', harmonic: 1.5, harmonicDelay: 0.02, duration: 0.12 },
  ],
  coinMagnet: [
    { baseFreq: 1046, timbre: 'square', harmonic: 1.33, harmonicDelay: 0.006, duration: 0.06 },
    { baseFreq: 1175, timbre: 'triangle', harmonic: 2, harmonicDelay: 0.01, duration: 0.07 },
  ],
  hexShrink: [
    { baseFreq: 360, timbre: 'square', noise: 0.05, glideFrom: 280, glideTime: 0.08 },
    { baseFreq: 320, timbre: 'sawtooth', harmonic: 1.25, harmonicDelay: 0.01, noise: 0.04 },
  ],
  stormLens: [
    { baseFreq: 150, timbre: 'sine', glideFrom: 300, glideTime: 0.2, harmonic: 2, harmonicDelay: 0.04 },
    { baseFreq: 132, timbre: 'triangle', glideFrom: 240, glideTime: 0.18, duration: 0.2 },
  ],
  jinxReverse: [
    { baseFreq: 520, timbre: 'square', glideFrom: 260, glideTime: 0.1, noise: 0.04 },
    { baseFreq: 440, timbre: 'sawtooth', glideFrom: 220, glideTime: 0.09, harmonic: 2, harmonicDelay: 0.01 },
  ],
  koboldCache: [
    { baseFreq: 392, timbre: 'square', harmonic: 1.5, harmonicDelay: 0.008, duration: 0.08 },
    { baseFreq: 440, timbre: 'triangle', harmonic: 2, harmonicDelay: 0.012, duration: 0.09 },
  ],
  latchGrow: [
    { baseFreq: 196, timbre: 'square', glideFrom: 294, glideTime: 0.1, duration: 0.11 },
    { baseFreq: 220, timbre: 'triangle', harmonic: 2, harmonicDelay: 0.015, duration: 0.1 },
  ],
  murkPhase: [
    { baseFreq: 105, timbre: 'sine', glideFrom: 210, glideTime: 0.3, volume: 0.07, duration: 0.28 },
    { baseFreq: 92, timbre: 'triangle', glideFrom: 170, glideTime: 0.26, harmonic: 2, harmonicDelay: 0.05 },
  ],
  nibbleBoost: [
    { baseFreq: 494, timbre: 'triangle', harmonic: 1.33, harmonicDelay: 0.008, duration: 0.07 },
    { baseFreq: 554, timbre: 'square', glideFrom: 659, glideTime: 0.05, duration: 0.06 },
  ],
  owlGlare: [
    { baseFreq: 280, timbre: 'square', noise: 0.04, duration: 0.1 },
    { baseFreq: 330, timbre: 'triangle', harmonic: 1.5, harmonicDelay: 0.02, duration: 0.09 },
  ],
  puckCurve: [
    { baseFreq: 620, timbre: 'sine', glideFrom: 740, glideTime: 0.08, harmonic: 2, harmonicDelay: 0.01 },
    { baseFreq: 698, timbre: 'triangle', glideFrom: 880, glideTime: 0.06, duration: 0.08 },
  ],
  quillEcho: [
    { baseFreq: 523, timbre: 'square', harmonic: 2, harmonicDelay: 0.006, duration: 0.08 },
    { baseFreq: 587, timbre: 'triangle', harmonic: 1.5, harmonicDelay: 0.01, duration: 0.09 },
    { baseFreq: 440, timbre: 'square', harmonic: 1.33, harmonicDelay: 0.004, duration: 0.07 },
  ],
  ravelUnravel: [
    { baseFreq: 240, timbre: 'triangle', glideFrom: 360, glideTime: 0.12, duration: 0.14 },
    { baseFreq: 200, timbre: 'sine', glideFrom: 300, glideTime: 0.1, harmonic: 2, harmonicDelay: 0.03 },
  ],
  spindleBind: [
    { baseFreq: 175, timbre: 'square', noise: 0.05, duration: 0.12 },
    { baseFreq: 210, timbre: 'triangle', glideFrom: 280, glideTime: 0.07, harmonic: 2, harmonicDelay: 0.02 },
  ],
  scrollDuplicate: [
    { baseFreq: 554, timbre: 'square', harmonic: 1.5, harmonicDelay: 0.008, duration: 0.08 },
    { baseFreq: 659, timbre: 'triangle', harmonic: 2, harmonicDelay: 0.01, duration: 0.09 },
  ],
  taxDrain: [
    { baseFreq: 220, timbre: 'sine', glideFrom: 110, glideTime: 0.16, duration: 0.18 },
    { baseFreq: 196, timbre: 'triangle', glideFrom: 98, glideTime: 0.14, harmonic: 2, harmonicDelay: 0.04 },
  ],
  lienLock: [
    { baseFreq: 185, timbre: 'square', noise: 0.04, harmonic: 2, harmonicDelay: 0.02, duration: 0.11 },
    { baseFreq: 220, timbre: 'triangle', glideFrom: 330, glideTime: 0.06, duration: 0.1 },
  ],
  clerkServe: [
    { baseFreq: 660, timbre: 'square', harmonic: 1.5, harmonicDelay: 0.006, duration: 0.07 },
    { baseFreq: 784, timbre: 'triangle', harmonic: 2, harmonicDelay: 0.01, duration: 0.08 },
  ],
  garnetRush: [
    { baseFreq: 290, timbre: 'sawtooth', glideFrom: 580, glideTime: 0.07, noise: 0.07 },
    { baseFreq: 340, timbre: 'square', glideFrom: 680, glideTime: 0.06, noise: 0.05 },
  ],
  warrantFreeze: [
    { baseFreq: 120, timbre: 'square', noise: 0.06, duration: 0.14 },
    { baseFreq: 98, timbre: 'triangle', glideFrom: 70, glideTime: 0.12, harmonic: 2, harmonicDelay: 0.03 },
  ],
  breachLoophole: [
    { baseFreq: 340, timbre: 'sawtooth', glideFrom: 510, glideTime: 0.06, noise: 0.06 },
    { baseFreq: 400, timbre: 'square', harmonic: 2, harmonicDelay: 0.005, noise: 0.05 },
  ],
  chamberHalt: [
    { baseFreq: 88, timbre: 'sine', glideFrom: 176, glideTime: 0.32, volume: 0.07, duration: 0.3 },
    { baseFreq: 78, timbre: 'triangle', glideFrom: 150, glideTime: 0.28, harmonic: 2, harmonicDelay: 0.06 },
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
  private runThemeLocked = false;
  private timer: number | undefined;
  private fadeTimer: number | undefined;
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

  setMode(mode: AudioMode, options?: SetModeOptions) {
    if (options?.continue && this.mode === mode && (this.timer !== undefined || mode === 'off')) return;
    if (this.mode === mode && this.timer !== undefined) return;
    this.mode = mode;
    this.step = 0;
    this.phrase = 0;
    if (mode === 'victory' || mode === 'defeat' || mode === 'menu') {
      this.unlockRunTheme();
    } else if (!this.runThemeLocked) {
      this.themeIndex = 0;
    }
    this.applyBrightness();
    this.restartMusic();
  }

  /** Pick one run theme for the current expedition; stays locked until unlockRunTheme(). */
  lockRunTheme(seed?: string | number) {
    if (!this.runThemeLocked) {
      if (typeof seed === 'string') {
        let hash = 0;
        for (let index = 0; index < seed.length; index += 1) {
          hash = ((hash << 5) - hash + seed.charCodeAt(index)) | 0;
        }
        this.themeIndex = Math.abs(hash) % RUN_THEMES.length;
      } else if (typeof seed === 'number') {
        this.themeIndex = Math.abs(Math.floor(seed)) % RUN_THEMES.length;
      } else {
        this.themeIndex = Math.floor(Math.random() * RUN_THEMES.length);
      }
      this.runThemeLocked = true;
    }
  }

  unlockRunTheme() {
    this.runThemeLocked = false;
    this.themeIndex = 0;
    this.phrase = 0;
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

  hit(weaponId: string, heatBand: number, ballSpeed = 5, ballId?: string) {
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
    if (ballId) this.ballAccent(ballId, t);
  }

  ballAccent(ballId: string, heatT = 0.5) {
    const variants = BALL_HITS[ballId] ?? BALL_HITS.classic!;
    this.playVariantSet(`ball:${ballId}`, variants, 0.02 + heatT * 0.03);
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

  familiarAbility(abilityId: FamiliarAbilityId) {
    const variants = FAMILIAR_ABILITIES[abilityId] ?? FAMILIAR_ABILITIES.timePool!;
    const pitch = FAMILIAR_ABILITY_FEEDBACK[abilityId].sfxPitch;
    const tuned = variants.map((variant, index) => (index === 0 ? { ...variant, baseFreq: pitch } : variant));
    this.playVariantSet(`ability:${abilityId}`, tuned, 0.08);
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
    const tier = this.mode === 'run' ? this.intensity / 5 : this.mode === 'victory' ? 0.45 : this.mode === 'defeat' ? 0.15 : 0.25;
    const cutoff = this.mode === 'run'
      ? 900 + tier * 9000
      : this.mode === 'defeat'
        ? 750 + tier * 400
        : this.mode === 'victory'
          ? 1200 + tier * 800
          : 1100 + tier * 600;
    this.filter.frequency.setTargetAtTime(cutoff, this.context.currentTime, 0.25);
  }

  private restartMusic() {
    this.stopMusic();
    if (!this.context || this.muted || this.mode === 'off') return;
    if (this.master) this.master.gain.value = 0.26;
    this.scheduleBeat();
  }

  private scheduleBeat() {
    if (!this.context || this.context.state !== 'running' || this.muted || this.mode === 'off') return;

    if (this.mode === 'menu' || this.mode === 'defeat' || this.mode === 'victory') {
      this.scheduleAmbientBeat();
      return;
    }
    this.scheduleRunBeat();
  }

  private scheduleAmbientBeat() {
    if (!this.context || this.context.state !== 'running' || this.muted) return;
    if (this.mode !== 'menu' && this.mode !== 'defeat' && this.mode !== 'victory') return;

    const theme = AMBIENT_THEMES[this.mode];
    const interval = theme.interval;
    const beat = interval / 1000;
    const i = this.step % 8;
    const lead = theme.leads[i] ?? 0;
    const bass = theme.basses[i] ?? 0;
    const arp = theme.arps[i] ?? 0;
    const fadeStart = theme.maxBeats - theme.fadeBeats;
    const fadeT = this.step >= fadeStart ? (this.step - fadeStart + 1) / theme.fadeBeats : 0;
    const volumeScale = Math.max(0.08, 1 - fadeT * 0.92);

    if (bass > 0) this.voice(bass, beat * theme.bassLength, theme.bassTimbre, theme.bassGain * volumeScale);
    if (lead > 0) this.voice(lead, beat * theme.leadLength, theme.leadTimbre, theme.leadGain * volumeScale);
    if (arp > 0 && this.step % 2 === 0) this.voice(arp, beat * 0.6, theme.arpTimbre, theme.arpGain * volumeScale);
    if (lead > 0 && theme.accentBeats?.includes(i)) {
      this.voice(lead * (theme.accentMultiplier ?? 1), beat * 0.4, theme.leadTimbre, theme.leadGain * 0.5 * volumeScale);
    }
    if (this.mode === 'defeat' && this.step % 4 === 3) {
      this.voice(lead > 0 ? lead * 0.5 : 110, beat * 1.5, 'sine', 0.015 * volumeScale);
    }
    if (this.mode === 'menu' && this.step % 4 === 2 && lead > 0) {
      this.voice(lead * 2, beat * 0.35, 'sine', 0.012 * volumeScale);
    }

    this.step += 1;
    if (this.step >= theme.maxBeats) {
      if (this.mode === 'menu') {
        this.step = 0;
        this.timer = window.setTimeout(() => this.scheduleBeat(), interval);
        return;
      }
      this.beginAmbientFade(theme.fadeBeats * interval);
      return;
    }
    this.timer = window.setTimeout(() => this.scheduleBeat(), interval);
  }

  private beginAmbientFade(durationMs: number) {
    if (this.timer !== undefined) window.clearTimeout(this.timer);
    this.timer = undefined;
    if (!this.context || !this.master || this.muted) return;
    this.master.gain.setTargetAtTime(0.0001, this.context.currentTime, durationMs / 1000 / 3);
    if (this.fadeTimer !== undefined) window.clearTimeout(this.fadeTimer);
    this.fadeTimer = window.setTimeout(() => {
      this.fadeTimer = undefined;
      this.stopMusic();
      if (!this.muted && this.master) this.master.gain.value = 0.26;
    }, durationMs);
  }

  private scheduleRunBeat() {
    if (!this.context || this.context.state !== 'running' || this.muted || this.mode !== 'run') return;
    const tier = this.intensity;
    const interval = [320, 280, 240, 205, 175, 150][Math.min(5, tier)] ?? 320;
    const beat = interval / 1000;
    const i = this.step % 8;

    if (this.step > 0 && this.step % RUN_PHRASE_ROTATION_BEATS === 0) {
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
    if (this.fadeTimer !== undefined) window.clearTimeout(this.fadeTimer);
    this.fadeTimer = undefined;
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
