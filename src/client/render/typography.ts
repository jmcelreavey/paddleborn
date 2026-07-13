import { GameObjects } from 'phaser';
import type Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, renderResolution } from '../layout';

/**
 * UI text uses Phaser's canvas Text (not DOM) so it scales with FIT like everything else.
 * Sizes are in game-space pixels on the 800×500 surface — bump uiScale when the canvas
 * is shrunk on small viewports so labels stay legible after downscaling.
 */
export const FONT = {
  display: '"Cinzel", "Palatino Linotype", "Book Antiqua", Georgia, serif',
  body: '"Avenir Next", system-ui, -apple-system, "Segoe UI", sans-serif',
} as const;

export type UiTextRole = 'display' | 'title' | 'heading' | 'body' | 'caption' | 'label' | 'micro' | 'hud' | 'buttonTitle' | 'buttonDesc';

const BASE_PX: Record<UiTextRole, number> = {
  display: 36,
  title: 26,
  heading: 20,
  body: 17,
  caption: 15,
  label: 16,
  micro: 13,
  hud: 14,
  buttonTitle: 18,
  buttonDesc: 15,
};

/** Boost logical font size when the canvas is letterboxed small on mobile. */
export function uiScale(): number {
  if (typeof window === 'undefined') return 1;
  const fit = Math.min(window.innerWidth / GAME_WIDTH, window.innerHeight / GAME_HEIGHT);
  if (fit >= 0.92) return 1;
  // Portrait scenes now allocate real space for their content. A small optical
  // boost is still useful after FIT scaling, but the previous 1.45 cap made
  // labels physically overlap their controls on narrow Reddit webviews.
  return Math.min(1.22, 1 / Math.max(fit, 0.72));
}

function scaledPx(role: UiTextRole): string {
  return `${Math.round(BASE_PX[role] * uiScale())}px`;
}

export type UiTextOptions = Phaser.Types.GameObjects.Text.TextStyle & {
  role?: UiTextRole;
  /** Shorthand for wordWrap when text must stay inside a box. */
  maxWidth?: number;
};

export function boundTextWidth(width: number, padding = 12): number {
  return Math.max(24, width - padding * 2);
}

export function textWrap(width: number, padding = 12): NonNullable<Phaser.Types.GameObjects.Text.TextStyle['wordWrap']> {
  return { width: boundTextWidth(width, padding), useAdvancedWrap: true };
}

export function uiTextStyle(role: UiTextRole, extra: UiTextOptions = {}): Phaser.Types.GameObjects.Text.TextStyle {
  const { role: _role, fontSize, maxWidth, wordWrap, ...rest } = extra;
  const isDisplay = role === 'display' || role === 'title';
  const bold = role === 'buttonTitle' || role === 'heading' || role === 'label' || role === 'hud';
  const resolvedWrap = wordWrap ?? (maxWidth !== undefined ? { width: maxWidth, useAdvancedWrap: true } : undefined);
  return {
    fontFamily: isDisplay ? FONT.display : FONT.body,
    fontSize: fontSize ?? scaledPx(role),
    ...(bold ? { fontStyle: 'bold' as const } : {}),
    color: '#f4ead4',
    resolution: renderResolution(),
    ...rest,
    ...(resolvedWrap ? { wordWrap: resolvedWrap } : {}),
  };
}

export function addUiText(
  scene: Phaser.Scene,
  x: number,
  y: number,
  content: string,
  role: UiTextRole,
  extra: UiTextOptions = {},
) {
  const text = scene.add.text(x, y, content, uiTextStyle(role, extra));
  text.setStroke('#000000', role === 'display' ? 1 : 0);
  if (role === 'display') text.setShadow(0, 2, '#000000', 3, true, true);
  return text;
}

/** Keep short labels on one line by scaling them uniformly to their available width. */
export function fitUiTextWidth(text: Phaser.GameObjects.Text, maxWidth: number, minScale = 0.55) {
  if (text.width > maxWidth) text.setScale(Math.max(minScale, maxWidth / text.width));
  return text;
}

export function sharpenUiText(scene: Phaser.Scene) {
  const resolution = renderResolution();
  for (const child of scene.children.list) {
    if (child instanceof GameObjects.Text) {
      child.setResolution(resolution);
      child.setPadding(2, 4, 2, 4);
    }
  }
}

export async function ensureUiFontsReady() {
  if (typeof document === 'undefined') return;
  try {
    await document.fonts.load(`700 ${Math.round(BASE_PX.display * uiScale())}px Cinzel`);
    await document.fonts.ready;
  } catch {
    // system-ui works offline; display titles fall back to Georgia.
  }
}
