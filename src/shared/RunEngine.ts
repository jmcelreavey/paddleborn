import {
  AI_PREDICT_PER_ROUND,
  AI_PREDICT_START_ROUND,
  COURT_HEIGHT,
  COURT_WIDTH,
  ENDURANCE_SHRINK_FLOOR,
  ENDURANCE_SHRINK_PER_ROUND,
  ENDURANCE_SHRINK_START_ROUND,
  HEAT_SCORE_WEIGHT,
  MAX_BALLS,
  ROUND_POINTS_BASE,
  ROUND_POINTS_MAX,
  ROUND_POINTS_STEP,
  STANDARD_RETIRE_MIN_ROUNDS,
} from './constants';
import { resolveBallSkin, resolveCourtSkin, resolveFamiliar, resolvePaddleSkin } from './dailyExclusives';
import { BALL_SKINS, COURT_SKINS, FAMILIARS, PADDLE_SKINS, type BallSkin, type CourtSkin, type FamiliarDef, type PaddleSkin } from './items';
import { PERKS } from './perks';
import { SeededRng } from './rng';
import type { CreatureType, DailyActCard, DailyExpedition, FamiliarId, PowerUpType, ReplayedRunResult, RunMode } from './types';

export interface RunConfig {
  seed: string;
  mode?: RunMode;
  baseHp: number;
  equippedPaddle: string;
  equippedBall: string;
  equippedCourt: string;
  equippedFamiliar: FamiliarId;
  upgrades: Record<string, number>;
  expedition?: DailyExpedition | null;
}

type Combatant = 'player' | 'ai';

type Ball = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  heatSpeedBand?: number;
  owner?: Combatant;
};

type Paddle = {
  x: number;
  y: number;
  w: number;
  h: number;
};

type PowerUp = {
  x: number;
  y: number;
  type: PowerUpType;
  life: number;
};

type Creature = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  type: CreatureType;
  life: number;
};

export type CritterEffectTone = 'buff' | 'debuff' | 'neutral';

export type CritterCollection = {
  actor: object;
  kind: 'powerup' | 'creature';
  type: PowerUpType | CreatureType;
  hostile: boolean;
  owner: Combatant;
  label: string;
  tone: CritterEffectTone;
};

const POWERUP_TYPES: PowerUpType[] = ['grow', 'multiball', 'slowmo', 'shield', 'heart'];
const CREATURE_TYPES: CreatureType[] = ['ghost', 'demon', 'fairy', 'blob'];

export interface RunSnapshot {
  hp: number;
  maxHp: number;
  round: number;
  points: number;
  pointsNeeded: number;
  rivalPoints: number;
  coins: number;
  rallyHeat: number;
  rallyHeatBand: number;
  rallyHeatMultiplier: number;
  heatBonusCoins: number;
  heatBonusScore: number;
  hasShield: boolean;
  slowMeter: number;
  petCooldown: number;
  winStreak: number;
  roundDamageTaken: boolean;
  actDamageTaken: boolean;
  powerupsCollected: number;
  actElapsedMs: number;
  multiballUses: number;
  creatureHits: number;
  shieldBreaks: number;
  familiarAbilityUses: number;
  contractCompleted: boolean;
  contractsCompleted: number;
  failedGlassCannon: boolean;
  slowmoActive: boolean;
  timePoolActive: boolean;
  gameOver: boolean;
  completed: boolean;
  roundWon: boolean;
  waitingDraft: boolean;
  actIndex: number;
  actsCleared: number;
  roundsWonInAct: number;
  totalRoundsWon: number;
}

export class RunEngine {
  readonly width = COURT_WIDTH;
  readonly height = COURT_HEIGHT;
  private readonly rng: SeededRng;
  private readonly cfg: RunConfig;
  private readonly perkStacks: Record<string, number> = {};
  private readonly mode: RunMode;
  private player: Paddle;
  private ai: Paddle;
  private balls: Ball[] = [];
  private powerUps: PowerUp[] = [];
  private creatures: Creature[] = [];
  private hp: number;
  private maxHp: number;
  private points = 0;
  private pointsNeeded = 3;
  private rivalPoints = 0;
  private coins = 0;
  private rallyHeat = 0;
  private heatBonusCoins = 0;
  private heatBonusScore = 0;
  private hasShield = false;
  private aiShield = false;
  private slowMeter = 1;
  private petCooldown = 0;
  private timePoolTimer = 0;
  private slowmoTimer = 0;
  private growTimer = 0;
  private aiEffectTimer = 0;
  private aiEffect: 'none' | 'shrink' | 'grow' = 'none';
  private aiPetCooldown = 7;
  private aiFocusTimer = 0;
  private aiSkillPulseTimer = 0;
  private aiSkillIndex = 0;
  private aiStunTimer = 0;
  private winStreak = 0;
  private bestWinStreakInRun = 0;
  private noDamageRoundsWon = 0;
  private roundDamageTaken = false;
  private actDamageTaken = false;
  private powerupsCollected = 0;
  private actElapsedMs = 0;
  private multiballUses = 0;
  private creatureHits = 0;
  private shieldBreaks = 0;
  private familiarAbilityUses = 0;
  private contractsCompleted = 0;
  private readonly completedContractActIndexes: number[] = [];
  private contractCompleted = false;
  private failedGlassCannon = false;
  private gameOver = false;
  private completed = false;
  private roundWon = false;
  private waitingDraft = false;
  private waitingForBall = true;
  private ballResetTimer = 1000;
  private powerUpTimer = 0;
  private creatureTimer = 0;
  private targetPlayerY = COURT_HEIGHT / 2;
  private paddleHeight = 80;
  private ballSpeed = 5;
  private aiSpeed = 3.5;
  private aiError = 90;
  private aiPredict = 0;
  private actIndex = 0;
  private actsCleared = 0;
  private roundsWonInAct = 0;
  private totalRoundsWon = 0;
  private pendingNextAct = false;
  private secondWindGranted = false;
  private wardenTimer = 3;
  private hexTimer = 4;
  private hexPulseTimer = 0;
  private splitterTimer = 6;
  private stormTimer = 4;
  private warpTimer = 0;
  private gravityPulse = 0;
  private critterCollections: CritterCollection[] = [];

