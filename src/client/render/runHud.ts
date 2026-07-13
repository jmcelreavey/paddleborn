import type Phaser from 'phaser';
import { COIN_FRAME } from './brand';
import { addUiText } from './typography';
import { PIXEL, UI } from './theme';

export type RunHudValues = {
  hp: number;
  maxHp: number;
  coins: number;
  hasShield: boolean;
  round: number;
  winStreak: number;
  rallyHeat: number;
  rallyHeatMultiplier: number;
  nextHeat: number;
};

type RunHudOpts = {
  compact?: boolean;
  depth?: number;
};

const HEART_FRAME_FULL = 'powerup.heart.happy';
const HEART_FRAME_EMPTY = 'powerup.heart.idle';
const SHIELD_FRAME = 'powerup.shield.idle';
const COIN_GAP = 5;

export class RunHud {
  private readonly scene: Phaser.Scene;
  private readonly compact: boolean;
  private readonly root: Phaser.GameObjects.Container;
  private readonly hearts: Phaser.GameObjects.Image[] = [];
  private readonly heartRow: Phaser.GameObjects.Container;
  private readonly coinIcon: Phaser.GameObjects.Image;
  private readonly coinText: Phaser.GameObjects.Text;
  private readonly shieldIcon: Phaser.GameObjects.Image;
  private readonly roundText: Phaser.GameObjects.Text;
  private readonly streakText: Phaser.GameObjects.Text;
  private readonly heatBar: Phaser.GameObjects.Graphics;
  private readonly heatText: Phaser.GameObjects.Text;
  private readonly expeditionText: Phaser.GameObjects.Text;

  constructor(scene: Phaser.Scene, centerX: number, y: number, opts: RunHudOpts = {}) {
    this.scene = scene;
    this.compact = opts.compact ?? false;
    const depth = opts.depth ?? 8;
    const icon = this.compact ? 16 : 18;
    const heartGap = this.compact ? 2 : 3;

    this.heartRow = scene.add.container(0, 0);
    this.coinIcon = scene.add.image(0, 0, 'game-atlas', COIN_FRAME).setDisplaySize(icon, icon);
    this.coinText = addUiText(scene, 0, 0, '0', 'caption', {
      color: UI.goldSoft,
      fontStyle: 'bold',
      fontSize: this.compact ? '13px' : '14px',
    }).setOrigin(0, 0.5);
    this.shieldIcon = scene.add.image(0, 0, 'game-atlas', SHIELD_FRAME).setDisplaySize(icon, icon);
    this.roundText = addUiText(scene, 0, 0, 'R1', 'micro', {
      color: PIXEL.cream,
      fontStyle: 'bold',
      fontSize: this.compact ? '12px' : '13px',
    }).setOrigin(0, 0.5);
    this.streakText = addUiText(scene, 0, 0, '×0', 'micro', {
      color: UI.accentSoft,
      fontStyle: 'bold',
      fontSize: this.compact ? '12px' : '13px',
    }).setOrigin(0, 0.5);
    this.heatBar = scene.add.graphics();
    this.heatText = addUiText(scene, 0, 0, '0', 'micro', {
      color: UI.gold,
      fontSize: this.compact ? '11px' : '12px',
    }).setOrigin(0, 0.5);
    this.expeditionText = addUiText(scene, 0, 0, '', 'micro', {
      color: UI.muted,
      fontSize: this.compact ? '11px' : '12px',
      align: 'center',
    }).setOrigin(0.5, 0);

    this.root = scene.add.container(centerX, y, [
      this.heartRow,
      this.coinIcon,
      this.coinText,
      this.shieldIcon,
      this.roundText,
      this.streakText,
      this.heatBar,
      this.heatText,
      this.expeditionText,
    ]).setDepth(depth);

    this.layoutHearts(3, heartGap, icon);
    this.layoutRow();
  }

  update(values: RunHudValues, expedition = '') {
    this.syncHearts(values.maxHp, values.hp);
    this.coinText.setText(String(values.coins));
    this.shieldIcon.setAlpha(values.hasShield ? 1 : 0.28).setTint(values.hasShield ? 0xffffff : 0x888888);
    this.roundText.setText(`R${values.round}`);
    this.streakText.setText(`×${values.winStreak}`).setAlpha(values.winStreak > 0 ? 1 : 0.45);
    this.drawHeatBar(values.rallyHeat, values.rallyHeatMultiplier, values.nextHeat);
    this.expeditionText.setText(expedition);
    this.expeditionText.setVisible(Boolean(expedition));
    this.layoutRow();
  }

