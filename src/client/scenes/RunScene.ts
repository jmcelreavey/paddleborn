import { Scene } from 'phaser';
import * as Phaser from 'phaser';
import { CONTRACTS } from '../../shared/daily';
import { actBrief } from '../../shared/runSummary';
import { GAME_CENTER_X, GAME_HEIGHT, GAME_WIDTH, familiarPerchLayout, runControlBand, runCourtHeight, view, WEAPON_DISPLAY_PX } from '../layout';
import type { FamiliarPerchLayout } from '../layout';
import { drawCourt, drawQuietCourtOverlay } from '../render/assets';
import { addCourtBackgroundImage } from '../render/courtBackground';
import { RunHud } from '../render/runHud';
import { addUiText } from '../render/typography';
import { PIXEL, UI, addModernPanel, reducedMotion, sharpenSceneText } from '../render/theme';
import { gameState } from '../state';
import type { ClientRunRuntime } from '../runRuntime';
import type { CritterCollection, RunSnapshot } from '../../shared/RunEngine';
import type { CreatureType, DailyActCard, PowerUpType } from '../../shared/types';
import { gameAudio } from '../audio';
import { kenneyFxKindFromFrame, playKenneyFx } from '../fx/kenneyFx';
import { CritterFloatQueue, critterEffectFrame, critterFlashTint, critterFloatColor, critterLoreSnippet } from '../fx/critterHitFeedback';
import { BallTrailManager } from '../fx/ballTrails';
import { OrbEffectManager } from '../fx/orbEffects';
import { loopAtlasFrame, resolveAtlasFrame } from '../render/atlasFrame';
import { FAMILIAR_ABILITY_FEEDBACK, type FamiliarAbilityId } from '../../shared/familiarAbilities';
import { weaponKindForPaddleId, type WeaponKind } from '../../shared/weaponKinds';
import { CONTROLS_COACH_LINES, hasSeenControlsCoach, markControlsCoachSeen } from '../controlsCoach';

const ENEMY_PET_KEY = 'familiar.cindlet';
const FAMILIAR_SPRITE_LIFT = 22;
/** Matches ledger board center in drawFamiliarPerch (y + 28 + 5). */
const PERCH_SCORE_Y_OFFSET = 33;

export class RunScene extends Scene {
  private runtime!: ClientRunRuntime;
  private perchLayout!: FamiliarPerchLayout;
  private courtBackground!: Phaser.GameObjects.Graphics | Phaser.GameObjects.Image;
  private graphics!: Phaser.GameObjects.Graphics;
  private runHud!: RunHud;
  private playerPerchScore!: Phaser.GameObjects.Text;
  private enemyPerchScore!: Phaser.GameObjects.Text;
  private playerSprite!: Phaser.GameObjects.Image;
  private aiSprite!: Phaser.GameObjects.Image;
  private aiFamiliarSprite!: Phaser.GameObjects.Image;
  private familiarSprite!: Phaser.GameObjects.Image;
  private familiarHop = 0;
  private familiarReacting = false;
  private aiStrikeTimers: Phaser.Time.TimerEvent[] = [];
  private aiWeaponAnimating = false;
  private lastAiStrikeAt = 0;
  private ballSprites = new Map<object, Phaser.GameObjects.Image>();
  private powerUpSprites = new Map<object, Phaser.GameObjects.Image>();
  private creatureSprites = new Map<object, Phaser.GameObjects.Image>();
  private previousBallVx = new WeakMap<object, number>();
  private strikeTimers: Phaser.Time.TimerEvent[] = [];
  private familiarTimer?: Phaser.Time.TimerEvent;
  private audioText!: Phaser.GameObjects.Text;
  private weaponKick = 0;
  private weaponAnimating = false;
  private previousSnapshot: RunSnapshot | undefined;
  private sceneTransitioning = false;
  private critterFloats = new CritterFloatQueue(this);
  private orbEffects!: OrbEffectManager;
  private ballTrails!: BallTrailManager;
  private upHeld = false;
  private downHeld = false;
  private controlLeft = 708;
  private courtTop = 0;
  private courtScale = 1;
  private courtPlayHeight = GAME_HEIGHT;
  private lastAnnouncedAct = -1;
  private actBanner?: Phaser.GameObjects.Container;
  private coachBlocking = false;
  private coachOverlay: Phaser.GameObjects.Container | undefined;

  constructor() {
    super('RunScene');
  }