  constructor(cfg: RunConfig) {
    this.cfg = { ...cfg, upgrades: { ...cfg.upgrades } };
    this.mode = cfg.mode ?? (cfg.expedition ? 'daily' : 'standard');
    this.rng = new SeededRng(cfg.seed);
    this.player = { x: 24, y: COURT_HEIGHT / 2 - 40, w: 14, h: 80 };
    this.ai = { x: COURT_WIDTH - 38, y: COURT_HEIGHT / 2 - 40, w: 14, h: 80 };
    this.hp = cfg.baseHp + (cfg.upgrades.startHp ?? 0);
    this.maxHp = this.hp;
    this.refreshDerivedStats(false);
    this.prepareCurrentAct();
  }

  get court(): CourtSkin {
    return COURT_SKINS[this.cfg.equippedCourt] ?? resolveCourtSkin(this.cfg.equippedCourt) ?? COURT_SKINS.midnight!;
  }

  get paddleSkin(): PaddleSkin {
    return PADDLE_SKINS[this.cfg.equippedPaddle] ?? resolvePaddleSkin(this.cfg.equippedPaddle) ?? PADDLE_SKINS.classic!;
  }

  get ballSkin(): BallSkin {
    return BALL_SKINS[this.cfg.equippedBall] ?? resolveBallSkin(this.cfg.equippedBall) ?? BALL_SKINS.classic!;
  }

  get familiar(): FamiliarDef {
    return (
      FAMILIARS[this.cfg.equippedFamiliar] ??
      resolveFamiliar(this.cfg.equippedFamiliar) ??
      FAMILIARS.mossbit
    )!;
  }

  get currentAct(): DailyActCard | undefined {
    return this.cfg.expedition?.acts[this.actIndex];
  }

  get currentPerkStacks(): Record<string, number> {
    return { ...this.perkStacks };
  }

  isTerminal() {
    return this.gameOver || this.completed;
  }

  /** Force a terminal state when the client hits MAX_RUN_TICKS. */
  forceTimeout() {
    if (this.isTerminal()) return;
    this.gameOver = true;
    this.waitingDraft = false;
  }

  /**
   * Standard-mode cash-out from draft. Marks the run completed so submit/rewards settle cleanly.
   * Daily expeditions must clear all acts — retirement is refused there.
   */
  retireRun() {
    if (this.isTerminal() || this.mode !== 'standard') return false;
    if (!this.waitingDraft || this.totalRoundsWon < STANDARD_RETIRE_MIN_ROUNDS) return false;
    this.completed = true;
    this.waitingDraft = false;
    this.roundWon = false;
    return true;
  }

  private isGlassCannonAct() {
    return this.currentAct?.contract === 'glassCannon';
  }

  private canSpawnBall() {
    return this.balls.length < MAX_BALLS;
  }

  private tryPushBall(ball: Ball) {
    if (!this.canSpawnBall()) return false;
    this.balls.push(ball);
    return true;
  }

  snapshot(): RunSnapshot {
    return {
      hp: this.hp,
      maxHp: this.maxHp,
      round: this.totalRoundsWon + 1,
      points: this.points,
      pointsNeeded: this.pointsNeeded,
      rivalPoints: this.rivalPoints,
      coins: this.coins,
      rallyHeat: this.rallyHeat,
      rallyHeatBand: this.rallyHeatBand(),
      rallyHeatMultiplier: this.rallyHeatMultiplier(),
      heatBonusCoins: this.heatBonusCoins,
      heatBonusScore: this.heatBonusScore,
      hasShield: this.hasShield,
      slowMeter: this.slowMeter,
      petCooldown: this.petCooldown,
      winStreak: this.winStreak,
      roundDamageTaken: this.roundDamageTaken,
      actDamageTaken: this.actDamageTaken,
      powerupsCollected: this.powerupsCollected,
      actElapsedMs: this.actElapsedMs,
      multiballUses: this.multiballUses,
      creatureHits: this.creatureHits,
      shieldBreaks: this.shieldBreaks,
      familiarAbilityUses: this.familiarAbilityUses,
      contractCompleted: this.contractCompleted,
      contractsCompleted: this.contractsCompleted,
      failedGlassCannon: this.failedGlassCannon,
      slowmoActive: this.slowmoTimer > 0,
      timePoolActive: this.timePoolTimer > 0,
      gameOver: this.gameOver,
      completed: this.completed,
      roundWon: this.roundWon,
      waitingDraft: this.waitingDraft,
      actIndex: this.actIndex,
      actsCleared: this.actsCleared,
      roundsWonInAct: this.roundsWonInAct,
      totalRoundsWon: this.totalRoundsWon,
    };
  }

  result(): ReplayedRunResult {
    const snapshot = this.snapshot();
    return {
      completed: snapshot.completed,
      gameOver: snapshot.gameOver,
      actsCleared: snapshot.actsCleared,
      reachedRound: snapshot.totalRoundsWon,
      bestWinStreakInRun: this.bestWinStreakInRun,
      score: snapshot.actsCleared * 1_000 + snapshot.totalRoundsWon * 100 + snapshot.coins + snapshot.heatBonusScore * HEAT_SCORE_WEIGHT + (snapshot.completed ? 250 : 0),
      coinsEarned: snapshot.coins,
      heatBonusCoins: snapshot.heatBonusCoins,
      heatBonusScore: snapshot.heatBonusScore,
      contractCompleted: snapshot.contractCompleted,
      contractsCompleted: snapshot.contractsCompleted,
      completedContractActIndexes: [...this.completedContractActIndexes],
      failedGlassCannon: snapshot.failedGlassCannon,
      counters: {
        multiballUses: snapshot.multiballUses,
        creatureHits: snapshot.creatureHits,
        shieldBreaks: snapshot.shieldBreaks,
        noDamageRounds: this.noDamageRoundsWon,
        familiarAbilityUses: snapshot.familiarAbilityUses,
      },
    };
  }

