import type Phaser from 'phaser';
import { gameAudio } from '../audio';
import { type BookLayout } from '../layout';
import { hasMenuBackdropImage } from './menuBackdrop';
import { resolveAtlasFrame } from './atlasFrame';
import { addUiText, fitUiTextWidth, sharpenUiText } from './typography';

export const UI = {
  void: 0x050811,
  panel: 0x0d1820,
  panelRaised: 0x162a2d,
  panelBorder: 0x315d58,
  parchment: 0xf4ead4,
  parchmentSoft: 0xfff8eb,
  parchmentMuted: 0xe8dcc4,
  ink: '#1c1410',
  inkMuted: '#6b5644',
  inkSoft: '#9a8470',
  gold: '#e8b830',
  goldSoft: '#f5d878',
  accent: '#b84050',
  accentSoft: '#d06070',
  success: '#3a9a68',
  info: '#5a9ec8',
  cream: '#f8f0dc',
  muted: '#a89888',
} as const;

/** @deprecated Use UI — kept for run HUD compatibility during migration. */
export const PIXEL = {
  ink: 0x11131d,
  panel: UI.panel,
  panelLight: UI.panelRaised,
  cream: UI.cream,
  gold: UI.gold,
  mint: '#3a9a68',
  danger: '#e05060',
  muted: UI.muted,
} as const;

export const BOOK = {
  leather: 0x09151c,
  leatherLight: 0x173036,
  parchment: UI.parchment,
  parchmentLight: UI.parchmentSoft,
  parchmentDark: UI.parchmentMuted,
  ink: UI.ink,
  brass: 0xd4a838,
  red: 0xb84050,
  blue: 0x4a7898,
  green: UI.success,
} as const;

export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const WEAPON_STATES = ['idle', 'strike', 'recover', 'slow', 'ability'] as const;
export const FAMILIAR_STATES = ['idle', 'cheer', 'sad', 'active'] as const;

export function sharpenSceneText(scene: Phaser.Scene) {
  sharpenUiText(scene);
}

function drawRoundedPanel(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number, radius: number, fill: number, alpha = 1) {
  g.fillStyle(fill, alpha);
  g.fillRoundedRect(x - w / 2, y - h / 2, w, h, radius);
}

function drawRoundedStroke(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number, radius: number, color: number, width = 2, alpha = 1) {
  g.lineStyle(width, color, alpha);
  g.strokeRoundedRect(x - w / 2, y - h / 2, w, h, radius);
}

type ButtonNav = {
  buttons: Phaser.GameObjects.GameObject[];
  actions: Map<Phaser.GameObjects.GameObject, () => void>;
  index: number;
  tab: (event: KeyboardEvent) => void;
  activate: () => void;
};
const navigation = new WeakMap<Phaser.Scene, ButtonNav>();

function registerKeyboardButton(scene: Phaser.Scene, button: Phaser.GameObjects.GameObject, onClick: () => void) {
  let nav = navigation.get(scene);
  if (!nav) {
    const next: ButtonNav = {
      buttons: [],
      actions: new Map(),
      index: -1,
      tab: () => undefined,
      activate: () => undefined,
    };
    next.tab = (event: KeyboardEvent) => {
      if (!next.buttons.length) return;
      if ((event.shiftKey && next.index <= 0) || (!event.shiftKey && next.index === next.buttons.length - 1)) {
        next.index = -1;
        return;
      }
      event.preventDefault();
      next.index = event.shiftKey ? next.index - 1 : next.index + 1;
    };
    next.activate = () => {
      const selected = next.buttons[next.index];
      if (selected) next.actions.get(selected)?.();
    };
    nav = next;
    navigation.set(scene, nav);
    scene.input.keyboard?.on('keydown-TAB', next.tab);
    scene.input.keyboard?.on('keydown-ENTER', next.activate);
    scene.input.keyboard?.on('keydown-SPACE', next.activate);
    scene.events.once('shutdown', () => {
      scene.input.keyboard?.off('keydown-TAB', next.tab);
      scene.input.keyboard?.off('keydown-ENTER', next.activate);
      scene.input.keyboard?.off('keydown-SPACE', next.activate);
      navigation.delete(scene);
    });
  }
  nav.buttons.push(button);
  nav.actions.set(button, onClick);
}

