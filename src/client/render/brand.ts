import type Phaser from 'phaser';
import { addUiText } from './typography';
import { UI } from './theme';

export const LOGO_FONT = '"Cinzel", "Palatino Linotype", "Book Antiqua", Georgia, serif';
export const LOGO_FRAME = 'ui.logo';
export const LOGO_MARK_SIZE = 40;

function addLogoMark(scene: Phaser.Scene, markSize: number) {
  if (scene.textures.exists('game-atlas') && scene.textures.get('game-atlas').has(LOGO_FRAME)) {
    return scene.add.image(0, 0, 'game-atlas', LOGO_FRAME).setDisplaySize(markSize, markSize).setOrigin(0, 0.5);
  }
  // Fallback when atlas is missing — simple gold paddle glyph.
  const g = scene.add.graphics();
  const s = markSize;
  g.fillStyle(0xc0821c, 1);
  g.fillRect(s * 0.42, s * 0.08, s * 0.16, s * 0.72);
  g.fillTriangle(s * 0.42, s * 0.08, s * 0.5, 0, s * 0.58, s * 0.08);
  g.fillStyle(0xf4b52c, 1);
  g.fillRect(s * 0.36, s * 0.72, s * 0.28, s * 0.1);
  return g;
}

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
  const markSize = Math.round(LOGO_MARK_SIZE * scale);
  const textX = markSize + Math.round(8 * scale);
  const mark = addLogoMark(scene, markSize);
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
  const parts: Phaser.GameObjects.GameObject[] = [mark, glow, shadow, title];
  if (opts.showTagline) {
    parts.push(addUiText(scene, textX, 16 * scale, 'Roguelite pong. No refunds.', 'micro', {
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

export const COIN_FRAME = 'ui.coin';
export const COIN_ICON_SIZE = 20;

type CoinLabelOpts = {
  suffix?: string;
  size?: number;
  textRole?: 'caption' | 'heading' | 'micro';
  align?: 'left' | 'center' | 'right';
  depth?: number;
};

export function addCoinLabel(
  scene: Phaser.Scene,
  x: number,
  y: number,
  amount: number | string,
  opts: CoinLabelOpts = {},
) {
  const size = opts.size ?? COIN_ICON_SIZE;
  const textRole = opts.textRole ?? 'caption';
  const suffix = opts.suffix ?? '';
  const align = opts.align ?? 'left';
  const depth = opts.depth ?? 3;
  const label = suffix ? `${amount} ${suffix}` : String(amount);
  const coin = scene.add.image(0, 0, 'game-atlas', COIN_FRAME).setDisplaySize(size, size);
  const text = addUiText(scene, 0, 0, label, textRole, { color: UI.goldSoft }).setOrigin(0, 0.5);
  const gap = 5;
  const totalW = size + gap + text.width;
  const left = align === 'right' ? -totalW : align === 'center' ? -totalW / 2 : 0;
  coin.setPosition(left + size / 2, 0);
  text.setPosition(left + size + gap, 0);
  return scene.add.container(x, y, [coin, text]).setDepth(depth);
}

type PlayerStatus = {
  username: string;
  coins: number;
  isGuest?: boolean;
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
  const displayName = profile.isGuest
    ? 'Guest'
    : profile.username.trim().replace(/_+/g, ' ').replace(/\s+/g, ' ') || profile.username;
  const username = addUiText(scene, 0, 0, displayName, 'caption', { color: profile.isGuest ? UI.goldSoft : UI.muted }).setOrigin(0, 0.5);
  const coinSize = COIN_ICON_SIZE;
  const coin = scene.add.image(0, 0, 'game-atlas', COIN_FRAME).setDisplaySize(coinSize, coinSize);
  const coins = addUiText(scene, 0, 0, String(profile.coins), 'heading', { color: UI.goldSoft }).setOrigin(0, 0.5);
  const usernameGap = 12;
  const coinGap = 5;
  const totalW = username.width + usernameGap + coinSize + coinGap + coins.width;
  const left = align === 'right' ? -totalW : align === 'center' ? -totalW / 2 : 0;
  username.setPosition(left, 0);
  coin.setPosition(left + username.width + usernameGap + coinSize / 2, 0);
  coins.setPosition(left + username.width + usernameGap + coinSize + coinGap, 0);
  return scene.add.container(x, y, [username, coin, coins]).setDepth(depth);
}
