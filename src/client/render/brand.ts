import type Phaser from 'phaser';
import { addUiText } from './typography';
import { UI } from './theme';

export const LOGO_FONT = '"Cinzel", "Palatino Linotype", "Book Antiqua", Georgia, serif';

type LogoOpts = {
  scale?: number;
  showTagline?: boolean;
  depth?: number;
};

export function addPaddlebornLogo(
  scene: Phaser.Scene,
  x: number,
  y: number,
  opts: LogoOpts = {},
) {
  const scale = opts.scale ?? 1;
  const depth = opts.depth ?? 4;
  const crestSize = Math.round(34 * scale);
  const crest = scene.add.image(0, 0, 'game-atlas', 'ui.crest').setDisplaySize(crestSize, crestSize);
  const textX = crestSize / 2 + 10 * scale;
  const glow = addUiText(scene, textX, -1, 'Paddleborn', 'title', {
    fontFamily: LOGO_FONT,
    color: '#fff8c8',
    fontStyle: 'bold',
    letterSpacing: 0.5,
  }).setOrigin(0, 0.5).setAlpha(0.28);
  const shadow = addUiText(scene, textX + 1, 2 * scale, 'Paddleborn', 'title', {
    fontFamily: LOGO_FONT,
    color: '#120a10',
    fontStyle: 'bold',
    letterSpacing: 0.5,
  }).setOrigin(0, 0.5);
  const title = addUiText(scene, textX, 0, 'Paddleborn', 'title', {
    fontFamily: LOGO_FONT,
    color: UI.goldSoft,
    fontStyle: 'bold',
    letterSpacing: 0.5,
    stroke: '#6b4a12',
    strokeThickness: 2,
  }).setOrigin(0, 0.5);
  const parts: Phaser.GameObjects.GameObject[] = [crest, glow, shadow, title];
  if (opts.showTagline) {
    parts.push(addUiText(scene, textX, 16 * scale, 'Roguelite Pong in the pit', 'micro', {
      color: UI.muted,
      fontStyle: 'italic',
    }).setOrigin(0, 0));
  }
  return scene.add.container(x, y, parts).setDepth(depth);
}

export function centerLogoOnX(logo: Phaser.GameObjects.Container, centerX: number) {
  const bounds = logo.getBounds();
  logo.setPosition(centerX - bounds.width / 2, logo.y);
}

export function addMenuHeaderRule(scene: Phaser.Scene, x: number, y: number, width: number) {
  const g = scene.add.graphics().setDepth(2);
  g.lineStyle(1, 0x35515a, 0.85);
  g.lineBetween(x, y, x + width, y);
  g.fillStyle(0xf5d878, 0.12);
  g.fillRect(x, y - 1, width, 2);
  return g;
}

type PlayerStatus = {
  username: string;
  coins: number;
};

type PlayerStatusOpts = {
  align?: 'left' | 'center' | 'right';
  depth?: number;
};

export function addPlayerStatus(
  scene: Phaser.Scene,
  x: number,
  y: number,
  profile: PlayerStatus,
  opts: PlayerStatusOpts = {},
) {
  const align = opts.align ?? 'center';
  const depth = opts.depth ?? 3;
  const username = addUiText(scene, 0, 0, profile.username, 'caption', { color: UI.muted }).setOrigin(0, 0.5);
  const coin = scene.add.image(0, 0, 'game-atlas', 'ui.coin').setDisplaySize(22, 22);
  const coins = addUiText(scene, 0, 0, String(profile.coins), 'heading', { color: UI.goldSoft }).setOrigin(0, 0.5);
  const usernameGap = 12;
  const coinGap = 6;
  const coinSize = 22;
  const totalW = username.width + usernameGap + coinSize + coinGap + coins.width;
  const left = align === 'right' ? -totalW : align === 'center' ? -totalW / 2 : 0;
  username.setPosition(left, 0);
  coin.setPosition(left + username.width + usernameGap + coinSize / 2, 0);
  coins.setPosition(left + username.width + usernameGap + coinSize + coinGap, 0);
  return scene.add.container(x, y, [username, coin, coins]).setDepth(depth);
}