export function resetPixelNavigation(scene: Phaser.Scene) {
  const nav = navigation.get(scene);
  if (!nav) return;
  nav.buttons = [];
  nav.actions.clear();
  nav.index = -1;
}

function addBackdropGlow(scene: Phaser.Scene, cx: number, cy: number, radius: number, color: number, alpha: number) {
  const g = scene.add.graphics().setDepth(-3);
  for (let r = radius; r > 8; r -= 12) {
    g.fillStyle(color, (alpha * (radius - r)) / radius);
    g.fillCircle(cx, cy, r);
  }
  return g;
}

export function addBookSpread(scene: Phaser.Scene) {
  const photo = hasMenuBackdropImage(scene);
  if (!photo) addBackdropGlow(scene, 400, 250, 420, BOOK.leatherLight, 0.35);
  const g = scene.add.graphics().setDepth(-2);
  g.fillStyle(0x000000, photo ? 0.28 : 0.45);
  g.fillRoundedRect(30, 36, 752, 446, 18);
  g.fillStyle(BOOK.leather, photo ? 0.68 : 1);
  g.fillRoundedRect(24, 30, 752, 446, 16);
  g.lineStyle(2, 0x0a0608, photo ? 0.65 : 0.9);
  g.strokeRoundedRect(24, 30, 752, 446, 16);
  g.fillStyle(BOOK.leatherLight, photo ? 0.72 : 0.95);
  g.fillRoundedRect(34, 40, 732, 426, 12);
  g.fillStyle(BOOK.parchmentDark, photo ? 0.82 : 1);
  g.fillRoundedRect(50, 52, 334, 400, 8);
  g.fillRoundedRect(406, 52, 334, 400, 8);
  g.fillStyle(BOOK.parchmentLight, photo ? 0.78 : 0.92);
  g.fillRoundedRect(58, 60, 318, 384, 6);
  g.fillRoundedRect(414, 60, 318, 384, 6);
  g.fillGradientStyle(0xffffff, 0xe7d6b7, 0xffffff, 0xd8c5a4, 0.08, 0.16, 0.08, 0.18);
  g.fillRoundedRect(58, 60, 318, 384, 6);
  g.fillRoundedRect(414, 60, 318, 384, 6);
  g.fillStyle(0x120a10, 0.88);
  g.fillRoundedRect(388, 48, 22, 408, 4);
  g.fillStyle(BOOK.brass, 0.85);
  g.fillRoundedRect(394, 52, 10, 400, 3);
  for (const [x, y] of [[32, 34], [744, 34], [32, 446], [744, 446]] as const) {
    g.fillStyle(BOOK.brass, 1);
    g.fillCircle(x, y, 5);
    g.fillStyle(0xf5d878, 1);
    g.fillCircle(x, y, 2.5);
  }
  g.fillStyle(BOOK.red, 1);
  g.fillCircle(400, 36, 13);
  g.fillStyle(BOOK.parchmentLight, 1);
  g.fillCircle(400, 36, 8);
  return g;
}

