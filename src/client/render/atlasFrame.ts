import type Phaser from 'phaser';
import { categoryFallbackFrame, countAnimFrameIndices } from '../../shared/atlasFrameUtils';
import { knockoutNearBlackRgba } from '../../shared/knockoutNearBlack';
import { reducedMotion } from './theme';

const FALLBACK_FRAME = 'ui.category.upgrade';

export { categoryFallbackFrame, countAnimFrameIndices } from '../../shared/atlasFrameUtils';

export function atlasHasFrame(scene: Phaser.Scene, frame: string): boolean {
  return scene.textures.exists('game-atlas') && scene.textures.get('game-atlas').has(frame);
}

/** Avoid black/missing atlas tiles when a frame key is wrong or not baked yet. */
export function resolveAtlasFrame(scene: Phaser.Scene, frame: string, fallback?: string): string {
  if (atlasHasFrame(scene, frame)) return frame;
  const chain = fallback ?? categoryFallbackFrame(frame);
  if (atlasHasFrame(scene, chain)) return chain;
  if (atlasHasFrame(scene, FALLBACK_FRAME)) return FALLBACK_FRAME;
  return frame;
}

export function countAtlasAnimFrames(scene: Phaser.Scene, base: string, max = 8): number {
  const resolved = resolveAtlasFrame(scene, base);
  return countAnimFrameIndices((frame) => atlasHasFrame(scene, frame), resolved, max);
}

/** Loop only frames that exist in the atlas — never request missing `_2`/`_3` keys. */
export function loopAtlasFrame(scene: Phaser.Scene, base: string, ms = 160, max = 8, fallback?: string): string {
  const resolved = resolveAtlasFrame(scene, base, fallback);
  const count = countAnimFrameIndices((frame) => atlasHasFrame(scene, frame), resolved, max);
  if (reducedMotion() || count <= 1) return resolved;
  const index = Math.floor(scene.time.now / ms) % count;
  if (index === 0) return resolved;
  const frame = `${resolved}_${index}`;
  return atlasHasFrame(scene, frame) ? frame : resolved;
}

/** Runtime near-black knockout for a single atlas frame (cached canvas texture). */
export function ensureKnockedOutAtlasTexture(
  scene: Phaser.Scene,
  frame: string,
  fallback?: string,
): { key: string; frame?: string } {
  const resolved = resolveAtlasFrame(scene, frame, fallback);
  if (!atlasHasFrame(scene, resolved)) {
    return { key: 'game-atlas', frame: resolved };
  }
  const cacheKey = `atlas-ko:${resolved}`;
  if (scene.textures.exists(cacheKey)) return { key: cacheKey };

  const atlas = scene.textures.get('game-atlas');
  const sourceFrame = atlas.get(resolved);
  const w = Math.max(1, Math.round(sourceFrame.cutWidth));
  const h = Math.max(1, Math.round(sourceFrame.cutHeight));
  const canvasTexture = scene.textures.createCanvas(cacheKey, w, h);
  if (!canvasTexture) return { key: 'game-atlas', frame: resolved };

  const ctx = canvasTexture.getContext();
  const source = atlas.getSourceImage() as CanvasImageSource;
  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(
    source,
    sourceFrame.cutX,
    sourceFrame.cutY,
    sourceFrame.cutWidth,
    sourceFrame.cutHeight,
    0,
    0,
    w,
    h,
  );
  const imageData = ctx.getImageData(0, 0, w, h);
  knockoutNearBlackRgba(imageData.data, w, h);
  ctx.putImageData(imageData, 0, 0);
  canvasTexture.refresh();
  return { key: cacheKey };
}

export function addAtlasImage(
  scene: Phaser.Scene,
  x: number,
  y: number,
  frame: string,
  size: number,
  depth = 2,
  fallback?: string,
  options?: { knockout?: boolean },
): Phaser.GameObjects.Image {
  if (options?.knockout) {
    const texture = ensureKnockedOutAtlasTexture(scene, frame, fallback);
    return scene.add.image(x, y, texture.key, texture.frame).setDisplaySize(size, size).setDepth(depth);
  }
  return scene
    .add
    .image(x, y, 'game-atlas', resolveAtlasFrame(scene, frame, fallback))
    .setDisplaySize(size, size)
    .setDepth(depth);
}
