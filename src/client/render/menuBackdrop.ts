import type Phaser from 'phaser';
import {
  hasCourtBackgroundTexture,
  resolveCourtAssetKey,
  scaleCourtBackgroundImage,
  courtTextureKey,
} from './courtBackground';

/** Full-screen atmospheric backdrop for menu / draft / result scenes. */
export const MENU_BACKDROP_TEXTURES = [
  'dungeon-hall',
  'dungeon-hall_alt',
  'quiet-court',
  'quiet-court_alt',
  'broadcast-arena',
  'broadcast-arena_alt',
  'armory-vault',
  'armory-vault_alt',
  'crypt-gallery',
  'crypt-gallery_alt',
  'lava-moat',
  'lava-moat_alt',
] as const;

export type MenuBackdropTexture = (typeof MENU_BACKDROP_TEXTURES)[number];

/**
 * Cinematic subset used for the menu session backdrop. These are wide, calm
 * establishing shots with dark negative space in the center so the menu UI
 * reads on top. The busier plates (center characters, wall-to-wall fire) stay
 * out of the menu rotation to avoid competing with the panels.
 */
export const CINEMATIC_BACKDROPS: readonly MenuBackdropTexture[] = [
  'quiet-court',
  'quiet-court_alt',
  'lava-moat_alt',
];

/** First available backdrop — stable default for tests / theme checks. */
export function getMenuBackdropKey(scene: Phaser.Scene): MenuBackdropTexture | undefined {
  return MENU_BACKDROP_TEXTURES.find((candidate) => scene.textures.exists(candidate));
}

const SESSION_BACKDROP_KEY = 'paddleborn:menu-backdrop';

function readStoredBackdrop(): MenuBackdropTexture | undefined {
  try {
    const raw = sessionStorage.getItem(SESSION_BACKDROP_KEY);
    if (!raw) return undefined;
    return MENU_BACKDROP_TEXTURES.includes(raw as MenuBackdropTexture)
      ? (raw as MenuBackdropTexture)
      : undefined;
  } catch {
    return undefined;
  }
}

function storeBackdrop(key: MenuBackdropTexture) {
  try {
    sessionStorage.setItem(SESSION_BACKDROP_KEY, key);
  } catch {
    // sessionStorage unavailable — in-memory pick still works for this page load.
  }
}

/** Random backdrop from loaded textures — use getSessionMenuBackdropKey for menus. */
export function pickMenuBackdropKey(scene: Phaser.Scene): MenuBackdropTexture | undefined {
  const available = MENU_BACKDROP_TEXTURES.filter((candidate) => scene.textures.exists(candidate));
  if (available.length === 0) return undefined;
  return available[Math.floor(Math.random() * available.length)];
}

/** One backdrop per browser session — stable across Preloader → Home → Result, etc. */
export function getSessionMenuBackdropKey(scene: Phaser.Scene): MenuBackdropTexture | undefined {
  const cinematic = CINEMATIC_BACKDROPS.filter((candidate) => scene.textures.exists(candidate));
  // Fall back to the full set only if none of the curated plates are loaded.
  const available = cinematic.length > 0
    ? cinematic
    : MENU_BACKDROP_TEXTURES.filter((candidate) => scene.textures.exists(candidate));
  if (available.length === 0) return undefined;

  const stored = readStoredBackdrop();
  if (stored && available.includes(stored)) return stored;

  const idx = Math.floor(Math.random() * available.length);
  const picked = available[idx];
  if (!picked) return undefined;
  storeBackdrop(picked);
  return picked;
}

/** True when a cached JPG backdrop was loaded in Preloader (not the procedural fallback). */
export function hasMenuBackdropImage(scene: Phaser.Scene): boolean {
  return getMenuBackdropKey(scene) !== undefined;
}

export type MenuBackdropOptions = {
  depth?: number;
  /** When set, uses the equipped court LoRA plate instead of a random cinematic JPG. */
  courtId?: string;
};

function addBackdropScrim(scene: Phaser.Scene, width: number, height: number, depth: number) {
  const shade = scene.add.graphics().setDepth(depth + 1);
  // Base darkening — kept strong so the menu panels read over any photo.
  shade.fillStyle(0x050811, 0.44);
  shade.fillRect(0, 0, width, height);
  // Top-to-bottom depth gradient (lighter at the top, heavier toward the floor).
  shade.fillGradientStyle(0x050811, 0x050811, 0x04060d, 0x04060d, 0.12, 0.12, 0.82, 0.82);
  shade.fillRect(0, 0, width, height);
  // Center scrim behind the menu UI so the codex panels stay legible.
  shade.fillStyle(0x03040a, 0.3);
  shade.fillEllipse(width / 2, height / 2, width * 0.96, height * 0.82);
  // Top/bottom bands to seat the header and footer controls.
  shade.fillStyle(0x000000, 0.34);
  shade.fillRect(0, 0, width, Math.max(18, height * 0.07));
  shade.fillRect(0, height * 0.9, width, height * 0.1);
  return shade;
}

