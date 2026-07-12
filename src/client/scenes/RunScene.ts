import { Scene } from 'phaser';
import * as Phaser from 'phaser';
import { ARENA_RULES, CONTRACTS, ENEMY_ARCHETYPES } from '../../shared/daily';
import { GAME_CENTER_X, GAME_HEIGHT, GAME_WIDTH, familiarPerchLayout, runControlBand, view, WEAPON_DISPLAY_PX } from '../layout';
import type { FamiliarPerchLayout } from '../layout';
import { drawCourt, drawQuietCourtOverlay } from '../render/assets';
import { RunHud } from '../render/runHud';
import { addUiText } from '../render/typography';
import { PIXEL, reducedMotion, sharpenSceneText, UI } from '../render/theme';
import { gameState } from '../state';
import type { ClientRunRuntime } from '../runRuntime';
import type { CritterCollection, RunSnapshot } from '../../shared/RunEngine';
import { gameAudio } from '../audio';
import { kenneyFxKindFromFrame, playKenneyFx } from '../fx/kenneyFx';

const ENEMY_PET_KEY = 'familiar.cindlet';
const FAMILIAR_SPRITE_LIFT = 22;
/** Matches ledger board center in drawFamiliarPerch (y + 28 + 5). */
const PERCH_SCORE_Y_OFFSET = 33;