export function addBookPage(scene: Phaser.Scene, layout?: BookLayout) {
  const page = layout ?? { left: 138, top: 78, width: 524, height: 344, centerX: 400, centerY: 250, crestY: 98 };
  const { left, top, width, height, centerX, centerY } = page;
  const photo = hasMenuBackdropImage(scene);
  const portrait = scene.scale.height >= scene.scale.width;
  if (photo && portrait) return undefined;
  if (!photo) addBackdropGlow(scene, centerX, centerY, Math.max(width, height) * 0.55, BOOK.leatherLight, 0.28);
  const g = scene.add.graphics().setDepth(-2);
  g.fillStyle(0x000000, 0.4);
  g.fillRoundedRect(left + 4, top + 6, width, height, 14);
  g.fillStyle(BOOK.leather, 1);
  g.fillRoundedRect(left, top, width, height, 12);
  g.lineStyle(2, 0x0a0608, 0.85);
  g.strokeRoundedRect(left, top, width, height, 12);
  g.fillStyle(BOOK.leatherLight, 0.92);
  g.fillRoundedRect(left + 8, top + 8, width - 16, height - 16, 10);
  g.fillStyle(BOOK.parchmentDark, 1);
  g.fillRoundedRect(left + 14, top + 14, width - 28, height - 28, 8);
  g.fillStyle(BOOK.parchmentLight, 0.95);
  g.fillRoundedRect(left + 20, top + 20, width - 40, height - 40, 6);
  g.fillGradientStyle(0xffffff, 0xe3d2b3, 0xffffff, 0xd6c19e, 0.06, 0.16, 0.06, 0.18);
  g.fillRoundedRect(left + 20, top + 20, width - 40, height - 40, 6);
  g.fillStyle(BOOK.red, 0.92);
  g.fillCircle(left + width - 28, top + 24, 10);
  g.fillStyle(BOOK.parchmentLight, 0.96);
  g.fillCircle(left + width - 28, top + 24, 6);
  return g;
}

type ModernButtonOpts = {
  width?: number;
  height?: number;
  depth?: number;
  touchHeight?: number;
  touchFriendly?: boolean;
  variant?: 'primary' | 'secondary' | 'ghost';
};

export function addModernButton(
  scene: Phaser.Scene,
  x: number,
  y: number,
  label: string,
  onClick: () => void,
  disabled = false,
  opts: ModernButtonOpts = {},
) {
  const width = opts.width ?? 240;
  const height = opts.height ?? 44;
  const depth = opts.depth ?? 2;
  const touchFriendly = opts.touchFriendly ?? window.innerWidth < 600;
  const variant = opts.variant ?? 'primary';
  const radius = 10;
  const container = scene.add.container(x, y).setDepth(depth);
  const shadow = scene.add.graphics();
  const bg = scene.add.graphics();
  const fill = disabled
    ? BOOK.parchmentDark
    : variant === 'primary'
      ? BOOK.parchmentLight
      : variant === 'ghost'
        ? BOOK.parchment
        : BOOK.parchmentLight;
  const stroke = disabled ? 0x785b39 : variant === 'primary' ? BOOK.brass : BOOK.leatherLight;
  drawRoundedPanel(shadow, 2, 3, width, height, radius, 0x000000, 0.28);
  drawRoundedPanel(bg, 0, 0, width, height, radius, fill, disabled ? 0.7 : 1);
  drawRoundedStroke(bg, 0, 0, width, height, radius, stroke, variant === 'primary' ? 2 : 1.5);
  const [titleLine, ...descLines] = label.split('\n');
  const descLine = descLines.join('\n');
  const titleY = descLine ? -10 : 0;
  const title = addUiText(scene, 0, titleY, titleLine || label, 'buttonTitle', {
    color: disabled ? UI.inkSoft : UI.ink,
    align: 'center',
  }).setOrigin(0.5);
  const desc = descLine
    ? addUiText(scene, 0, titleY + 22, descLine, 'buttonDesc', {
      color: disabled ? UI.inkSoft : UI.inkMuted,
      align: 'center',
    }).setOrigin(0.5)
    : null;
  container.add([shadow, bg, title, ...(desc ? [desc] : [])]);
  if (!disabled) {
    const hitH = opts.touchHeight ?? (touchFriendly ? Math.max(height + 24, 56) : height);
    const hit = scene.add.rectangle(0, 0, width, hitH, 0xffffff, 0.001).setInteractive({ useHandCursor: true });
    container.add(hit);
    const activate = () => { gameAudio.ui(); onClick(); };
    const hover = () => { bg.clear(); drawRoundedPanel(bg, 0, 0, width, height, radius, BOOK.parchmentLight, 1); drawRoundedStroke(bg, 0, 0, width, height, radius, BOOK.brass, 2); };
    const rest = () => { bg.clear(); drawRoundedPanel(bg, 0, 0, width, height, radius, fill, 1); drawRoundedStroke(bg, 0, 0, width, height, radius, stroke, variant === 'primary' ? 2 : 1.5); container.setScale(1); title.setScale(1); desc?.setScale(1); };
    hit.on('pointerover', hover);
    hit.on('pointerout', rest);
    hit.on('pointerdown', () => { container.setScale(0.98); title.setScale(0.98); desc?.setScale(0.98); });
    hit.on('pointerup', () => { rest(); activate(); });
    registerKeyboardButton(scene, hit, activate);
  }
  return container;
}

