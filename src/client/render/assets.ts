import type Phaser from 'phaser';
import type { CreatureType, PowerUpType } from '../../shared/types';

import type { FamiliarPerchLayout } from '../layout';

export const FAMILIAR_PERCH_X = 108;
export const FAMILIAR_PERCH_Y = 118;
export const ENEMY_PERCH_X = 692;
export const ENEMY_PERCH_Y = 118;

const DEFAULT_PERCH_LAYOUT: FamiliarPerchLayout = {
  playerX: 108,
  playerY: 118,
  enemyX: 692,
  enemyY: 118,
};

function color(value: string) {
  return Number.parseInt(value.replace('#', '0x'), 16);
}

function rgba(value: string, fallback: number) {
  const match = value.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
  if (!match) return { color: fallback, alpha: 1 };
  return { color: (Number(match[1]) << 16) + (Number(match[2]) << 8) + Number(match[3]), alpha: Number(match[4] ?? 1) };
}

function shade(hex: string, factor: number) {
  const value = Number.parseInt(hex.replace('#', ''), 16);
  const r = Math.max(0, Math.min(255, Math.round(((value >> 16) & 255) * factor)));
  const g = Math.max(0, Math.min(255, Math.round(((value >> 8) & 255) * factor)));
  const b = Math.max(0, Math.min(255, Math.round((value & 255) * factor)));
  return (r << 16) + (g << 8) + b;
}

// Ornate court-side alcove where co-signed familiars wait — fixed, out of the paddle lane.
export function drawFamiliarPerch(graphics: Phaser.GameObjects.Graphics, x: number, y: number) {
  graphics.fillStyle(0x2a1f14, 0.92);
  graphics.fillRect(x - 38, y - 8, 76, 52);
  graphics.fillTriangle(x - 38, y - 8, x - 30, y - 14, x - 22, y - 8);
  graphics.fillTriangle(x + 38, y - 8, x + 30, y - 14, x + 22, y - 8);
  graphics.fillStyle(0xc9a227, 1);
  graphics.fillRect(x - 40, y - 10, 80, 4);
  graphics.fillRect(x - 40, y + 38, 80, 4);
  for (const ox of [-34, 34]) {
    graphics.fillRect(x + ox, y - 6, 6, 40);
    graphics.fillStyle(0xf0cf5e, 1);
    graphics.fillCircle(x + ox + 3, y - 4, 3);
    graphics.fillCircle(x + ox + 3, y + 36, 3);
    graphics.fillStyle(0xc9a227, 1);
  }
  graphics.fillStyle(0x4a3620, 1);
  graphics.fillRect(x - 32, y + 28, 64, 10);
  graphics.lineStyle(2, 0xf0cf5e, 0.55);
  graphics.strokeRect(x - 32, y + 28, 64, 10);
  graphics.fillStyle(0x8f3141, 0.85);
  graphics.fillRect(x - 18, y - 22, 36, 10);
  graphics.fillStyle(0xf5e9c9, 1);
  for (let i = 0; i < 5; i += 1) graphics.fillRect(x - 14 + i * 6, y - 19, 4, 2);
}

function drawLedgerBanner(graphics: Phaser.GameObjects.Graphics, width: number, accent: number) {
  graphics.fillStyle(0x1a1210, 0.75);
  graphics.fillRect(width / 2 - 120, 8, 240, 28);
  graphics.lineStyle(2, accent, 0.65);
  graphics.strokeRect(width / 2 - 120, 8, 240, 28);
  graphics.fillStyle(accent, 0.9);
  graphics.fillRect(width / 2 - 108, 14, 8, 16);
  graphics.fillRect(width / 2 + 100, 14, 8, 16);
  for (let i = 0; i < 7; i += 1) {
    graphics.fillStyle(0xf5e9c9, i % 2 === 0 ? 0.85 : 0.55);
    graphics.fillRect(width / 2 - 90 + i * 24, 16, 18, 3);
  }
}

function drawCollectorBooth(graphics: Phaser.GameObjects.Graphics, width: number, height: number, horizon: number, accent: number) {
  const bx = width - 98;
  graphics.fillStyle(0x141018, 0.82);
  graphics.fillRect(bx, horizon - 120, 86, height - horizon + 108);
  graphics.lineStyle(2, accent, 0.45);
  graphics.strokeRect(bx, horizon - 120, 86, height - horizon + 108);
  graphics.fillStyle(0xc9a227, 0.9);
  graphics.fillRect(bx + 8, horizon - 108, 70, 6);
  graphics.fillStyle(0x2a2030, 1);
  graphics.fillRect(bx + 14, horizon - 96, 58, 72);
  graphics.lineStyle(1, 0xf5e9c9, 0.35);
  for (let row = 0; row < 4; row += 1) graphics.strokeRect(bx + 18, horizon - 90 + row * 16, 50, 12);
  graphics.fillStyle(0x8f3141, 0.8);
  graphics.fillRect(bx + 20, horizon - 18, 46, 14);
  graphics.fillStyle(0xf5e9c9, 0.7);
  graphics.fillRect(bx + 26, horizon - 14, 34, 2);
  graphics.fillRect(bx + 26, horizon - 10, 22, 2);
}

