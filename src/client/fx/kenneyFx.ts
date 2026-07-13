import type Phaser from 'phaser';

/** Kenney CC0 particle sequences baked into kenney-fx atlas. */
export const KENNEY_FX = {
  atlas: 'kenney-fx',
  anims: {
    contact: { prefix: 'spark', frames: 7, fps: 36 },
    score: { prefix: 'star', frames: 9, fps: 28 },
    damage: { prefix: 'smoke', frames: 10, fps: 24 },
    heat: { prefix: 'flame', frames: 6, fps: 32 },
    ability: { prefix: 'magic', frames: 5, fps: 28 },
    strike: { prefix: 'muzzle', frames: 5, fps: 40 },
    slash: { prefix: 'slash', frames: 4, fps: 36 },
    scorch: { prefix: 'scorch', frames: 3, fps: 28 },
  },
} as const;

export type KenneyFxKind = keyof typeof KENNEY_FX.anims;

const PROCEDURAL_MAP: Record<string, KenneyFxKind> = {
  'effect.contact': 'contact',
  'effect.score': 'score',
  'effect.damage': 'damage',
  'effect.heat': 'heat',
};

export function kenneyFxKindFromFrame(frame: string): KenneyFxKind | null {
  return PROCEDURAL_MAP[frame] ?? null;
}

export function registerKenneyFx(scene: Phaser.Scene) {
  if (!scene.textures.exists(KENNEY_FX.atlas)) return;
  for (const [key, spec] of Object.entries(KENNEY_FX.anims)) {
    const animKey = `kenney.${key}`;
    if (scene.anims.exists(animKey)) continue;
    scene.anims.create({
      key: animKey,
      frames: scene.anims.generateFrameNames(KENNEY_FX.atlas, {
        prefix: `${spec.prefix}_`,
        start: 1,
        end: spec.frames,
        zeroPad: 2,
      }),
      frameRate: spec.fps,
      repeat: 0,
    });
  }
}

export function playKenneyFx(
  scene: Phaser.Scene,
  kind: KenneyFxKind,
  x: number,
  y: number,
  size: number,
  depth = 7,
  tint?: number,
): Phaser.GameObjects.Sprite | null {
  const animKey = `kenney.${kind}`;
  if (!scene.textures.exists(KENNEY_FX.atlas) || !scene.anims.exists(animKey)) return null;
  const sprite = scene.add.sprite(x, y, KENNEY_FX.atlas, `${KENNEY_FX.anims[kind].prefix}_01`).setDepth(depth);
  sprite.setDisplaySize(size, size);
  if (tint !== undefined) sprite.setTint(tint);
  sprite.play(animKey);
  sprite.on('animationcomplete', () => sprite.destroy());
  return sprite;
}