export function addBookButton(
  scene: Phaser.Scene,
  x: number,
  y: number,
  label: string,
  onClick: () => void,
  width = 240,
  height = 44,
  disabled = false,
  touchHeight?: number,
  touchFriendly = window.innerWidth < 600,
) {
  return addModernButton(scene, x, y, label, onClick, disabled, {
    width,
    height,
    touchFriendly,
    variant: 'primary',
    ...(touchHeight === undefined ? {} : { touchHeight }),
  });
}

export function addBookBookmark(scene: Phaser.Scene, x: number, y: number, label: string, onClick: () => void, selected = false, disabled = false, touchFriendly = window.innerWidth < 600) {
  const narrow = touchFriendly;
  const w = 118;
  const h = narrow ? 40 : 32;
  const g = scene.add.graphics().setDepth(4);
  const fill = selected ? BOOK.red : disabled ? BOOK.parchmentDark : BOOK.leatherLight;
  drawRoundedPanel(g, x, y - 2, w, h, 6, fill, 1);
  if (selected) drawRoundedStroke(g, x, y - 2, w, h, 6, BOOK.brass, 2);
  const tail = scene.add.triangle(x, y + 16, 0, 0, w, 0, w / 2, 10, fill).setDepth(3);
  addUiText(scene, x, y - 2, label, narrow ? 'caption' : 'micro', { color: UI.cream, fontStyle: 'bold', align: 'center' }).setOrigin(0.5).setDepth(5);
  if (!selected && !disabled) {
    const hit = scene.add.rectangle(x, y, w, narrow ? 72 : h + 12, 0xffffff, 0.001).setInteractive({ useHandCursor: true }).setDepth(6);
    const activate = () => { gameAudio.ui(); onClick(); };
    hit.on('pointerdown', activate);
    registerKeyboardButton(scene, hit, activate);
  }
  return { button: g, tail };
}

export function addBookItemSlot(scene: Phaser.Scene, x: number, y: number, onClick: () => void, selected = false, width = 118, height = 88) {
  const g = scene.add.graphics().setDepth(1);
  const fill = selected ? UI.parchmentMuted : BOOK.parchment;
  drawRoundedPanel(g, x, y, width, height, 8, fill, 1);
  drawRoundedStroke(g, x, y, width, height, 8, selected ? BOOK.brass : BOOK.parchmentDark, selected ? 2.5 : 1.5);
  const hit = scene.add.rectangle(x, y, width, height, 0xffffff, 0.001).setInteractive({ useHandCursor: true }).setDepth(2);
  hit.on('pointerover', () => { g.clear(); drawRoundedPanel(g, x, y, width, height, 8, BOOK.parchmentLight, 1); drawRoundedStroke(g, x, y, width, height, 8, BOOK.brass, 1.5); });
  hit.on('pointerout', () => { g.clear(); drawRoundedPanel(g, x, y, width, height, 8, fill, 1); drawRoundedStroke(g, x, y, width, height, 8, selected ? BOOK.brass : BOOK.parchmentDark, selected ? 2.5 : 1.5); });
  const activate = () => { gameAudio.ui(); onClick(); };
  hit.on('pointerdown', activate);
  registerKeyboardButton(scene, hit, activate);
  return hit;
}

export function addModernPanel(scene: Phaser.Scene, x: number, y: number, width: number, height: number, depth = -1) {
  const photo = hasMenuBackdropImage(scene);
  const g = scene.add.graphics().setDepth(depth);
  drawRoundedPanel(g, x + 4, y + 5, width, height, 14, 0x000000, photo ? 0.32 : 0.45);
  drawRoundedPanel(g, x, y, width, height, 14, 0x16101c, photo ? 0.8 : 0.94);
  drawRoundedStroke(g, x, y, width, height, 14, 0x5a4060, 2, 0.75);
  drawRoundedStroke(g, x, y, width - 8, height - 8, 12, 0x3d2e48, 1, 0.35);
  g.fillStyle(0xe8b830, 0.08);
  g.fillRoundedRect(x - width / 2 + 16, y - height / 2 + 12, width - 32, 36, 8);
  return g;
}