// House-flavored arena backdrops — each court reads as a room of the pit, not generic fantasy.
export function drawCourt(
  graphics: Phaser.GameObjects.Graphics,
  court: { bg: string; grid: string; line: string; assetKey?: string },
  width: number,
  height: number,
  perches: FamiliarPerchLayout = DEFAULT_PERCH_LAYOUT,
) {
  const key = court.assetKey ?? '';
  const line = rgba(court.line, 0x6b5a4f);
  const accent = line.color;
  const horizon = Math.round(height * 0.56);
  const cx = width / 2;

  // --- Sky / back wall gradient (dark at top, warmer toward the horizon).
  graphics.fillGradientStyle(shade(court.bg, 0.55), shade(court.bg, 0.55), shade(court.bg, 1.05), shade(court.bg, 1.05), 1);
  graphics.fillRect(0, 0, width, horizon);
  // Ambient wash bloom around the horizon line.
  graphics.fillStyle(accent, 0.05);
  graphics.fillRect(0, horizon - 60, width, 90);

  // --- Back-wall pillars for depth.
  graphics.fillStyle(shade(court.bg, 0.42), 0.6);
  for (const px of [60, 220, 580, 740]) graphics.fillRect(px - 16, 0, 32, horizon);
  graphics.fillStyle(shade(court.bg, 0.7), 0.5);
  for (const px of [60, 220, 580, 740]) graphics.fillRect(px - 16, 0, 8, horizon);

  // --- Floor gradient (brighter near the horizon, fading down).
  graphics.fillGradientStyle(shade(court.bg, 1.18), shade(court.bg, 1.18), shade(court.bg, 0.7), shade(court.bg, 0.7), 1);
  graphics.fillRect(0, horizon, width, height - horizon);

  // --- Perspective floor lines converging to a vanishing point.
  graphics.lineStyle(1, accent, Math.min(0.35, line.alpha + 0.12));
  for (let i = -7; i <= 7; i += 1) {
    const footX = cx + i * (width / 10);
    graphics.lineBetween(cx + i * 26, horizon, footX, height);
  }
  // Receding horizontal floor bands (closer together near the horizon).
  for (let row = 0; row < 7; row += 1) {
    const t = row / 7;
    const y = horizon + (height - horizon) * (t * t);
    graphics.lineStyle(1, accent, 0.08 + t * 0.14);
    graphics.lineBetween(0, y, width, y);
  }

  // --- Arena rune divider down the middle.
  graphics.fillStyle(accent, 0.12);
  graphics.fillRect(cx - 3, 0, 6, height);
  graphics.lineStyle(2, accent, Math.min(0.6, line.alpha + 0.25));
  graphics.lineBetween(cx, 0, cx, height);
  graphics.fillStyle(accent, 0.7);
  for (const y of [90, 210, 330, 430]) {
    graphics.fillTriangle(cx, y - 7, cx - 5, y, cx, y + 7);
    graphics.fillTriangle(cx, y - 7, cx + 5, y, cx, y + 7);
  }

  drawCourtAmbience(graphics, key, width, height, horizon);
  drawLedgerBanner(graphics, width, accent);
  drawCollectorBooth(graphics, width, height, horizon, accent);
  drawFamiliarPerch(graphics, perches.playerX, perches.playerY);
  drawFamiliarPerch(graphics, perches.enemyX, perches.enemyY);

  // --- Vignette to focus the play area.
  graphics.fillStyle(0x000000, 0.28);
  graphics.fillTriangle(0, 0, 120, 0, 0, 120);
  graphics.fillTriangle(width, 0, width - 120, 0, width, 120);
  graphics.fillTriangle(0, height, 120, height, 0, height - 120);
  graphics.fillTriangle(width, height, width - 120, height, width, height - 120);
  graphics.fillStyle(0x000000, 0.16);
  graphics.fillRect(0, 0, width, 26);
  graphics.fillRect(0, height - 26, width, 26);
}

/**
 * Gameplay overlay for the illustrated court. It deliberately contains only
 * navigation-critical marks and the two familiar perches; scenery belongs in
 * the background image so the paddle lanes remain visually empty.
 */
export function drawQuietCourtOverlay(
  graphics: Phaser.GameObjects.Graphics,
  court: { line: string },
  width: number,
  height: number,
  perches: FamiliarPerchLayout = DEFAULT_PERCH_LAYOUT,
) {
  const line = rgba(court.line, 0x6b5a4f);
  const accent = line.color;
  const centerX = width / 2;

  graphics.fillStyle(0x02050a, 0.16);
  graphics.fillRect(0, 0, width, height);
  graphics.lineStyle(2, accent, 0.28);
  graphics.strokeRect(5, 5, width - 10, height - 10);
  graphics.lineStyle(2, accent, 0.42);
  for (let y = 62; y < height - 48; y += 34) graphics.lineBetween(centerX, y, centerX, y + 15);

  drawFamiliarPerch(graphics, perches.playerX, perches.playerY);
  drawFamiliarPerch(graphics, perches.enemyX, perches.enemyY);
}