  getRenderable() {
    return {
      player: this.player,
      ai: this.ai,
      balls: this.balls,
      powerUps: this.powerUps,
      creatures: this.creatures,
      court: this.court,
      paddleSkin: this.paddleSkin,
      ballSkin: this.ballSkin,
      dailyAct: this.currentAct,
      aiShield: this.aiShield,
      aiFocusActive: this.aiFocusTimer > 0,
      aiSkillPulse: this.aiSkillPulseTimer > 0,
      wardenWarning: this.currentAct?.enemyArchetype === 'warden' && this.wardenTimer <= 1,
      hexPulse: this.hexPulseTimer > 0,
      hexWarning: this.currentAct?.enemyArchetype === 'hexer' && this.hexTimer <= 0.75,
      splitterWarning: this.currentAct?.enemyArchetype === 'splitter' && this.splitterTimer <= 1,
      stormCountdown: this.stormTimer,
      slowmoActive: this.slowmoTimer > 0,
      timePoolActive: this.timePoolTimer > 0,
      rallyHeat: this.rallyHeat,
      rallyHeatBand: this.rallyHeatBand(),
      rallyHeatMultiplier: this.rallyHeatMultiplier(),
    };
  }

  drainCritterCollections() {
    return this.critterCollections.splice(0);
  }

  setPaddleTarget(y: number) {
    this.targetPlayerY = Math.max(0, Math.min(COURT_HEIGHT, y));
  }

  movePaddleBy(distance: number) {
    this.setPaddleTarget(this.targetPlayerY + distance);
  }

  activateFamiliar() {
    if (this.petCooldown > 0 || this.isTerminal() || this.waitingDraft) return false;
    this.petCooldown = 4 * (1 - (this.cfg.upgrades.petCooldown ?? 0) * 0.1);
    this.familiarAbilityUses += 1;
    const y = this.player.y + this.player.h / 2;
    switch (this.familiar.abilityId) {
      case 'timePool':
        this.timePoolTimer = 2.2;
        break;
      case 'helperBall':
        this.spawnHelperBall(y);
        break;
      case 'ballAcceleration':
        this.boostBalls(1.45, 1.1, true);
        break;
      case 'shieldWard':
        this.grantShield();
        break;
      case 'lunarSlow':
        this.slowmoTimer = 3;
        break;
      case 'voltSurge':
        this.boostBalls(1.55, 1.25, true);
        for (const ball of this.balls) ball.vy += (this.rng.next() - 0.5) * 2.5;
        break;
      case 'coinAudit':
        this.coins += Math.round(25 * (1 + this.stack('greedy') * 0.3));
        break;
      case 'gavelJam':
        this.shrinkAi(4);
        break;
      case 'emberRush':
        this.boostBalls(1.3, 1.05, true);
        this.rallyHeat = Math.min(12, this.rallyHeat + 2);
        break;
      case 'bogSnare':
        this.timePoolTimer = 2.8;
        this.aiStunTimer = 1.6;
        this.aiFocusTimer = 0;
        break;
      case 'coalWard':
        this.grantShield();
        this.growTimer = 3;
        break;
      case 'dewSplit':
        if (this.balls[0] && this.canSpawnBall()) {
          const ball = this.balls[0];
          this.tryPushBall({ x: ball.x, y: ball.y, vx: -ball.vx, vy: ball.vy * 0.85, r: 6, owner: 'player' });
          this.multiballUses += 1;
          this.waitingForBall = false;
        } else if (this.balls.length === 0) {
          this.spawnHelperBall(y);
        }
        break;
      case 'heatSpike':
        this.rallyHeat = Math.min(12, this.rallyHeat + 3);
        break;
      case 'sandVeil':
        this.slowMeter = 1;
        break;
      case 'coinMagnet':
        this.coins += Math.round(18 * (1 + this.stack('greedy') * 0.3));
        this.powerUps.push({
          x: clampNumber(this.player.x + 70, 40, COURT_WIDTH - 40),
          y: clampNumber(y + (this.rng.next() - 0.5) * 40, 40, COURT_HEIGHT - 40),
          type: this.rng.pick(POWERUP_TYPES),
          life: 8,
        });
        break;
      case 'hexShrink':
        this.shrinkAi(4);
        this.hexPulseTimer = 1.2;
        this.aiFocusTimer = 0;
        this.ai.y += (this.rng.next() - 0.5) * 70;
        this.clamp(this.ai);
        break;
      case 'stormLens':
        this.slowmoTimer = 2.2;
        this.boostBalls(1.2, 1.08, false);
        break;
      case 'jinxReverse':
        for (const ball of this.balls) ball.vx *= -1;
        break;
      case 'koboldCache':
        this.powerUps.push({
          x: clampNumber(this.player.x + 90, 40, COURT_WIDTH - 40),
          y: clampNumber(y, 40, COURT_HEIGHT - 40),
          type: this.rng.pick(POWERUP_TYPES),
          life: 10,
        });
        break;
      case 'latchGrow':
        this.growTimer = 5;
        break;
      case 'murkPhase':
        this.grantShield();
        this.slowmoTimer = 2.4;
        break;
      case 'nibbleBoost':
        this.boostBalls(1.25, 1.05, false);
        this.coins += Math.round(10 * (1 + this.stack('greedy') * 0.3));
        break;
      case 'owlGlare':
        this.aiFocusTimer = 0;
        this.hexPulseTimer = 0.8;
        this.ai.y += (this.rng.next() - 0.5) * 40;
        this.clamp(this.ai);
        break;
      case 'puckCurve':
        for (const ball of this.balls) {
          if (ball.owner !== 'ai') ball.vy *= 1.4;
        }
        if (this.balls.length === 0) this.spawnHelperBall(y, 0.6);
        break;
      case 'quillEcho':
        this.spawnHelperBall(y);
        this.spawnHelperBall(y + (this.rng.next() - 0.5) * 24);
        break;
      case 'ravelUnravel':
        this.timePoolTimer = 1.8;
        this.shrinkAi(3);
        break;
      case 'spindleBind':
        this.grantShield();
        this.shrinkAi(3);
        break;
      case 'scrollDuplicate':
        for (const ball of [...this.balls]) {
          if (!this.canSpawnBall()) break;
          this.balls.push({
            x: ball.x,
            y: ball.y + (this.rng.next() - 0.5) * 16,
            vx: ball.vx,
            vy: -ball.vy * 0.85,
            r: Math.max(6, ball.r - 1),
            owner: ball.owner ?? 'player',
          });
        }
        if (this.balls.length > 0) this.waitingForBall = false;
        break;
      case 'taxDrain':
        // Rival hits are attribution (death copy + Taxwisp fodder), not a race to pointsNeeded.
        // Draining one undoes the ledger mark and refunds a scratch when possible.
        if (this.rivalPoints > 0) {
          this.rivalPoints -= 1;
          if (this.hp < this.maxHp && !this.isGlassCannonAct()) this.hp += 1;
          else this.coins += Math.round(10 * (1 + this.stack('greedy') * 0.3));
        } else {
          this.coins += Math.round(15 * (1 + this.stack('greedy') * 0.3));
        }
        break;
      case 'lienLock':
        this.grantShield();
        this.rallyHeat = Math.min(12, this.rallyHeat + 2);
        break;
      case 'clerkServe':
        if (this.waitingForBall) {
          this.resetBall();
          this.waitingForBall = false;
          this.ballResetTimer = 0;
        } else {
          this.spawnHelperBall(y);
        }
        break;
      case 'garnetRush':
        this.boostBalls(1.75, 1.12, true);
        this.growTimer = Math.max(this.growTimer, 2.5);
        break;
      case 'warrantFreeze':
        this.aiStunTimer = 3;
        this.aiFocusTimer = 0;
        break;
      case 'breachLoophole':
        this.aiShield = false;
        this.boostBalls(1.5, 1.05, true);
        break;
      case 'chamberHalt':
        this.aiStunTimer = 2.8;
        this.slowmoTimer = 2;
        this.aiFocusTimer = 0;
        break;
    }
    return true;
  }