/** Cover-fit photo backdrop + legibility scrim. Reuses cached textures from Preloader. */
export function addMenuBackdrop(scene: Phaser.Scene, options: MenuBackdropOptions | number = {}) {
  const depth = typeof options === 'number' ? options : (options.depth ?? -10);
  const courtId = typeof options === 'number' ? undefined : options.courtId;
  const width = scene.scale.width;
  const height = scene.scale.height;

  const courtAssetKey = courtId ? resolveCourtAssetKey(courtId) : undefined;
  if (courtAssetKey && hasCourtBackgroundTexture(scene, courtAssetKey)) {
    const image = scene.add.image(width / 2, height / 2, courtTextureKey(courtAssetKey)).setDepth(depth);
    scaleCourtBackgroundImage(image, width, height);
    addBackdropScrim(scene, width, height, depth);
    return image;
  }

  const key = getSessionMenuBackdropKey(scene);
  if (key) {
    const image = scene.add.image(width / 2, height / 2, key).setDepth(depth);
    const source = scene.textures.get(key).getSourceImage();
    const scale = Math.max(width / source.width, height / source.height);
    image.setScale(scale);

    addBackdropScrim(scene, width, height, depth);
    return image;
  }
  const g = scene.add.graphics().setDepth(depth);
  drawMenuBackdrop(g, scene.scale.width, scene.scale.height);
  return g;
}

/** Alias for addMenuBackdrop — shared scene background entry point. */
export const addSceneBackground = addMenuBackdrop;

export function drawMenuBackdrop(g: Phaser.GameObjects.Graphics, width: number, height: number) {
  const cx = width / 2;
  const horizon = Math.round(height * 0.58);

  // Deep vault — cool shadow above, warm floor below.
  g.fillGradientStyle(0x0a0610, 0x0a0610, 0x1a1018, 0x120c14, 1);
  g.fillRect(0, 0, width, height);

  // Back wall stone blocks.
  g.fillStyle(0x1e1624, 0.55);
  for (let row = 0; row < 8; row += 1) {
    const y = row * 28;
    const offset = row % 2 === 0 ? 0 : 36;
    for (let col = -1; col < Math.ceil(width / 72) + 1; col += 1) {
      const x = col * 72 + offset;
      g.fillRect(x + 2, y + 2, 68, 24);
      g.lineStyle(1, 0x2a2030, 0.35);
      g.strokeRect(x + 2, y + 2, 68, 24);
    }
  }

  // Central arch / pit mouth framing the UI.
  g.fillStyle(0x08050c, 0.85);
  g.fillEllipse(cx, horizon - 20, width * 0.72, height * 0.55);
  g.lineStyle(3, 0x3d2e48, 0.65);
  g.strokeEllipse(cx, horizon - 20, width * 0.72, height * 0.55);
  g.lineStyle(2, 0x5a4060, 0.4);
  g.strokeEllipse(cx, horizon - 20, width * 0.62, height * 0.48);

  // Floor perspective lines.
  g.lineStyle(1, 0x4a3848, 0.22);
  for (let i = -8; i <= 8; i += 1) {
    g.lineBetween(cx + i * 22, horizon, cx + i * (width / 5), height);
  }
  for (let row = 0; row < 6; row += 1) {
    const t = row / 6;
    const y = horizon + (height - horizon) * (t * t);
    g.lineStyle(1, 0x4a3848, 0.1 + t * 0.12);
    g.lineBetween(0, y, width, y);
  }

  // Torch pools — warm light on the flanks.
  for (const [tx, ty] of [[100, 140], [700, 140], [60, 360], [740, 360]] as const) {
    g.fillStyle(0xff8a3c, 0.06);
    g.fillCircle(tx, ty, 120);
    g.fillStyle(0xffc247, 0.1);
    g.fillCircle(tx, ty, 70);
    g.fillStyle(0xffe08a, 0.85);
    g.fillCircle(tx, ty, 5);
    g.fillStyle(0xff8a3c, 0.55);
    g.fillTriangle(tx, ty + 6, tx - 4, ty + 18, tx + 4, ty + 18);
  }

  // Hanging chains / House motif at top.
  g.lineStyle(2, 0x6a5848, 0.45);
  for (const ox of [-180, 0, 180]) {
    g.lineBetween(cx + ox, 0, cx + ox, 48);
    g.fillStyle(0xc9a227, 0.75);
    g.fillCircle(cx + ox, 52, 6);
  }

  // Subtle vignette.
  g.fillStyle(0x000000, 0.35);
  g.fillTriangle(0, 0, 140, 0, 0, 140);
  g.fillTriangle(width, 0, width - 140, 0, width, 140);
  g.fillTriangle(0, height, 140, height, 0, height - 140);
  g.fillTriangle(width, height, width - 140, height, width, height - 140);
  g.fillStyle(0x000000, 0.2);
  g.fillRect(0, 0, width, 32);
  g.fillRect(0, height - 28, width, 28);
}
