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

// Run loop — three rotating phrases keep the rally groove from getting stale.
const RUN_LEADS = [
  [329.63, 392, 440, 493.88, 440, 392, 329.63, 293.66],
  [293.66, 329.63, 392, 440, 392, 349.23, 329.63, 293.66],
  [440, 493.88, 523.25, 493.88, 440, 392, 349.23, 329.63],
] as const;
const RUN_BASSES = [
  [82.41, 82.41, 98, 98, 110, 110, 73.42, 82.41],
  [73.42, 82.41, 98, 110, 98, 82.41, 73.42, 65.41],
  [98, 110, 98, 82.41, 73.42, 82.41, 98, 110],
] as const;
const RUN_ARPS = [
  [659.25, 783.99, 987.77, 783.99],
  [587.33, 739.99, 880, 739.99],
  [698.46, 880, 1046.5, 880],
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

class GameAudio {
  private context?: AudioContext;
  private master?: GainNode;
  private filter?: BiquadFilterNode;
  private mode: AudioMode = 'off';
  private intensity = 0;
  private step = 0;
  private phrase = 0;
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

  collect(hostile: boolean) {
    if (hostile) {
      this.voice(150, 0.13, 'sawtooth', 0.1, { glideFrom: 230, glideTime: 0.1 });
      this.noise(0.08, 0.08);
    } else {
      this.voice(698.46, 0.06, 'square', 0.06);
      this.voice(1046.5, 0.09, 'square', 0.05, { delay: 0.05 });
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

    if (this.step > 0 && this.step % 16 === 0) this.phrase = (this.phrase + 1) % RUN_LEADS.length;
    const leadPhrase = RUN_LEADS[this.phrase] ?? RUN_LEADS[0];
    const bassPhrase = RUN_BASSES[this.phrase % RUN_BASSES.length] ?? RUN_BASSES[0];
    const arpPhrase = RUN_ARPS[this.phrase % RUN_ARPS.length] ?? RUN_ARPS[0];
    const lead = leadPhrase[i] ?? 330;
    const bass = bassPhrase[i] ?? 82;

    this.voice(bass, beat * 0.9, 'triangle', 0.06);
    this.voice(lead, beat * 0.7, 'square', 0.036);
    if (this.step % 8 === 7) this.voice(lead * 1.25, beat * 0.35, 'square', 0.02);

    if (tier >= 1 && this.step % 2 === 1) this.noise(0.02, 0.03);
    if (tier >= 2) this.voice(lead * 2, beat * 0.34, 'square', 0.016);
    if (tier >= 3) this.voice(arpPhrase[this.step % arpPhrase.length] ?? 660, beat * 0.28, 'square', 0.03);
    if (tier >= 4 && this.step % 2 === 0) this.noise(0.05, 0.05);
    if (tier >= 5 && this.step % 4 === 0) this.voice(bass / 2, beat * 1.2, 'sawtooth', 0.05);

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
