import type Phaser from 'phaser';
import type { BallSkin } from '../../shared/items';
import { reducedMotion } from '../render/theme';

type TrailPoint = { x: number; y: number; vx: number; vy: number };

type TrailStyle =
  | 'shimmer'
  | 'comet'
  | 'plasma'
  | 'ice'
  | 'void'
  | 'rune'
  | 'moon'
  | 'thorn'
  | 'mimic';

const TRAIL_LENGTH = 8;
const TRAIL_LENGTH_REDUCED = 3;
const TRAIL_MIN_DIST = 2;

/** Unique trail renderer per ball skin id (shop + daily exclusives). */
const BALL_TRAIL_STYLES: Record<string, TrailStyle> = {
  classic: 'shimmer',
  comet: 'comet',
  plasma: 'plasma',
  ice: 'ice',
  void: 'void',
  rune: 'rune',
  moon: 'moon',
  thorn: 'thorn',
  mimic: 'mimic',
  ash: 'shimmer',
  bloodpearl: 'void',
  cobaltorb: 'ice',
  copper: 'comet',
  embercore: 'plasma',
  fossil: 'shimmer',
  gale: 'ice',
  hatchling: 'mimic',
  inkdrop: 'rune',
  jade: 'thorn',
  kiln: 'plasma',
  lava: 'void',
  oracle: 'rune',
  prism: 'plasma',
  quartz: 'shimmer',
  rustorb: 'comet',
  'daily.exclusive.lien': 'void',
  'daily.exclusive.garnish': 'shimmer',
  'daily.exclusive.warrant': 'comet',
  'daily.exclusive.interest': 'plasma',
  'daily.exclusive.breach': 'rune',
  'daily.exclusive.forfeit': 'mimic',
  'daily.exclusive.collateral': 'thorn',
  'daily.exclusive.contempt': 'void',
  'daily.exclusive.repossession': 'ice',
  'daily.exclusive.usury': 'comet',
};

function trailStyleFor(ballSkin: BallSkin): TrailStyle {
  return BALL_TRAIL_STYLES[ballSkin.id] ?? (ballSkin.trail ? 'comet' : 'shimmer');
}

function hexColor(value: string) {
  return Number.parseInt(value.replace('#', '0x'), 16);
}

function glowColor(glow: string, fallback: number) {
  const match = glow.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (!match) return fallback;
  return (Number(match[1]) << 16) + (Number(match[2]) << 8) + Number(match[3]);
}

function shade(color: number, factor: number) {
  const r = Math.max(0, Math.min(255, Math.round(((color >> 16) & 255) * factor)));
  const g = Math.max(0, Math.min(255, Math.round(((color >> 8) & 255) * factor)));
  const b = Math.max(0, Math.min(255, Math.round((color & 255) * factor)));
  return (r << 16) + (g << 8) + b;
}

export class BallTrailManager {
  private readonly gfx: Phaser.GameObjects.Graphics;
  private readonly trails = new Map<object, TrailPoint[]>();

  constructor(scene: Phaser.Scene) {
    this.gfx = scene.add.graphics().setDepth(3);
  }

  remove(actor: object) {
    this.trails.delete(actor);
  }

  destroy() {
    this.trails.clear();
    this.gfx.destroy();
  }

  update(
    time: number,
    balls: { x: number; y: number; vx: number; vy: number }[],
    ballSprites: Map<object, Phaser.GameObjects.Image>,
    ballSkin: BallSkin,
  ) {
    this.gfx.clear();
    const motion = !reducedMotion();
    const maxLen = motion ? TRAIL_LENGTH : TRAIL_LENGTH_REDUCED;
    const active = new Set<object>();
    const tint = hexColor(ballSkin.color);
    const glow = glowColor(ballSkin.glow, tint);
    const style = trailStyleFor(ballSkin);

    for (const ball of balls) {
      const sprite = ballSprites.get(ball);
      if (!sprite) continue;
      active.add(ball);
      const x = sprite.x;
      const y = sprite.y;
      this.pushTrail(ball, x, y, ball.vx, ball.vy, maxLen);

      if (style === 'shimmer' && motion) {
        this.drawClassicShimmer(x, y, tint, time);
        continue;
      }
      if (!ballSkin.trail && style !== 'shimmer') continue;

      const points = this.trails.get(ball);
      if (!points || points.length < 2) continue;

      switch (style) {
        case 'comet':
          this.drawCometTrail(points, tint, glow);
          break;
        case 'plasma':
          this.drawPlasmaTrail(points, tint, glow, time);
          break;
        case 'ice':
          this.drawIceTrail(points, tint, glow);
          break;
        case 'void':
          this.drawVoidTrail(points, tint, glow);
          break;
        case 'rune':
          this.drawRuneTrail(points, tint, glow, time);
          break;
        case 'moon':
          this.drawMoonTrail(points, tint, glow, time);
          break;
        case 'thorn':
          this.drawThornTrail(points, tint, glow);
          break;
        case 'mimic':
          this.drawMimicTrail(points, tint, glow, time);
          break;
        default:
          this.drawCometTrail(points, tint, glow);
      }
    }

    for (const actor of this.trails.keys()) {
      if (!active.has(actor)) this.remove(actor);
    }
  }

