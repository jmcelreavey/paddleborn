import type Phaser from 'phaser';
import type { CritterCollection, CritterEffectTone } from '../../shared/RunEngine';
import { creatureLore, powerupLore } from '../../shared/catalogLore';
import type { CreatureType, PowerUpType } from '../../shared/types';
import { addUiText } from '../render/typography';
import { PIXEL, reducedMotion, UI } from '../render/theme';

const TONE_COLORS: Record<CritterEffectTone, string> = {
  buff: PIXEL.mint,
  debuff: PIXEL.danger,
  neutral: UI.goldSoft,
};

const TONE_TINTS: Record<CritterEffectTone, number> = {
  buff: 0x6ee7b7,
  debuff: 0xf87171,
  neutral: 0xfbbf24,
};

const TONE_EFFECTS: Record<CritterEffectTone, string> = {
  buff: 'effect.score',
  debuff: 'effect.damage',
  neutral: 'effect.contact',
};

export function critterFloatColor(collection: CritterCollection): string {
  if (collection.owner === 'ai') return PIXEL.danger;
  return TONE_COLORS[collection.tone];
}

export function critterFlashTint(collection: CritterCollection): number {
  if (collection.owner === 'ai') return 0xf87171;
  return TONE_TINTS[collection.tone];
}

export function critterEffectFrame(collection: CritterCollection): string {
  if (collection.owner === 'ai') return 'effect.damage';
  return TONE_EFFECTS[collection.tone];
}

function truncateLore(text: string, max = 52): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(' ');
  return `${lastSpace > 28 ? cut.slice(0, lastSpace) : cut}…`;
}

export function critterLoreSnippet(collection: CritterCollection): string | null {
  if (collection.owner === 'ai') return null;
  if (collection.kind === 'powerup') {
    return truncateLore(powerupLore(collection.type as PowerUpType));
  }
  return truncateLore(creatureLore(collection.type as CreatureType));
}

export class CritterFloatQueue {
  private stack = 0;
  private resetTimer?: Phaser.Time.TimerEvent;

  constructor(private readonly scene: Phaser.Scene) {}

  spawn(x: number, y: number, label: string, color: string, lore?: string | null) {
    const offset = this.stack * (reducedMotion() ? 12 : 18);
    this.stack += 1;
    this.resetTimer?.remove(false);
    this.resetTimer = this.scene.time.delayedCall(reducedMotion() ? 200 : 420, () => { this.stack = 0; });

    const text = addUiText(this.scene, x, y - offset, label, 'caption', {
      color,
      fontStyle: 'bold',
      fontSize: reducedMotion() ? '12px' : '14px',
      stroke: '#1c1410',
      strokeThickness: 3,
    }).setOrigin(0.5).setDepth(9);

    const targets: Phaser.GameObjects.Text[] = [text];
    let loreText: Phaser.GameObjects.Text | undefined;
    if (lore) {
      loreText = addUiText(this.scene, x, text.y + 14, lore, 'micro', {
        color: UI.inkMuted,
        fontSize: reducedMotion() ? '9px' : '10px',
        align: 'center',
        wordWrap: { width: 148 },
        stroke: '#1c1410',
        strokeThickness: 2,
      }).setOrigin(0.5, 0).setDepth(9).setAlpha(0.92);
      targets.push(loreText);
    }

    if (reducedMotion()) {
      this.scene.time.delayedCall(480, () => targets.forEach((entry) => entry.destroy()));
      return;
    }
    this.scene.tweens.add({
      targets,
      y: `-=${30}`,
      alpha: 0,
      scale: 1.05,
      duration: 540,
      ease: 'Cubic.easeOut',
      onComplete: () => targets.forEach((entry) => entry.destroy()),
    });
  }
}