export class RunScene extends Scene {
  private runtime!: ClientRunRuntime;
  private perchLayout!: FamiliarPerchLayout;
  private courtBackground!: Phaser.GameObjects.Graphics;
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
  private upHeld = false;
  private downHeld = false;
  private controlLeft = 708;
  private courtTop = 0;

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
    const v = view(this);
    this.perchLayout = familiarPerchLayout(v);
    const band = runControlBand(v);
    this.courtTop = 0;
    const portraitControls = band.active;
    this.controlLeft = portraitControls ? GAME_WIDTH : 708;
    if (portraitControls) {
      this.add.rectangle(GAME_WIDTH / 2, band.cy, GAME_WIDTH, band.height, 0x17100b).setDepth(-2);
      this.add.rectangle(GAME_WIDTH / 2, band.top + 2, GAME_WIDTH, 4, PIXEL.panel).setDepth(-1);
      addUiText(this, GAME_CENTER_X, band.top + 18, 'CONTROLS', 'micro', { color: UI.muted, fontStyle: 'bold' }).setOrigin(0.5).setDepth(7);
    }
    this.courtBackground = this.add.graphics().setDepth(-5);
    drawCourt(this.courtBackground, this.runtime.engine.court, GAME_WIDTH, GAME_HEIGHT, this.perchLayout);
    this.graphics = this.add.graphics();
    this.add.rectangle(GAME_CENTER_X, portraitControls ? 38 : 34, portraitControls ? GAME_WIDTH - 24 : 620, portraitControls ? 58 : 52, PIXEL.panel, 0.82).setStrokeStyle(1, 0xe8b830, 0.36).setDepth(7);
    this.runHud = new RunHud(this, GAME_CENTER_X, portraitControls ? 18 : 16, { compact: portraitControls, depth: 8 });
    this.playerSprite = this.add.image(0, 0, 'game-atlas', `${this.runtime.engine.paddleSkin.assetKey}.idle`).setDepth(5).setDisplaySize(WEAPON_DISPLAY_PX, WEAPON_DISPLAY_PX);
    this.aiSprite = this.add.image(0, 0, 'game-atlas', 'paddle.ai.idle').setFlipX(true).setDepth(5).setDisplaySize(WEAPON_DISPLAY_PX, WEAPON_DISPLAY_PX);
    this.aiWeaponAnimating = false;
    this.aiStrikeTimers = [];
    this.familiarSprite = this.add.image(this.perchLayout.playerX, this.perchLayout.playerY - FAMILIAR_SPRITE_LIFT, 'game-atlas', `${this.runtime.engine.familiar.previewAssetKey}.idle`).setDepth(6).setDisplaySize(52, 52);
    this.aiFamiliarSprite = this.add.image(this.perchLayout.enemyX, this.perchLayout.enemyY - FAMILIAR_SPRITE_LIFT, 'game-atlas', `${ENEMY_PET_KEY}.idle`).setFlipX(true).setDepth(6).setDisplaySize(48, 48);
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
      const buttonWidth = Math.min(118, (GAME_WIDTH - 48) / 3);
      const buttonHeight = Math.min(72, band.height - 48);
      const buttonFont = 15;
      const gap = 12;
      const rowY = band.cy + 8;
      const startX = (GAME_WIDTH - (buttonWidth * 3 + gap * 2)) / 2 + buttonWidth / 2;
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
      if (this.sceneTransitioning) return;
      if (pointer.y < this.courtTop || pointer.y >= GAME_HEIGHT) return;
      if (pointer.x >= this.controlLeft) return;
      if (!pointer.wasTouch || pointer.isDown) this.runtime.setPaddleTarget(pointer.y - this.courtTop);
    });
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.sceneTransitioning) return;
      if (pointer.y < this.courtTop || pointer.y >= GAME_HEIGHT) return;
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
    this.events.once('shutdown', () => {
      for (const event of ['pointermove', 'pointerdown', 'pointerup']) this.input.removeAllListeners(event);
      for (const event of ['keydown-UP', 'keyup-UP', 'keydown-W', 'keyup-W', 'keydown-DOWN', 'keyup-DOWN', 'keydown-S', 'keyup-S', 'keydown-M']) this.input.keyboard?.removeAllListeners(event);
    });
  }

  override update(_time: number, delta: number) {
    if (!this.runtime || this.sceneTransitioning) return;
    if (this.upHeld) this.runtime.movePaddleBy(-650 * delta / 1000);
    if (this.downHeld) this.runtime.movePaddleBy(650 * delta / 1000);
    this.runtime.advance(delta);
    const snapshot = this.runtime.engine.snapshot();
    const renderable = this.runtime.engine.getRenderable();
    const peakBallSpeed = renderable.balls.reduce((max, ball) => Math.max(max, Math.hypot(ball.vx, ball.vy)), 0);
    gameAudio.setIntensity(Math.max(snapshot.rallyHeatBand, Math.floor(snapshot.totalRoundsWon / 3), Math.min(5, Math.floor(peakBallSpeed / 2.5))));
    this.renderCourt();
    const act = this.runtime.engine.currentAct;
    const expedition = act ? `ACT ${snapshot.actIndex + 1} · ${ARENA_RULES[act.arenaRule].name} vs ${ENEMY_ARCHETYPES[act.enemyArchetype].name} · ${CONTRACTS[act.contract].name}: ${this.contractProgress(act.contract, snapshot.powerupsCollected, snapshot.actDamageTaken, snapshot.actElapsedMs)}` : '';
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
    this.playFamiliar('active');
  }

  private setSlow(active: boolean) {
    if (this.sceneTransitioning) return;
    this.runtime.setSlow(active);
    if (active) this.playWeaponAbility('slow');
  }

  private contractProgress(contract: string, powerups: number, damaged: boolean, elapsedMs: number) {
    if (contract === 'relicHunter') return `${powerups}/3 relics`;
    if (contract === 'survivor') return damaged ? 'damaged' : 'undamaged';
    if (contract === 'speedClear') return `${Math.ceil(Math.max(0, 90_000 - elapsedMs) / 1000)}s left`;
    return 'do not lose HP';
  }

  private renderCourt() {
    const renderable = this.runtime.engine.getRenderable();
    this.graphics.clear();
    drawQuietCourtOverlay(this.graphics, renderable.court, GAME_WIDTH, GAME_HEIGHT, this.perchLayout);
    this.graphics.lineStyle(4, PIXEL.ink, 1);
    this.graphics.strokeRect(4, 4, GAME_WIDTH - 8, GAME_HEIGHT - 8);
    this.drawDailyRule(renderable.dailyAct?.arenaRule, renderable.stormCountdown);
    this.playerSprite.setPosition(Math.round(renderable.player.x + 28 + this.weaponKick), Math.round(renderable.player.y + renderable.player.h / 2)).setDisplaySize(WEAPON_DISPLAY_PX, WEAPON_DISPLAY_PX);
    if (!this.weaponAnimating) this.playerSprite.setFrame(this.loopFrame(`${this.runtime.engine.paddleSkin.assetKey}.idle`, 4, 140));
    this.aiSprite.setPosition(Math.round(renderable.ai.x - 14), Math.round(renderable.ai.y + renderable.ai.h / 2)).setDisplaySize(WEAPON_DISPLAY_PX, WEAPON_DISPLAY_PX);
    if (!this.aiWeaponAnimating) this.aiSprite.setFrame(this.loopFrame('paddle.ai.idle', 4, 160));
    this.updateAiFamiliar(renderable.aiSkillPulse || renderable.aiFocusActive);
    if (renderable.aiSkillPulse) {
      this.graphics.lineStyle(2, 0xf87171, 0.7);
      this.graphics.strokeCircle(this.perchLayout.enemyX, this.perchLayout.enemyY - FAMILIAR_SPRITE_LIFT, 24);
    }
    if (renderable.aiShield) {
      this.graphics.lineStyle(2, 0xfacc15, 0.8);
      this.graphics.strokeRect(renderable.ai.x - 4, renderable.ai.y - 4, renderable.ai.w + 8, renderable.ai.h + 8);
    }
    if (renderable.wardenWarning) {
      this.graphics.lineStyle(1, 0xfacc15, 0.55);
      this.graphics.strokeCircle(renderable.ai.x + renderable.ai.w / 2, renderable.ai.y + renderable.ai.h / 2, 24);
    }
    if (renderable.hexWarning) {
      this.graphics.lineStyle(1, 0xa78bfa, 0.5);
      this.graphics.strokeCircle(renderable.ai.x + renderable.ai.w / 2, renderable.ai.y + renderable.ai.h / 2, 36);
    }
    if (renderable.hexPulse) {
      this.graphics.lineStyle(2, 0xa78bfa, 0.8);
      this.graphics.strokeCircle(renderable.ai.x + renderable.ai.w / 2, renderable.ai.y + renderable.ai.h / 2, 28);
    }
    if (renderable.splitterWarning) {
      const ball = renderable.balls[0];
      if (ball) {
        this.graphics.lineStyle(1, 0xef4444, 0.7);
        this.graphics.strokeCircle(ball.x, ball.y, ball.r + 10);
      }
    }
    for (const ball of renderable.balls) {
      const previousVx = this.previousBallVx.get(ball);
      const nearPlayer = ball.x <= renderable.player.x + renderable.player.w + ball.r + 12;
      const nearAI = ball.x >= renderable.ai.x - ball.r - 12;
      if (previousVx !== undefined && previousVx < 0 && ball.vx > 0 && nearPlayer) {
        const band = this.runtime.engine.snapshot().rallyHeatBand;
        this.playWeaponStrike(band, ball.x, ball.y);
        gameAudio.hit(this.runtime.engine.paddleSkin.id, band);
        if (!reducedMotion()) this.cameras.main.shake(45 + band * 14, 0.0018 + band * 0.0012);
      }
      if (previousVx !== undefined && previousVx > 0 && ball.vx < 0 && nearAI) {
        this.playAiStrike(ball.x, ball.y);
        gameAudio.enemyHit();
      }
      this.previousBallVx.set(ball, ball.vx);
    }
    this.syncSprites(renderable.balls, this.ballSprites, () => this.loopFrame(renderable.ballSkin.assetKey, 4, 120), 32);
    this.animateCollectedCritters(this.runtime.engine.drainCritterCollections());
    this.syncSprites(renderable.powerUps, this.powerUpSprites, (powerUp) => this.loopFrame(`powerup.${powerUp.type}.idle`, 2, 200), 48, true);
    this.syncSprites(renderable.creatures, this.creatureSprites, (creature) => this.loopFrame(`creature.${creature.type}.idle`, 2, 220), 52, true);
    if (renderable.timePoolActive) {
      const x = renderable.player.x + renderable.player.w + 58;
      const y = renderable.player.y + renderable.player.h / 2;
      this.graphics.lineStyle(2, 0x34d399, 0.7);
      this.graphics.strokeCircle(x, y, 90);
    }
    if (renderable.slowmoActive) {
      this.graphics.fillStyle(0x3b82f6, 0.08);
      this.graphics.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    }
    const aim = this.runtime.engine.getAimPreview();
    if (aim) {
      const x = renderable.player.x + renderable.player.w + 6;
      const length = 36;
      const endX = x + Math.cos(aim.angle) * length;
      const endY = aim.y + Math.sin(aim.angle) * length;
      this.graphics.lineStyle(2, Number.parseInt(renderable.paddleSkin.color.replace('#', '0x'), 16), 0.8);
      this.graphics.lineBetween(x, aim.y, endX, endY);
      this.graphics.lineBetween(endX, endY, endX - Math.cos(aim.angle - 0.4) * 8, endY - Math.sin(aim.angle - 0.4) * 8);
      this.graphics.lineBetween(endX, endY, endX - Math.cos(aim.angle + 0.4) * 8, endY - Math.sin(aim.angle + 0.4) * 8);
    }
    this.updateFamiliar();
  }

  private loopFrame(base: string, count: number, ms = 160) {
    if (reducedMotion() || count <= 1) return base;
    const index = Math.floor(this.time.now / ms) % count;
    return index === 0 ? base : `${base}_${index}`;
  }

  // Familiar lives in the court-side perch alcove — fixed, readable, out of the paddle lane.
  private updateFamiliar() {
    const key = this.runtime.engine.familiar.previewAssetKey;
    if (!this.familiarReacting) this.familiarSprite.setFrame(this.loopFrame(`${key}.idle`, 2, 280));
    const id = this.runtime.engine.familiar.id;
    let oy = 0, rot = 0;
    if (!reducedMotion() && !this.familiarReacting) {
      const now = this.time.now;
      if (id === 'wispit' || id === 'moonmote') { oy = Math.sin(now / 420) * 3; rot = Math.sin(now / 680) * 0.07; }
      else if (id === 'cindlet' || id === 'voltkit') oy = -Math.abs(Math.sin(now / 240) * 3);
      else oy = Math.sin(now / 500) * 2;
    }
    this.familiarSprite.setPosition(this.perchLayout.playerX, Math.round(this.perchLayout.playerY - FAMILIAR_SPRITE_LIFT + oy - this.familiarHop)).setRotation(rot);
  }

  private syncSprites<T extends object & { x: number; y: number }>(actors: T[], sprites: Map<object, Phaser.GameObjects.Image>, frame: (actor: T) => string, size: number, roam = false) {
    const active = new Set<object>();
    for (const actor of actors) {
      active.add(actor);
      let sprite = sprites.get(actor);
      if (!sprite) {
        sprite = this.add.image(actor.x, actor.y, 'game-atlas', frame(actor)).setDisplaySize(size, size).setDepth(4);
        sprites.set(actor, sprite);
      }
      const phase = actor.y * 0.07;
      const roamX = roam ? Math.sin(this.time.now / 360 + phase) * 3 : 0;
      const roamY = roam ? Math.cos(this.time.now / 430 + phase) * 2 : 0;
      sprite.setPosition(Math.round(actor.x + roamX), Math.round(actor.y + roamY));
    }
    for (const [actor, sprite] of sprites) if (!active.has(actor)) { sprite.destroy(); sprites.delete(actor); }
  }

  private animateCollectedCritters(collections: CritterCollection[]) {
    for (const collection of collections) {
      const sprites = collection.kind === 'powerup' ? this.powerUpSprites : this.creatureSprites;
      const sprite = sprites.get(collection.actor);
      if (!sprite) continue;
      sprites.delete(collection.actor);
      const forEnemy = collection.owner === 'ai';
      gameAudio.collectOrb(collection.kind, collection.type, collection.hostile || forEnemy);
      sprite.setFrame(`${collection.kind}.${collection.type}.${forEnemy || collection.hostile ? 'angry' : 'happy'}`).setDepth(7);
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
      this.playEffect('effect.damage', 52, snapshot.hp * 40 + 80, 60);
      if (!reducedMotion()) this.cameras.main.shake(70, 0.006);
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
      this.playEffect('effect.contact', contactX, contactY, 30 + band * 7);
      this.strikeTimers.push(this.time.delayedCall(80, () => { this.playerSprite.clearTint(); this.weaponAnimating = false; }));
      return;
    }
    const frameMs = 34;
    const follow = `${key}.strike_5`;
    const recoverFrames = [`${key}.recover`, `${key}.recover_1`, `${key}.recover_2`];
    this.playerSprite.setFrame(`${key}.strike_4`).setTint(0xffffff);
    this.time.delayedCall(50, () => this.playerSprite.clearTint());
    this.playEffect('effect.contact', contactX, contactY, 30 + band * 7);
    if (band >= 3) this.playEffect('effect.heat', contactX, contactY, 20 + band * 6);
    const px = this.playerSprite.x + 18;
    const py = this.playerSprite.y;
    if (!playKenneyFx(this, 'strike', px, py, 80)) this.playEffect('effect.contact', px, py, 36);
    this.strikeTimers.push(this.time.delayedCall(frameMs, () => this.playerSprite.setFrame(follow)));
    if (id === 'aegis') this.tweens.add({ targets: this, weaponKick: 18, yoyo: true, duration: 80, ease: 'Back.easeOut' });
    else if (id === 'lance') this.tweens.add({ targets: this, weaponKick: 24, yoyo: true, duration: 70, ease: 'Cubic.easeOut' });
    else if (id === 'matrix') { this.playerSprite.setAngle(-8); this.tweens.add({ targets: this.playerSprite, angle: 18, yoyo: true, duration: 90, ease: 'Sine.easeOut' }); }
    else if (id === 'royal') this.tweens.add({ targets: this.playerSprite, alpha: 0.45, angle: 8, yoyo: true, repeat: 1, duration: 45, ease: 'Sine.easeInOut' });
    else if (id === 'inferno') { this.playerSprite.setAngle(-20); this.tweens.add({ targets: this.playerSprite, angle: 28, yoyo: true, duration: 90, ease: 'Back.easeOut' }); }
    else if (id === 'scythe') { this.playerSprite.setAngle(-24); this.tweens.add({ targets: this.playerSprite, angle: 32, yoyo: true, duration: 95, ease: 'Sine.easeOut' }); }
    else if (id === 'twin') { this.playerSprite.setAngle(-12); this.tweens.add({ targets: this.playerSprite, angle: 12, yoyo: true, repeat: 1, duration: 35, ease: 'Sine.easeOut' }); }
    else { this.playerSprite.setAngle(-14); this.tweens.add({ targets: this.playerSprite, angle: 20, yoyo: true, duration: 85, ease: 'Sine.easeOut' }); }
    recoverFrames.forEach((frame, index) => {
      this.strikeTimers.push(this.time.delayedCall(frameMs * (2 + index), () => this.playerSprite.setFrame(frame)));
    });
    this.strikeTimers.push(this.time.delayedCall(frameMs * (2 + recoverFrames.length) + 16, () => {
      this.weaponKick = 0;
      this.playerSprite.setFrame(`${key}.idle`).setAngle(0).setAlpha(1).setDisplaySize(WEAPON_DISPLAY_PX, WEAPON_DISPLAY_PX);
      this.weaponAnimating = false;
    }));
  }

  private playAiStrike(contactX: number, contactY: number) {
    if (this.aiWeaponAnimating || this.time.now - this.lastAiStrikeAt < 140) return;
    this.lastAiStrikeAt = this.time.now;
    const key = 'paddle.ai';
    for (const timer of this.aiStrikeTimers) timer.remove(false);
    this.aiStrikeTimers = [];
    this.tweens.killTweensOf(this.aiSprite);
    this.aiWeaponAnimating = true;
    if (reducedMotion()) {
      this.aiSprite.setTint(0xffb4a4);
      this.playEffect('effect.contact', contactX, contactY, 28);
      this.aiStrikeTimers.push(this.time.delayedCall(80, () => { this.aiSprite.clearTint(); this.aiWeaponAnimating = false; }));
      return;
    }
    const frameMs = 34;
    this.aiSprite.setFrame(`${key}.strike_4`).setTint(0xffffff);
    this.time.delayedCall(50, () => this.aiSprite.clearTint());
    this.playEffect('effect.contact', contactX, contactY, 28);
    playKenneyFx(this, 'strike', this.aiSprite.x - 18, this.aiSprite.y, 72);
    this.aiSprite.setAngle(0);
    this.tweens.add({ targets: this.aiSprite, angle: -16, yoyo: true, duration: 80, ease: 'Sine.easeOut' });
    this.aiStrikeTimers.push(this.time.delayedCall(frameMs, () => this.aiSprite.setFrame(`${key}.strike_5`)));
    for (const [index, frame] of [`${key}.recover`, `${key}.recover_1`, `${key}.recover_2`].entries()) {
      this.aiStrikeTimers.push(this.time.delayedCall(frameMs * (2 + index), () => this.aiSprite.setFrame(frame)));
    }
    this.aiStrikeTimers.push(this.time.delayedCall(frameMs * 5 + 16, () => {
      this.aiSprite.setFrame(`${key}.idle`).setAngle(0).setDisplaySize(WEAPON_DISPLAY_PX, WEAPON_DISPLAY_PX);
      this.aiWeaponAnimating = false;
    }));
  }

  // Enemy familiar in its perch — bobs idle, flares to its active pose while a skill is live.
  private updateAiFamiliar(active: boolean) {
    const frame = active ? this.loopFrame(`${ENEMY_PET_KEY}.active`, 2, 150) : this.loopFrame(`${ENEMY_PET_KEY}.idle`, 2, 280);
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
    this.playerSprite.setFrame(`${key}.${state}`);
    if (!reducedMotion()) {
      const angle = state === 'slow' ? -8 : 8;
      this.tweens.killTweensOf(this.playerSprite);
      this.tweens.add({ targets: this.playerSprite, angle, scale: state === 'ability' ? 1.15 : 1.05, yoyo: true, duration: 130 });
    }
    this.strikeTimers.push(this.time.delayedCall(reducedMotion() ? 100 : 300, () => {
      this.playerSprite.setFrame(`${key}.idle`).setDisplaySize(WEAPON_DISPLAY_PX, WEAPON_DISPLAY_PX).setRotation(0).setAlpha(1);
      this.weaponAnimating = false;
    }));
  }

  private playFamiliar(state: 'cheer' | 'sad' | 'active') {
    const key = this.runtime.engine.familiar.previewAssetKey;
    this.familiarTimer?.remove(false);
    this.tweens.killTweensOf(this.familiarSprite);
    this.tweens.killTweensOf(this);
    this.familiarSprite.setFrame(`${key}.${state}`);
    this.familiarReacting = true;
    this.familiarSprite.setRotation(0);
    if (reducedMotion()) {
      this.familiarHop = 0;
      this.familiarTimer = this.time.delayedCall(120, () => { this.familiarReacting = false; this.familiarSprite.setFrame(`${key}.idle`).setScale(52 / 64); });
      return;
    }
    // Hop up for cheer/active, droop for sad — position follows the paddle each frame.
    const peak = state === 'sad' ? -6 : state === 'active' ? 16 : 11;
    const repeat = state === 'active' ? 2 : 0;
    this.familiarHop = 0;
    this.tweens.add({ targets: this, familiarHop: peak, yoyo: true, repeat, duration: state === 'sad' ? 220 : 150, ease: 'Quad.easeOut', onComplete: () => { this.familiarHop = 0; } });
    const baseScale = 52 / 64;
    this.familiarSprite.setScale(baseScale);
    this.tweens.add({ targets: this.familiarSprite, scaleX: baseScale * (state === 'sad' ? 0.9 : 1.2), scaleY: baseScale * (state === 'sad' ? 0.8 : 1.15), yoyo: true, repeat, duration: 150 });
    this.familiarTimer = this.time.delayedCall(360 + repeat * 300, () => { this.familiarReacting = false; this.familiarSprite.setFrame(`${key}.idle`).setScale(baseScale); });
  }

  private playEffect(frame: string, x: number, y: number, size: number) {
    const kind = kenneyFxKindFromFrame(frame);
    if (kind && !reducedMotion() && playKenneyFx(this, kind, x, y, size)) return;
    const frames = [frame, `${frame}_1`, `${frame}_2`, `${frame}_3`];
    const effect = this.add.image(x, y, 'game-atlas', frame).setDisplaySize(size, size).setDepth(7);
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

  private drawDailyRule(rule: string | undefined, stormCountdown: number) {
    if (rule === 'runeBumpers') {
      this.graphics.fillStyle(0xfbbf24, 0.85);
      this.graphics.fillCircle(GAME_CENTER_X, 130, 16);
      this.graphics.fillCircle(GAME_CENTER_X, 370, 16);
    }
    if (rule === 'warpGates') {
      this.graphics.lineStyle(3, 0xa78bfa, 0.85);
      this.graphics.strokeCircle(280, 120, 18);
      this.graphics.strokeCircle(520, 380, 18);
    }
    if (rule === 'gravityWell') {
      this.graphics.lineStyle(2, 0x67e8f9, 0.35);
      this.graphics.strokeCircle(GAME_CENTER_X, GAME_HEIGHT / 2, 70);
    }
    if (rule === 'stormCourt') {
      this.graphics.lineStyle(2, 0x93c5fd, 0.65);
      this.graphics.lineBetween(GAME_CENTER_X - 20, 60, GAME_CENTER_X + 10, 90);
      this.graphics.lineStyle(1, 0x93c5fd, Math.max(0.2, 1 - stormCountdown / 4));
      this.graphics.strokeCircle(GAME_CENTER_X, 78, 18);
    }
  }
}