  private pushTrail(actor: object, x: number, y: number, vx: number, vy: number, maxLen: number) {
    let points = this.trails.get(actor);
    if (!points) {
      points = [];
      this.trails.set(actor, points);
    }
    const last = points.at(-1);
    if (!last || Math.hypot(x - last.x, y - last.y) > TRAIL_MIN_DIST) {
      points.push({ x, y, vx, vy });
      if (points.length > maxLen) points.shift();
    } else if (last) {
      last.vx = vx;
      last.vy = vy;
    }
  }

  private drawClassicShimmer(x: number, y: number, tint: number, time: number) {
    const pulse = 0.08 + Math.sin(time / 420) * 0.04;
    this.gfx.fillStyle(tint, pulse);
    this.gfx.fillCircle(x, y, 14);
  }

  private drawCometTrail(points: TrailPoint[], tint: number, glow: number) {
    for (let index = 0; index < points.length - 1; index += 1) {
      const t = (index + 1) / points.length;
      const point = points[index];
      if (!point) continue;
      const speed = Math.hypot(point.vx, point.vy) || 1;
      const nx = -point.vx / speed;
      const ny = -point.vy / speed;
      const len = 6 + t * 14;
      this.gfx.fillStyle(glow, t * 0.22);
      this.gfx.fillEllipse(point.x + nx * len * 0.5, point.y + ny * len * 0.5, len, 3 + t * 2);
      this.gfx.fillStyle(tint, t * 0.14);
      this.gfx.fillCircle(point.x, point.y, 2 + t * 2);
    }
  }

  private drawPlasmaTrail(points: TrailPoint[], tint: number, glow: number, time: number) {
    for (let index = 0; index < points.length; index += 1) {
      const t = (index + 1) / points.length;
      const point = points[index];
      if (!point) continue;
      const wobble = Math.sin(time / 180 + index * 1.4) * 4;
      this.gfx.fillStyle(glow, t * 0.16);
      this.gfx.fillCircle(point.x + wobble, point.y - wobble * 0.6, 3 + t * 2);
      this.gfx.fillStyle(shade(tint, 1.15), t * 0.1);
      this.gfx.fillCircle(point.x - wobble * 0.5, point.y + wobble * 0.4, 2 + t);
    }
  }

  private drawIceTrail(points: TrailPoint[], tint: number, glow: number) {
    for (let index = 0; index < points.length; index += 1) {
      const t = (index + 1) / points.length;
      const point = points[index];
      if (!point) continue;
      const angle = Math.atan2(point.vy, point.vx) + Math.PI / 4;
      const size = 3 + t * 3;
      this.gfx.fillStyle(glow, t * 0.2);
      this.gfx.fillTriangle(
        point.x + Math.cos(angle) * size,
        point.y + Math.sin(angle) * size,
        point.x + Math.cos(angle + Math.PI / 2) * size,
        point.y + Math.sin(angle + Math.PI / 2) * size,
        point.x + Math.cos(angle + Math.PI) * size,
        point.y + Math.sin(angle + Math.PI) * size,
      );
      this.gfx.fillStyle(tint, t * 0.12);
      this.gfx.fillRect(point.x - 1, point.y - 1, 2, 2);
    }
  }