function drawCourtAmbience(graphics: Phaser.GameObjects.Graphics, key: string, width: number, height: number, horizon: number) {
  if (key.endsWith('midnight')) {
    // Intake hall: queue stanchions, clipboard wall, cold intake counter.
    graphics.fillStyle(0x000000, 0.2);
    for (let y = 22; y < horizon; y += 28) graphics.fillRect(0, y, width, 2);
    for (const [x, y] of [[100, 180], [260, 140], [540, 160], [680, 200]] as const) {
      graphics.fillStyle(0x4a3620, 1); graphics.fillRect(x - 2, y, 4, 28);
      graphics.fillStyle(0xc9a227, 0.8); graphics.fillCircle(x, y, 5);
      graphics.lineStyle(1, 0xc9a227, 0.35); graphics.strokeCircle(x, y, 18);
    }
    graphics.fillStyle(0x2a2030, 0.9);
    graphics.fillRect(48, horizon - 80, 120, 64);
    graphics.lineStyle(2, 0x8b7355, 0.6);
    graphics.strokeRect(48, horizon - 80, 120, 64);
    for (let i = 0; i < 5; i += 1) { graphics.fillStyle(0xf5e9c9, 0.5); graphics.fillRect(58, horizon - 70 + i * 11, 80, 2); }
    for (const [x, y] of [[70, 120], [730, 120], [70, 320], [730, 320]] as const) {
      graphics.fillStyle(0x3a2416, 1); graphics.fillRect(x - 3, y, 6, 20);
      graphics.fillStyle(0xff8a3c, 0.85); graphics.fillCircle(x, y, 6);
      graphics.fillStyle(0xffe08a, 0.9); graphics.fillCircle(x, y - 2, 3);
      graphics.fillStyle(0xff8a3c, 0.12); graphics.fillCircle(x, y, 26);
    }
  } else if (key.endsWith('synthwave')) {
    // Pleasant green veneer over filing cabinets and hidden forms.
    graphics.fillStyle(0x1a3020, 0.85);
    for (const x of [90, 250, 450, 620]) { graphics.fillRect(x, horizon - 100, 54, 88); graphics.lineStyle(1, 0x4de07a, 0.4); graphics.strokeRect(x, horizon - 100, 54, 88); }
    graphics.lineStyle(2, 0x4de07a, 0.55);
    for (let x = 30; x < width; x += 130) { graphics.lineBetween(x, 0, x + 18, 45); graphics.lineBetween(x + 18, 45, x + 5, 78); }
    graphics.fillStyle(0xf5e9c9, 0.35);
    for (const [x, y] of [[130, 200], [380, 160], [580, 220]] as const) { graphics.fillRect(x, y, 22, 28); for (let i = 0; i < 4; i += 1) graphics.fillRect(x + 3, y + 4 + i * 6, 16, 2); }
    graphics.fillStyle(0xa9ff8a, 0.75);
    for (const [x, y] of [[120, 90], [360, 150], [520, 70], [680, 190], [240, 250], [600, 300]] as const) graphics.fillCircle(x, y, 2);
  } else if (key.endsWith('terminal')) {
    // Gloom cave: forbidden glow veins + tally crystals.
    graphics.fillStyle(0x2a2410, 0.85);
    for (let x = 40; x < width; x += 100) graphics.fillTriangle(x, 0, x + 26, 0, x + 13, 46);
    graphics.lineStyle(2, 0xd8b44a, 0.35);
    for (const [x0, y0, x1, y1] of [[80, 60, 200, 180], [520, 40, 640, 200], [300, 80, 420, 260]] as const) graphics.lineBetween(x0, y0, x1, y1);
    for (const [x, y] of [[150, 380], [560, 360], [690, 430], [320, 300]] as const) {
      graphics.fillStyle(0xd8b44a, 0.65); graphics.fillTriangle(x, y, x - 6, y + 14, x + 6, y + 14);
      graphics.fillStyle(0xfff2a8, 0.8); graphics.fillCircle(x, y - 2, 2);
    }
  } else if (key.endsWith('sunset')) {
    // Engagement moat — molten out-of-bounds with warning placard.
    graphics.fillStyle(0x8f3141, 0.85);
    graphics.fillRect(width / 2 - 70, 18, 140, 16);
    graphics.fillStyle(0xf5e9c9, 0.8);
    graphics.fillRect(width / 2 - 58, 22, 116, 2); graphics.fillRect(width / 2 - 48, 26, 96, 2);
    graphics.fillStyle(0xe0401f, 0.38); graphics.fillRect(0, height - 44, width, 44);
    graphics.fillStyle(0xff8a1a, 0.55);
    for (let x = 40; x < width; x += 90) graphics.fillTriangle(x, height, x + 22, height - 30, x + 44, height);
    graphics.fillStyle(0xffd27a, 0.85);
    for (const [x, y] of [[120, 300], [300, 220], [520, 260], [700, 180], [420, 150]] as const) graphics.fillCircle(x, y, 2);
  } else if (key.endsWith('deep')) {
    // Abyss: no floor — chained ledgers drifting over the drop.
    graphics.fillStyle(0x020810, 0.55);
    graphics.fillRect(0, horizon + 40, width, height - horizon - 40);
    graphics.lineStyle(1, 0x3a7ac4, 0.25);
    for (let x = 0; x < width; x += 40) graphics.lineBetween(x, horizon + 50, x + 20, height);
    graphics.fillStyle(0x3a7ac4, 0.1);
    for (const x of [180, 420, 620]) graphics.fillTriangle(x, 0, x + 90, 0, x + 45, horizon);
    for (const [x, y] of [[120, 140], [480, 100], [640, 200]] as const) {
      graphics.fillStyle(0x2a2030, 0.8); graphics.fillRect(x, y, 28, 36);
      graphics.lineStyle(1, 0x7cc8ff, 0.5); graphics.strokeRect(x, y, 28, 36);
      graphics.lineStyle(1, 0x7cc8ff, 0.35); graphics.lineBetween(x + 14, y - 30, x + 14, y);
    }
    graphics.lineStyle(2, 0x7cc8ff, 0.4);
    for (const [x, y, r] of [[90, 320, 6], [700, 380, 9], [200, 420, 4], [560, 300, 7]] as const) graphics.strokeCircle(x, y, r);
  } else if (key.endsWith('frost')) {
    // Debtors on ice — silhouettes behind frosted panes.
    graphics.fillStyle(0x9ee8ff, 0.55);
    for (const x of [35, 175, 320, 480, 640, 765]) graphics.fillTriangle(x, 0, x + 18, 0, x + 9, 40);
    graphics.fillStyle(0xb8e8ff, 0.25);
    for (const x of [200, 400, 600]) { graphics.fillRect(x, 80, 48, 100); graphics.lineStyle(1, 0xdff6ff, 0.5); graphics.strokeRect(x, 80, 48, 100); }
    graphics.fillStyle(0x6b8299, 0.45);
    for (const [x, y] of [[214, 110], [414, 130], [614, 115]] as const) { graphics.fillCircle(x, y, 8); graphics.fillRect(x - 6, y + 8, 12, 24); }
    graphics.fillStyle(0xdff6ff, 0.85);
    for (const [x, y] of [[120, 150], [300, 260], [470, 120], [640, 300], [220, 380], [560, 420]] as const) graphics.fillCircle(x, y, 2);
  } else if (key.endsWith('fungal')) {
    // Spore scoreboard + mushroom jury boxes.
    graphics.fillStyle(0x1a2818, 0.85);
    graphics.fillRect(width / 2 - 80, 24, 160, 36);
    graphics.lineStyle(2, 0x86efac, 0.5);
    graphics.strokeRect(width / 2 - 80, 24, 160, 36);
    graphics.fillStyle(0xc084fc, 0.8);
    for (let i = 0; i < 8; i += 1) graphics.fillRect(width / 2 - 70 + i * 18, 36, 12, 8);
    for (const [x, y, cap, r] of [[70, 300, 0xc084fc, 15], [730, 330, 0xf472b6, 15], [150, 420, 0x86efac, 11], [640, 410, 0xc084fc, 11], [400, 360, 0xf472b6, 13]] as const) {
      graphics.fillStyle(cap, 0.14); graphics.fillCircle(x, y - 4, r + 12);
      graphics.fillStyle(0xd6c89b, 0.85); graphics.fillRect(x - 3, y + 4, 6, 20);
      graphics.fillStyle(cap, 0.85); graphics.fillEllipse(x, y, r * 2, r + 4);
      graphics.fillStyle(0xffffff, 0.55); graphics.fillCircle(x - 3, y - 2, 2);
    }
  } else if (key.endsWith('celestial')) {
    // Stolen sky franchise — prop stars, fake moon, management signage.
    graphics.fillStyle(0x8f3141, 0.75);
    graphics.fillRect(width - 180, 16, 150, 22);
    graphics.fillStyle(0xf5e9c9, 0.75);
    graphics.fillRect(width - 168, 22, 126, 2); graphics.fillRect(width - 158, 26, 106, 2);
    graphics.fillStyle(0xf2e6b0, 0.12); graphics.fillCircle(650, 110, 42);
    graphics.fillStyle(0xfff6d0, 0.9); graphics.fillCircle(650, 110, 26);
    graphics.fillStyle(0xe6dcae, 0.5); graphics.fillCircle(662, 104, 26);
    graphics.fillStyle(0xfde68a, 0.85);
    for (const [x, y] of [[90, 90], [220, 180], [360, 90], [180, 320], [480, 250], [560, 400], [120, 440], [420, 150]] as const) {
      graphics.fillRect(x - 6, y - 1, 12, 3); graphics.fillRect(x - 1, y - 6, 3, 12);
      graphics.lineStyle(1, 0xfde68a, 0.25); graphics.strokeCircle(x, y, 10);
    }
  } else if (key.endsWith('crypt')) {
    // Season-ticket champions — seated rows, name plates, permanent view.
    graphics.fillStyle(0x2a2428, 0.9);
    for (let row = 0; row < 3; row += 1) for (let col = 0; col < 6; col += 1) {
      const sx = 120 + col * 95, sy = horizon - 130 + row * 38;
      graphics.fillRect(sx, sy, 36, 28);
      graphics.lineStyle(1, 0xb8b0a0, 0.45);
      graphics.strokeRect(sx, sy, 36, 28);
      graphics.fillStyle(0x1a1418, 0.85);
      graphics.fillCircle(sx + 18, sy + 10, 7);
      graphics.fillStyle(0x2a2428, 0.9);
    }
    graphics.fillStyle(0xb8b0a0, 0.55);
    for (const [x, y] of [[70, 330], [710, 340], [150, 420], [640, 410]] as const) { graphics.fillRect(x - 12, y, 24, 40); graphics.fillCircle(x, y, 12); }
    graphics.fillStyle(0xe1d7c3, 0.75);
    for (const [x, y] of [[60, 70], [740, 90], [110, 150]] as const) { graphics.fillRect(x, y, 30, 4); graphics.fillCircle(x, y + 2, 4); graphics.fillCircle(x + 30, y + 2, 4); }
  } else if (key.endsWith('garnet')) {
    graphics.fillStyle(0x8f3141, 0.75);
    graphics.fillRect(width / 2 - 60, 20, 120, 18);
    for (const x of [140, 320, 500, 660]) {
      graphics.lineStyle(1, 0xc9a227, 0.45);
      graphics.lineBetween(x, 0, x + 20, horizon);
      graphics.fillStyle(0xe04050, 0.85);
      graphics.fillCircle(x + 10, horizon - 20, 6);
    }
  } else if (key.endsWith('wick')) {
    for (const x of [100, 220, 380, 540, 680]) {
      graphics.fillStyle(0x4a3620, 1);
      graphics.fillRect(x, horizon - 90, 8, 70);
      graphics.fillStyle(0xfbbf24, 0.9);
      graphics.fillCircle(x + 4, horizon - 92, 5);
      graphics.fillStyle(0xff8a3c, 0.15);
      graphics.fillCircle(x + 4, horizon - 92, 18);
    }
  } else if (key.endsWith('moor')) {
    graphics.fillStyle(0x1a2830, 0.55);
    graphics.fillRect(0, 0, width, horizon);
    for (const x of [80, 200, 340, 480, 620, 720]) {
      graphics.fillStyle(0x2a4030, 0.85);
      graphics.fillTriangle(x, horizon, x - 8, horizon - 50, x + 8, horizon - 50);
    }
    graphics.fillStyle(0x7cc8ff, 0.12);
    graphics.fillRect(0, horizon - 30, width, 40);
  } else if (key.endsWith('rust')) {
    for (const x of [60, 180, 320, 480, 620]) {
      graphics.fillStyle(0x3a2818, 0.9);
      graphics.fillRect(x, horizon - 70, 48, 58);
      graphics.lineStyle(2, 0xb85c28, 0.55);
      graphics.strokeRect(x, horizon - 70, 48, 58);
      graphics.lineStyle(1, 0xd97706, 0.35);
      graphics.lineBetween(x + 8, horizon - 60, x + 40, horizon - 20);
    }
  } else if (key.endsWith('thorn')) {
    graphics.fillStyle(0x14532d, 0.35);
    graphics.fillTriangle(width / 2, 0, 0, horizon, width, horizon);
    for (const [x, y] of [[120, 200], [300, 160], [520, 220], [680, 180]] as const) {
      graphics.fillStyle(0x166534, 0.85);
      graphics.fillTriangle(x, y, x - 12, y + 30, x + 12, y + 30);
      graphics.fillStyle(0x22c55e, 0.65);
      graphics.fillCircle(x, y - 4, 10);
    }
  } else if (key.endsWith('ink')) {
    graphics.fillStyle(0x0f0a20, 0.75);
    graphics.fillEllipse(width / 2, height - 30, 220, 36);
    graphics.lineStyle(2, 0x7c3aed, 0.35);
    graphics.strokeEllipse(width / 2, height - 30, 220, 36);
    graphics.lineStyle(2, 0xd6c89b, 0.65);
    graphics.lineBetween(width / 2 + 40, 60, width / 2 + 10, horizon - 40);
    graphics.fillStyle(0x1a1028, 0.85);
    graphics.fillCircle(width / 2 + 10, horizon - 40, 8);
  } else if (key.endsWith('verdict')) {
    graphics.lineStyle(3, 0xc9a227, 0.65);
    graphics.lineBetween(width / 2, 30, width / 2, horizon - 60);
    graphics.lineBetween(width / 2 - 80, horizon - 100, width / 2 + 80, horizon - 100);
    graphics.fillStyle(0xfbbf24, 0.85);
    graphics.fillCircle(width / 2 - 70, horizon - 90, 18);
    graphics.fillCircle(width / 2 + 70, horizon - 90, 18);
    graphics.fillStyle(0xfde68a, 0.55);
    graphics.fillTriangle(width / 2, horizon - 120, width / 2 - 20, horizon - 70, width / 2 + 20, horizon - 70);
  } else if (key.endsWith('ash')) {
    graphics.fillStyle(0x2a2420, 0.65);
    for (let x = 0; x < width; x += 24) graphics.fillRect(x, height - 20 - (x % 48) / 4, 20, 24);
    for (const [x, y] of [[140, 280], [360, 220], [580, 300], [700, 180]] as const) {
      graphics.fillStyle(0xf97316, 0.55);
      graphics.fillCircle(x, y, 3);
      graphics.fillStyle(0xfbbf24, 0.35);
      graphics.fillCircle(x, y - 6, 8);
    }
    graphics.lineStyle(2, 0xd6c89b, 0.45);
    graphics.lineBetween(width / 2, 40, width / 2 - 30, horizon - 40);
    graphics.lineBetween(width / 2, 40, width / 2 + 30, horizon - 40);
  } else if (key.endsWith('storm')) {
    graphics.fillStyle(0x1e3a5f, 0.45);
    graphics.fillRect(0, 0, width, horizon);
    graphics.lineStyle(3, 0xfde047, 0.85);
    graphics.lineBetween(width / 2 + 20, 30, width / 2 - 10, horizon - 80);
    graphics.lineBetween(width / 2 - 10, horizon - 80, width / 2 + 30, horizon - 40);
    graphics.fillStyle(0x7dd3fc, 0.25);
    graphics.fillCircle(width / 2, horizon - 70, 40);
    for (const x of [120, 280, 520, 680]) {
      graphics.lineStyle(1, 0x93c5fd, 0.35);
      graphics.lineBetween(x, 0, x + 30, horizon);
    }
  } else if (key.endsWith('bazaar')) {
    graphics.fillStyle(0x1a1410, 0.85);
    for (const x of [80, 220, 380, 540, 680]) {
      graphics.fillRect(x, horizon - 72, 44, 58);
      graphics.lineStyle(1, 0xf0be5a, 0.4);
      graphics.strokeRect(x, horizon - 72, 44, 58);
      graphics.fillStyle(0xc9a227, 0.55);
      graphics.fillCircle(x + 22, horizon - 78, 5);
    }
    graphics.fillStyle(0xfbbf24, 0.2);
    for (const [x, y] of [[140, 180], [420, 140], [620, 220]] as const) graphics.fillCircle(x, y, 4);
  } else if (key.endsWith('canal')) {
    graphics.fillStyle(0x0f2a24, 0.75);
    graphics.fillRect(0, horizon + 20, width, height - horizon - 20);
    graphics.lineStyle(2, 0x2dd4bf, 0.35);
    for (let x = 60; x < width; x += 140) graphics.lineBetween(x, horizon, x + 40, height);
    graphics.fillStyle(0x4ade80, 0.12);
    graphics.fillRect(0, horizon - 24, width, 28);
    for (const x of [100, 300, 500, 700]) {
      graphics.fillStyle(0x6b7280, 0.7);
      graphics.fillRect(x, horizon - 50, 36, 6);
    }
  } else if (key.endsWith('echo')) {
    for (const x of [120, 280, 420, 560, 700]) {
      graphics.lineStyle(2, 0x6b7280, 0.45);
      graphics.lineBetween(x, 0, x - 30, horizon);
      graphics.lineBetween(x + 40, 0, x + 70, horizon);
    }
    graphics.fillStyle(0x7dd3fc, 0.55);
    for (const [x, y] of [[180, 120], [360, 90], [520, 150], [640, 200]] as const) {
      graphics.fillCircle(x, y, 6);
      graphics.fillStyle(0x7dd3fc, 0.12);
      graphics.fillCircle(x, y, 16);
      graphics.fillStyle(0x7dd3fc, 0.55);
    }
  } else if (key.endsWith('gravel')) {
    graphics.fillStyle(0x3f3a34, 0.55);
    for (let x = 0; x < width; x += 28) graphics.fillRect(x, height - 18 - (x % 56) / 3, 22, 16);
    for (const [x, y] of [[120, horizon - 40], [320, horizon - 55], [520, horizon - 45], [700, horizon - 50]] as const) {
      graphics.fillStyle(0x78716c, 0.85);
      graphics.fillRect(x, y, 8, 36);
      graphics.fillStyle(0xfbbf24, 0.65);
      graphics.fillRect(x - 6, y - 8, 20, 6);
    }
  } else if (key.endsWith('hollow')) {
    graphics.fillStyle(0x2e1065, 0.22);
    graphics.fillEllipse(width / 2, horizon - 80, width * 0.42, horizon * 0.55);
    graphics.lineStyle(2, 0xa855f7, 0.35);
    graphics.strokeEllipse(width / 2, horizon - 80, width * 0.38, horizon * 0.48);
    graphics.fillStyle(0xc084fc, 0.18);
    for (const x of [160, 400, 640]) graphics.fillCircle(x, horizon - 30, 28);
  } else if (key.endsWith('pillar')) {
    for (const x of [100, 240, 400, 560, 700]) {
      graphics.fillStyle(0x1f2937, 0.9);
      graphics.fillRect(x - 14, 0, 28, horizon);
      graphics.fillStyle(0xc9a227, 0.45);
      graphics.fillRect(x - 16, horizon - 18, 32, 6);
      graphics.lineStyle(1, 0x7dd3fc, 0.3);
      graphics.strokeRect(x - 14, 0, 28, horizon);
    }
  } else if (key.endsWith('sigil')) {
    graphics.lineStyle(2, 0xc084fc, 0.35);
    graphics.strokeCircle(width / 2, horizon - 40, 90);
    graphics.strokeCircle(width / 2, horizon - 40, 60);
    graphics.lineStyle(1, 0xe9d5ff, 0.45);
    for (let i = 0; i < 6; i += 1) {
      const angle = (i / 6) * Math.PI * 2;
      graphics.lineBetween(
        width / 2 + Math.cos(angle) * 40,
        horizon - 40 + Math.sin(angle) * 40,
        width / 2 + Math.cos(angle) * 90,
        horizon - 40 + Math.sin(angle) * 90,
      );
    }
  } else if (key.includes('daily.clerk')) {
    graphics.fillStyle(0x292524, 0.9);
    graphics.fillRect(60, horizon - 90, 140, 72);
    for (let i = 0; i < 6; i += 1) {
      graphics.fillStyle(0xf5f5f4, 0.45);
      graphics.fillRect(72, horizon - 80 + i * 10, 90, 3);
    }
    graphics.fillStyle(0xfbbf24, 0.75);
    for (const [x, y] of [[240, 160], [520, 140], [680, 200]] as const) graphics.fillRect(x, y, 14, 18);
  } else if (key.includes('daily.auditor')) {
    graphics.fillStyle(0x9a3412, 0.35);
    graphics.fillRect(width / 2 - 90, 24, 180, 28);
    for (const x of [120, 300, 480, 660]) {
      graphics.fillStyle(0x292524, 0.85);
      graphics.fillRect(x, horizon - 70, 36, 52);
      graphics.lineStyle(1, 0xfb923c, 0.5);
      graphics.strokeRect(x, horizon - 70, 36, 52);
    }
  } else if (key.includes('daily.holding')) {
    for (const x of [140, 320, 500, 680]) {
      graphics.lineStyle(3, 0x6b7280, 0.65);
      graphics.strokeRect(x - 24, horizon - 110, 48, 90);
      for (let row = 0; row < 4; row += 1) {
        graphics.lineBetween(x - 24, horizon - 100 + row * 20, x + 24, horizon - 100 + row * 20);
      }
    }
  } else if (key.includes('daily.chamber')) {
    graphics.fillStyle(0x4c1d95, 0.45);
    graphics.fillRect(0, 0, width, horizon);
    graphics.fillStyle(0xc4b5fd, 0.35);
    graphics.fillRect(width / 2 - 100, horizon - 100, 200, 24);
    graphics.fillStyle(0xfbbf24, 0.55);
    for (const x of [100, 700]) {
      graphics.fillRect(x, horizon - 120, 12, 100);
      graphics.fillCircle(x + 6, horizon - 124, 10);
    }
  } else if (key.includes('daily.tribunal')) {
    graphics.fillStyle(0x3f1d24, 0.85);
    for (const x of [180, 400, 620]) {
      graphics.fillRect(x - 50, horizon - 120, 100, 36);
      graphics.fillStyle(0xf87171, 0.55);
      graphics.fillTriangle(x, horizon - 124, x - 8, horizon - 112, x + 8, horizon - 112);
      graphics.fillStyle(0x3f1d24, 0.85);
    }
  } else if (key.includes('daily.arraignment')) {
    graphics.fillStyle(0x4b5563, 0.85);
    graphics.fillRect(width / 2 - 80, horizon - 40, 160, 24);
    graphics.lineStyle(2, 0x93c5fd, 0.45);
    graphics.strokeRect(width / 2 - 80, horizon - 40, 160, 24);
    graphics.fillStyle(0x1f2937, 0.75);
    graphics.fillRect(80, 40, 24, horizon - 60);
    graphics.fillRect(width - 104, 40, 24, horizon - 60);
  } else if (key.includes('daily.magistrate')) {
    graphics.fillStyle(0xc9a227, 0.55);
    graphics.fillRect(width / 2 - 120, horizon - 110, 240, 20);
    graphics.fillStyle(0x3f2a14, 0.9);
    graphics.fillRect(width / 2 - 90, horizon - 90, 180, 56);
    graphics.lineStyle(2, 0xfbbf24, 0.5);
    graphics.strokeRect(width / 2 - 90, horizon - 90, 180, 56);
  } else if (key.includes('daily.salvage')) {
    graphics.fillStyle(0x44403c, 0.75);
    for (const [x, y, w, h] of [[100, horizon - 60, 80, 40], [300, horizon - 80, 100, 56], [520, horizon - 50, 70, 34], [660, horizon - 70, 90, 48]] as const) {
      graphics.fillRect(x, y, w, h);
      graphics.lineStyle(1, 0xd97706, 0.4);
      graphics.strokeRect(x, y, w, h);
    }
  } else if (key.includes('daily.escrow')) {
    graphics.fillStyle(0x14532d, 0.35);
    graphics.fillRect(width / 2 - 70, horizon - 100, 140, 80);
    graphics.lineStyle(2, 0x34d399, 0.5);
    graphics.strokeRect(width / 2 - 70, horizon - 100, 140, 80);
    graphics.fillStyle(0x6ee7b7, 0.65);
    graphics.fillCircle(width / 2, horizon - 60, 12);
  } else if (key.includes('daily.bankruptcy')) {
    graphics.fillStyle(0x581c87, 0.35);
    graphics.fillEllipse(width / 2, height - 20, 260, 48);
    graphics.lineStyle(2, 0xc084fc, 0.4);
    graphics.strokeEllipse(width / 2, height - 20, 240, 40);
    for (const [x, y] of [[160, 180], [360, 120], [560, 200], [700, 140]] as const) {
      graphics.fillStyle(0x292524, 0.8);
      graphics.fillRect(x, y, 24, 32);
      graphics.lineStyle(1, 0xe9d5ff, 0.45);
      graphics.strokeRect(x, y, 24, 32);
    }
  }
}