  create() {
    const runtime = gameState.activeRun;
    if (!runtime) {
      this.scene.start('HomeScene');
      return;
    }
    this.runtime = runtime;
    this.sceneTransitioning = false;
    this.upHeld = false;
    this.downHeld = false;
    this.runtime.setSlow(false);
    this.previousSnapshot = undefined;
    this.previousBallVx = new WeakMap();
    this.ballSprites.clear();
    this.powerUpSprites.clear();
    this.creatureSprites.clear();
    gameAudio.setMode('run');
    gameAudio.lockRunTheme(this.runtime.runId);
    const v = view(this);
    this.perchLayout = familiarPerchLayout(v);
    const band = runControlBand(v);
    this.courtTop = 0;
    const portraitControls = band.active;
    this.courtPlayHeight = portraitControls ? runCourtHeight(v) : GAME_HEIGHT;
    this.courtScale = this.courtPlayHeight / GAME_HEIGHT;
    this.controlLeft = portraitControls ? GAME_WIDTH : 708;
    if (portraitControls) {
      this.add.rectangle(GAME_WIDTH / 2, band.cy, GAME_WIDTH, band.height, 0x17100b, 0.78).setDepth(6);
      this.add.rectangle(GAME_WIDTH / 2, band.top + 1, GAME_WIDTH, 2, PIXEL.panel, 0.55).setDepth(7);
    }
    const court = this.runtime.engine.court;
    const courtImage = addCourtBackgroundImage(this, court.assetKey, GAME_WIDTH, this.courtPlayHeight, -5);
    if (courtImage) {
      this.courtBackground = courtImage;
    } else {
      this.courtBackground = this.add.graphics().setDepth(-5);
      drawCourt(this.courtBackground, court, GAME_WIDTH, this.courtPlayHeight, this.perchLayout);
    }
    this.graphics = this.add.graphics();
    this.orbEffects = new OrbEffectManager(this);
    this.ballTrails = new BallTrailManager(this);
    // Tall bar + centered row so enlarged icons fill vertical space; expedition sits under the stats.
    this.add.rectangle(GAME_CENTER_X, portraitControls ? 52 : 48, portraitControls ? GAME_WIDTH - 24 : 720, portraitControls ? 92 : 84, PIXEL.panel, 0.82).setStrokeStyle(1, 0xe8b830, 0.36).setDepth(7);
    this.runHud = new RunHud(this, GAME_CENTER_X, portraitControls ? 42 : 38, { compact: portraitControls, depth: 8 });
    this.playerSprite = this.add.image(0, 0, 'game-atlas', resolveAtlasFrame(this, `${this.runtime.engine.paddleSkin.assetKey}.idle`)).setDepth(5).setDisplaySize(WEAPON_DISPLAY_PX, WEAPON_DISPLAY_PX);
    this.aiSprite = this.add.image(0, 0, 'game-atlas', resolveAtlasFrame(this, 'paddle.ai.idle')).setFlipX(true).setDepth(5).setDisplaySize(WEAPON_DISPLAY_PX, WEAPON_DISPLAY_PX);
    this.aiWeaponAnimating = false;
    this.aiStrikeTimers = [];
    this.familiarSprite = this.add.image(this.perchLayout.playerX, this.perchLayout.playerY - FAMILIAR_SPRITE_LIFT, 'game-atlas', resolveAtlasFrame(this, `${this.runtime.engine.familiar.previewAssetKey}.idle`)).setDepth(6).setDisplaySize(52, 52);
    this.aiFamiliarSprite = this.add.image(this.perchLayout.enemyX, this.perchLayout.enemyY - FAMILIAR_SPRITE_LIFT, 'game-atlas', resolveAtlasFrame(this, `${ENEMY_PET_KEY}.idle`)).setFlipX(true).setDepth(6).setDisplaySize(48, 48);
    this.playerPerchScore = addUiText(this, this.perchLayout.playerX, this.perchLayout.playerY + PERCH_SCORE_Y_OFFSET, '0/3', 'micro', {
      color: PIXEL.cream,
      fontSize: '11px',
      fontStyle: 'bold',
      align: 'center',
    }).setOrigin(0.5).setDepth(7);
    this.enemyPerchScore = addUiText(this, this.perchLayout.enemyX, this.perchLayout.enemyY + PERCH_SCORE_Y_OFFSET, '0', 'micro', {
      color: '#f0a8a0',
      fontSize: '11px',
      fontStyle: 'bold',
      align: 'center',
    }).setOrigin(0.5).setDepth(7);
    if (portraitControls) {
      const padding = 8;
      const gap = 10;
      const buttonHeight = band.height - padding * 2;
      const buttonWidth = Math.floor((GAME_WIDTH - padding * 2 - gap * 2) / 3);
      const buttonFont = 16;
      const rowY = band.cy;
      const startX = padding + buttonWidth / 2;
      this.audioText = this.createTouchButton(startX, rowY, gameAudio.isMuted ? 'AUDIO' : 'MUTE', () => this.toggleAudio(), undefined, buttonWidth, buttonHeight, buttonFont);
      this.createTouchButton(startX + buttonWidth + gap, rowY, 'SLOW', () => this.setSlow(true), () => this.setSlow(false), buttonWidth, buttonHeight, buttonFont);
      this.createTouchButton(startX + (buttonWidth + gap) * 2, rowY, 'PET', () => this.activateFamiliar(), undefined, buttonWidth, buttonHeight, buttonFont);
    } else {
      // Bottom-left — keeps the enemy paddle + pet perch on the right unobstructed.
      const buttonWidth = 54;
      const buttonHeight = 36;
      const buttonFont = 10;
      const rowY = GAME_HEIGHT - 22;
      const gap = 8;
      const startX = 68;
      this.audioText = this.createTouchButton(startX, rowY, gameAudio.isMuted ? 'AUDIO' : 'MUTE', () => this.toggleAudio(), undefined, buttonWidth, buttonHeight, buttonFont);
      this.createTouchButton(startX + buttonWidth + gap, rowY, 'SLOW', () => this.setSlow(true), () => this.setSlow(false), buttonWidth, buttonHeight, buttonFont);
      this.createTouchButton(startX + (buttonWidth + gap) * 2, rowY, 'PET', () => this.activateFamiliar(), undefined, buttonWidth, buttonHeight, buttonFont);
    }

    this.input.mouse?.disableContextMenu();
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (this.sceneTransitioning || this.coachBlocking) return;
      if (pointer.y < this.courtTop || pointer.y >= this.courtPlayHeight) return;
      if (pointer.x >= this.controlLeft) return;
      if (!pointer.wasTouch || pointer.isDown) this.runtime.setPaddleTarget((pointer.y - this.courtTop) / this.courtScale);
    });
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.sceneTransitioning || this.coachBlocking) return;
      if (pointer.y < this.courtTop || pointer.y >= this.courtPlayHeight) return;
      if (pointer.wasTouch || pointer.x >= this.controlLeft) return;
      if (pointer.button === 0) this.activateFamiliar();
      if (pointer.button === 2) this.setSlow(true);
    });
    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      if (this.sceneTransitioning) return;
      if (!pointer.wasTouch && pointer.button === 2) this.setSlow(false);
    });
    this.input.keyboard?.on('keydown-UP', () => { this.upHeld = true; });
    this.input.keyboard?.on('keyup-UP', () => { this.upHeld = false; });
    this.input.keyboard?.on('keydown-W', () => { this.upHeld = true; });
    this.input.keyboard?.on('keyup-W', () => { this.upHeld = false; });
    this.input.keyboard?.on('keydown-DOWN', () => { this.downHeld = true; });
    this.input.keyboard?.on('keyup-DOWN', () => { this.downHeld = false; });
    this.input.keyboard?.on('keydown-S', () => { this.downHeld = true; });
    this.input.keyboard?.on('keyup-S', () => { this.downHeld = false; });
    this.input.keyboard?.on('keydown-M', (event: KeyboardEvent) => { if (!event.repeat) this.toggleAudio(); });
    sharpenSceneText(this);
    const openingAct = this.runtime.engine.currentAct;
    if (openingAct) this.showActBrief(openingAct, this.runtime.engine.snapshot().actIndex);
    if (!hasSeenControlsCoach()) this.showControlsCoach();
    this.events.once('shutdown', () => {
      this.orbEffects.destroy();
      this.ballTrails.destroy();
      for (const event of ['pointermove', 'pointerdown', 'pointerup']) this.input.removeAllListeners(event);
      for (const event of ['keydown-UP', 'keyup-UP', 'keydown-W', 'keyup-W', 'keydown-DOWN', 'keyup-DOWN', 'keydown-S', 'keyup-S', 'keydown-M']) this.input.keyboard?.removeAllListeners(event);
    });
  }

  private showControlsCoach() {
    this.coachBlocking = true;
    const v = view(this);
    const wrap = Math.min(420, v.width - 48);
    const panelW = wrap + 48;
    const panelH = 250;
    const cx = GAME_CENTER_X;
    const cy = Math.min(this.courtPlayHeight / 2, GAME_HEIGHT / 2);
    const btnW = Math.min(220, wrap);
    const btnH = 44;
    const btnY = cy + panelH / 2 - 36;
    const hitH = Math.max(btnH + 24, 56);

    const dismiss = () => {
      if (!this.coachOverlay) return;
      markControlsCoachSeen();
      this.coachBlocking = false;
      this.coachOverlay.destroy(true);
      this.coachOverlay = undefined;
    };

    // Depth above run HUD (8) and act banners (12) so input reaches the coach.
    const overlay = this.add.container(0, 0).setDepth(50);
    const dim = this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x05080a, 0.72)
      .setInteractive();
    dim.on('pointerup', dismiss);

    const panel = addModernPanel(this, cx, cy, panelW, panelH, 0);
    const title = addUiText(this, cx, cy - panelH / 2 + 36, 'HOW THE PIT WORKS', 'heading', {
      color: PIXEL.gold,
      align: 'center',
    }).setOrigin(0.5);

    const lines: Phaser.GameObjects.Text[] = [];
    let y = cy - panelH / 2 + 72;
    for (const line of CONTROLS_COACH_LINES) {
      const text = addUiText(this, cx, y, line, 'caption', {
        color: PIXEL.cream,
        align: 'center',
        wordWrap: { width: wrap },
      }).setOrigin(0.5, 0);
      lines.push(text);
      y += text.height + 10;
    }

    // Gold fill + dark ink — readable on the dark panel (parchment primary sat at depth 2 behind it).
    const btn = this.add.rectangle(cx, btnY, btnW, btnH, 0xe8b830, 1)
      .setStrokeStyle(2, 0xf5d878);
    const btnLabel = addUiText(this, cx, btnY, 'GOT IT', 'buttonTitle', {
      color: UI.ink,
      align: 'center',
    }).setOrigin(0.5);
    const hit = this.add.rectangle(cx, btnY, btnW, hitH, 0xffffff, 0.001)
      .setInteractive({ useHandCursor: true });
    const activate = () => {
      gameAudio.ui();
      dismiss();
    };
    hit.on('pointerup', activate);
    hit.on('pointerover', () => btn.setFillStyle(0xf5d878));
    hit.on('pointerout', () => btn.setFillStyle(0xe8b830));

    overlay.add([dim, panel, title, ...lines, btn, btnLabel, hit]);
    this.coachOverlay = overlay;
  }

  override update(_time: number, delta: number) {
    if (!this.runtime || this.sceneTransitioning || this.coachBlocking) return;
    if (this.upHeld) this.runtime.movePaddleBy(-650 * delta / 1000);
    if (this.downHeld) this.runtime.movePaddleBy(650 * delta / 1000);
    this.runtime.advance(delta);
    const snapshot = this.runtime.engine.snapshot();
    const renderable = this.runtime.engine.getRenderable();
    const peakBallSpeed = renderable.balls.reduce((max, ball) => Math.max(max, Math.hypot(ball.vx, ball.vy)), 0);
    gameAudio.setIntensity(Math.max(snapshot.rallyHeatBand, Math.floor(snapshot.totalRoundsWon / 3), Math.min(5, Math.floor(peakBallSpeed / 2.5))));
    this.renderCourt();
    const act = this.runtime.engine.currentAct;
    if (act && snapshot.actIndex !== this.lastAnnouncedAct) {
      this.showActBrief(act, snapshot.actIndex);
    }
    const expedition = act
      ? `A${snapshot.actIndex + 1} · ${CONTRACTS[act.contract].name}: ${this.contractProgress(act.contract, snapshot.powerupsCollected, snapshot.actDamageTaken, snapshot.actElapsedMs)}`
      : '';
    const nextHeat = snapshot.rallyHeat < 12 ? Math.min(12, (snapshot.rallyHeatBand + 1) * 3) : 12;
    this.runHud.update({
      hp: snapshot.hp,
      maxHp: snapshot.maxHp,
      coins: snapshot.coins,
      hasShield: snapshot.hasShield,
      round: snapshot.totalRoundsWon + 1,
      winStreak: snapshot.winStreak,
      rallyHeat: snapshot.rallyHeat,
      rallyHeatMultiplier: snapshot.rallyHeatMultiplier,
      nextHeat,
    }, expedition);
    this.playerPerchScore.setText(`${snapshot.points}/${snapshot.pointsNeeded}`);
    this.enemyPerchScore.setText(`${snapshot.rivalPoints}`);
    this.playSnapshotFeedback(snapshot);
    this.previousSnapshot = snapshot;
    const nextScene = snapshot.gameOver || snapshot.completed ? 'ResultScene' : snapshot.waitingDraft ? 'DraftScene' : null;
    if (nextScene) {
      this.sceneTransitioning = true;
      this.time.delayedCall(220, () => this.scene.start(nextScene));
    }
  }

  private createTouchButton(x: number, y: number, label: string, down: () => void, up?: () => void, width = 58, height = 46, fontSize = 14) {
    const button = this.add.rectangle(x, y, width, height, PIXEL.panel, 0.82).setStrokeStyle(2, 0xe8b830).setInteractive({ useHandCursor: true }).setDepth(7);
    const text = addUiText(this, x, y, label, 'caption', { fontSize: `${fontSize}px`, fontStyle: 'bold', color: PIXEL.cream }).setOrigin(0.5).setDepth(8);
    button.on('pointerdown', down);
    if (up) {
      button.on('pointerup', up);
      button.on('pointerout', up);
    }
    return text;
  }

  private toggleAudio() {
    const muted = gameAudio.toggleMute();
    this.audioText.setText(muted ? 'AUDIO' : 'MUTE');
  }

  private activateFamiliar() {
    if (this.sceneTransitioning) return;
    if (!this.runtime.activateFamiliar()) return;
    const familiar = this.runtime.engine.familiar;
    gameAudio.familiarPet(familiar.id);
    gameAudio.familiarAbility(familiar.abilityId);
    this.playWeaponAbility('ability', false);
    this.playFamiliarAbilityFeedback(familiar.abilityId);
  }

  private setSlow(active: boolean) {
    if (this.sceneTransitioning) return;
    this.runtime.setSlow(active);
    if (active) this.playWeaponAbility('slow');
  }

  private contractProgress(contract: string, powerups: number, damaged: boolean, elapsedMs: number) {
    if (contract === 'relicHunter') return `${powerups}/3 relics`;
    if (contract === 'survivor') return damaged ? 'bloodied' : 'unscathed';
    if (contract === 'speedClear') return `${Math.ceil(Math.max(0, 90_000 - elapsedMs) / 1000)}s left`;
    return 'one life only';
  }

  private toCourtY(y: number) {
    return y * this.courtScale;
  }

  private renderCourt() {
    const renderable = this.runtime.engine.getRenderable();
    this.graphics.clear();
    drawQuietCourtOverlay(this.graphics, renderable.court, GAME_WIDTH, this.courtPlayHeight, this.perchLayout);
    this.graphics.lineStyle(4, PIXEL.ink, 1);
    this.graphics.strokeRect(4, 4, GAME_WIDTH - 8, this.courtPlayHeight - 8);
    this.drawDailyRule(renderable.dailyAct?.arenaRule, renderable.stormCountdown);
    this.playerSprite.setPosition(Math.round(renderable.player.x + 28 + this.weaponKick), Math.round(this.toCourtY(renderable.player.y + renderable.player.h / 2))).setDisplaySize(WEAPON_DISPLAY_PX, WEAPON_DISPLAY_PX);
    if (!this.weaponAnimating) this.playerSprite.setFrame(loopAtlasFrame(this, `${this.runtime.engine.paddleSkin.assetKey}.idle`, 140, 4));
    this.aiSprite.setPosition(Math.round(renderable.ai.x - 14), Math.round(this.toCourtY(renderable.ai.y + renderable.ai.h / 2))).setDisplaySize(WEAPON_DISPLAY_PX, WEAPON_DISPLAY_PX);
    if (!this.aiWeaponAnimating) this.aiSprite.setFrame(loopAtlasFrame(this, 'paddle.ai.idle', 160, 4));
    this.updateAiFamiliar(renderable.aiSkillPulse || renderable.aiFocusActive);
    if (renderable.aiSkillPulse) {
      this.graphics.lineStyle(2, 0xf87171, 0.7);
      this.graphics.strokeCircle(this.perchLayout.enemyX, this.perchLayout.enemyY - FAMILIAR_SPRITE_LIFT, 24);
    }
    if (renderable.aiShield) {
      this.graphics.lineStyle(2, 0xfacc15, 0.8);
      this.graphics.strokeRect(renderable.ai.x - 4, this.toCourtY(renderable.ai.y - 4), renderable.ai.w + 8, renderable.ai.h * this.courtScale + 8);
    }
    if (renderable.wardenWarning) {
      this.graphics.lineStyle(1, 0xfacc15, 0.55);
      this.graphics.strokeCircle(renderable.ai.x + renderable.ai.w / 2, this.toCourtY(renderable.ai.y + renderable.ai.h / 2), 24);
    }
    if (renderable.hexWarning) {
      this.graphics.lineStyle(1, 0xa78bfa, 0.5);
      this.graphics.strokeCircle(renderable.ai.x + renderable.ai.w / 2, this.toCourtY(renderable.ai.y + renderable.ai.h / 2), 36);
    }
    if (renderable.hexPulse) {
      this.graphics.lineStyle(2, 0xa78bfa, 0.8);
      this.graphics.strokeCircle(renderable.ai.x + renderable.ai.w / 2, this.toCourtY(renderable.ai.y + renderable.ai.h / 2), 28);
    }
    if (renderable.splitterWarning) {
      const ball = renderable.balls[0];
      if (ball) {
        this.graphics.lineStyle(1, 0xef4444, 0.7);
        this.graphics.strokeCircle(ball.x, this.toCourtY(ball.y), ball.r + 10);
      }
    }
    for (const ball of renderable.balls) {
      const previousVx = this.previousBallVx.get(ball);
      const nearPlayer = ball.x <= renderable.player.x + renderable.player.w + ball.r + 12;
      const nearAI = ball.x >= renderable.ai.x - ball.r - 12;
      if (previousVx !== undefined && previousVx < 0 && ball.vx > 0 && nearPlayer) {
        const band = this.runtime.engine.snapshot().rallyHeatBand;
        this.playWeaponStrike(band, ball.x, ball.y);
        gameAudio.hit(this.runtime.engine.paddleSkin.id, band, Math.hypot(ball.vx, ball.vy), this.runtime.engine.ballSkin.id);
        if (!reducedMotion()) this.cameras.main.shake(45 + band * 14, 0.0018 + band * 0.0012);
      }
      if (previousVx !== undefined && previousVx > 0 && ball.vx < 0 && nearAI) {
        this.playAiStrike(ball.x, ball.y);
        gameAudio.enemyHit();
      }
      this.previousBallVx.set(ball, ball.vx);
    }
    // Balls: static atlas frame (max=1). Many ball_*_1 AI plates were dual-subject storyboards
    // (e.g. Dead Comet flipping 1↔2). Motion comes from trails + roam bob until coherent pairs exist.
    this.syncSprites(renderable.balls, this.ballSprites, () => loopAtlasFrame(this, renderable.ballSkin.assetKey, 120, 1), 32);
    this.ballTrails.update(this.time.now, renderable.balls, this.ballSprites, renderable.ballSkin);
    this.animateCollectedCritters(this.runtime.engine.drainCritterCollections());
    // Pickups: static idle (max=1). AI idle_1 plates were 2-panel storyboards and flickered.
    // Motion comes from syncSprites roam bob only until coherent single-subject pairs exist.
    this.syncSprites(renderable.powerUps, this.powerUpSprites, (powerUp) => loopAtlasFrame(this, `powerup.${powerUp.type}.idle`, 200, 1), 48, true);
    this.syncSprites(renderable.creatures, this.creatureSprites, (creature) => loopAtlasFrame(this, `creature.${creature.type}.idle`, 220, 1), 52, true);
    this.updateOrbEffects(renderable.powerUps, renderable.creatures);
    if (renderable.timePoolActive) {
      const x = renderable.player.x + renderable.player.w + 58;
      const y = this.toCourtY(renderable.player.y + renderable.player.h / 2);
      this.graphics.lineStyle(2, 0x34d399, 0.7);
      this.graphics.strokeCircle(x, y, 90);
    }
    if (renderable.slowmoActive) {
      this.graphics.fillStyle(0x3b82f6, 0.08);
      this.graphics.fillRect(0, 0, GAME_WIDTH, this.courtPlayHeight);
    }
    const aim = this.runtime.engine.getAimPreview();
    if (aim) {
      const x = renderable.player.x + renderable.player.w + 6;
      const length = 36;
      const aimY = this.toCourtY(aim.y);
      const endX = x + Math.cos(aim.angle) * length;
      const endY = aimY + Math.sin(aim.angle) * length;
      this.graphics.lineStyle(2, Number.parseInt(renderable.paddleSkin.color.replace('#', '0x'), 16), 0.8);
      this.graphics.lineBetween(x, aimY, endX, endY);
      this.graphics.lineBetween(endX, endY, endX - Math.cos(aim.angle - 0.4) * 8, endY - Math.sin(aim.angle - 0.4) * 8);
      this.graphics.lineBetween(endX, endY, endX - Math.cos(aim.angle + 0.4) * 8, endY - Math.sin(aim.angle + 0.4) * 8);
    }
    this.updateFamiliar();
  }

  private updateFamiliar() {
    const key = this.runtime.engine.familiar.previewAssetKey;
    // Static idle (max=1). Familiar idle_1 AI plates were 2-subject storyboards; looping
    // them made perch pets flicker as twins. Motion is position bob only (same as pickups).
    if (!this.familiarReacting) this.familiarSprite.setFrame(loopAtlasFrame(this, `${key}.idle`, 280, 1));
    const id = this.runtime.engine.familiar.id;
    let oy = 0, rot = 0;
    if (!reducedMotion() && !this.familiarReacting) {
      const now = this.time.now;
      if (id === 'wispit' || id === 'moonmote') { oy = Math.sin(now / 420) * 3; rot = Math.sin(now / 680) * 0.07; }
      else if (id === 'cindlet' || id === 'voltkit') oy = -Math.abs(Math.sin(now / 240) * 3);
      else oy = Math.sin(now / 500) * 2;
    }
    this.familiarSprite.setPosition(this.perchLayout.playerX, Math.round(this.perchLayout.playerY - FAMILIAR_SPRITE_LIFT + oy - this.familiarHop)).setRotation(rot).setDisplaySize(52, 52);
  }

  private updateOrbEffects(powerUps: { type: PowerUpType }[], creatures: { type: CreatureType }[]) {
    this.orbEffects.update(this.time.now, powerUps, creatures, this.powerUpSprites, this.creatureSprites);
  }

  private syncSprites<T extends object & { x: number; y: number }>(actors: T[], sprites: Map<object, Phaser.GameObjects.Image>, frame: (actor: T) => string, size: number, roam = false) {
    const active = new Set<object>();
    for (const actor of actors) {
      active.add(actor);
      let sprite = sprites.get(actor);
      if (!sprite) {
        sprite = this.add.image(actor.x, actor.y, 'game-atlas', resolveAtlasFrame(this, frame(actor))).setDisplaySize(size, size).setDepth(4);
        sprites.set(actor, sprite);
      }
      const phase = actor.y * 0.07;
      const roamX = roam ? Math.sin(this.time.now / 360 + phase) * 3 : 0;
      const roamY = roam ? Math.cos(this.time.now / 430 + phase) * 2 : 0;
      sprite.setFrame(resolveAtlasFrame(this, frame(actor)));
      sprite.setPosition(Math.round(actor.x + roamX), Math.round(this.toCourtY(actor.y) + roamY));
    }
    for (const [actor, sprite] of sprites) if (!active.has(actor)) { sprite.destroy(); sprites.delete(actor); }
  }

  private animateCollectedCritters(collections: CritterCollection[]) {
    for (const collection of collections) {
      const sprites = collection.kind === 'powerup' ? this.powerUpSprites : this.creatureSprites;
      const sprite = sprites.get(collection.actor);
      if (!sprite) continue;
      sprites.delete(collection.actor);
      this.orbEffects.remove(collection.actor);
      const forEnemy = collection.owner === 'ai';
      const x = sprite.x;
      const y = sprite.y;
      gameAudio.collectOrb(collection.kind, collection.type, collection.hostile || forEnemy);
      sprite.setFrame(resolveAtlasFrame(this, `${collection.kind}.${collection.type}.${forEnemy || collection.hostile ? 'angry' : 'happy'}`)).setDepth(7);
      sprite.setTint(critterFlashTint(collection));
      this.critterFloats.spawn(x, y, collection.label, critterFloatColor(collection), critterLoreSnippet(collection));
      this.playEffect(critterEffectFrame(collection), x, y, reducedMotion() ? 40 : 52);
      if (reducedMotion()) this.time.delayedCall(100, () => sprite.destroy());
      else this.tweens.add({ targets: sprite, y: sprite.y - 12, scale: 1.35, alpha: 0, duration: 260, onComplete: () => sprite.destroy() });
    }
  }

  private flashPerchScore(text: Phaser.GameObjects.Text, tint: number) {
    text.setTint(tint);
    this.time.delayedCall(140, () => text.clearTint());
  }

  private playSnapshotFeedback(snapshot: RunSnapshot) {
    const previous = this.previousSnapshot;
    if (!previous) return;
    if (snapshot.gameOver && !previous.gameOver) {
      if (!reducedMotion()) this.cameras.main.flash(140, 239, 68, 68, false);
    }
    if (snapshot.points > previous.points) {
      gameAudio.score();
      this.playFamiliar('cheer');
      this.playEffect('effect.score', this.perchLayout.playerX, this.perchLayout.playerY + 8, 70);
      this.flashPerchScore(this.playerPerchScore, 0xfbbf24);
    }
    if (snapshot.rivalPoints > previous.rivalPoints) {
      gameAudio.enemyHit();
      this.playEffect('effect.damage', this.perchLayout.enemyX, this.perchLayout.enemyY + 8, 56);
      this.flashPerchScore(this.enemyPerchScore, 0xf87171);
    }
    if (snapshot.hp < previous.hp) {
      gameAudio.damage();
      this.playFamiliar('sad');
      this.playEffect('effect.damage', 52, this.toCourtY(snapshot.hp * 40 + 80), 60);
      this.runHud.flashHearts('loss');
      if (!reducedMotion()) this.cameras.main.shake(70, 0.006);
    }
    if (snapshot.hp > previous.hp) {
      this.runHud.flashHearts('gain');
    }
    if (previous.hasShield && !snapshot.hasShield && snapshot.hp === previous.hp) { gameAudio.shieldBreak(); this.playFamiliar('sad'); this.playEffect('effect.damage', 58, 250, 48); }
    if (snapshot.rallyHeatBand > previous.rallyHeatBand) {
      this.playEffect('effect.heat', GAME_CENTER_X, 70, 54);
      if (!reducedMotion()) this.cameras.main.flash(60, 251, 191, 36, false);
      this.runHud.flashHeat();
    }
  }

  // Reactive strike: impact frame lands on the same frame we detect the bounce (no wind-up lag).
  private playWeaponStrike(band: number, contactX: number, contactY: number) {
    const y = this.toCourtY(contactY);
    const key = this.runtime.engine.paddleSkin.assetKey;
    const id = this.runtime.engine.paddleSkin.id;
    for (const timer of this.strikeTimers) timer.remove(false);
    this.strikeTimers = [];
    this.tweens.killTweensOf(this.playerSprite);
    this.tweens.killTweensOf(this);
    this.weaponKick = 0;
    this.weaponAnimating = true;
    if (reducedMotion()) {
      this.playerSprite.setTint(0xffffff);
      this.playEffect('effect.contact', contactX, y, 30 + band * 7);
      this.strikeTimers.push(this.time.delayedCall(80, () => { this.playerSprite.clearTint(); this.weaponAnimating = false; }));
      return;
    }
    const frameMs = 34;
    const follow = `${key}.strike_5`;
    const recoverFrames = [`${key}.recover`, `${key}.recover_1`, `${key}.recover_2`];
    this.playerSprite.setFrame(resolveAtlasFrame(this, `${key}.strike_4`)).setTint(0xffffff);
    this.time.delayedCall(50, () => this.playerSprite.clearTint());
    this.playEffect('effect.contact', contactX, y, 30 + band * 7);
    if (band >= 3) this.playEffect('effect.heat', contactX, y, 20 + band * 6);
    const px = this.playerSprite.x + 18;
    const py = this.playerSprite.y;
    if (!playKenneyFx(this, 'strike', px, py, 80)) this.playEffect('effect.contact', px, py, 36);
    this.strikeTimers.push(this.time.delayedCall(frameMs, () => this.playerSprite.setFrame(resolveAtlasFrame(this, follow))));
    this.applyWeaponStrikeMotion(weaponKindForPaddleId(id));
    recoverFrames.forEach((frame, index) => {
      this.strikeTimers.push(this.time.delayedCall(frameMs * (2 + index), () => this.playerSprite.setFrame(resolveAtlasFrame(this, frame))));
    });
    this.strikeTimers.push(this.time.delayedCall(frameMs * (2 + recoverFrames.length) + 16, () => {
      this.weaponKick = 0;
      this.playerSprite.setFrame(resolveAtlasFrame(this, `${key}.idle`)).setAngle(0).setAlpha(1).setDisplaySize(WEAPON_DISPLAY_PX, WEAPON_DISPLAY_PX);
      this.weaponAnimating = false;
    }));
  }

  /** Per-family hit motion — daily paddles inherit their WEAPON_SKINS kind. */
  private applyWeaponStrikeMotion(kind: WeaponKind) {
    const spr = this.playerSprite;
    if (kind === 'shield') {
      this.tweens.add({ targets: this, weaponKick: 20, yoyo: true, duration: 85, ease: 'Back.easeOut' });
      this.tweens.add({ targets: spr, scaleX: 1.12, scaleY: 0.92, yoyo: true, duration: 85, ease: 'Sine.easeOut' });
      return;
    }
    if (kind === 'lance') {
      this.tweens.add({ targets: this, weaponKick: 28, yoyo: true, duration: 70, ease: 'Cubic.easeOut' });
      spr.setAngle(-4);
      this.tweens.add({ targets: spr, angle: 4, yoyo: true, duration: 70, ease: 'Sine.easeOut' });
      return;
    }
    if (kind === 'hammer') {
      spr.setAngle(-22);
      this.tweens.add({ targets: spr, angle: 26, yoyo: true, duration: 100, ease: 'Bounce.easeOut' });
      this.tweens.add({ targets: this, weaponKick: 10, yoyo: true, duration: 100, ease: 'Quad.easeIn' });
      return;
    }
    if (kind === 'staff') {
      this.tweens.add({
        targets: spr,
        alpha: 0.4,
        angle: 10,
        scale: 1.18,
        yoyo: true,
        repeat: 1,
        duration: 48,
        ease: 'Sine.easeInOut',
      });
      return;
    }
    if (kind === 'axe') {
      spr.setAngle(-28);
      this.tweens.add({ targets: spr, angle: 34, yoyo: true, duration: 95, ease: 'Back.easeOut' });
      this.tweens.add({ targets: this, weaponKick: 14, yoyo: true, duration: 95, ease: 'Sine.easeOut' });
      return;
    }
    if (kind === 'scythe') {
      spr.setAngle(-36);
      this.tweens.add({ targets: spr, angle: 40, yoyo: true, duration: 105, ease: 'Sine.easeOut' });
      return;
    }
    if (kind === 'daggers') {
      spr.setAngle(-14);
      this.tweens.add({ targets: spr, angle: 14, yoyo: true, repeat: 1, duration: 32, ease: 'Sine.easeOut' });
      this.tweens.add({ targets: this, weaponKick: 8, yoyo: true, repeat: 1, duration: 32, ease: 'Sine.easeOut' });
      return;
    }
    if (kind === 'greatsword') {
      spr.setAngle(-18);
      this.tweens.add({ targets: spr, angle: 28, yoyo: true, duration: 110, ease: 'Cubic.easeOut' });
      this.tweens.add({ targets: this, weaponKick: 12, yoyo: true, duration: 110, ease: 'Sine.easeOut' });
      return;
    }
    if (kind === 'rapier') {
      this.tweens.add({ targets: this, weaponKick: 22, yoyo: true, duration: 55, ease: 'Cubic.easeOut' });
      spr.setAngle(-6);
      this.tweens.add({ targets: spr, angle: 8, yoyo: true, duration: 55, ease: 'Sine.easeOut' });
      return;
    }
    // sword (classic / rustbrand / chainwhip / ai)
    spr.setAngle(-16);
    this.tweens.add({ targets: spr, angle: 22, yoyo: true, duration: 85, ease: 'Sine.easeOut' });
    this.tweens.add({ targets: this, weaponKick: 10, yoyo: true, duration: 85, ease: 'Sine.easeOut' });
  }

  private playAiStrike(contactX: number, contactY: number) {
    const y = this.toCourtY(contactY);
    if (this.aiWeaponAnimating || this.time.now - this.lastAiStrikeAt < 140) return;
    this.lastAiStrikeAt = this.time.now;
    const key = 'paddle.ai';
    for (const timer of this.aiStrikeTimers) timer.remove(false);
    this.aiStrikeTimers = [];
    this.tweens.killTweensOf(this.aiSprite);
    this.aiWeaponAnimating = true;
    if (reducedMotion()) {
      this.aiSprite.setTint(0xffb4a4);
      this.playEffect('effect.contact', contactX, y, 28);
      this.aiStrikeTimers.push(this.time.delayedCall(80, () => { this.aiSprite.clearTint(); this.aiWeaponAnimating = false; }));
      return;
    }
    const frameMs = 34;
    this.aiSprite.setFrame(resolveAtlasFrame(this, `${key}.strike_4`)).setTint(0xffffff);
    this.time.delayedCall(50, () => this.aiSprite.clearTint());
    this.playEffect('effect.contact', contactX, y, 28);
    playKenneyFx(this, 'strike', this.aiSprite.x - 18, this.aiSprite.y, 72);
    this.aiSprite.setAngle(0);
    this.tweens.add({ targets: this.aiSprite, angle: -16, yoyo: true, duration: 80, ease: 'Sine.easeOut' });
    this.aiStrikeTimers.push(this.time.delayedCall(frameMs, () => this.aiSprite.setFrame(resolveAtlasFrame(this, `${key}.strike_5`))));
    for (const [index, frame] of [`${key}.recover`, `${key}.recover_1`, `${key}.recover_2`].entries()) {
      this.aiStrikeTimers.push(this.time.delayedCall(frameMs * (2 + index), () => this.aiSprite.setFrame(resolveAtlasFrame(this, frame))));
    }
    this.aiStrikeTimers.push(this.time.delayedCall(frameMs * 5 + 16, () => {
      this.aiSprite.setFrame(resolveAtlasFrame(this, `${key}.idle`)).setAngle(0).setDisplaySize(WEAPON_DISPLAY_PX, WEAPON_DISPLAY_PX);
      this.aiWeaponAnimating = false;
    }));
  }

  // Enemy familiar in its perch — bobs idle, flares to its active pose while a skill is live.
  private updateAiFamiliar(active: boolean) {
    // Idle max=1 (same dual-panel trap as player). Active stays a 2-frame procedural bob.
    const frame = active
      ? loopAtlasFrame(this, `${ENEMY_PET_KEY}.active`, 150, 2)
      : loopAtlasFrame(this, `${ENEMY_PET_KEY}.idle`, 280, 1);
    this.aiFamiliarSprite.setFrame(frame);
    const oy = reducedMotion() ? 0 : Math.sin(this.time.now / 300) * (active ? 4 : 2);
    this.aiFamiliarSprite.setPosition(this.perchLayout.enemyX, Math.round(this.perchLayout.enemyY - FAMILIAR_SPRITE_LIFT + oy)).setDisplaySize(48, 48);
  }

  private playWeaponAbility(state: 'slow' | 'ability', withAudio = true) {
    const key = this.runtime.engine.paddleSkin.assetKey;
    if (withAudio) gameAudio.weaponAbility(this.runtime.engine.paddleSkin.id, state);
    for (const timer of this.strikeTimers) timer.remove(false);
    this.strikeTimers = [];
    this.weaponAnimating = true;
    this.playerSprite.setFrame(resolveAtlasFrame(this, `${key}.${state}`));
    if (!reducedMotion()) {
      const angle = state === 'slow' ? -8 : 8;
      this.tweens.killTweensOf(this.playerSprite);
      this.tweens.add({ targets: this.playerSprite, angle, scale: state === 'ability' ? 1.15 : 1.05, yoyo: true, duration: 130 });
    }
    this.strikeTimers.push(this.time.delayedCall(reducedMotion() ? 100 : 300, () => {
      this.playerSprite.setFrame(resolveAtlasFrame(this, `${key}.idle`)).setDisplaySize(WEAPON_DISPLAY_PX, WEAPON_DISPLAY_PX).setRotation(0).setAlpha(1);
      this.weaponAnimating = false;
    }));
  }

  private playFamiliar(state: 'cheer' | 'sad' | 'active', hopScale = 1) {
    const key = this.runtime.engine.familiar.previewAssetKey;
    this.familiarTimer?.remove(false);
    this.tweens.killTweensOf(this.familiarSprite);
    this.tweens.killTweensOf(this);
    this.familiarSprite.setFrame(resolveAtlasFrame(this, `${key}.${state}`)).setDisplaySize(52, 52);
    this.familiarReacting = true;
    this.familiarSprite.setRotation(0);
    if (reducedMotion()) {
      this.familiarHop = 0;
      this.familiarTimer = this.time.delayedCall(120, () => {
        this.familiarReacting = false;
        this.familiarSprite.setFrame(resolveAtlasFrame(this, `${key}.idle`)).setDisplaySize(52, 52);
      });
      return;
    }
    // Hop up for cheer/active, droop for sad — position follows the paddle each frame.
    const peak = (state === 'sad' ? -6 : state === 'active' ? 16 : 11) * hopScale;
    const repeat = state === 'active' ? 2 : 0;
    this.familiarHop = 0;
    this.tweens.add({ targets: this, familiarHop: peak, yoyo: true, repeat, duration: state === 'sad' ? 220 : 150, ease: 'Quad.easeOut', onComplete: () => { this.familiarHop = 0; } });
    const base = 52;
    this.familiarSprite.setDisplaySize(base, base);
    this.tweens.add({
      targets: this.familiarSprite,
      displayWidth: base * (state === 'sad' ? 0.9 : 1.2 * hopScale),
      displayHeight: base * (state === 'sad' ? 0.8 : 1.15 * hopScale),
      yoyo: true,
      repeat,
      duration: 150,
    });
    this.familiarTimer = this.time.delayedCall(360 + repeat * 300, () => {
      this.familiarReacting = false;
      this.familiarSprite.setFrame(resolveAtlasFrame(this, `${key}.idle`)).setDisplaySize(52, 52);
    });
  }

  private playFamiliarAbilityFeedback(abilityId: FamiliarAbilityId) {
    const feedback = FAMILIAR_ABILITY_FEEDBACK[abilityId];
    this.playFamiliar('active', feedback.hopScale);
    const point = this.familiarAbilityAnchor(feedback.anchor);
    if (!reducedMotion() && playKenneyFx(this, feedback.fx, point.x, point.y, feedback.size, 8, feedback.tint)) return;
    this.playEffect(feedback.frame, point.x, point.y, feedback.size, feedback.tint);
  }

  private familiarAbilityAnchor(anchor: 'self' | 'center' | 'rival' | 'net') {
    if (anchor === 'rival') return { x: this.perchLayout.enemyX, y: this.perchLayout.enemyY - FAMILIAR_SPRITE_LIFT };
    if (anchor === 'net') return { x: GAME_CENTER_X, y: Math.round(this.courtPlayHeight * 0.5) };
    if (anchor === 'center') return { x: GAME_CENTER_X, y: Math.round(this.courtPlayHeight * 0.42) };
    return { x: this.perchLayout.playerX, y: this.perchLayout.playerY - FAMILIAR_SPRITE_LIFT };
  }

  private playEffect(frame: string, x: number, y: number, size: number, tint?: number) {
    const kind = kenneyFxKindFromFrame(frame);
    if (kind && !reducedMotion() && playKenneyFx(this, kind, x, y, size, 7, tint)) return;
    const base = resolveAtlasFrame(this, frame);
    const frames = [base, `${base}_1`, `${base}_2`, `${base}_3`].filter((name, index) => index === 0 || this.textures.get('game-atlas').has(name));
    const effect = this.add.image(x, y, 'game-atlas', base).setDisplaySize(size, size).setDepth(7);
    if (tint !== undefined) effect.setTint(tint);
    if (reducedMotion()) {
      effect.setAlpha(0.7);
      this.time.delayedCall(70, () => effect.destroy());
      return;
    }
    frames.forEach((name, index) => {
      this.time.delayedCall(index * 38, () => { if (effect.active) effect.setFrame(name); });
    });
    this.tweens.add({ targets: effect, scale: size / 64 * 1.6, alpha: 0, duration: 180, onComplete: () => effect.destroy() });
  }

  private showActBrief(act: DailyActCard, actIndex: number) {
    this.lastAnnouncedAct = actIndex;
    this.actBanner?.destroy(true);
    const v = view(this);
    const portrait = v.portrait;
    const narrow = portrait || v.width <= 420;
    const bannerY = portrait ? 98 : 88;
    const wrap = narrow ? GAME_WIDTH - 36 : 560;
    const panelH = narrow ? 96 : 64;
    const overlay = this.add.container(GAME_CENTER_X, bannerY).setDepth(12);
    const panel = this.add.rectangle(0, 0, wrap, panelH, PIXEL.panel, 0.92).setStrokeStyle(1, 0xe8b830, 0.5);
    const heading = addUiText(this, 0, narrow ? -22 : -14, `ACT ${actIndex + 1}`, 'caption', {
      color: PIXEL.gold,
      fontStyle: 'bold',
      ...(narrow ? { fontSize: '15px' } : {}),
    }).setOrigin(0.5);
    const body = addUiText(this, 0, narrow ? 14 : 8, actBrief(act, actIndex), narrow ? 'caption' : 'micro', {
      color: PIXEL.cream,
      align: 'center',
      wordWrap: { width: wrap - 36 },
      lineSpacing: narrow ? 5 : 2,
      ...(narrow ? { fontSize: '13px' } : {}),
    }).setOrigin(0.5);
    overlay.add([panel, heading, body]);
    this.actBanner = overlay;
    if (reducedMotion()) {
        this.time.delayedCall(2800, () => {
          overlay.destroy(true);
          if (this.actBanner === overlay) delete this.actBanner;
        });
      return;
    }
    overlay.setAlpha(0);
    this.tweens.add({
      targets: overlay,
      alpha: 1,
      duration: 180,
      ease: 'Sine.Out',
      onComplete: () => {
        this.time.delayedCall(2600, () => {
          this.tweens.add({
            targets: overlay,
            alpha: 0,
            duration: 220,
            onComplete: () => {
              overlay.destroy(true);
              if (this.actBanner === overlay) delete this.actBanner;
            },
          });
        });
      },
    });
    sharpenSceneText(this);
  }

  private drawDailyRule(rule: string | undefined, stormCountdown: number) {
    const y = (value: number) => this.toCourtY(value);
    if (rule === 'runeBumpers') {
      this.graphics.fillStyle(0xfbbf24, 0.85);
      this.graphics.fillCircle(GAME_CENTER_X, y(130), 16);
      this.graphics.fillCircle(GAME_CENTER_X, y(370), 16);
    }
    if (rule === 'warpGates') {
      this.graphics.lineStyle(3, 0xa78bfa, 0.85);
      this.graphics.strokeCircle(280, y(120), 18);
      this.graphics.strokeCircle(520, y(380), 18);
    }
    if (rule === 'gravityWell') {
      this.graphics.lineStyle(2, 0x67e8f9, 0.35);
      this.graphics.strokeCircle(GAME_CENTER_X, y(GAME_HEIGHT / 2), 70);
    }
    if (rule === 'stormCourt') {
      this.graphics.lineStyle(2, 0x93c5fd, 0.65);
      this.graphics.lineBetween(GAME_CENTER_X - 20, y(60), GAME_CENTER_X + 10, y(90));
      this.graphics.lineStyle(1, 0x93c5fd, Math.max(0.2, 1 - stormCountdown / 4));
      this.graphics.strokeCircle(GAME_CENTER_X, y(78), 18);
    }
  }
}