/** @deprecated */ export function addPixelPanel(scene: Phaser.Scene, x: number, y: number, width: number, height: number) {
  return addModernPanel(scene, x, y, width, height);
}

export function addPixelButton(scene: Phaser.Scene, x: number, y: number, label: string, onClick: () => void, width = 260, height = 44, disabled = false) {
  return addModernButton(scene, x, y, label, onClick, disabled, { width, height, variant: 'secondary' });
}

export function addStatChip(scene: Phaser.Scene, x: number, y: number, label: string, value: string) {
  const g = scene.add.graphics().setDepth(2);
  drawRoundedPanel(g, x, y, 120, 36, 8, UI.panelRaised, 0.92);
  drawRoundedStroke(g, x, y, 120, 36, 8, UI.panelBorder, 1);
  addUiText(scene, x - 42, y, label, 'micro', { color: UI.muted, maxWidth: 72 }).setOrigin(0, 0.5).setDepth(3);
  addUiText(scene, x + 52, y, value, 'caption', { color: UI.goldSoft, fontStyle: 'bold', maxWidth: 52, align: 'right' }).setOrigin(1, 0.5).setDepth(3);
}

export function addParchmentCard(scene: Phaser.Scene, x: number, y: number, width: number, height: number, depth = 1) {
  const g = scene.add.graphics().setDepth(depth);
  drawRoundedPanel(g, x + 2, y + 3, width, height, 10, 0x000000, 0.12);
  drawRoundedPanel(g, x, y, width, height, 10, BOOK.parchment, 1);
  drawRoundedStroke(g, x, y, width, height, 10, BOOK.parchmentDark, 1.5);
  return g;
}

export function addCodexSurface(scene: Phaser.Scene, x: number, y: number, width: number, height: number, depth = -2) {
  const photo = hasMenuBackdropImage(scene);
  const portrait = scene.scale.height >= scene.scale.width;
  if (photo && portrait) return undefined;
  const g = scene.add.graphics().setDepth(depth);
  drawRoundedPanel(g, x + 5, y + 7, width, height, 16, 0x02050a, photo ? 0.38 : 0.56);
  drawRoundedPanel(g, x, y, width, height, 16, 0x081118, photo ? 0.72 : 0.96);
  drawRoundedStroke(g, x, y, width, height, 16, 0x294047, 2, 0.9);
  drawRoundedStroke(g, x, y, width - 10, height - 10, 13, 0x172a30, 1, 0.85);
  return g;
}

/** Opaque column behind portrait menu blocks — keeps buttons readable on photo backdrops. */
export function addMenuColumnSurface(scene: Phaser.Scene, x: number, y: number, width: number, height: number, depth = -1) {
  const g = scene.add.graphics().setDepth(depth);
  const radius = 14;
  // Height is the full menu block; shadow bleed stays inside the passed bounds.
  const shadowH = height + 6;
  drawRoundedPanel(g, x + 3, y + 3, width, shadowH, radius, 0x02050a, 0.42);
  drawRoundedPanel(g, x, y, width, height, radius, 0x081118, 0.9);
  drawRoundedStroke(g, x, y, width, height, radius, 0x294047, 2, 0.88);
  drawRoundedStroke(g, x, y, width - 8, height - 8, radius - 2, 0x172a30, 1, 0.55);
  return g;
}

export function addDarkPanel(scene: Phaser.Scene, x: number, y: number, width: number, height: number, depth = 0) {
  const g = scene.add.graphics().setDepth(depth);
  drawRoundedPanel(g, x, y, width, height, 10, 0x101d25, 0.94);
  drawRoundedStroke(g, x, y, width, height, 10, 0x2a434a, 1.5, 0.9);
  return g;
}