export function drawPaddle(
  graphics: Phaser.GameObjects.Graphics,
  assetKey: string,
  tint: string,
  x: number,
  y: number,
  width: number,
  height: number
) {
  const tintColor = color(tint);
  graphics.fillStyle(tintColor, 0.18);
  graphics.fillRect(x - 4, y - 4, width + 8, height + 8);
  graphics.fillStyle(0x5c3a1e, 1);
  graphics.fillRect(x + width / 2 - 2, y + height * 0.55, 4, height * 0.38);
  graphics.fillStyle(tintColor, 1);
  if (assetKey.includes('inferno')) {
    graphics.fillTriangle(x - 10, y + 16, x + width + 8, y + 4, x + width + 8, y + 34);
  } else if (assetKey.includes('matrix')) {
    graphics.fillRect(x - 10, y + 8, width + 20, 20);
  } else if (assetKey.includes('royal')) {
    graphics.fillCircle(x + width / 2, y + 8, 10);
  } else {
    graphics.fillRect(x, y, width, height - 12);
    graphics.fillTriangle(x, y + 4, x + width / 2, y - 8, x + width, y + 4);
  }
}

export function drawBall(
  graphics: Phaser.GameObjects.Graphics,
  tint: string,
  x: number,
  y: number,
  radius: number,
  trail: boolean,
  vx: number,
  vy: number
) {
  const tintColor = color(tint);
  if (trail) {
    for (let index = 4; index >= 1; index -= 1) {
      const factor = index * 3;
      graphics.fillStyle(tintColor, (5 - index) * 0.08);
      graphics.fillCircle(x - vx * factor, y - vy * factor, Math.max(2, radius - index));
    }
  }
  graphics.fillStyle(tintColor, 0.18);
  graphics.fillCircle(x, y, radius + 6);
  graphics.fillStyle(tintColor, 1);
  graphics.fillCircle(x, y, radius);
  graphics.fillStyle(0xffffff, 0.45);
  graphics.fillCircle(x - 2, y - 2, Math.max(2, radius * 0.35));
}

