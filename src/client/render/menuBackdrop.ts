import type Phaser from 'phaser';

/** Full-screen atmospheric backdrop for menu / draft / result scenes. */
export const MENU_BACKDROP_TEXTURES = ['dungeon-hall', 'dungeon-hall_alt', 'quiet-court'] as const;

export type MenuBackdropTexture = (typeof MENU_BACKDROP_TEXTURES)[number];

export function getMenuBackdropKey(scene: Phaser.Scene): MenuBackdropTexture | undefined {
  return MENU_BACKDROP_TEXTURES.find((candidate) => scene.textures.exists(candidate));
}

/** True when a cached JPG backdrop was loaded in Preloader (not the procedural fallback). */
export function hasMenuBackdropImage(scene: Phaser.Scene): boolean {
  return getMenuBackdropKey(scene) !== undefined;
}

/** Cover-fit photo backdrop + legibility scrim. Reuses cached textures from Preloader. */
export function addMenuBackdrop(scene: Phaser.Scene, depth = -10) {
  const key = getMenuBackdropKey(scene);
  if (key) {
    const width = scene.scale.width;
    const height = scene.scale.height;
    const image = scene.add.image(width / 2, height / 2, key).setDepth(depth);
    const source = scene.textures.get(key).getSourceImage();
    const scale = Math.max(width / source.width, height / source.height);
    image.setScale(scale);

    const shade = scene.add.graphics().setDepth(depth + 1);
    shade.fillStyle(0x050811, 0.34);
    shade.fillRect(0, 0, width, height);
    shade.fillGradientStyle(0x050811, 0x050811, 0x050811, 0x050811, 0.1, 0.1, 0.76, 0.76);
    shade.fillRect(0, 0, width, height);
    shade.fillStyle(0x000000, 0.3);
    shade.fillRect(0, 0, width, Math.max(18, height * 0.06));
    shade.fillRect(0, height * 0.9, width, height * 0.1);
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