  private spawnHelperBall(y: number, vySpread = 1) {
    if (!this.tryPushBall({
      x: this.player.x + 30,
      y,
      vx: this.ballSpeed * 1.25,
      vy: (this.rng.next() - 0.5) * this.ballSpeed * vySpread,
      r: 7,
      owner: 'player',
    })) return;
    this.waitingForBall = false;
  }

  private boostBalls(vxMult: number, vyMult: number, ensureBall: boolean) {
    for (const ball of this.balls) {
      ball.vx = Math.abs(ball.vx) * vxMult;
      ball.vy *= vyMult;
    }
    if (ensureBall && this.balls.length === 0) {
      const y = this.player.y + this.player.h / 2;
      this.tryPushBall({ x: this.player.x + 30, y, vx: this.ballSpeed * vxMult, vy: 0, r: 8, owner: 'player' });
      this.waitingForBall = false;
    }
  }

  /** Shields are banned on Glass Cannon — one scratch means one scratch. */
  private grantShield() {
    if (this.isGlassCannonAct()) return false;
    this.hasShield = true;
    return true;
  }

  private tryHeal(amount = 1): 'healed' | 'coins' | 'blocked' {
    if (this.isGlassCannonAct()) {
      // Glass Cannon caps at 1 HP; heals convert to coin so pickups aren't dead.
      this.coins += Math.round(15 * (1 + this.stack('greedy') * 0.3));
      return 'coins';
    }
    if (this.hp < this.maxHp) {
      this.hp = Math.min(this.maxHp, this.hp + amount);
      return 'healed';
    }
    this.coins += Math.round(15 * (1 + this.stack('greedy') * 0.3));
    return 'coins';
  }

  private shrinkAi(duration: number) {
    this.aiEffect = 'shrink';
    this.aiEffectTimer = duration;
    this.ai.h = 40;
    this.clamp(this.ai);
  }

  choosePerk(perkId: string) {
    if (!this.waitingDraft || !this.draftOptions().includes(perkId)) return false;
    this.perkStacks[perkId] = (this.perkStacks[perkId] ?? 0) + 1;
    this.refreshDerivedStats(true);
    this.advanceAfterDraft();
    return true;
  }

  update(dt: number, slowRequested: boolean) {
    if (this.isTerminal() || this.waitingDraft) return;
    const slowActive = this.updateSlowMeter(dt, slowRequested);
    this.actElapsedMs += dt * 1000;
    this.timePoolTimer = Math.max(0, this.timePoolTimer - dt);
    this.slowmoTimer = Math.max(0, this.slowmoTimer - dt);
    this.petCooldown = Math.max(0, this.petCooldown - dt);
    this.aiStunTimer = Math.max(0, this.aiStunTimer - dt);
    this.hexPulseTimer = Math.max(0, this.hexPulseTimer - dt);
    this.aiEffectTimer = Math.max(0, this.aiEffectTimer - dt);
    this.aiFocusTimer = Math.max(0, this.aiFocusTimer - dt);
    this.aiSkillPulseTimer = Math.max(0, this.aiSkillPulseTimer - dt);
    if (this.aiEffectTimer === 0 && this.aiEffect !== 'none') {
      this.aiEffect = 'none';
      this.ai.h = this.currentAct?.enemyArchetype === 'warden' ? 95 : 80;
    }
    this.tickAiPet(dt);
    if (this.growTimer > 0) this.growTimer = Math.max(0, this.growTimer - dt);
    this.player.h = this.growTimer > 0 ? this.paddleHeight * 1.6 : this.paddleHeight;
    this.clamp(this.player);

    this.movePlayer(dt);
    this.moveAI(dt);
    this.tickDailyArena(dt);

    if (this.waitingForBall) {
      this.ballResetTimer -= dt * 1000;
      if (this.ballResetTimer <= 0) {
        this.resetBall();
        this.waitingForBall = false;
      }
    } else {
      this.updateBalls(dt, slowActive || this.slowmoTimer > 0);
    }

    this.spawnPowerUps(dt);
    this.spawnCreatures(dt);
    this.updatePickups(dt);
  }

  draftOptions(): string[] {
    const eligible = PERKS.filter((perk) => (this.perkStacks[perk.id] ?? 0) < perk.maxStacks);
    return new SeededRng(`${this.cfg.seed}:draft:${this.actIndex}:${this.totalRoundsWon}`).shuffle(eligible).slice(0, 3).map((perk) => perk.id);
  }