export function drawPowerUp(graphics: Phaser.GameObjects.Graphics, type: PowerUpType, x: number, y: number) {
  const meta: Record<PowerUpType, number> = {
    grow: 0x22c55e,
    multiball: 0xf97316,
    slowmo: 0x3b82f6,
    shield: 0xfacc15,
    heart: 0xec4899,
  };
  graphics.fillStyle(meta[type], 0.2);
  graphics.fillCircle(x, y, 18);
  graphics.fillStyle(meta[type], 1);
  if (type === 'grow') {
    graphics.fillRect(x - 3, y - 11, 6, 22);
    graphics.fillRect(x - 11, y - 3, 22, 6);
  } else if (type === 'multiball') {
    graphics.fillCircle(x - 7, y + 4, 5);
    graphics.fillCircle(x, y - 6, 5);
    graphics.fillCircle(x + 7, y + 4, 5);
  } else if (type === 'slowmo') {
    graphics.lineStyle(2, meta[type], 1);
    graphics.strokeCircle(x, y, 10);
    graphics.lineBetween(x, y, x, y - 7);
  } else if (type === 'shield') {
    graphics.fillTriangle(x, y - 12, x - 10, y - 5, x, y + 12);
    graphics.fillTriangle(x, y - 12, x + 10, y - 5, x, y + 12);
  } else {
    graphics.fillTriangle(x, y + 10, x - 12, y - 4, x, y - 12);
    graphics.fillTriangle(x, y + 10, x + 12, y - 4, x, y - 12);
  }
}