/** Subtle horizontal rule between sections inside a shared panel. */
export function addPanelSectionDivider(scene: Phaser.Scene, centerX: number, y: number, width: number, depth = 2, inset = 16) {
  const g = scene.add.graphics().setDepth(depth);
  g.lineStyle(1, 0x294149, 0.65);
  g.lineBetween(centerX - width / 2 + inset, y, centerX + width / 2 - inset, y);
  return g;
}

export function addDarkButton(
  scene: Phaser.Scene,
  x: number,
  y: number,
  label: string,
  onClick: () => void,
  width = 240,
  height = 44,
  disabled = false,
  selected = false,
  tab = false,
) {
  const container = scene.add.container(x, y).setDepth(4);
  const bg = scene.add.graphics();
  const draw = (hover = false) => {
    bg.clear();
    drawRoundedPanel(bg, 0, 0, width, height, 8, disabled ? 0x142029 : hover ? 0x1b3139 : selected ? 0x1d353b : 0x12232b, disabled ? 0.62 : 1);
    const strokeColor = selected ? BOOK.brass : hover && !tab ? BOOK.brass : 0x35515a;
    drawRoundedStroke(bg, 0, 0, width, height, 8, strokeColor, selected ? 2 : 1.25, disabled ? 0.45 : 0.9);
  };
  draw();
  const text = addUiText(scene, 0, 0, label, tab ? 'caption' : 'buttonTitle', {
    color: disabled ? '#718087' : UI.cream,
    align: 'center',
    fontStyle: 'bold',
  }).setOrigin(0.5);
  fitUiTextWidth(text, width - (tab ? 14 : 20), tab ? 0.72 : 0.55);
  container.add([bg, text]);
  if (!disabled) {
    const hit = scene.add.rectangle(0, 0, width, Math.max(height, 52), 0xffffff, 0.001).setInteractive({ useHandCursor: true });
    container.add(hit);
    const activate = () => { gameAudio.ui(); onClick(); };
    hit.on('pointerover', () => draw(true));
    hit.on('pointerout', () => { draw(); container.setScale(1); });
    hit.on('pointerdown', () => container.setScale(0.985));
    hit.on('pointerup', () => { container.setScale(1); draw(true); activate(); });
    registerKeyboardButton(scene, hit, activate);
  }
  return container;
}

export function addDarkItemSlot(scene: Phaser.Scene, x: number, y: number, width: number, height: number, onClick: () => void, selected = false) {
  const g = scene.add.graphics().setDepth(2);
  const draw = (hover = false) => {
    g.clear();
    drawRoundedPanel(g, x, y, width, height, 8, selected ? 0x1a3037 : hover ? 0x162a32 : 0x0e1b22, 1);
    drawRoundedStroke(g, x, y, width, height, 8, selected || hover ? BOOK.brass : 0x294149, selected ? 2 : 1, 0.95);
  };
  draw();
  const hit = scene.add.rectangle(x, y, width, Math.max(height, 52), 0xffffff, 0.001).setInteractive({ useHandCursor: true }).setDepth(5);
  hit.on('pointerover', () => draw(true));
  hit.on('pointerout', () => draw());
  const activate = () => { gameAudio.ui(); onClick(); };
  hit.on('pointerdown', activate);
  registerKeyboardButton(scene, hit, activate);
  return hit;
}

export function addLoadoutSlot(scene: Phaser.Scene, x: number, y: number, frame: string, name: string, size = 80) {
  const g = scene.add.graphics().setDepth(1);
  drawRoundedPanel(g, x, y, size + 16, size + 28, 10, BOOK.parchment, 1);
  drawRoundedStroke(g, x, y, size + 16, size + 28, 10, BOOK.parchmentDark, 1.5);
  const image = scene.add.image(x, y - 6, 'game-atlas', resolveAtlasFrame(scene, frame)).setDisplaySize(size, size).setDepth(2);
  addUiText(scene, x, y + size / 2 + 4, name, 'caption', { color: UI.ink, align: 'center', wordWrap: { width: size + 12 } }).setOrigin(0.5, 0).setDepth(3);
  return image;
}