  getAimPreview(): { angle: number; y: number } | null {
    const incoming = this.balls.find((ball) => ball.vx < 0 && ball.x <= COURT_WIDTH / 2);
    if (!incoming) return null;
    const paddleFace = this.player.x + this.player.w + incoming.r;
    const frames = (incoming.x - paddleFace) / -incoming.vx;
    if (frames <= 0 || frames > 140) return null;
    let y = incoming.y + incoming.vy * frames;
    while (y < 0 || y > COURT_HEIGHT) {
      if (y < 0) y = -y;
      if (y > COURT_HEIGHT) y = 2 * COURT_HEIGHT - y;
    }
    if (y + incoming.r < this.player.y || y - incoming.r > this.player.y + this.player.h) return null;
    const hitPosition = (y - (this.player.y + this.player.h / 2)) / (this.player.h / 2);
    const clamped = Math.max(-0.5, Math.min(0.5, hitPosition));
    return { angle: clamped * Math.PI * 0.35 * (1 + this.stack('curveball') * 0.1), y };
  }

  private refreshDerivedStats(healForNewTank: boolean) {
    const previousMaxHp = this.maxHp;
    // Endurance: paddle keeps full height early, then tightens toward a floor in deep runs.
    const enduranceScale = Math.max(
      ENDURANCE_SHRINK_FLOOR,
      1 - Math.max(0, this.totalRoundsWon - ENDURANCE_SHRINK_START_ROUND) * ENDURANCE_SHRINK_PER_ROUND,
    );
    this.paddleHeight = 80
      * (1 + (this.cfg.upgrades.paddleReach ?? 0) * 0.05)
      * (1 + this.stack('bigRacket') * 0.2)
      * enduranceScale;
    // Round target rises with depth but holds at the base for the opening rounds.
    this.pointsNeeded = Math.min(ROUND_POINTS_MAX, ROUND_POINTS_BASE + Math.floor(this.totalRoundsWon / ROUND_POINTS_STEP));
    this.maxHp = this.cfg.baseHp + (this.cfg.upgrades.startHp ?? 0) + this.stack('tanky');
    if (healForNewTank && this.maxHp > previousMaxHp) this.hp += this.maxHp - previousMaxHp;
    this.hp = Math.min(this.hp, this.maxHp);
    if (this.isGlassCannonAct()) {
      this.maxHp = 1;
      this.hp = Math.min(this.hp, 1);
      this.hasShield = false;
    }
    this.ballSpeed = (5 + this.totalRoundsWon * 0.4) * (1 - this.stack('slowBall') * 0.08);
    this.aiSpeed = 3.5 + this.totalRoundsWon * 0.35;
    this.aiError = Math.max(15, 90 - this.totalRoundsWon * 6);
    // Second lever: once aim error floors, the AI starts predicting the ball's crossing point.
    this.aiPredict = Math.min(1, Math.max(0, this.totalRoundsWon - AI_PREDICT_START_ROUND) * AI_PREDICT_PER_ROUND);
    if (this.stack('secondWind') > 0 && !this.secondWindGranted) {
      this.grantShield();
      this.secondWindGranted = true;
    }
    this.ai.h = this.currentAct?.enemyArchetype === 'warden' ? 95 : 80;
  }

  private stack(id: string) {
    return this.perkStacks[id] ?? 0;
  }

  private rallyHeatBand() {
    return Math.floor(this.rallyHeat / 3);
  }

  private rallyHeatMultiplier() {
    return 1 + this.rallyHeatBand() * 0.25;
  }

  private updateSlowMeter(dt: number, requested: boolean) {
    if (requested && this.slowMeter > 0) {
      this.slowMeter = Math.max(0, this.slowMeter - dt * 0.65);
      return true;
    }
    this.slowMeter = Math.min(1, this.slowMeter + dt * 0.25);
    return false;
  }

  private movePlayer(dt: number) {
    const center = this.player.y + this.player.h / 2;
    this.player.y += (this.targetPlayerY - center) * Math.min(1, dt * 18);
    this.clamp(this.player);
  }

  private moveAI(dt: number) {
    if (this.aiStunTimer > 0) return;
    const threats = this.balls.filter((ball) => ball.vx > 0);
    let targetY = COURT_HEIGHT / 2;
    // Enemy pet "focus" skill: for its duration the AI reads the ball better and jitters less.
    const focused = this.aiFocusTimer > 0;
    if (threats.length > 0) {
      const ball = threats.reduce((best, candidate) => candidate.x > best.x ? candidate : best);
      // Blend between the ball's current height and its predicted crossing point at the AI paddle.
      const predictedY = ball.y + ball.vy * ((this.ai.x - ball.x) / Math.max(0.001, ball.vx));
      const predict = focused ? Math.max(this.aiPredict, 0.85) : this.aiPredict;
      const error = focused ? this.aiError * 0.4 : this.aiError;
      const aimY = ball.y + (predictedY - ball.y) * predict;
      targetY = aimY + (this.rng.next() - 0.5) * error;
    }
    const speed = focused ? this.aiSpeed * 1.25 : this.aiSpeed;
    const center = this.ai.y + this.ai.h / 2;
    this.ai.y += Math.sign(targetY - center) * Math.min(Math.abs(targetY - center), speed * dt * 60);
    this.clamp(this.ai);

    if (this.currentAct?.enemyArchetype === 'warden') {
      this.wardenTimer -= dt;
      if (this.wardenTimer <= 0) {
        this.aiShield = true;
        this.wardenTimer = 8;
      }
    }
    if (this.currentAct?.enemyArchetype === 'hexer') {
      this.hexTimer -= dt;
      if (this.hexTimer <= 0) {
        this.hexPulseTimer = 0.6;
        this.ai.y += (this.rng.next() - 0.5) * 30;
        this.clamp(this.ai);
        this.hexTimer = 4;
      }
    }
  }

  // The enemy has a familiar too: on a fixed cadence it casts a ward (shield) or a focus buff,
  // alternating so neither the player nor the AI gets a free ride. Deterministic — no rng calls,
  // so replay parity and the existing rng stream are untouched.
  private tickAiPet(dt: number) {
    this.aiPetCooldown -= dt;
    if (this.aiPetCooldown > 0) return;
    this.aiPetCooldown = 9;
    this.aiSkillPulseTimer = 0.6;
    if (this.aiSkillIndex % 2 === 0) this.aiShield = true;
    else this.aiFocusTimer = 3;
    this.aiSkillIndex += 1;
  }

