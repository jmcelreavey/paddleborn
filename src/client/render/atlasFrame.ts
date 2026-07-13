import type Phaser from 'phaser';

const FALLBACK_FRAME = 'ui.category.upgrade';

export function atlasHasFrame(scene: Phaser.Scene, frame: string): boolean {
  return scene.textures.exists('game-atlas') && scene.textures.get('game-atlas').has(frame);
}

/** Avoid black/missing atlas tiles when a frame key is wrong or not baked yet. */
export function resolveAtlasFrame(scene: Phaser.Scene, frame: string, fallback = FALLBACK_FRAME): string {
  if (atlasHasFrame(scene, frame)) return frame;
  if (atlasHasFrame(scene, fallback)) return fallback;
  return frame;
}

export function addAtlasImage(
  scene: Phaser.Scene,
  x: number,
  y: number,
  frame: string,
  size: number,
  depth = 2,
  fallback?: string,
): Phaser.GameObjects.Image {
  return scene
    .add
    .image(x, y, 'game-atlas', resolveAtlasFrame(scene, frame, fallback))
    .setDisplaySize(size, size)
    .setDepth(depth);
}
