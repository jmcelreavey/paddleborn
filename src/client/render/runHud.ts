import type Phaser from 'phaser';
import { COIN_FRAME } from './brand';
import { addUiText } from './typography';
import { PIXEL, UI } from './theme';
import { runHudMetrics, type RunHudMetrics } from './runHudMetrics';

export type { RunHudMetrics } from './runHudMetrics';
export { runHudMetrics } from './runHudMetrics';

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
  /** Portrait / mobile — larger icons & type for glanceability after FIT scale-down. */
  compact?: boolean;
  depth?: number;
};

const HEART_FRAME_FULL = 'powerup.heart.happy';
const HEART_FRAME_EMPTY = 'powerup.heart.idle';
const SHIELD_FRAME = 'powerup.shield.idle';

export class RunHud {
  private readonly scene: Phaser.Scene;
  private readonly compact: boolean;
  private readonly metrics: RunHudMetrics;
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
    this.metrics = runHudMetrics(this.compact);
    const depth = opts.depth ?? 8;
    const { icon, coinFont, roundFont, streakFont, heatFont, expeditionFont } = this.metrics;

    this.heartRow = scene.add.container(0, 0);
    this.coinIcon = scene.add.image(0, 0, 'game-atlas', COIN_FRAME).setDisplaySize(icon, icon);
    this.coinText = addUiText(scene, 0, 0, '0', 'caption', {
      color: UI.goldSoft,
      fontStyle: 'bold',
      fontSize: coinFont,
    }).setOrigin(0, 0.5);
    this.shieldIcon = scene.add.image(0, 0, 'game-atlas', SHIELD_FRAME).setDisplaySize(icon, icon);
    this.roundText = addUiText(scene, 0, 0, 'R1', 'heading', {
      color: PIXEL.cream,
      fontStyle: 'bold',
      fontSize: roundFont,
    }).setOrigin(0, 0.5);
    this.streakText = addUiText(scene, 0, 0, '×0', 'heading', {
      color: UI.accentSoft,
      fontStyle: 'bold',
      fontSize: streakFont,
    }).setOrigin(0, 0.5);
    this.heatBar = scene.add.graphics();
    this.heatText = addUiText(scene, 0, 0, '0', 'caption', {
      color: UI.gold,
      fontStyle: 'bold',
      fontSize: heatFont,
    }).setOrigin(0, 0.5);
    this.expeditionText = addUiText(scene, 0, 0, '', 'micro', {
      color: UI.muted,
      fontSize: expeditionFont,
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

    this.layoutHearts(3, this.metrics.heartGap, icon);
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
    const { icon, heartGap } = this.metrics;
    if (this.hearts.length !== maxHp) this.layoutHearts(maxHp, heartGap, icon);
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
    const { icon, gap, coinGap, heatBarW, heatTextGap, expeditionY } = this.metrics;

    const heartBounds = this.heartRow.getBounds();
    const heartW = heartBounds.width || icon;
    const coinW = icon + coinGap + this.coinText.width;
    const shieldW = icon;
    const roundW = this.roundText.width;
    const streakW = this.streakText.width;
    const heatW = heatBarW + heatTextGap + this.heatText.width;
    // Even gaps between every cluster — no oversized sectionGap that orphans heat/score.
    const rowW = heartW + gap + coinW + gap + shieldW + gap + roundW + gap + streakW + gap + heatW;
    let x = -rowW / 2;

    this.heartRow.setPosition(x + heartW / 2, 0);
    x += heartW + gap;

    this.coinIcon.setPosition(x + icon / 2, 0);
    this.coinText.setPosition(x + icon + coinGap, 0);
    x += coinW + gap;

    this.shieldIcon.setPosition(x + shieldW / 2, 0);
    x += shieldW + gap;

    this.roundText.setPosition(x, 0);
    x += roundW + gap;

    this.streakText.setPosition(x, 0);
    x += streakW + gap;

    const heatX = x;
    this.heatBar.setPosition(heatX, 0);
    this.heatText.setPosition(heatX + heatBarW + heatTextGap, 0);

    this.expeditionText.setPosition(0, expeditionY);
  }

  private drawHeatBar(heat: number, multiplier: number, nextHeat: number) {
    const { heatBarW, heatBarH } = this.metrics;
    const fill = Math.min(1, heat / 12);
    const band = Math.min(4, Math.floor(heat / 3));
    const fillColors = [0x6b7280, 0xfbbf24, 0xf97316, 0xef4444, 0xa855f7];
    const fillColor = fillColors[band] ?? 0xfbbf24;
    const radius = Math.min(3, heatBarH / 2);

    this.heatBar.clear();
    this.heatBar.fillStyle(0x1a1210, 0.9);
    this.heatBar.fillRoundedRect(0, -heatBarH / 2, heatBarW, heatBarH, radius);
    this.heatBar.lineStyle(1.5, 0xe8b830, 0.55);
    this.heatBar.strokeRoundedRect(0, -heatBarH / 2, heatBarW, heatBarH, radius);
    if (fill > 0) {
      this.heatBar.fillStyle(fillColor, 0.95);
      this.heatBar.fillRoundedRect(0, -heatBarH / 2, Math.max(2, heatBarW * fill), heatBarH, radius);
    }
    this.heatText.setText(`${heat} ×${multiplier.toFixed(2)} → ${nextHeat}`);
  }
}
