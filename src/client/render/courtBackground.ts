import type Phaser from 'phaser';
import { DAILY_EXCLUSIVES } from '../../shared/dailyExclusives';
import { COURT_SKINS } from '../../shared/items';
import { resolveCourtSkin } from '../../shared/dailyExclusives';

/** Phaser texture key for a full-res court PNG (distinct from atlas `court.*` frames). */
export function courtTextureKey(assetKey: string): string {
  return `court-bg.${assetKey.replace(/^court\./, '')}`;
}

/** Public asset path for a court LoRA plate (`court.midnight` → `assets/courts/court_midnight.png`). */
export function courtPngPath(assetKey: string): string {
  return `assets/courts/${assetKey.replace(/\./g, '_')}.png`;
}

/** Shop + daily exclusive court asset keys with full-res PNG plates in `public/assets/courts/`. */
export const COURT_PNG_ASSET_KEYS: readonly string[] = [
  ...new Set([
    ...Object.values(COURT_SKINS).map((court) => court.assetKey),
    ...Object.values(DAILY_EXCLUSIVES)
      .filter((def) => def.kind === 'court' && def.court)
      .map((def) => def.court!.assetKey),
  ]),
];

export function preloadCourtTextures(scene: Phaser.Scene) {
  for (const assetKey of COURT_PNG_ASSET_KEYS) {
    scene.load.image(courtTextureKey(assetKey), courtPngPath(assetKey));
  }
}

export function hasCourtBackgroundTexture(scene: Phaser.Scene, assetKey: string): boolean {
  return scene.textures.exists(courtTextureKey(assetKey));
}

export function resolveCourtAssetKey(courtId: string): string | undefined {
  return (COURT_SKINS[courtId] ?? resolveCourtSkin(courtId))?.assetKey;
}

/** Cover-fit a court plate into the playfield (768×512 art → 800×500 court). */
export function scaleCourtBackgroundImage(image: Phaser.GameObjects.Image, width: number, height: number) {
  const source = image.texture.getSourceImage();
  const scale = Math.max(width / source.width, height / source.height);
  image.setDisplaySize(source.width * scale, source.height * scale);
}

export function addCourtBackgroundImage(
  scene: Phaser.Scene,
  assetKey: string,
  width: number,
  height: number,
  depth = -5,
): Phaser.GameObjects.Image | undefined {
  if (!hasCourtBackgroundTexture(scene, assetKey)) return undefined;
  const image = scene.add.image(width / 2, height / 2, courtTextureKey(assetKey)).setDepth(depth);
  scaleCourtBackgroundImage(image, width, height);
  return image;
}

type CourtPreviewCourt = { assetKey: string; bg: string; line: string };

/** Armory / bounty preview — prefers the same LoRA plate used in runs. */
export function addCourtPreview(
  scene: Phaser.Scene,
  court: CourtPreviewCourt,
  x: number,
  y: number,
  size: number,
  depth = 3,
  alpha = 1,
): Phaser.GameObjects.Image | Phaser.GameObjects.Graphics {
  if (hasCourtBackgroundTexture(scene, court.assetKey)) {
    const image = scene.add.image(x, y, courtTextureKey(court.assetKey)).setDepth(depth).setAlpha(alpha);
    const source = image.texture.getSourceImage();
    const aspect = source.width / source.height;
    const previewH = size * 0.64;
    const previewW = previewH * aspect;
    image.setDisplaySize(previewW, previewH);
    return image;
  }
  const graphics = scene.add.graphics().setDepth(depth).setAlpha(alpha);
  graphics.fillStyle(Number.parseInt(court.bg.replace('#', '0x'), 16), 1);
  graphics.fillRect(x - size / 2, y - size * 0.32, size, size * 0.64);
  graphics.lineStyle(Math.max(1, size / 40), 0xf5e9c9, 0.7);
  graphics.strokeRect(x - size / 2, y - size * 0.32, size, size * 0.64);
  return graphics;
}
