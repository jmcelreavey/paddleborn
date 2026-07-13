import type Phaser from 'phaser';
import type { CreatureType, PowerUpType } from '../../shared/types';
import { reducedMotion } from '../render/theme';

const POWERUP_COLORS: Record<PowerUpType, number> = {
  grow: 0x22c55e,
  multiball: 0xf97316,
  slowmo: 0x3b82f6,
  shield: 0x38bdf8,
  heart: 0xec4899,
};

const CREATURE_COLORS: Record<CreatureType, number> = {
  ghost: 0xa78bfa,
  demon: 0xef4444,
  fairy: 0x34d399,
  blob: 0xf59e0b,
};

type TrailPoint = { x: number; y: number };

const TRAIL_LENGTH = 6;
const TRAIL_MIN_DIST = 2;

export class OrbEffectManager {
  private readonly gfx: Phaser.GameObjects.Graphics;
  private readonly trails = new Map<object, TrailPoint[]>();
  private readonly phases = new Map<object, number>();

  constructor(scene: Phaser.Scene) {
    this.gfx = scene.add.graphics().setDepth(3);
  }

  remove(actor: object) {
    this.trails.delete(actor);
    this.phases.delete(actor);
  }

  destroy() {
    this.trails.clear();
    this.phases.clear();
    this.gfx.destroy();
  }

  update(
    time: number,
    powerUps: { type: PowerUpType }[],
    creatures: { type: CreatureType }[],
    powerSprites: Map<object, Phaser.GameObjects.Image>,
    creatureSprites: Map<object, Phaser.GameObjects.Image>,
  ) {
    this.gfx.clear();
    const motion = !reducedMotion();
    const active = new Set<object>();

    for (const powerUp of powerUps) {
      const sprite = powerSprites.get(powerUp);
      if (!sprite) continue;
      active.add(powerUp);
      const { x, y } = sprite;
      const color = POWERUP_COLORS[powerUp.type];
      const phase = this.phaseFor(powerUp, x, y);
      this.drawGlow(x, y, color, phase, time, 20);
      if (motion) {
        this.pushTrail(powerUp, x, y);
        this.drawTrail(color, powerUp);
        this.drawPowerUpFlair(powerUp.type, x, y, color, time, phase);
      }
    }

    for (const creature of creatures) {
      const sprite = creatureSprites.get(creature);
      if (!sprite) continue;
      active.add(creature);
      const { x, y } = sprite;
      const color = CREATURE_COLORS[creature.type];
      const phase = this.phaseFor(creature, x, y);
      this.drawGlow(x, y, color, phase, time, 22);
      if (motion) {
        this.pushTrail(creature, x, y);
        this.drawCreatureFlair(creature.type, x, y, color, time, phase, creature);
      }
    }

    for (const actor of this.trails.keys()) {
      if (!active.has(actor)) this.remove(actor);
    }
  }

  private phaseFor(actor: object, x: number, y: number) {
    let phase = this.phases.get(actor);
    if (phase === undefined) {
      phase = (x * 0.07 + y * 0.11) % (Math.PI * 2);
      this.phases.set(actor, phase);
    }
    return phase;
  }

  private pushTrail(actor: object, x: number, y: number) {
    let points = this.trails.get(actor);
    if (!points) {
      points = [];
      this.trails.set(actor, points);
    }
    const last = points.at(-1);
    if (!last || Math.hypot(x - last.x, y - last.y) > TRAIL_MIN_DIST) {
      points.push({ x, y });
      if (points.length > TRAIL_LENGTH) points.shift();
    }
  }

  private drawGlow(x: number, y: number, color: number, phase: number, time: number, radius: number) {
    const pulse = reducedMotion() ? 0.2 : 0.14 + Math.sin(time / 380 + phase) * 0.06;
    this.gfx.fillStyle(color, pulse * 0.45);
    this.gfx.fillCircle(x, y, radius + 6);
    this.gfx.fillStyle(color, pulse);
    this.gfx.fillCircle(x, y, radius);
  }

  private drawTrail(color: number, actor: object, alphaScale = 1) {
    const points = this.trails.get(actor);
    if (!points || points.length < 2) return;
    for (let index = 0; index < points.length - 1; index += 1) {
      const t = (index + 1) / points.length;
      const point = points[index];
      if (!point) continue;
      this.gfx.fillStyle(color, t * 0.11 * alphaScale);
      this.gfx.fillCircle(point.x, point.y, 2 + t * 2.5);
    }
  }