  private tickDailyArena(dt: number) {
    const rule = this.currentAct?.arenaRule;
    if (rule === 'gravityWell') {
      this.gravityPulse += dt;
      for (const ball of this.balls) {
        ball.vy += (COURT_HEIGHT / 2 - ball.y) * 0.0008 + Math.sin(this.gravityPulse * 3) * 0.02;
      }
    }
    if (rule === 'stormCourt') {
      this.stormTimer -= dt;
      if (this.stormTimer <= 0) {
        for (const ball of this.balls) ball.vx += (this.rng.next() - 0.5) * 0.8;
        this.stormTimer = 4;
      }
    }
    if (rule === 'warpGates') {
      this.warpTimer = Math.max(0, this.warpTimer - dt);
      const gateA = { x: 280, y: 120 };
      const gateB = { x: 520, y: 380 };
      if (this.warpTimer === 0) {
        for (const ball of this.balls) {
          if (Math.hypot(ball.x - gateA.x, ball.y - gateA.y) < 24) {
            ball.x = gateB.x;
            ball.y = gateB.y;
            this.warpTimer = 1;
            break;
          }
          if (Math.hypot(ball.x - gateB.x, ball.y - gateB.y) < 24) {
            ball.x = gateA.x;
            ball.y = gateA.y;
            this.warpTimer = 1;
            break;
          }
        }
      }
    }
  }

  private updateBalls(dt: number, globalSlow: boolean) {
    for (const ball of [...this.balls]) {
      const timeScale = (globalSlow ? 0.45 : 1) * (this.isInTimePool(ball) ? 0.28 : 1);
      ball.x += ball.vx * dt * 60 * timeScale;
      ball.y += ball.vy * dt * 60 * timeScale;
      if (ball.y <= ball.r || ball.y >= COURT_HEIGHT - ball.r) {
        ball.vy *= -1;
        ball.y = clampNumber(ball.y, ball.r, COURT_HEIGHT - ball.r);
      }
      this.applyRuneBumpers(ball);
      this.hitPaddles(ball);
      if (ball.x < -ball.r) {
        this.balls = this.balls.filter((candidate) => candidate !== ball);
        this.scoreAgainstPlayer(false);
        if (!this.isTerminal() && !this.waitingDraft) this.spawnBall();
        return;
      }
      if (ball.x > COURT_WIDTH + ball.r) {
        this.balls = this.balls.filter((candidate) => candidate !== ball);
        this.scoreAgainstAI(false);
        if (!this.isTerminal() && !this.waitingDraft) this.spawnBall();
        return;
      }
    }

    if (this.currentAct?.enemyArchetype === 'splitter') {
      this.splitterTimer -= dt;
      // Splitter adds one ball from the lead threat when under the ball cap (multiball-aware).
      if (this.splitterTimer <= 0 && this.canSpawnBall() && this.balls.length >= 1) {
        const threats = this.balls.filter((ball) => ball.vx > 0);
        const ball = threats.length > 0
          ? threats.reduce((best, candidate) => (candidate.x > best.x ? candidate : best))
          : this.balls[0];
        if (ball) {
          const split: Ball = { x: ball.x, y: ball.y, vx: -Math.abs(ball.vx), vy: -ball.vy, r: 6 };
          if (ball.owner) split.owner = ball.owner;
          this.tryPushBall(split);
        }
        this.splitterTimer = 6;
      } else if (this.splitterTimer <= 0) {
        this.splitterTimer = 6;
      }
    }
  }

  private applyRuneBumpers(ball: Ball) {
    if (this.currentAct?.arenaRule !== 'runeBumpers') return;
    for (const bumper of [{ x: 400, y: 130 }, { x: 400, y: 370 }]) {
      if (Math.hypot(ball.x - bumper.x, ball.y - bumper.y) < ball.r + 16) {
        ball.vx *= -1.08;
        ball.vy += (ball.y - bumper.y) * 0.12;
      }
    }
  }

  private hitPaddles(ball: Ball) {
    if (ball.vx < 0 && overlaps(ball, this.player)) {
      ball.owner = 'player';
      this.rallyHeat = Math.min(
        12,
        Math.round((this.rallyHeat + 1 + (this.cfg.upgrades.rallyHeat ?? 0) * 0.2) * 10) / 10,
      );
      const newBand = this.rallyHeatBand();
      ball.vx = Math.abs(ball.vx);
      const curve = 1 + this.stack('curveball') * 0.1;
      ball.vy += paddleOffset(ball, this.player) * 2.5 * curve;
      const ballHeatBand = ball.heatSpeedBand ?? 0;
      if (newBand > ballHeatBand) {
        const speedMultiplier = (1 + newBand * 0.05) / (1 + ballHeatBand * 0.05);
        ball.vx *= speedMultiplier;
        ball.vy *= speedMultiplier;
        ball.heatSpeedBand = newBand;
      }
      ball.x = this.player.x + this.player.w + ball.r + 1;
    }
    if (ball.vx > 0 && overlaps(ball, this.ai)) {
      ball.owner = 'ai';
      if (this.aiShield) {
        this.aiShield = false;
        this.shieldBreaks += 1;
        ball.vx *= -1;
      } else {
        ball.vx = -Math.abs(ball.vx);
        ball.vy += paddleOffset(ball, this.ai) * 2.5;
      }
      ball.x = this.ai.x - ball.r - 1;
    }
  }

  private scoreAgainstPlayer(reset = true) {
    this.rivalPoints += 1;
    this.rallyHeat = 0;
    if (this.hasShield) {
      this.hasShield = false;
      this.shieldBreaks += 1;
      // Glass Cannon: shield should never be active, but if somehow present, still fail the contract.
      if (this.isGlassCannonAct()) {
        this.failedGlassCannon = true;
        this.gameOver = true;
      }
    } else {
      this.hp -= 1;
      this.roundDamageTaken = true;
      this.actDamageTaken = true;
      this.winStreak = 0;
      if (this.isGlassCannonAct()) {
        this.failedGlassCannon = true;
        this.gameOver = true;
      }
      if (this.hp <= 0) this.gameOver = true;
    }
    if (reset) this.resetServe(900);
  }

