import type Phaser from 'phaser';
import { achievementById } from '../../shared/achievements';
import { GAME_WIDTH } from '../layout';
import { resolveAtlasFrame } from './atlasFrame';
import { addUiText, fitUiTextWidth } from './typography';
import { PIXEL, reducedMotion, sharpenSceneText, UI } from './theme';

const TOAST_DEPTH = 15;
const DISPLAY_MS = 2500;
const MARGIN_X = 14;
const MARGIN_Y = 58;

type AchievementToastQueue = {
  pending: string[];
  active: Phaser.GameObjects.Container | undefined;
  showing: boolean;
};

const queues = new WeakMap<Phaser.Scene, AchievementToastQueue>();

function getQueue(scene: Phaser.Scene): AchievementToastQueue {
  let queue = queues.get(scene);
  if (!queue) {
    queue = { pending: [], active: undefined, showing: false };
    queues.set(scene, queue);
    scene.events.once('shutdown', () => {
      queue!.active?.destroy(true);
      queue!.pending = [];
      queue!.showing = false;
      queues.delete(scene);
    });
  }
  return queue;
}

function createToast(scene: Phaser.Scene, achievementId: string): Phaser.GameObjects.Container | null {
  const achievement = achievementById(achievementId);
  if (!achievement) return null;

  const iconSize = 34;
  const padX = 12;
  const padY = 10;
  const textX = padX + iconSize + 10;
  const label = addUiText(scene, 0, -10, 'LEDGER REMEMBERS', 'micro', {
    color: UI.muted,
    fontStyle: 'bold',
  }).setOrigin(0, 0.5);
  const name = fitUiTextWidth(
    addUiText(scene, 0, 12, achievement.name, 'caption', {
      color: UI.goldSoft,
      fontStyle: 'bold',
    }),
    168,
  ).setOrigin(0, 0.5);
  const width = textX + Math.max(label.width, name.width) + padX;
  const height = padY * 2 + iconSize;
  const left = -width;

  label.setPosition(left + textX, -10);
  name.setPosition(left + textX, 12);

  const bg = scene.add.graphics();
  bg.fillStyle(PIXEL.panel, 0.94);
  bg.fillRoundedRect(left, -height / 2, width, height, 10);
  bg.lineStyle(2, 0xe8b830, 0.82);
  bg.strokeRoundedRect(left, -height / 2, width, height, 10);

  const icon = scene.add
    .image(left + padX + iconSize / 2, 0, 'game-atlas', resolveAtlasFrame(scene, achievement.iconAssetKey))
    .setDisplaySize(iconSize, iconSize);

  const toastX = (() => {
    const width = scene.scale?.width ?? GAME_WIDTH;
    return width - MARGIN_X;
  })();

  return scene.add
    .container(toastX, MARGIN_Y, [bg, icon, label, name])
    .setDepth(TOAST_DEPTH);
}

function dismissToast(scene: Phaser.Scene, toast: Phaser.GameObjects.Container, onDone: () => void) {
  if (reducedMotion()) {
    toast.destroy(true);
    onDone();
    return;
  }
  scene.tweens.add({
    targets: toast,
    alpha: 0,
    x: toast.x + 24,
    duration: 180,
    ease: 'Quad.In',
    onComplete: () => {
      toast.destroy(true);
      onDone();
    },
  });
}

function showNext(scene: Phaser.Scene) {
  const queue = getQueue(scene);
  if (queue.showing || !queue.pending.length) return;

  const achievementId = queue.pending.shift();
  if (!achievementId) return;

  const toast = createToast(scene, achievementId);
  if (!toast) {
    showNext(scene);
    return;
  }

  queue.showing = true;
  queue.active = toast;
  sharpenSceneText(scene);

  if (!reducedMotion()) {
    const targetX = toast.x;
    toast.setAlpha(0);
    toast.x += 28;
    scene.tweens.add({
      targets: toast,
      alpha: 1,
      x: targetX,
      duration: 220,
      ease: 'Back.Out',
    });
  }

  scene.time.delayedCall(DISPLAY_MS, () => {
    dismissToast(scene, toast, () => {
      queue.active = undefined;
      queue.showing = false;
      showNext(scene);
    });
  });
}

export function showAchievementToasts(scene: Phaser.Scene, achievementIds: string[]): void {
  const unique = [...new Set(achievementIds.filter(Boolean))];
  if (!unique.length) return;

  const queue = getQueue(scene);
  queue.pending.push(...unique);
  showNext(scene);
}