  private drawPowerUpFlair(type: PowerUpType, x: number, y: number, color: number, time: number, phase: number) {
    if (type === 'grow') {
      const ring = 16 + Math.sin(time / 420 + phase) * 4;
      this.gfx.lineStyle(1.5, color, 0.35);
      this.gfx.strokeCircle(x, y, ring);
      return;
    }
    if (type === 'multiball') {
      for (let index = 0; index < 3; index += 1) {
        const angle = time / 520 + phase + index * ((Math.PI * 2) / 3);
        const orbitX = x + Math.cos(angle) * 14;
        const orbitY = y + Math.sin(angle) * 10;
        this.gfx.fillStyle(color, 0.45);
        this.gfx.fillCircle(orbitX, orbitY, 3);
      }
      return;
    }
    if (type === 'slowmo') {
      const spin = time / 900 + phase;
      this.gfx.lineStyle(1, color, 0.4);
      this.gfx.strokeCircle(x, y, 15);
      this.gfx.lineBetween(x, y, x + Math.cos(spin) * 8, y + Math.sin(spin) * 8);
      return;
    }
    if (type === 'shield') {
      const ring = 17 + Math.sin(time / 360 + phase) * 2;
      this.gfx.lineStyle(1.5, color, 0.45);
      this.gfx.strokeCircle(x, y, ring);
      this.gfx.lineStyle(1, color, 0.25);
      this.gfx.strokeCircle(x, y, ring + 5);
      return;
    }
    const heartPulse = 14 + Math.sin(time / 300 + phase) * 3;
    this.gfx.lineStyle(1, color, 0.3);
    this.gfx.strokeCircle(x, y, heartPulse);
  }

  private drawCreatureFlair(
    type: CreatureType,
    x: number,
    y: number,
    color: number,
    time: number,
    phase: number,
    actor: object,
  ) {
    if (type === 'ghost') {
      this.drawTrail(color, actor, 0.55);
      const points = this.trails.get(actor);
      const prev = points?.at(-2);
      if (prev) {
        const dx = x - prev.x;
        const dy = y - prev.y;
        for (let index = 1; index <= 3; index += 1) {
          this.gfx.fillStyle(color, 0.07 / index);
          this.gfx.fillCircle(x - dx * index * 1.8, y - dy * index * 1.8, 11 - index * 2);
        }
      }
      return;
    }
    if (type === 'demon') {
      for (let index = 0; index < 4; index += 1) {
        const angle = phase + index * 1.6 + time * 0.0025;
        const dist = 12 + Math.sin(time / 180 + index) * 5;
        const emberX = x + Math.cos(angle) * dist;
        const emberY = y + Math.sin(angle) * dist * 0.7 - ((time + index * 140) % 900) / 55;
        this.gfx.fillStyle(index % 2 === 0 ? 0xf97316 : color, 0.55);
        this.gfx.fillCircle(emberX, emberY, 2);
      }
      return;
    }
    if (type === 'fairy') {
      if (Math.sin(time / 280 + phase) > 0.55) {
        for (let index = 0; index < 4; index += 1) {
          const angle = index * (Math.PI / 2) + time / 480;
          const sparkleX = x + Math.cos(angle) * 16;
          const sparkleY = y + Math.sin(angle) * 16;
          this.gfx.lineStyle(1, 0xffffff, 0.75);
          this.gfx.lineBetween(sparkleX - 3, sparkleY, sparkleX + 3, sparkleY);
          this.gfx.lineBetween(sparkleX, sparkleY - 3, sparkleX, sparkleY + 3);
        }
      }
      this.gfx.fillStyle(color, 0.25);
      this.gfx.fillCircle(x, y - 10, 2);
      this.gfx.fillCircle(x + 12, y + 4, 2);
      return;
    }
    const squish = 1 + Math.sin(time / 320 + phase) * 0.14;
    this.gfx.fillStyle(color, 0.12);
    this.gfx.fillEllipse(x, y, 26 * squish, 22 / squish);
    if (Math.sin(time / 400 + phase) > 0.45) {
      this.gfx.fillStyle(color, 0.4);
      this.gfx.fillCircle(x - 5, y + 15, 2);
      this.gfx.fillCircle(x + 4, y + 17, 1.5);
    }
  }
}