  private scoreAgainstAI(reset = true) {
    this.points += 1;
    const basePointCoins = Math.round(10 * (1 + this.stack('greedy') * 0.3) * (1 + (this.cfg.upgrades.coinBoost ?? 0) * 0.1));
    const pointCoins = Math.round(basePointCoins * this.rallyHeatMultiplier());
    const heatBonus = pointCoins - basePointCoins;
    this.coins += pointCoins;
    this.heatBonusCoins += heatBonus;
    this.heatBonusScore += heatBonus;
    this.rallyHeat = 0;
    if (this.points < this.pointsNeeded) {
      if (reset) this.resetServe(700);
      return;
    }

    this.roundWon = true;
    this.totalRoundsWon += 1;
    if (!this.roundDamageTaken) this.noDamageRoundsWon += 1;
    this.winStreak += 1;
    this.bestWinStreakInRun = Math.max(this.bestWinStreakInRun, this.winStreak);
    this.roundsWonInAct += 1;
    if (this.mode === 'daily' && this.currentAct && this.roundsWonInAct >= this.currentAct.roundsToClear) {
      this.completeAct();
      if (this.actIndex === (this.cfg.expedition?.acts.length ?? 1) - 1) {
        this.completed = true;
        this.waitingDraft = false;
        return;
      }
      this.pendingNextAct = true;
    }
    this.waitingDraft = true;
    if (this.draftOptions().length === 0) this.advanceAfterDraft();
  }

  private completeAct() {
    const contract = this.currentAct?.contract;
    if (contract === 'relicHunter') this.contractCompleted = this.powerupsCollected >= 3;
    if (contract === 'survivor') this.contractCompleted = !this.actDamageTaken;
    if (contract === 'speedClear') this.contractCompleted = this.actElapsedMs < 90_000;
    if (contract === 'glassCannon') this.contractCompleted = !this.failedGlassCannon && this.hp === 1;
    if (this.contractCompleted) {
      this.contractsCompleted += 1;
      this.completedContractActIndexes.push(this.actIndex);
    }
    this.actsCleared += 1;
  }

  private advanceAfterDraft() {
    this.waitingDraft = false;
    this.roundWon = false;
    this.points = 0;
    this.rivalPoints = 0;
    this.roundDamageTaken = false;
    if (this.pendingNextAct) {
      this.pendingNextAct = false;
      this.actIndex += 1;
      this.roundsWonInAct = 0;
      this.actDamageTaken = false;
      this.powerupsCollected = 0;
      this.actElapsedMs = 0;
      this.contractCompleted = false;
      this.failedGlassCannon = false;
      this.wardenTimer = 3;
      this.hexTimer = 4;
      this.splitterTimer = 6;
      this.stormTimer = 4;
      this.refreshDerivedStats(false);
      this.prepareCurrentAct();
    }
    this.resetServe(800);
  }

  private resetServe(delayMs: number) {
    this.waitingForBall = true;
    this.ballResetTimer = delayMs;
    this.balls = [];
    this.powerUps = [];
    this.creatures = [];
  }

  private prepareCurrentAct() {
    if (!this.isGlassCannonAct()) return;
    // One HP, no shield — heals/shields mid-act are converted or blocked so the contract stays honest.
    this.maxHp = 1;
    this.hp = 1;
    this.hasShield = false;
  }

  private resetBall() {
    this.balls = [];
    this.spawnBall();
  }

  private spawnBall() {
    this.tryPushBall({
      x: COURT_WIDTH / 2,
      y: COURT_HEIGHT / 2 + (this.rng.next() - 0.5) * 80,
      vx: this.rng.next() < 0.5 ? -this.ballSpeed : this.ballSpeed,
      vy: (this.rng.next() - 0.5) * 3,
      r: 8,
    });
  }

  private spawnPowerUps(dt: number) {
    this.powerUpTimer += dt * 1000;
    const rate = 1 + (this.cfg.upgrades.powerupFreq ?? 0) * 0.15 + this.stack('powerUp') * 0.4;
    if (this.powerUpTimer >= 3500 / rate && this.powerUps.length < 2) {
      this.powerUpTimer = 0;
      this.powerUps.push({ x: 180 + this.rng.next() * (COURT_WIDTH - 360), y: 60 + this.rng.next() * (COURT_HEIGHT - 120), type: this.rng.pick(POWERUP_TYPES), life: 8 });
    }
  }

  private spawnCreatures(dt: number) {
    this.creatureTimer += dt * 1000;
    if (this.creatureTimer >= 5000 && this.creatures.length < 1) {
      this.creatureTimer = 0;
      this.creatures.push({ x: 180 + this.rng.next() * (COURT_WIDTH - 360), y: 60 + this.rng.next() * (COURT_HEIGHT - 120), vx: (this.rng.next() - 0.5) * 40, vy: (this.rng.next() - 0.5) * 40, type: this.rng.pick(CREATURE_TYPES), life: 6 });
    }
  }

  private updatePickups(dt: number) {
    for (const pickup of this.powerUps) pickup.life -= dt;
    this.powerUps = this.powerUps.filter((pickup) => pickup.life > 0);
    for (const creature of this.creatures) {
      creature.x = clampNumber(creature.x + creature.vx * dt, 20, COURT_WIDTH - 20);
      creature.y = clampNumber(creature.y + creature.vy * dt, 20, COURT_HEIGHT - 20);
      creature.life -= dt;
    }
    this.creatures = this.creatures.filter((creature) => creature.life > 0);
    for (const ball of this.balls) {
      // Whoever last struck the ball owns whatever it collects. Untouched serves fall back to travel direction.
      const owner: Combatant = ball.owner ?? (ball.vx >= 0 ? 'player' : 'ai');
      for (const pickup of [...this.powerUps]) {
        if (Math.hypot(ball.x - pickup.x, ball.y - pickup.y) < ball.r + 16) {
          const effect = this.applyPowerUp(pickup.type, owner);
          if (owner === 'player') this.powerupsCollected += 1;
          this.recordCritterCollection({ actor: pickup, kind: 'powerup', type: pickup.type, hostile: false, owner, ...effect });
          this.powerUps = this.powerUps.filter((candidate) => candidate !== pickup);
        }
      }
      for (const creature of [...this.creatures]) {
        if (Math.hypot(ball.x - creature.x, ball.y - creature.y) < ball.r + 14) {
          const effect = this.applyCreature(creature.type, owner);
          if (owner === 'player') this.creatureHits += 1;
          this.recordCritterCollection({
            actor: creature,
            kind: 'creature',
            type: creature.type,
            hostile: creature.type === 'demon' || creature.type === 'blob',
            owner,
            ...effect,
          });
          this.creatures = this.creatures.filter((candidate) => candidate !== creature);
        }
      }
    }
  }