  private drawVoidTrail(points: TrailPoint[], tint: number, glow: number) {
    for (let index = 0; index < points.length; index += 1) {
      const t = (index + 1) / points.length;
      const point = points[index];
      if (!point) continue;
      const speed = Math.hypot(point.vx, point.vy) || 1;
      const nx = -point.vx / speed;
      const ny = -point.vy / speed;
      this.gfx.fillStyle(0x0a0408, t * 0.35);
      this.gfx.fillCircle(point.x, point.y, 5 + t * 4);
      this.gfx.fillStyle(glow, t * 0.18);
      this.gfx.fillCircle(point.x + nx * 3, point.y + ny * 3, 2 + t * 2);
      this.gfx.fillStyle(tint, t * 0.08);
      this.gfx.fillCircle(point.x - nx * 5, point.y - ny * 5, 1.5 + t);
    }
  }

  private drawRuneTrail(points: TrailPoint[], tint: number, glow: number, time: number) {
    for (let index = 0; index < points.length; index += 1) {
      const t = (index + 1) / points.length;
      const point = points[index];
      if (!point) continue;
      const spin = time * 0.004 + index * 0.8;
      const arm = 3 + t * 2;
      this.gfx.lineStyle(1, glow, t * 0.35);
      this.gfx.lineBetween(
        point.x + Math.cos(spin) * arm,
        point.y + Math.sin(spin) * arm,
        point.x + Math.cos(spin + Math.PI) * arm,
        point.y + Math.sin(spin + Math.PI) * arm,
      );
      this.gfx.lineBetween(
        point.x + Math.cos(spin + Math.PI / 2) * arm,
        point.y + Math.sin(spin + Math.PI / 2) * arm,
        point.x + Math.cos(spin - Math.PI / 2) * arm,
        point.y + Math.sin(spin - Math.PI / 2) * arm,
      );
      this.gfx.fillStyle(tint, t * 0.12);
      this.gfx.fillCircle(point.x, point.y, 1.5 + t);
    }
  }

  private drawMoonTrail(points: TrailPoint[], tint: number, glow: number, time: number) {
    for (let index = 0; index < points.length; index += 1) {
      const t = (index + 1) / points.length;
      const point = points[index];
      if (!point) continue;
      const phase = (time / 600 + index * 0.35) % 1;
      const crescent = 4 + t * 3;
      this.gfx.fillStyle(glow, t * 0.14);
      this.gfx.fillCircle(point.x, point.y, crescent);
      this.gfx.fillStyle(0x0a0814, t * 0.25);
      this.gfx.fillCircle(point.x + crescent * (0.35 + phase * 0.2), point.y, crescent * 0.75);
      this.gfx.fillStyle(tint, t * 0.1);
      this.gfx.fillCircle(point.x - 1, point.y - 1, 1 + t);
    }
  }

  private drawThornTrail(points: TrailPoint[], tint: number, glow: number) {
    for (let index = 0; index < points.length; index += 1) {
      const t = (index + 1) / points.length;
      const point = points[index];
      if (!point) continue;
      const angle = Math.atan2(point.vy, point.vx) + Math.PI / 2;
      const leaf = 4 + t * 2;
      this.gfx.fillStyle(glow, t * 0.2);
      this.gfx.fillTriangle(
        point.x,
        point.y - leaf,
        point.x + Math.cos(angle) * leaf * 0.8,
        point.y + Math.sin(angle) * leaf * 0.8 + leaf * 0.3,
        point.x - Math.cos(angle) * leaf * 0.8,
        point.y - Math.sin(angle) * leaf * 0.8 + leaf * 0.3,
      );
      this.gfx.fillStyle(shade(tint, 0.7), t * 0.15);
      this.gfx.fillRect(point.x - 1, point.y, 2, 3);
    }
  }

  private drawMimicTrail(points: TrailPoint[], tint: number, glow: number, time: number) {
    for (let index = 0; index < points.length; index += 1) {
      const t = (index + 1) / points.length;
      const point = points[index];
      if (!point) continue;
      const jitter = Math.sin(time / 120 + index * 2.1) * 3;
      const toothW = 2 + (index % 2);
      this.gfx.fillStyle(glow, t * 0.2);
      this.gfx.fillRect(point.x - toothW + jitter * 0.3, point.y - 2, toothW, 4);
      this.gfx.fillStyle(tint, t * 0.14);
      this.gfx.fillRect(point.x + jitter * 0.2, point.y + 1, toothW, 3);
      if (index % 3 === 0) {
        this.gfx.fillStyle(0xfff1f2, t * 0.25);
        this.gfx.fillCircle(point.x + jitter, point.y, 1.5);
      }
    }
  }
}

export { BALL_TRAIL_STYLES };