  flashHeat() {
    this.heatText.setTint(0xfbbf24);
    this.scene.time.delayedCall(120, () => this.heatText.clearTint());
  }

  flashHearts(kind: 'gain' | 'loss' = 'gain') {
    const tint = kind === 'gain' ? 0x6ee7b7 : 0xf87171;
    for (const heart of this.hearts) {
      if (heart.alpha < 0.5) continue;
      heart.setTint(tint);
    }
    this.scene.time.delayedCall(160, () => {
      for (const heart of this.hearts) heart.clearTint();
    });
  }

  destroy() {
    this.root.destroy(true);
  }

  private syncHearts(maxHp: number, hp: number) {
    const icon = this.compact ? 16 : 18;
    const gap = this.compact ? 2 : 3;
    if (this.hearts.length !== maxHp) this.layoutHearts(maxHp, gap, icon);
    for (let index = 0; index < this.hearts.length; index += 1) {
      const heart = this.hearts[index]!;
      const filled = index < hp;
      heart.setFrame(filled ? HEART_FRAME_FULL : HEART_FRAME_EMPTY);
      heart.setAlpha(filled ? 1 : 0.38);
      heart.clearTint();
      if (filled) heart.setTint(0xffb4c8);
    }
  }

  private layoutHearts(count: number, gap: number, icon: number) {
    while (this.hearts.length < count) {
      const heart = this.scene.add.image(0, 0, 'game-atlas', HEART_FRAME_FULL).setDisplaySize(icon, icon);
      this.hearts.push(heart);
      this.heartRow.add(heart);
    }
    while (this.hearts.length > count) {
      const heart = this.hearts.pop();
      heart?.destroy();
    }
    const rowWidth = count * icon + Math.max(0, count - 1) * gap;
    for (let index = 0; index < this.hearts.length; index += 1) {
      const heart = this.hearts[index]!;
      heart.setPosition(-rowWidth / 2 + icon / 2 + index * (icon + gap), 0);
    }
  }

  private layoutRow() {
    const gap = this.compact ? 12 : 16;
    const sectionGap = this.compact ? 18 : 22;
    const icon = this.compact ? 16 : 18;
    const heatBarW = this.compact ? 40 : 48;

    const heartBounds = this.heartRow.getBounds();
    const heartW = heartBounds.width || icon;
    const coinW = icon + COIN_GAP + this.coinText.width;
    const shieldW = icon;
    const roundW = this.roundText.width;
    const streakW = this.streakText.width;
    const heatW = heatBarW + 6 + this.heatText.width;
    const rowW = heartW + sectionGap + coinW + gap + shieldW + gap + roundW + gap + streakW + sectionGap + heatW;
    let x = -rowW / 2;

    this.heartRow.setPosition(x + heartW / 2, 0);
    x += heartW + sectionGap;

    this.coinIcon.setPosition(x + icon / 2, 0);
    this.coinText.setPosition(x + icon + COIN_GAP, 0);
    x += coinW + gap;

    this.shieldIcon.setPosition(x + shieldW / 2, 0);
    x += shieldW + gap;

    this.roundText.setPosition(x, 0);
    x += roundW + gap;

    this.streakText.setPosition(x, 0);
    x += streakW + sectionGap;

    const heatX = x;
    this.heatBar.setPosition(heatX, 0);
    this.heatText.setPosition(heatX + heatBarW + 6, 0);

    this.expeditionText.setPosition(0, this.compact ? 20 : 22);
  }

  private drawHeatBar(heat: number, multiplier: number, nextHeat: number) {
    const heatBarW = this.compact ? 40 : 48;
    const heatBarH = 6;
    const fill = Math.min(1, heat / 12);
    const band = Math.min(4, Math.floor(heat / 3));
    const fillColors = [0x6b7280, 0xfbbf24, 0xf97316, 0xef4444, 0xa855f7];
    const fillColor = fillColors[band] ?? 0xfbbf24;

    this.heatBar.clear();
    this.heatBar.fillStyle(0x1a1210, 0.85);
    this.heatBar.fillRoundedRect(0, -heatBarH / 2, heatBarW, heatBarH, 2);
    this.heatBar.lineStyle(1, 0xe8b830, 0.45);
    this.heatBar.strokeRoundedRect(0, -heatBarH / 2, heatBarW, heatBarH, 2);
    if (fill > 0) {
      this.heatBar.fillStyle(fillColor, 0.95);
      this.heatBar.fillRoundedRect(0, -heatBarH / 2, Math.max(2, heatBarW * fill), heatBarH, 2);
    }
    this.heatText.setText(`${heat} ×${multiplier.toFixed(2)} → ${nextHeat}`);
  }
}