export function drawCreature(graphics: Phaser.GameObjects.Graphics, type: CreatureType, x: number, y: number) {
  const meta: Record<CreatureType, number> = { ghost: 0xa78bfa, demon: 0xef4444, fairy: 0x34d399, blob: 0xf59e0b };
  const tint = meta[type];
  graphics.fillStyle(tint, 0.18);
  graphics.fillCircle(x, y, 20);
  graphics.fillStyle(tint, 1);
  if (type === 'ghost') {
    graphics.fillCircle(x, y - 3, 9);
    graphics.fillTriangle(x - 9, y + 6, x, y + 14, x + 9, y + 6);
  } else if (type === 'demon') {
    graphics.fillTriangle(x - 10, y + 10, x - 5, y - 12, x, y + 3);
    graphics.fillTriangle(x + 10, y + 10, x + 5, y - 12, x, y + 3);
    graphics.fillCircle(x, y + 3, 8);
  } else if (type === 'fairy') {
    graphics.fillTriangle(x - 14, y, x - 2, y - 12, x, y + 8);
    graphics.fillTriangle(x + 14, y, x + 2, y - 12, x, y + 8);
    graphics.fillCircle(x, y + 4, 6);
  } else {
    graphics.fillCircle(x, y, 10);
    graphics.fillCircle(x - 8, y + 8, 5);
    graphics.fillCircle(x + 8, y + 8, 5);
  }
}

