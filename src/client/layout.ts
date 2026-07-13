import type { Scene } from 'phaser';

// Single logical design surface — Phaser FIT scales it uniformly on every device.
export const GAME_WIDTH = 800;
export const GAME_HEIGHT = 500;
export const GAME_CENTER_X = GAME_WIDTH / 2;
export const GAME_CENTER_Y = GAME_HEIGHT / 2;

export const WEAPON_DISPLAY_PX = 64;

export type Viewport = {
  width: number;
  height: number;
  cx: number;
  cy: number;
  portrait: boolean;
};

export type BookLayout = {
  left: number;
  top: number;
  width: number;
  height: number;
  centerX: number;
  centerY: number;
  crestY: number;
};

export function bookLayout(v: Viewport): BookLayout {
  if (!v.portrait) {
    return { left: 54, top: 54, width: 692, height: 396, centerX: GAME_CENTER_X, centerY: 252, crestY: 43 };
  }
  const marginX = 28;
  const marginY = 24;
  const width = v.width - marginX * 2;
  const height = v.height - marginY * 2;
  return {
    left: marginX,
    top: marginY,
    width,
    height,
    centerX: v.cx,
    centerY: marginY + height / 2,
    crestY: marginY + 28,
  };
}

export type FamiliarPerchLayout = {
  playerX: number;
  playerY: number;
  enemyX: number;
  enemyY: number;
};

const PORTRAIT_PERCH_Y = 118;

/** Compact touch strip — not the entire canvas below the 500px court. */
export const RUN_PORTRAIT_CONTROL_BAND = 88;

/** Bench familiars in the upper sidelines on every layout — clear of paddles and controls. */
export function familiarPerchLayout(v: Viewport): FamiliarPerchLayout {
  if (!v.portrait) {
    return { playerX: 108, playerY: PORTRAIT_PERCH_Y, enemyX: 692, enemyY: PORTRAIT_PERCH_Y };
  }
  const scale = runCourtHeight(v) / GAME_HEIGHT;
  return {
    playerX: 108,
    playerY: Math.round(PORTRAIT_PERCH_Y * scale),
    enemyX: 692,
    enemyY: Math.round(PORTRAIT_PERCH_Y * scale),
  };
}

export function runControlBand(v: Viewport) {
  if (!v.portrait) {
    return { top: GAME_HEIGHT, height: 0, cy: GAME_HEIGHT, active: false };
  }
  const height = RUN_PORTRAIT_CONTROL_BAND;
  const top = v.height - height;
  return { top, height, cy: top + height / 2, active: true };
}

/** Portrait stretches the illustrated court; desktop keeps the 800×500 playfield. */
export function runCourtHeight(v: Viewport): number {
  if (!v.portrait) return GAME_HEIGHT;
  return runControlBand(v).top;
}

export function isPortraitViewport(): boolean {
  if (typeof window === 'undefined') return false;
  return window.innerHeight > window.innerWidth;
}

export function designSize(): { width: number; height: number } {
  if (typeof window === 'undefined') return { width: GAME_WIDTH, height: GAME_HEIGHT };
  if (!isPortraitViewport()) return { width: GAME_WIDTH, height: GAME_HEIGHT };
  // Match the device aspect ratio so Scale.FIT fills the screen height on mobile.
  const targetH = Math.round(GAME_WIDTH * (window.innerHeight / window.innerWidth));
  const minH = GAME_HEIGHT + 96;
  // Preserve the real webview aspect ratio. The old 960 cap letterboxed tall
  // phones and then forced portrait menus into only the upper half of the page.
  const maxH = 1800;
  return { width: GAME_WIDTH, height: Math.min(maxH, Math.max(minH, targetH)) };
}

export type PanelLayout = {
  cx: number;
  cy: number;
  width: number;
  height: number;
  left: number;
  top: number;
  right: number;
  bottom: number;
};

/** Centered modal panel sized to the live viewport. */
export function menuPanel(v: Viewport, maxW = 680, maxH = 520): PanelLayout {
  const width = Math.min(maxW, v.width - 32);
  const height = Math.min(maxH, v.height - 32);
  return {
    cx: v.cx,
    cy: v.cy,
    width,
    height,
    left: v.cx - width / 2,
    top: v.cy - height / 2,
    right: v.cx + width / 2,
    bottom: v.cy + height / 2,
  };
}

/** Canvas render multiplier — keeps vector UI text sharp on retina / fullscreen. */
export function renderResolution(): number {
  const dpr = window.devicePixelRatio || 1;
  const surface = designSize();
  const fit = Math.min(window.innerWidth / surface.width, window.innerHeight / surface.height);
  return Math.min(4, Math.max(2, Math.ceil(dpr * Math.max(fit, 1))));
}

/** @deprecated Prefer fixed design + renderResolution. Kept for gradual scene migration. */
export function uiFontSize(basePx: number): string {
  const fit = Math.min(window.innerWidth / GAME_WIDTH, window.innerHeight / GAME_HEIGHT);
  const portrait = window.innerHeight > window.innerWidth;
  const boost = portrait ? Math.min(1.35, 1 / Math.max(fit, 0.55)) : 1;
  return `${Math.round(basePx * boost)}px`;
}

export function applyMenuCamera(scene: Scene) {
  // Full-height portrait canvas replaces the old zoom-to-fill hack.
  scene.cameras.main.setZoom(1);
  scene.cameras.main.setScroll(0, 0);
}

export function view(scene: Scene): Viewport {
  const width = scene.scale.width;
  const height = scene.scale.height;
  return { width, height, cx: width / 2, cy: height / 2, portrait: height >= width };
}

/** Inner padding for dark/codex panel content — keeps text off card edges. */
export type PanelContentSpacing = {
  insetX: number;
  insetY: number;
  blockGap: number;
  lineGap: number;
};

export function panelContentSpacing(portrait: boolean): PanelContentSpacing {
  if (portrait) {
    return { insetX: 20, insetY: 18, blockGap: 10, lineGap: 6 };
  }
  return { insetX: 24, insetY: 16, blockGap: 10, lineGap: 6 };
}