  private recordCritterCollection(collection: CritterCollection) {
    this.critterCollections.push(collection);
    if (this.critterCollections.length > 64) this.critterCollections.shift();
  }

  private applyPowerUp(type: PowerUpType, owner: Combatant = 'player'): Pick<CritterCollection, 'label' | 'tone'> {
    if (owner === 'ai') return this.applyPowerUpToAI(type);
    if (type === 'grow') this.growTimer = 6;
    if (type === 'multiball' && this.balls[0] && this.canSpawnBall()) {
      const ball = this.balls[0];
      const split: Ball = { x: ball.x, y: ball.y, vx: -ball.vx, vy: ball.vy * 0.8, r: 6 };
      if (ball.owner) split.owner = ball.owner;
      this.tryPushBall(split);
      this.multiballUses += 1;
    }
    if (type === 'slowmo') this.slowmoTimer = 4;
    if (type === 'shield') {
      if (!this.grantShield()) {
        this.coins += Math.round(15 * (1 + this.stack('greedy') * 0.3));
        return { label: '+COINS', tone: 'neutral' };
      }
    }
    if (type === 'heart') {
      const outcome = this.tryHeal(1);
      if (outcome === 'healed') return { label: '+1 HP', tone: 'buff' };
      return { label: '+COINS', tone: 'neutral' };
    }
    const labels: Record<Exclude<PowerUpType, 'heart'>, Pick<CritterCollection, 'label' | 'tone'>> = {
      grow: { label: 'GROW', tone: 'buff' },
      multiball: { label: 'SPLIT', tone: 'buff' },
      slowmo: { label: 'SLOW', tone: 'buff' },
      shield: { label: 'SHIELD', tone: 'buff' },
    };
    return labels[type];
  }

  // Power-ups the enemy knocks into buff the enemy, not the player.
  private applyPowerUpToAI(type: PowerUpType): Pick<CritterCollection, 'label' | 'tone'> {
    if (type === 'grow') {
      this.aiEffect = 'grow';
      this.aiEffectTimer = 6;
      this.ai.h = 128;
      this.clamp(this.ai);
      return { label: 'ENEMY GROW', tone: 'debuff' };
    }
    if (type === 'multiball' && this.balls[0] && this.canSpawnBall()) {
      const ball = this.balls[0];
      this.tryPushBall({ x: ball.x, y: ball.y, vx: -Math.abs(ball.vx || this.ballSpeed), vy: ball.vy * 0.8, r: 6, owner: 'ai' });
      return { label: 'ENEMY SPLIT', tone: 'debuff' };
    }
    this.aiShield = true;
    return { label: 'ENEMY WARD', tone: 'debuff' };
  }

  private applyCreature(type: CreatureType, owner: Combatant = 'player'): Pick<CritterCollection, 'label' | 'tone'> {
    if (owner === 'ai') return this.applyCreatureToAI(type);
    if (type === 'ghost') {
      this.coins += 15;
      return { label: '+15 COIN', tone: 'buff' };
    }
    if (type === 'demon') {
      for (const ball of this.balls) {
        ball.vx *= 1.3;
        ball.vy *= 1.3;
      }
      return { label: 'FASTER!', tone: 'debuff' };
    }
    if (type === 'fairy') {
      const outcome = this.tryHeal(1);
      if (outcome === 'healed') return { label: '+1 HP', tone: 'buff' };
      return { label: '+20 COIN', tone: 'neutral' };
    }
    return this.applyBlobEffect();
  }

  // Creatures the enemy knocks into serve the enemy: demons still fling every ball faster (shared chaos),
  // everything else hardens the enemy with a ward.
  private applyCreatureToAI(type: CreatureType): Pick<CritterCollection, 'label' | 'tone'> {
    if (type === 'demon') {
      for (const ball of this.balls) {
        ball.vx *= 1.3;
        ball.vy *= 1.3;
      }
      return { label: 'CHAOS', tone: 'debuff' };
    }
    this.aiShield = true;
    return { label: 'ENEMY WARD', tone: 'debuff' };
  }

  private applyBlobEffect(): Pick<CritterCollection, 'label' | 'tone'> {
    const roll = Math.floor(this.rng.next() * 5);
    if (roll === 0) {
      this.coins += 25;
      return { label: '+25 COIN', tone: 'buff' };
    }
    if (roll === 1 && this.balls[0] && this.canSpawnBall()) {
      const ball = this.balls[0];
      const split: Ball = { x: ball.x, y: ball.y, vx: ball.vx, vy: -ball.vy, r: 6 };
      if (ball.owner) split.owner = ball.owner;
      this.tryPushBall(split);
      return { label: 'SPLIT', tone: 'buff' };
    }
    if (roll === 2) {
      for (const ball of this.balls) ball.vx *= -1;
      return { label: 'REVERSE', tone: 'neutral' };
    }
    if (roll === 3) {
      this.aiEffect = 'shrink';
      this.aiEffectTimer = 4;
      this.ai.h = 40;
      this.clamp(this.ai);
      return { label: 'SHRINK', tone: 'buff' };
    }
    for (const ball of this.balls) {
      ball.vx *= 1.2;
      ball.vy *= 1.2;
    }
    return { label: 'BOOST', tone: 'neutral' };
  }

  private isInTimePool(ball: Ball) {
    if (this.timePoolTimer <= 0) return false;
    return Math.hypot(ball.x - (this.player.x + this.player.w + 58), ball.y - (this.player.y + this.player.h / 2)) < 90;
  }

  private clamp(paddle: Paddle) {
    paddle.y = clampNumber(paddle.y, 0, COURT_HEIGHT - paddle.h);
  }
}

function overlaps(ball: Ball, paddle: Paddle) {
  return ball.x + ball.r >= paddle.x && ball.x - ball.r <= paddle.x + paddle.w && ball.y + ball.r >= paddle.y && ball.y - ball.r <= paddle.y + paddle.h;
}

function paddleOffset(ball: Ball, paddle: Paddle) {
  return (ball.y - (paddle.y + paddle.h / 2)) / (paddle.h / 2);
}

function clampNumber(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}