export function drawFamiliarPreview(graphics: Phaser.GameObjects.Graphics, assetKey: string, x: number, y: number, bob = 0) {
  const offset = Math.sin(bob) * 3;
  if (assetKey === 'familiar.mossbit') {
    graphics.fillStyle(0x166534, 1);
    graphics.fillCircle(x, y + offset, 12);
    graphics.fillStyle(0x34d399, 1);
    graphics.fillTriangle(x, y - 18 + offset, x - 6, y - 5 + offset, x + 6, y - 5 + offset);
    graphics.fillRect(x - 11, y + 8 + offset, 7, 5);
    graphics.fillRect(x + 4, y + 8 + offset, 7, 5);
  } else if (assetKey === 'familiar.wispit') {
    graphics.fillStyle(0xa78bfa, 1);
    graphics.fillCircle(x, y + offset, 9);
    graphics.fillTriangle(x - 18, y + 2 + offset, x - 5, y - 8 + offset, x - 5, y + 10 + offset);
    graphics.fillTriangle(x + 18, y + 2 + offset, x + 5, y - 8 + offset, x + 5, y + 10 + offset);
  } else {
    graphics.fillStyle(0xe04050, 1);
    graphics.fillCircle(x, y + offset, 10);
    graphics.fillTriangle(x - 10, y - 4 + offset, x - 16, y - 16 + offset, x - 2, y - 10 + offset);
    graphics.fillTriangle(x + 10, y - 4 + offset, x + 16, y - 16 + offset, x + 2, y - 10 + offset);
    graphics.fillStyle(0xf97316, 1);
    graphics.fillTriangle(x, y - 10 + offset, x - 4, y - 20 + offset, x + 4, y - 10 + offset);
  }
  graphics.fillStyle(0x0a0a14, 1);
  graphics.fillCircle(x - 3, y - 1 + offset, 2);
  graphics.fillCircle(x + 3, y - 1 + offset, 2);
}

export function drawAchievementIcon(graphics: Phaser.GameObjects.Graphics, _assetKey: string, x: number, y: number, unlocked: boolean) {
  graphics.fillStyle(unlocked ? 0xfbbf24 : 0x334155, unlocked ? 1 : 0.6);
  graphics.fillRect(x, y, 28, 28);
  graphics.lineStyle(2, unlocked ? 0xfde68a : 0x64748b, 1);
  graphics.strokeRect(x, y, 28, 28);
  graphics.fillStyle(unlocked ? 0x1f2937 : 0x0f172a, 1);
  graphics.fillTriangle(x + 14, y + 6, x + 8, y + 22, x + 20, y + 22);
}
