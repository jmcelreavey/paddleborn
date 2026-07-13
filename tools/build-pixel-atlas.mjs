import { deflateSync } from 'node:zlib';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { PNG } from 'pngjs';

const LORA_DIR = new URL('./lora-sources/', import.meta.url);
mkdirSync(LORA_DIR, { recursive: true });

const CELL = 64;
const COLS = 16;
const ROWS = 96;
const width = CELL * COLS;
const height = CELL * ROWS;
const pixels = new Uint8Array(width * height * 4);
const frames = {};
let frameIndex = 0;

// ---------------------------------------------------------------------------
// Pixel-art engine: local buffer + rich primitives + post passes.
// ---------------------------------------------------------------------------
const PAL = {
  ink: '#140f1c', shadow: '#0a0812',
  green: ['#0f3d22', '#1c7a3c', '#33bd53', '#79e46f', '#c6ffb0'],
  moss: ['#243a12', '#4a6b22', '#7aa63a', '#a9d95e', '#dcf7a4'],
  ember: ['#5c1414', '#a5241f', '#e8462a', '#ff8a3c', '#ffd27a'],
  fire: ['#7a2a0c', '#d1531a', '#ff8a1a', '#ffc247', '#fff2a8'],
  purple: ['#2c1550', '#5b2aa0', '#9350ea', '#c398ff', '#eddaff'],
  night: ['#141230', '#282253', '#453c86', '#6f62c0', '#a99cf0'],
  blue: ['#0f2f5c', '#1e63b0', '#3a9bf0', '#7cc8ff', '#cdefff'],
  cyan: ['#0d5560', '#1595a6', '#33d6e0', '#8ff2f4', '#dbffff'],
  gold: ['#6e440e', '#c0821c', '#f4b52c', '#ffe06a', '#fff6c8'],
  amber: ['#7a4a12', '#c98a1f', '#f6bd3a', '#ffdb73', '#fff3bf'],
  pink: ['#6e1a4a', '#bd3a82', '#f062b0', '#ffa4d6', '#ffe0f2'],
  red: ['#5c111c', '#ab1f2c', '#e83a3a', '#ff7a68', '#ffc4b6'],
  steel: ['#2b3346', '#4c5772', '#7c8aa4', '#b6c4d8', '#eef4fb'],
  iron: ['#26262e', '#454652', '#6d6f80', '#9fa2b4', '#d6d9e6'],
  bone: ['#5f5942', '#918a6c', '#c4bb98', '#e7dfc0', '#fffbea'],
  brown: ['#2f1c0e', '#4a2e18', '#6f4522', '#a06a34', '#cf9a56'],
  white: ['#8b93a8', '#b9c2d6', '#e9f0fb', '#ffffff', '#ffffff'],
  wood: ['#2f1c0e', '#4a2e18', '#6f4522', '#9c6a34', '#c99a5c'],
  brass: ['#5a3f12', '#8a6418', '#c69a2c', '#f0cf5e', '#fff2b0'],
};
function hexRGB(hex) { const v = Number.parseInt(hex.slice(1), 16); return [(v >> 16) & 255, (v >> 8) & 255, v & 255]; }

function makeSprite() {
  const buf = new Uint8Array(CELL * CELL * 4);
  function blend(x, y, hex, a = 1) {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= CELL || y >= CELL) return;
    const [r, g, b] = hexRGB(hex); const i = (y * CELL + x) * 4; const sa = buf[i + 3] / 255; const na = a + sa * (1 - a); if (na <= 0) return;
    buf[i] = Math.round((r * a + buf[i] * sa * (1 - a)) / na); buf[i + 1] = Math.round((g * a + buf[i + 1] * sa * (1 - a)) / na); buf[i + 2] = Math.round((b * a + buf[i + 2] * sa * (1 - a)) / na); buf[i + 3] = Math.round(na * 255);
  }
  const api = {
    buf,
    dot: (x, y, hex, a) => blend(x, y, hex, a),
    rect(x, y, w, h, hex, a) { for (let py = y; py < y + h; py += 1) for (let px = x; px < x + w; px += 1) blend(px, py, hex, a); },
    hline(y, x0, x1, hex, a) { const a0 = Math.min(x0, x1), a1 = Math.max(x0, x1); for (let x = a0; x <= a1; x += 1) blend(x, y, hex, a); },
    vline(x, y0, y1, hex, a) { const b0 = Math.min(y0, y1), b1 = Math.max(y0, y1); for (let y = b0; y <= b1; y += 1) blend(x, y, hex, a); },
    disc(cx, cy, r, hex, a) { for (let y = -Math.ceil(r); y <= r; y += 1) for (let x = -Math.ceil(r); x <= r; x += 1) if (x * x + y * y <= r * r + r * 0.6) blend(cx + x, cy + y, hex, a); },
    ring(cx, cy, r, hex, a) { for (let t = 0; t < 64; t += 1) { const an = (t / 64) * Math.PI * 2; blend(cx + Math.cos(an) * r, cy + Math.sin(an) * r, hex, a); } },
    ellipse(cx, cy, rx, ry, hex, a) { for (let y = -Math.ceil(ry); y <= ry; y += 1) for (let x = -Math.ceil(rx); x <= rx; x += 1) if ((x * x) / (rx * rx + 0.001) + (y * y) / (ry * ry + 0.001) <= 1.05) blend(cx + x, cy + y, hex, a); },
    line(x0, y0, x1, y1, hex, a) { x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1); const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let err = dx + dy; for (;;) { blend(x0, y0, hex, a); if (x0 === x1 && y0 === y1) break; const e2 = 2 * err; if (e2 >= dy) { err += dy; x0 += sx; } if (e2 <= dx) { err += dx; y0 += sy; } } },
    thickLine(x0, y0, x1, y1, t, hex, a) { const h = Math.floor(t / 2); for (let o = -h; o <= h; o += 1) { api.line(x0 + o, y0, x1 + o, y1, hex, a); api.line(x0, y0 + o, x1, y1 + o, hex, a); } },
    tri(x0, y0, x1, y1, x2, y2, hex, a) { const minY = Math.floor(Math.min(y0, y1, y2)), maxY = Math.ceil(Math.max(y0, y1, y2)); const minX = Math.floor(Math.min(x0, x1, x2)), maxX = Math.ceil(Math.max(x0, x1, x2)); const e = (ax, ay, bx, by, px, py) => (px - ax) * (by - ay) - (py - ay) * (bx - ax); const area = e(x0, y0, x1, y1, x2, y2); for (let y = minY; y <= maxY; y += 1) for (let x = minX; x <= maxX; x += 1) { const w0 = e(x1, y1, x2, y2, x, y), w1 = e(x2, y2, x0, y0, x, y), w2 = e(x0, y0, x1, y1, x, y); if (area >= 0 ? (w0 >= 0 && w1 >= 0 && w2 >= 0) : (w0 <= 0 && w1 <= 0 && w2 <= 0)) blend(x, y, hex, a); } },
    glow(cx, cy, r, hex, max = 0.5) { for (let i = r; i >= 1; i -= 1) api.disc(cx, cy, i, hex, (max * (r - i)) / r * 0.5); },
    orb(cx, cy, rx, ry, ramp, a = 1) { api.ellipse(cx, cy, rx, ry, ramp[1], a); api.ellipse(cx + rx * 0.22, cy + ry * 0.34, rx * 0.72, ry * 0.6, ramp[0], a); api.ellipse(cx - rx * 0.12, cy - ry * 0.12, rx * 0.82, ry * 0.78, ramp[2], a); api.ellipse(cx - rx * 0.32, cy - ry * 0.34, rx * 0.5, ry * 0.46, ramp[3], a); api.ellipse(cx - rx * 0.42, cy - ry * 0.44, rx * 0.24, ry * 0.24, ramp[4], a); },
    gem(cx, cy, r, ramp, spark = true) { api.tri(cx, cy - r, cx - r, cy, cx + r, cy, ramp[1]); api.tri(cx, cy + r, cx - r, cy, cx + r, cy, ramp[0]); api.tri(cx, cy - r, cx - r * 0.5, cy, cx, cy, ramp[3]); api.tri(cx, cy - r, cx, cy, cx + r * 0.5, cy, ramp[2]); if (spark) api.dot(cx - Math.round(r * 0.3), cy - Math.round(r * 0.3), PAL.white[3]); },
    eye(cx, cy, r, look = 'open', tint = '#0b0910') { if (look === 'closed') { api.hline(cy, cx - r, cx + r, PAL.ink); return; } api.ellipse(cx, cy, r + 1, r + 1.4, PAL.white[3]); api.ellipse(cx, cy, r, r + 0.6, tint); api.dot(cx - 1, cy - 1, PAL.white[3]); api.dot(cx, cy - 1, PAL.white[3], 0.7); },
    outline(hex = PAL.ink) { const [r, g, b] = hexRGB(hex); const src = buf.slice(); for (let y = 0; y < CELL; y += 1) for (let x = 0; x < CELL; x += 1) { const i = (y * CELL + x) * 4; if (src[i + 3] !== 0) continue; let touch = false; for (let dy = -1; dy <= 1 && !touch; dy += 1) for (let dx = -1; dx <= 1; dx += 1) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= CELL || ny >= CELL) continue; if (src[(ny * CELL + nx) * 4 + 3] > 60) { touch = true; break; } } if (touch) { buf[i] = r; buf[i + 1] = g; buf[i + 2] = b; buf[i + 3] = 255; } } },
    groundShadow(cx, cy, rx, ry, a = 0.26) { api.ellipse(cx, cy, rx, ry, PAL.shadow, a); },
  };
  return api;
}
function loraKey(frameName) {
  return frameName.replace(/\./g, '_');
}

/** Skip empty, transparent, or black placeholder LoRA tiles — use procedural fallback. */
function isBadLoraPng(png) {
  let opaque = 0;
  let dark = 0;
  for (let i = 0; i < png.data.length; i += 4) {
    const a = png.data[i + 3];
    if (a < 16) continue;
    opaque += 1;
    if (png.data[i] < 24 && png.data[i + 1] < 24 && png.data[i + 2] < 24) dark += 1;
  }
  if (opaque < 48) return true;
  if (dark / opaque > 0.92) return true;
  return false;
}

function loadLoraPng(frameName) {
  const path = new URL(`${loraKey(frameName)}.png`, LORA_DIR);
  if (!existsSync(path)) return null;
  const png = PNG.sync.read(readFileSync(path));
  if (isBadLoraPng(png)) return null;
  return png;
}

function blitLoraIntoSprite(s, png, pad = 0.9) {
  const scale = Math.min(CELL / png.width, CELL / png.height) * pad;
  const dw = png.width * scale;
  const dh = png.height * scale;
  const ox = (CELL - dw) / 2;
  const oy = (CELL - dh) / 2;
  for (let py = 0; py < CELL; py += 1) {
    for (let px = 0; px < CELL; px += 1) {
      const sx = Math.floor((px - ox) / scale);
      const sy = Math.floor((py - oy) / scale);
      if (sx < 0 || sy < 0 || sx >= png.width || sy >= png.height) continue;
      const si = (sy * png.width + sx) << 2;
      const a = png.data[si + 3] / 255;
      if (a <= 0) continue;
      const hex = `#${png.data[si].toString(16).padStart(2, '0')}${png.data[si + 1].toString(16).padStart(2, '0')}${png.data[si + 2].toString(16).padStart(2, '0')}`;
      s.dot(px, py, hex, a);
    }
  }
}

function addSprite(name, draw) { if (frameIndex >= COLS * ROWS) throw new Error(`Atlas capacity exceeded by ${name}`); const s = makeSprite(); draw(s); const [ox, oy] = frameOrigin(); for (let y = 0; y < CELL; y += 1) for (let x = 0; x < CELL; x += 1) { const si = (y * CELL + x) * 4; if (s.buf[si + 3] === 0) continue; const di = ((oy + y) * width + ox + x) * 4; pixels[di] = s.buf[si]; pixels[di + 1] = s.buf[si + 1]; pixels[di + 2] = s.buf[si + 2]; pixels[di + 3] = s.buf[si + 3]; } registerFrame(name); }
/**
 * All-or-nothing LoRA for an anim set. Mixing a LoRA base with a procedural
 * `_1` (or vice versa) is what makes paddles/orbs flicker into the wrong art.
 * If only frame 0 exists, duplicate it for later frames rather than mixing styles.
 */
function addAnimFromLora(base, n, fallback, pad = 0.9) {
  const pngs = [];
  for (let f = 0; f < n; f += 1) {
    const name = f === 0 ? base : `${base}_${f}`;
    pngs.push(loadLoraPng(name));
  }
  // Prefer a coherent LoRA loop: full set, or duplicate frame 0 when later frames missing.
  const basePng = pngs[0];
  const useLora = Boolean(basePng) && (pngs.every(Boolean) || pngs.slice(1).every((p) => !p));
  for (let f = 0; f < n; f += 1) {
    const name = f === 0 ? base : `${base}_${f}`;
    if (useLora) {
      const png = pngs[f] ?? basePng;
      addSprite(name, (s) => { blitLoraIntoSprite(s, png, pad); s.outline(PAL.ink); });
    } else {
      addSprite(name, (s) => fallback(s, f, n));
    }
  }
}
function addSpriteFromLora(name, fallback, pad = 0.9) {
  const png = loadLoraPng(name);
  if (png) addSprite(name, (s) => { blitLoraIntoSprite(s, png, pad); s.outline(PAL.ink); });
  else addSprite(name, fallback);
}
/** Prefer dedicated LoRA; if missing, reuse idle frame 0 so collect states don't flash procedural art. */
function addSpriteFromLoraOrIdle(name, idleBase, fallback, pad = 0.9) {
  const png = loadLoraPng(name) ?? loadLoraPng(idleBase);
  if (png) addSprite(name, (s) => { blitLoraIntoSprite(s, png, pad); s.outline(PAL.ink); });
  else addSprite(name, fallback);
}
function frameOrigin() { return [(frameIndex % COLS) * CELL, Math.floor(frameIndex / COLS) * CELL]; }
function registerFrame(name) { const [x, y] = frameOrigin(); frames[name] = { frame: { x, y, w: CELL, h: CELL }, rotated: false, trimmed: false, spriteSourceSize: { x: 0, y: 0, w: CELL, h: CELL }, sourceSize: { w: CELL, h: CELL } }; frameIndex += 1; }
// Emit an animation loop: `${base}` is frame 0, `${base}_1`, `${base}_2`, ...
function addAnim(base, n, fn) { for (let f = 0; f < n; f += 1) addSprite(f === 0 ? base : `${base}_${f}`, (s) => fn(s, f, n)); }

// ===========================================================================
// WEAPONS — detailed, material-specific, story-flavored. Idle frames animate.
// ===========================================================================
function hilt(s, cx, topY, len, ramp, style) {
  const guardY = topY + len;
  const g = style.guard ?? PAL.brass;
  // crossguard
  if (style.guardShape === 'wide') { s.rect(cx - 13, guardY, 26, 5, g[1]); s.rect(cx - 13, guardY, 26, 2, g[3]); s.tri(cx - 13, guardY, cx - 18, guardY + 4, cx - 13, guardY + 5, g[0]); s.tri(cx + 13, guardY, cx + 18, guardY + 4, cx + 13, guardY + 5, g[0]); }
  else if (style.guardShape === 'ring') { s.ring(cx, guardY + 6, 8, g[1]); s.ring(cx, guardY + 6, 7, g[2]); s.rect(cx - 10, guardY, 20, 3, g[2]); }
  else { s.rect(cx - 10, guardY, 20, 4, g[1]); s.rect(cx - 10, guardY, 20, 2, g[3]); s.dot(cx - 10, guardY + 1, g[0]); s.dot(cx + 9, guardY + 1, g[0]); }
  // grip
  const grip = style.grip ?? PAL.wood;
  s.rect(cx - 2, guardY + 4, 5, 12, grip[1]); for (let i = 0; i < 5; i += 1) s.hline(guardY + 6 + i * 2, cx - 2, cx + 2, grip[0]); s.vline(cx - 2, guardY + 4, guardY + 15, grip[3]);
  // pommel
  s.disc(cx + 0.5, guardY + 18, 3.5, g[1]); s.dot(cx - 1, guardY + 17, g[3]); if (style.pommelGem) s.dot(cx + 0.5, guardY + 18, style.pommelGem);
}
function woodShaft(s, cx, top, len, w = 6) {
  s.rect(cx - Math.floor(w / 2), top, w, len, PAL.wood[0]);
  s.rect(cx - Math.floor(w / 2) + 1, top + 1, w - 2, len - 2, PAL.wood[1]);
  for (let y = top + 2; y < top + len - 2; y += 3) s.hline(y, cx - Math.floor(w / 2) + 1, cx + Math.floor(w / 2) - 1, PAL.wood[2 + (y % 6 === 0 ? 1 : 0)], 0.55);
  for (let y = top + 5; y < top + len - 4; y += 9) { s.dot(cx - Math.floor(w / 2) - 1, y, PAL.wood[3]); s.dot(cx + Math.floor(w / 2), y + 1, PAL.wood[0]); }
}
function bladeBody(s, bx, by, w, h, ramp) {
  s.rect(bx, by, w, h, ramp[0]);
  s.rect(bx + 1, by, Math.ceil(w * 0.42), h, ramp[1]);
  s.rect(bx + Math.floor(w * 0.55), by, Math.ceil(w * 0.4), h, ramp[2]);
  s.vline(bx + w - 1, by, by + h - 1, ramp[4], 0.85);
  s.vline(bx + Math.floor(w / 2), by + 2, by + h - 3, ramp[3], 0.45);
  for (let y = by + 4; y < by + h - 5; y += 6) s.hline(y, bx + 1, bx + w - 2, ramp[4], 0.28);
}
function runeBand(s, x, y, w, ramp) {
  s.rect(x, y, w, 4, PAL.brass[0]); s.hline(y + 1, x + 1, x + w - 2, PAL.gold[2]);
  for (let i = 1; i < w - 2; i += 3) { s.dot(x + i, y + 2, ramp[3]); s.line(x + i, y + 3, x + i + 1, y + 4, ramp[2], 0.75); }
}
function drawWeapon(s, kind, ramp, pose, p = 0, strikePhase = 0) {
  const strike = pose === 'strike', recover = pose === 'recover';
  const phaseT = strike ? strikePhase / 5 : recover ? strikePhase / 2 : 0;
  const gleam = Math.round(6 + p * 24);
  const pulse = 0.5 + 0.5 * Math.sin(p * Math.PI * 2);

  if (kind === 'sword' || kind === 'greatsword' || kind === 'rapier') {
    const thick = kind === 'greatsword' ? 12 : kind === 'rapier' ? 5 : 9;
    const topY = 4, len = kind === 'rapier' ? 42 : kind === 'greatsword' ? 36 : 38, cx = 32;
    const drawBlade = (bx, by, ln, tk) => {
      bladeBody(s, bx, by, tk, ln, ramp);
      s.tri(bx - 1, by, bx + tk / 2, by - 10, bx + tk + 1, by, ramp[2]);
      s.tri(bx + 1, by, bx + tk / 2, by - 7, bx + tk / 2, by, ramp[4]);
      s.hline(by + 2, bx + 1, bx + tk - 2, PAL.white[3], 0.35);
      if (pose === 'idle') { s.hline(by + gleam, bx, bx + tk - 1, ramp[4], 0.95); s.hline(by + gleam + 1, bx, bx + Math.floor(tk / 2), ramp[4], 0.45); }
      if (kind === 'greatsword') {
        for (let e = 5; e < ln - 4; e += 5) { s.rect(bx + tk - 3, by + e, 2, 3, PAL.brass[2]); s.dot(bx + tk - 2, by + e + 1, PAL.gold[3]); }
        s.rect(bx - 1, by + 8, tk + 2, 3, PAL.gold[1]); s.hline(by + 9, bx, bx + tk, PAL.gold[3]);
      }
      if (kind === 'rapier') { s.vline(bx + tk / 2, by, by + ln - 1, PAL.cyan[4], 0.55); s.disc(bx + tk / 2, by + ln - 4, 1, PAL.cyan[3]); }
    };
    if (strike) {
      const wind = 1 - phaseT, ext = 8 + phaseT * 24, arcY = 8 + phaseT * 20;
      for (let i = 0; i < Math.round(20 + phaseT * 18); i += 1) { const x = 8 + i * (0.55 + phaseT * 0.35), y = arcY + i * (0.72 + phaseT * 0.28); s.rect(x, y, 3, 3, i > 26 ? ramp[4] : ramp[2]); if (phaseT > 0.35) s.dot(x, y, PAL.white[3], 0.85); }
      drawBlade(Math.round(12 + ext * wind), Math.round(6 + phaseT * 8), Math.round(len * (0.88 + phaseT * 0.12)), thick);
      hilt(s, Math.round(10 + ext * 0.3), Math.round(40 + phaseT * 4), 0, ramp, weaponHilt(kind));
      if (phaseT >= 0.55) { s.glow(26 + ext, 20, 16 + phaseT * 10, ramp[3], 0.4 + phaseT * 0.3); for (let sp = 0; sp < 5; sp += 1) s.dot(16 + sp * 6 + ext, 12 + sp * 3, ramp[4]); }
    } else if (recover) {
      const bx = 6 + strikePhase * 5, by = 24 + strikePhase * 2;
      bladeBody(s, bx, by, 40 - strikePhase * 4, thick, ramp);
      s.tri(bx + 40 - strikePhase * 4, by - 1, bx + 49 - strikePhase * 2, by + thick / 2, bx + 40 - strikePhase * 4, by + thick, ramp[2]);
      hilt(s, bx - 2, by + 8, 0, ramp, weaponHilt(kind));
    } else {
      drawBlade(cx - Math.floor(thick / 2), topY, len, thick);
      hilt(s, cx, topY, len, ramp, weaponHilt(kind));
      if (kind === 'rapier') { s.ring(cx, topY + len + 8, 9, PAL.cyan[2], 0.85); for (let k = 0; k < 4; k += 1) s.dot(cx - 8 + k * 5, topY + len + 8, PAL.cyan[3], 0.7); }
      if (kind === 'rapier' && pose === 'idle') s.disc(cx - 14, 18 + Math.round(pulse * 4), 1.5, PAL.cyan[4], 0.85);
      if (kind === 'greatsword') { runeBand(s, cx - 10, topY + 10, 20, ramp); s.gem(cx, topY + 6, 2, PAL.gold); }
    }
    if (pose === 'slow') for (const [x, y] of [[12, 18], [50, 26], [16, 46]]) { s.disc(x + Math.round(pulse * 2), y, 2, PAL.cyan[3]); s.dot(x, y, PAL.cyan[4]); }
    if (pose === 'ability') { s.glow(cx, 24, 22, ramp[3], 0.45); for (const [x, y] of [[12, 16], [52, 22], [14, 44]]) s.gem(x, y, 3, PAL.gold, true); s.ring(cx, 22, 18, ramp[4], 0.55); }
  } else if (kind === 'axe') {
    const shift = strike ? 6 + phaseT * 20 : recover ? -4 - strikePhase * 3 : 0;
    const drop = strike ? phaseT * 10 : 0;
    // Thin haft — avoid a fat central “sword blade” that reads as Iron at 32px.
    woodShaft(s, 32 + shift, 16 + drop, 42 - drop, 5);
    s.rect(29 + shift, 14 + drop, 6, 8, PAL.brass[1]); s.hline(16 + drop, 29 + shift, 35 + shift, PAL.gold[2]);
    // Wide crescent bits
    s.tri(30 + shift, 6 + drop, 1 + shift, 18 + drop, 30 + shift, 36 + drop, ramp[0]);
    s.tri(30 + shift, 8 + drop, 8 + shift, 18 + drop, 30 + shift, 32 + drop, ramp[2]);
    s.tri(34 + shift, 6 + drop, 63 + shift, 18 + drop, 34 + shift, 36 + drop, ramp[0]);
    s.tri(34 + shift, 8 + drop, 56 + shift, 18 + drop, 34 + shift, 32 + drop, ramp[1]);
    s.rect(30 + shift, 4 + drop, 4, 8, ramp[2]);
    s.vline(32 + shift, 8 + drop, 34 + drop, PAL.steel[4], 0.45);
    s.line(8 + shift, 12 + drop, 26 + shift, 24 + drop, PAL.fire[3], 0.75 + 0.25 * pulse);
    s.line(56 + shift, 12 + drop, 38 + shift, 24 + drop, PAL.fire[3], 0.75 + 0.25 * pulse);
    runeBand(s, 24 + shift, 38 + drop, 16, PAL.fire);
    if (strike && phaseT > 0.45) { s.glow(32 + shift, 16 + drop, 18 + phaseT * 12, PAL.fire[3], 0.55); s.rect(4, 38 + drop, 56, 8, PAL.fire[2], 0.35 + phaseT * 0.35); }
    if (pose === 'idle') { s.dot(10 + shift, 22 + Math.round(pulse * 4), PAL.fire[3], 0.85); s.dot(54 + shift, 20 + Math.round((1 - pulse) * 4), PAL.fire[4], 0.75); }
    if (pose === 'ability') { s.glow(32, 18, 24, PAL.fire[3], 0.55); s.rect(6, 42, 52, 10, PAL.fire[2], 0.75); }
    if (pose === 'slow') { s.rect(6, 18, 52, 5, PAL.cyan[3], 0.55); }
  } else if (kind === 'hammer') {
    const drop = strike ? 4 + phaseT * 18 : recover ? -2 - strikePhase * 2 : 0;
    woodShaft(s, 32, 24 + drop, 36 - drop, 7);
    s.rect(8, 6 + drop, 46, 24, PAL.iron[0]); s.rect(8, 6 + drop, 46, 10, PAL.iron[2]);
    s.rect(10, 8 + drop, 42, 6, PAL.steel[3], 0.65);
    for (const rx of [17, 39]) {
      s.rect(rx, 12 + drop, 8, 14, ramp[0]); s.rect(rx + 1, 13 + drop, 6, 12, ramp[1]);
      s.rect(rx + 2, 14 + drop, 4, 10, ramp[2], 0.55 + 0.45 * pulse);
      s.dot(rx + 3, 18 + drop, ramp[4]); s.vline(rx + 4, 14 + drop, 24 + drop, ramp[3], 0.6);
    }
    for (let i = 0; i < 4; i += 1) s.hline(14 + drop + i * 4, 18, 44, PAL.green[2], 0.85);
    runeBand(s, 14, 30 + drop, 36, ramp);
    if (strike && phaseT > 0.5) { s.glow(32, 14 + drop, 22, ramp[3], 0.6); s.rect(6, 30 + drop, 52, 6, PAL.green[3], 0.55); }
    if (pose === 'ability') { s.glow(32, 17, 24, ramp[3], 0.55); s.ring(32, 17, 20, PAL.green[3], 0.45); }
    if (pose === 'slow') { s.rect(6, 6 + drop, 52, 4, PAL.cyan[3], 0.6); s.rect(6, 28 + drop, 52, 4, PAL.cyan[3], 0.6); }
  } else if (kind === 'staff') {
    const sh = strike ? 2 + phaseT * 12 : recover ? -3 - strikePhase * 2 : 0;
    const cx = 33 + sh;
    woodShaft(s, cx, 20, 40, 7);
    for (const gy of [26, 36, 46]) runeBand(s, cx - 5, gy, 11, ramp);
    s.tri(cx - 12, 26, cx - 4, 12, cx, 20, PAL.brass[0]); s.tri(cx + 12, 26, cx + 4, 12, cx, 20, PAL.brass[0]);
    s.tri(cx - 8, 18, cx, 4, cx + 8, 18, PAL.brass[1]); s.hline(6, cx - 7, cx + 7, PAL.gold[2]);
    s.glow(cx, 13, 16 + Math.round(pulse * 5), ramp[3], 0.55);
    s.orb(cx, 13, 10, 10, ramp);
    s.orb(cx - 8, 20, 5, 5, ramp);
    s.orb(cx + 8, 20, 5, 5, ramp);
    s.gem(cx, 11, 3, PAL.gold, true);
    s.ring(cx, 13, 12 + Math.round(pulse * 2), ramp[4], 0.75);
    for (let k = 0; k < 5; k += 1) { const a = p * Math.PI * 2 + (k / 5) * Math.PI * 2; s.dot(cx + Math.cos(a) * 14, 13 + Math.sin(a) * 14, ramp[4]); s.line(cx, 13, cx + Math.cos(a) * 11, 13 + Math.sin(a) * 11, ramp[3], 0.35); }
    s.eye(cx, 12, 2, 'open', PAL.ink);
    s.disc(cx - 3, 10, 1, PAL.white[3], 0.8);
    if (strike && phaseT > 0.35) for (let b = 0; b < 8; b += 1) { const a = (b / 8) * Math.PI * 2; s.thickLine(cx, 13, cx + Math.cos(a) * (16 + phaseT * 14), 13 + Math.sin(a) * (16 + phaseT * 14), 2, ramp[4], 0.75); }
    if (pose === 'idle') { const a = p * Math.PI * 2; for (let k = 0; k < 4; k += 1) { const an = a + (k / 4) * Math.PI * 2; s.disc(cx + Math.cos(an) * 16, 13 + Math.sin(an) * 16, 2, PAL.pink[3], 0.85); s.dot(cx + Math.cos(an) * 16, 13 + Math.sin(an) * 16, PAL.pink[4]); } }
    if (pose === 'ability') { s.glow(cx, 13, 26, ramp[3], 0.65); for (const [x, y] of [[8, 28], [58, 24], [12, 50]]) s.gem(x, y, 4, PAL.pink); s.ring(cx, 13, 20, ramp[4], 0.6); }
    if (pose === 'slow') { s.ring(cx, 13, 18, PAL.cyan[3], 0.65); s.ring(cx, 13, 22, PAL.cyan[2], 0.35); }
  } else if (kind === 'shield') {
    const push = strike ? 4 + phaseT * 16 : recover ? 2 + strikePhase : 0; const x0 = 13 + push;
    s.tri(x0, 7, x0 + 36, 7, x0 + 18, 14, PAL.steel[1]);
    s.rect(x0, 10, 36, 32, ramp[0]); s.tri(x0, 42, x0 + 36, 42, x0 + 18, 58, ramp[0]);
    s.rect(x0 + 2, 11, 32, 28, ramp[1]); s.rect(x0 + 4, 12, 28, 24, ramp[2]);
    s.vline(x0 + 18, 9, 54, PAL.brass[1]); s.hline(26, x0 + 3, x0 + 33, PAL.brass[1]);
    s.hline(18, x0 + 3, x0 + 33, PAL.brass[2], 0.65); s.hline(34, x0 + 3, x0 + 33, PAL.brass[2], 0.65);
    s.disc(x0 + 18, 26, 8, PAL.gold[0]); s.disc(x0 + 18, 26, 6, PAL.gold[1]); s.disc(x0 + 18, 26, 4, PAL.gold[3]);
    s.eye(x0 + 18, 25, 2, 'open', PAL.ink);
    s.rect(x0 + 11, 33, 14, 8, PAL.bone[1]); for (let i = 0; i < 4; i += 1) s.hline(34 + i, x0 + 12, x0 + 23, PAL.ink, 0.55);
    for (const [dx, dy] of [[4, 14], [32, 14], [4, 38], [32, 38]]) s.dot(x0 + dx, dy, PAL.brass[3]);
    if (strike && phaseT > 0.4) s.glow(x0 + 18, 27, 20 + phaseT * 10, PAL.gold[3], 0.5);
    if (pose === 'idle') s.disc(x0 + 5 + Math.round(p * 24), 14, 1.5, PAL.white[3], 0.75);
    if (pose === 'ability') { s.glow(x0 + 18, 27, 26, PAL.gold[3], 0.55); s.ring(x0 + 18, 27, 22, PAL.blue[3], 0.45); }
    if (pose === 'slow') { for (const [x, y] of [[4, 18], [2, 32], [5, 46]]) s.dot(x, y, PAL.cyan[3]); }
  } else if (kind === 'daggers') {
    const spread = strike ? 4 + phaseT * 20 : recover ? -4 - strikePhase * 2 : 0;
    for (const side of [-1, 1]) {
      const bx = 32 + side * (12 + spread);
      for (let i = 0; i < 20; i += 1) { const x = bx - side * i * 0.58, y = 44 - i * 1.55; bladeBody(s, x, y, 4, 3, ramp); if (pose === 'idle' && i === (gleam % 20)) s.dot(x + 1, y, ramp[4]); }
      s.tri(bx, 10, bx - side * 6, 20, bx + side * 3, 20, ramp[4]);
      s.rect(bx - 4, 44, 9, 7, PAL.wood[0]); s.rect(bx - 3, 45, 7, 5, PAL.wood[2]);
      s.rect(bx - 5, 49, 11, 4, PAL.brass[1]); s.dot(bx + side * 2, 46, PAL.pink[3]); s.gem(bx + side * 3, 44, 2, PAL.pink);
    }
    if (strike && phaseT > 0.5) s.glow(32, 28, 14 + phaseT * 8, ramp[3], 0.45);
    if (pose === 'ability') for (const [x, y] of [[8, 14], [54, 16]]) s.gem(x, y, 4, PAL.pink);
    if (pose === 'slow') s.rect(4, 28, 56, 4, PAL.cyan[3], 0.6);
  } else if (kind === 'scythe') {
    const sweep = strike ? 2 + phaseT * 18 : recover ? -5 - strikePhase * 2 : 0;
    woodShaft(s, 32 + sweep, 8, 50, 7);
    s.rect(28 + sweep, 38, 10, 4, PAL.brass[1]); runeBand(s, 26 + sweep, 42, 14, PAL.purple);
    for (let i = 0; i < 26; i += 1) {
      const t = i / 25; const x = 36 + sweep - Math.sin(t * 1.75) * 28; const y = 6 + Math.cos(t * 1.75) * 8 + t * 13;
      bladeBody(s, x, y, 5, 4, ramp); s.dot(x, y, ramp[3]); if (i % 4 === 0) s.dot(x + 2, y + 1, PAL.purple[4]);
    }
    s.tri(6 + sweep, 6, 14 + sweep, 2, 12 + sweep, 16, ramp[4]);
    s.disc(10 + sweep, 10, 3, PAL.purple[3], 0.55);
    if (pose === 'idle') { s.disc(12 + sweep, 18 + Math.round(pulse * 6), 2, PAL.purple[3], 0.65); s.disc(22 + sweep, 28, 1.5, PAL.purple[4], 0.55); }
    if (pose === 'ability') s.glow(18 + sweep, 18, 22, PAL.purple[3], 0.55);
    if (pose === 'slow') s.ring(18 + sweep, 18, 16, PAL.cyan[3], 0.55);
  } else if (kind === 'lance') {
    const jab = strike ? 2 + phaseT * 22 : recover ? 4 + strikePhase * 2 : 0;
    woodShaft(s, 31 + jab, 18, 42, 8);
    s.tri(32 + jab, 0, 22 + jab, 24, 42 + jab, 24, PAL.steel[0]);
    s.tri(32 + jab, 0, 24 + jab, 22, 32 + jab, 22, PAL.steel[3]);
    s.dot(32 + jab, 4, PAL.white[3]); s.vline(32 + jab, 2, 20, PAL.cyan[4], 0.45);
    s.rect(23 + jab, 20, 18, 5, PAL.brass[0]); s.rect(24 + jab, 21, 16, 3, PAL.brass[2]);
    runeBand(s, 24 + jab, 28, 16, ramp);
    const flut = Math.round(Math.sin(p * Math.PI * 2) * 4);
    s.tri(36 + jab, 26, 52 + jab + flut, 22, 36 + jab, 36, PAL.red[1]);
    s.tri(36 + jab, 32, 50 + jab + flut, 30, 36 + jab, 42, PAL.red[0]);
    s.hline(30 + jab, 38 + jab, 48 + jab + flut, PAL.gold[2], 0.65);
    if (strike && phaseT > 0.45) s.glow(32 + jab, 10, 14 + phaseT * 10, PAL.cyan[3], 0.5);
    if (pose === 'ability') s.glow(32 + jab, 10, 20, PAL.cyan[3], 0.55);
    if (pose === 'slow') s.rect(8, 22, 48, 4, PAL.cyan[3], 0.6);
  }
  s.outline(PAL.ink);
}
function weaponHilt(kind) { if (kind === 'greatsword') return { guardShape: 'wide', guard: PAL.brass, grip: PAL.red, pommelGem: PAL.red[3] }; if (kind === 'rapier') return { guardShape: 'ring', guard: PAL.steel, grip: PAL.blue, pommelGem: PAL.blue[3] }; return { guardShape: 'cross', guard: PAL.brass, grip: PAL.wood, pommelGem: PAL.gold[3] }; }

const WEAPON_SKINS = [
  ['paddle.classic', PAL.iron, 'sword'], ['paddle.neon', PAL.blue, 'rapier'], ['paddle.inferno', PAL.iron, 'axe'],
  ['paddle.matrix', PAL.green, 'hammer'], ['paddle.royal', PAL.purple, 'staff'], ['paddle.gold', PAL.gold, 'greatsword'],
  ['paddle.aegis', PAL.steel, 'shield'], ['paddle.twin', PAL.pink, 'daggers'], ['paddle.scythe', PAL.bone, 'scythe'],
  ['paddle.lance', PAL.cyan, 'lance'], ['paddle.ai', PAL.red, 'sword'],
  ['paddle.rustbrand', PAL.ember, 'sword'], ['paddle.cobalt', PAL.blue, 'rapier'], ['paddle.emberbrand', PAL.fire, 'axe'],
  ['paddle.frostbite', PAL.cyan, 'lance'], ['paddle.bonehook', PAL.bone, 'scythe'], ['paddle.venomlash', PAL.green, 'daggers'],
  ['paddle.sanctum', PAL.purple, 'staff'], ['paddle.obsidian', PAL.steel, 'hammer'], ['paddle.chainwhip', PAL.iron, 'sword'],
  ['paddle.reedbow', PAL.moss, 'rapier'], ['paddle.quarry', PAL.bone, 'hammer'], ['paddle.vermin', PAL.green, 'daggers'],
  ['paddle.oathkeeper', PAL.gold, 'greatsword'], ['paddle.eclipse', PAL.purple, 'staff'], ['paddle.bastion', PAL.steel, 'shield'],
  ['paddle.daily.ledgerblade', PAL.gold, 'greatsword'], ['paddle.daily.bailiff', PAL.steel, 'staff'], ['paddle.daily.gavel', PAL.purple, 'daggers'],
  ['paddle.daily.debtor', PAL.bone, 'scythe'], ['paddle.daily.penitent', PAL.fire, 'axe'], ['paddle.daily.foreclosure', PAL.green, 'hammer'],
  ['paddle.daily.notice', PAL.cyan, 'lance'], ['paddle.daily.summons', PAL.pink, 'rapier'], ['paddle.daily.seizure', PAL.red, 'scythe'],
  ['paddle.daily.receivership', PAL.moss, 'hammer'],
];
// Weapon idle can use LoRA/Grok plates when both frames exist; strike/recover stay procedural.
for (const [key, ramp, kind] of WEAPON_SKINS) {
  addAnimFromLora(`${key}.idle`, 2, (s, f, n) => drawWeapon(s, kind, ramp, 'idle', f / n), 0.9);
  addAnim(`${key}.strike`, 6, (s, f) => drawWeapon(s, kind, ramp, 'strike', 0, f));
  addAnim(`${key}.recover`, 3, (s, f) => drawWeapon(s, kind, ramp, 'recover', 0, f));
  for (const pose of ['slow', 'ability']) addSprite(`${key}.${pose}`, (s) => drawWeapon(s, kind, ramp, pose));
}

// ===========================================================================
// BALLS — shaded, animated shimmer (4-frame spin).
// ===========================================================================
const BALL_SKINS = [
  ['ball.classic', PAL.white, 'orb'], ['ball.comet', PAL.gold, 'comet'], ['ball.plasma', PAL.pink, 'diamond'],
  ['ball.ice', PAL.cyan, 'crystal'], ['ball.void', PAL.red, 'void'], ['ball.rune', PAL.ember, 'rune'],
  ['ball.moon', PAL.purple, 'moon'], ['ball.thorn', PAL.green, 'thorn'], ['ball.mimic', PAL.red, 'mimic'],
  ['ball.ash', PAL.bone, 'orb'], ['ball.bloodpearl', PAL.red, 'void'], ['ball.cobaltorb', PAL.blue, 'crystal'],
  ['ball.copper', PAL.gold, 'comet'], ['ball.embercore', PAL.fire, 'diamond'], ['ball.fossil', PAL.bone, 'orb'],
  ['ball.gale', PAL.cyan, 'crystal'], ['ball.hatchling', PAL.gold, 'mimic'], ['ball.inkdrop', PAL.purple, 'rune'],
  ['ball.jade', PAL.green, 'thorn'], ['ball.kiln', PAL.fire, 'diamond'], ['ball.lava', PAL.red, 'void'],
  ['ball.oracle', PAL.purple, 'rune'], ['ball.prism', PAL.pink, 'diamond'], ['ball.quartz', PAL.white, 'orb'],
  ['ball.rustorb', PAL.ember, 'comet'],
  ['ball.daily.lien', PAL.red, 'void'], ['ball.daily.garnish', PAL.gold, 'orb'], ['ball.daily.warrant', PAL.gold, 'comet'],
  ['ball.daily.interest', PAL.pink, 'diamond'], ['ball.daily.breach', PAL.ember, 'rune'], ['ball.daily.forfeit', PAL.red, 'mimic'],
  ['ball.daily.collateral', PAL.green, 'thorn'], ['ball.daily.contempt', PAL.red, 'void'], ['ball.daily.repossession', PAL.cyan, 'crystal'],
  ['ball.daily.usury', PAL.gold, 'comet'],
];
function drawBallSkin(s, ramp, shape, f, n) {
  const cx = 32, cy = 32, p = f / n, ang = p * Math.PI * 2, pulse = 0.5 + 0.5 * Math.sin(ang);
  if (shape === 'comet') { for (let i = 0; i < 15; i += 1) s.disc(cx - 11 - i, cy + Math.sin(ang + i * 0.4) * 2, Math.max(1, 8 - i * 0.6), PAL.fire[i < 6 ? 3 : 1], 0.9 - i * 0.05); s.orb(cx, cy, 11, 11, ramp); s.dot(cx - 3 + Math.cos(ang) * 3, cy - 3, PAL.white[3]); s.outline(PAL.ink); return; }
  if (shape === 'diamond') { s.tri(cx, cy - 15, cx - 12, cy, cx + 12, cy, ramp[2]); s.tri(cx, cy + 15, cx - 12, cy, cx + 12, cy, ramp[1]); s.tri(cx, cy - 15, cx - 6, cy, cx, cy, ramp[3]); s.dot(cx - 3, cy - 4 + Math.round(pulse * 3), PAL.white[3]); s.glow(cx, cy, 10, ramp[3], 0.25 * pulse); s.outline(PAL.ink); return; }
  if (shape === 'crystal') { s.tri(cx, cy - 15, cx - 10, cy + 2, cx, cy + 15, ramp[2]); s.tri(cx, cy - 15, cx + 10, cy + 2, cx, cy + 15, ramp[1]); s.tri(cx, cy - 15, cx - 5, cy, cx, cy + 6, ramp[3]); s.vline(cx, cy - 13, cy + 13, ramp[4]); s.dot(cx, cy - 8 + Math.round(p * 16), PAL.white[3]); s.outline(PAL.ink); return; }
  if (shape === 'moon') { s.orb(cx, cy, 12, 12, PAL.bone); s.ellipse(cx + 5, cy - 2, 10, 11, PAL.purple[1]); s.disc(cx - 4, cy + 3, 2, PAL.bone[1]); s.disc(cx + 2, cy + 5, 1.5, PAL.bone[1]); s.disc(cx - 8 + Math.cos(ang) * 12, cy - 8 + Math.sin(ang) * 4, 1, PAL.cyan[3], pulse); s.outline(PAL.ink); return; }
  if (shape === 'thorn') { s.orb(cx, cy, 10, 10, ramp); for (const [dx, dy] of [[0, -15], [0, 15], [-15, 0], [15, 0], [11, 11], [-11, -11]]) s.tri(cx + dx * 0.66, cy + dy * 0.66, cx + dx, cy + dy, cx + dx * 0.66 + (dy ? 3 : 0), cy + dy * 0.66 + (dx ? 3 : 0), PAL.moss[1]); s.eye(cx - 3, cy, 2); s.eye(cx + 4, cy, 2); s.outline(PAL.ink); return; }
  if (shape === 'void') { s.orb(cx, cy, 12, 12, ramp); s.disc(cx, cy, 6 + Math.round(pulse * 1.5), PAL.shadow); s.disc(cx, cy, 4, '#000000'); s.ring(cx, cy, 8, PAL.red[3], 0.5 * pulse); s.dot(cx - 3, cy - 3, PAL.red[3]); s.outline(PAL.ink); return; }
  if (shape === 'rune') { s.orb(cx, cy, 12, 12, ramp); const gp = 0.5 + 0.5 * Math.sin(ang); s.line(cx - 5, cy - 5, cx + 5, cy + 5, PAL.gold[3], gp); s.line(cx + 5, cy - 5, cx - 5, cy + 5, PAL.gold[3], gp); s.disc(cx, cy, 1.5, PAL.gold[4], gp); s.outline(PAL.ink); return; }
  if (shape === 'mimic') { s.rect(cx - 12, cy - 8, 24, 18, ramp[1]); s.rect(cx - 12, cy - 8, 24, 6, ramp[2]); s.rect(cx - 12, cy - 12, 24, 5, PAL.brass[1]); const open = Math.round(pulse * 3); for (let i = -10; i <= 10; i += 5) s.tri(cx + i, cy - 2 - open, cx + i + 2, cy + 3, cx + i + 4, cy - 2 - open, PAL.white[3]); s.eye(cx - 5, cy - 4, 2); s.eye(cx + 5, cy - 4, 2); s.outline(PAL.ink); return; }
  s.orb(cx, cy, 12, 12, ramp); s.disc(cx - 5 + Math.cos(ang) * 3, cy - 5, 1.5, PAL.white[3], 0.8); s.outline(PAL.ink);
}
for (const [key, ramp, shape] of BALL_SKINS) {
  addAnimFromLora(key, 2, (s, f, n) => drawBallSkin(s, ramp, shape, f, n), 0.88);
}

// ===========================================================================
// CREATURES — Digimon/Pokemon-ish monsters. 2-frame idle + happy + angry.
// ===========================================================================
function face(s, cx, ey, gap, r, state, iris = PAL.shadow, blink = false) {
  if (state === 'angry') { s.line(cx - gap - r - 1, ey - 2, cx - gap + r, ey, PAL.ink); s.line(cx + gap - r, ey, cx + gap + r + 1, ey - 2, PAL.ink); }
  s.eye(cx - gap, ey, r, blink ? 'closed' : 'open', iris); s.eye(cx + gap, ey, r, blink ? 'closed' : 'open', iris);
  if (state === 'happy') { s.line(cx - 5, ey + 7, cx, ey + 10, PAL.ink); s.line(cx, ey + 10, cx + 5, ey + 7, PAL.ink); }
  else if (state === 'angry') { s.hline(ey + 8, cx - 5, cx + 5, PAL.ink); for (let x = cx - 4; x <= cx + 4; x += 2) s.dot(x, ey + 7, PAL.white[3]); }
  else s.rect(cx - 2, ey + 8, 4, 2, PAL.ink);
}
function drawCreature(s, type, state, f = 0) {
  const hop = state === 'happy' ? -3 : Math.round(Math.sin((f / 2) * Math.PI * 2) * 1.5);
  const blink = f === 1 && state === 'idle';
  s.groundShadow(32, 54, 16, 4, 0.28);
  if (type === 'blob') { const R = PAL.gold; s.orb(32, 38 + hop, 18, 15, R); s.ellipse(20, 46 + hop, 5, 4, R[1]); s.ellipse(44, 46 + hop, 5, 4, R[1]); s.rect(24, 20 + hop, 16, 4, PAL.brass[2]); s.tri(24, 20 + hop, 27, 13 + hop, 30, 20 + hop, PAL.brass[3]); s.tri(32, 20 + hop, 35, 12 + hop, 38, 20 + hop, PAL.brass[3]); s.dot(31, 13 + hop, PAL.pink[3]); face(s, 32, 36 + hop, 7, 3, state, PAL.shadow, blink); s.dot(26, 30 + hop, PAL.white[3], 0.8); }
  else if (type === 'ghost') { const R = PAL.purple; s.ellipse(32, 30 + hop, 15, 14, R[2]); s.ellipse(34, 34 + hop, 13, 12, R[1]); for (const [i, dx] of [-10, 0, 10].entries()) s.tri(32 + dx - 6, 40 + hop, 32 + dx, 42 + (i === 1 ? 6 : 0) + hop + Math.round(Math.sin(f * 2 + i) * 2), 32 + dx + 6, 40 + hop, R[1]); s.ellipse(30, 26 + hop, 12, 10, R[3]); s.ellipse(18, 32 + hop, 4, 6, R[2]); s.ellipse(46, 32 + hop, 4, 6, R[2]); face(s, 32, 30 + hop, 7, 3, state, '#1a0f2e', blink); if (state === 'happy') s.rect(30, 37 + hop, 4, 4, PAL.pink[3]); }
  else if (type === 'demon') { const R = PAL.red; for (const side of [-1, 1]) { const wf = Math.round(Math.sin(f * 2) * 2); s.tri(32 + side * 12, 24 + hop, 32 + side * 30, 16 + hop - wf, 32 + side * 20, 40 + hop, PAL.night[2]); s.tri(32 + side * 14, 28 + hop, 32 + side * 26, 24 + hop - wf, 32 + side * 18, 38 + hop, PAL.night[3]); } s.orb(32, 36 + hop, 15, 14, R); s.tri(22, 24 + hop, 18, 12 + hop, 26, 24 + hop, PAL.bone[2]); s.tri(42, 24 + hop, 46, 12 + hop, 38, 24 + hop, PAL.bone[2]); s.ellipse(20, 44 + hop, 4, 4, R[1]); s.ellipse(44, 44 + hop, 4, 4, R[1]); face(s, 32, 34 + hop, 7, 3, state === 'idle' ? 'angry' : state, PAL.gold[2]); s.tri(29, 42 + hop, 30, 46 + hop, 31, 42 + hop, PAL.white[3]); s.tri(33, 42 + hop, 34, 46 + hop, 35, 42 + hop, PAL.white[3]); }
  else { const R = PAL.green; for (const side of [-1, 1]) { const wf = Math.round(Math.sin(f * 2) * 3); s.ellipse(32 + side * 15, 30 + hop - wf, 9, 13, PAL.cyan[3], 0.85); s.ellipse(32 + side * 15, 30 + hop - wf, 6, 9, PAL.cyan[4], 0.6); s.line(32 + side * 8, 32 + hop, 32 + side * 22, 26 + hop - wf, PAL.cyan[1]); } s.orb(32, 36 + hop, 9, 12, R); s.disc(32, 20 + hop, 7, PAL.bone[2]); s.ellipse(32, 18 + hop, 8, 4, PAL.gold[2]); s.line(28, 14 + hop, 25, 9 + hop, PAL.gold[2]); s.line(36, 14 + hop, 39, 9 + hop, PAL.gold[2]); s.dot(25, 9 + hop, PAL.gold[4]); s.dot(39, 9 + hop, PAL.gold[4]); face(s, 32, 20 + hop, 4, 2, state, '#112233', blink); if (state === 'happy') s.dot(32, 25 + hop, PAL.pink[3]); }
  s.outline(PAL.ink);
}
for (const type of ['ghost', 'demon', 'fairy', 'blob']) {
  addAnimFromLora(`creature.${type}.idle`, 2, (s, f) => drawCreature(s, type, 'idle', f), 0.86);
  for (const st of ['happy', 'angry']) {
    addSpriteFromLoraOrIdle(`creature.${type}.${st}`, `creature.${type}.idle`, (s) => drawCreature(s, type, st), 0.86);
  }
}

// ===========================================================================
// POWERUPS — item critters. 2-frame idle + happy + angry.
// ===========================================================================
function drawPowerup(s, type, state, f = 0) {
  const hop = state === 'happy' ? -3 : Math.round(Math.sin((f / 2) * Math.PI * 2) * 1.5);
  const blink = f === 1 && state === 'idle'; s.groundShadow(32, 52, 13, 3, 0.22); const cx = 32;
  if (type === 'grow') { const R = PAL.green; s.orb(cx, 40 + hop, 13, 11, R); s.rect(cx - 2, 24 + hop, 4, 10, PAL.moss[2]); s.ellipse(cx - 7, 24 + hop, 6, 4, PAL.green[3]); s.ellipse(cx + 7, 22 + hop, 6, 4, PAL.green[3]); face(s, cx, 38 + hop, 5, 2, state, PAL.shadow, blink); }
  else if (type === 'multiball') { const R = PAL.fire; s.orb(cx, 38 + hop, 13, 12, R); s.disc(cx - 9, 46 + hop, 4, PAL.gold[2]); s.disc(cx + 9, 46 + hop, 4, PAL.gold[2]); s.disc(cx, 24 + hop, 4, PAL.gold[2]); face(s, cx, 37 + hop, 5, 2, state, PAL.shadow, blink); }
  else if (type === 'slowmo') { const R = PAL.blue; s.orb(cx, 38 + hop, 13, 12, R); s.disc(cx, 38 + hop, 8, PAL.cyan[4], 0.5); s.line(cx, 38 + hop, cx, 32 + hop, PAL.ink); s.line(cx, 38 + hop, cx + 5, 40 + hop, PAL.ink); face(s, cx, 34 + hop, 5, 2, state, PAL.shadow, blink); }
  else if (type === 'shield') { const R = PAL.gold; s.tri(cx, 24 + hop, cx - 13, 30 + hop, cx, 34 + hop, R[3]); s.tri(cx, 24 + hop, cx + 13, 30 + hop, cx, 34 + hop, R[2]); s.tri(cx, 52 + hop, cx - 13, 30 + hop, cx + 13, 30 + hop, R[1]); s.tri(cx, 48 + hop, cx - 9, 32 + hop, cx + 9, 32 + hop, R[2]); s.disc(cx, 38 + hop, 4, PAL.blue[3]); face(s, cx, 40 + hop, 5, 2, state, PAL.shadow, blink); }
  else { const R = PAL.pink; s.disc(cx - 6, 32 + hop, 7, R[2]); s.disc(cx + 6, 32 + hop, 7, R[2]); s.tri(cx - 12, 35 + hop, cx + 12, 35 + hop, cx, 50 + hop, R[1]); s.disc(cx - 6, 30 + hop, 4, R[3]); s.disc(cx + 6, 30 + hop, 4, R[3]); s.dot(cx - 8, 29 + hop, PAL.white[3]); face(s, cx, 36 + hop, 5, 2, state, PAL.shadow, blink); }
  s.outline(PAL.ink);
}
for (const type of ['grow', 'multiball', 'slowmo', 'shield', 'heart']) {
  addAnimFromLora(`powerup.${type}.idle`, 2, (s, f) => drawPowerup(s, type, 'idle', f), 0.86);
  for (const st of ['happy', 'angry']) {
    addSpriteFromLoraOrIdle(`powerup.${type}.${st}`, `powerup.${type}.idle`, (s) => drawPowerup(s, type, st), 0.86);
  }
}

// ===========================================================================
// FAMILIARS — companions. 2-frame idle, cheer, sad, 2-frame active.
// ===========================================================================
function famFace(s, cx, ey, gap, state, blink = false) {
  if (state === 'sad') { s.line(cx - gap - 3, ey - 1, cx - gap + 2, ey + 1, PAL.ink); s.line(cx + gap - 2, ey + 1, cx + gap + 3, ey - 1, PAL.ink); s.hline(ey + 8, cx - 3, cx + 3, PAL.ink); }
  else { s.eye(cx - gap, ey, 3, blink ? 'closed' : 'open'); s.eye(cx + gap, ey, 3, blink ? 'closed' : 'open'); if (state === 'cheer' || state === 'active') { s.line(cx - 4, ey + 7, cx, ey + 10, PAL.ink); s.line(cx, ey + 10, cx + 4, ey + 7, PAL.ink); } else s.rect(cx - 2, ey + 8, 4, 2, PAL.ink); }
}
function aura(s, ramp, p) { const a = p * Math.PI * 2; for (let k = 0; k < 6; k += 1) { const an = a + (k / 6) * Math.PI * 2; s.disc(32 + Math.cos(an) * 24, 34 + Math.sin(an) * 22, 2, ramp[3]); s.dot(32 + Math.cos(an) * 24, 34 + Math.sin(an) * 22, ramp[4]); } s.glow(32, 36, 22, ramp[2], 0.3); }
function drawFamiliar(s, id, state, f = 0) {
  const visualId = FAMILIAR_VISUAL[id] ?? id;
  const hop = state === 'cheer' ? -5 : state === 'sad' ? 2 : Math.round(Math.sin((f / 2) * Math.PI * 2) * 2);
  const blink = f === 1 && state === 'idle'; s.groundShadow(32, 55, 14, 4, 0.26);
  if (state === 'active') aura(s, PAL[visualId === 'mossbit' || visualId === 'bramblet' ? 'green' : visualId === 'cindlet' ? 'fire' : visualId === 'voltkit' ? 'gold' : visualId === 'moonmote' ? 'night' : 'purple'], f / 2);
  if (visualId === 'mossbit') { const R = PAL.green; s.orb(32, 40 + hop, 15, 13, R); s.ellipse(21, 49 + hop, 5, 4, R[1]); s.ellipse(43, 49 + hop, 5, 4, R[1]); s.rect(30, 22 + hop, 4, 9, PAL.moss[2]); s.ellipse(27, 20 + hop, 6, 4, PAL.green[3]); s.ellipse(37, 18 + hop, 6, 4, PAL.green[3]); famFace(s, 32, 38 + hop, 7, state, blink); s.dot(24, 45 + hop, PAL.pink[3], 0.7); s.dot(40, 45 + hop, PAL.pink[3], 0.7); }
  else if (visualId === 'wispit') { const R = PAL.purple; s.ellipse(32, 34 + hop, 11, 15, R[2]); s.ellipse(33, 38 + hop, 9, 12, R[1]); s.disc(32, 28 + hop, 9, PAL.pink[3], 0.6); s.disc(32, 28 + hop, 6, PAL.pink[4], 0.7); s.ellipse(20, 34 + hop, 4, 6, R[2]); s.ellipse(44, 34 + hop, 4, 6, R[2]); for (let i = 0; i < 4; i += 1) s.dot(32 + Math.sin(i + f) * 5, 46 + hop + i * 2, R[i % 2 ? 3 : 1]); famFace(s, 32, 30 + hop, 6, state, blink); }
  else if (visualId === 'cindlet') { const R = PAL.fire; s.orb(32, 40 + hop, 14, 12, PAL.ember); const fl = Math.round(Math.sin(f * 3) * 2); s.tri(24, 26 + hop, 32, 8 + hop - fl, 40, 26 + hop, R[2]); s.tri(27, 26 + hop, 32, 14 + hop - fl, 37, 26 + hop, R[3]); s.tri(30, 24 + hop, 32, 16 + hop - fl, 34, 24 + hop, PAL.gold[4]); s.ellipse(20, 46 + hop, 4, 4, PAL.ember[1]); s.ellipse(44, 46 + hop, 4, 4, PAL.ember[1]); famFace(s, 32, 40 + hop, 7, state, blink); }
  else if (visualId === 'bramblet') { const R = PAL.moss; s.orb(32, 40 + hop, 16, 13, R); for (const [dx, dy] of [[-14, -10], [14, -10], [-16, 0], [16, 0], [0, -14]]) s.tri(32 + dx * 0.8, 40 + hop + dy, 32 + dx, 34 + hop + dy, 32 + dx * 0.8 + 3, 40 + hop + dy, PAL.green[1]); s.rect(18, 48 + hop, 6, 6, PAL.wood[1]); s.rect(40, 48 + hop, 6, 6, PAL.wood[1]); s.disc(24, 30 + hop, 2, PAL.red[2]); s.disc(40, 30 + hop, 2, PAL.red[2]); famFace(s, 32, 40 + hop, 7, state, blink); }
  else if (visualId === 'moonmote') { const R = PAL.night; s.orb(32, 38 + hop, 14, 14, R); s.ellipse(38, 30 + hop, 8, 9, PAL.night[3]); s.disc(24, 46 + hop, 1.5, PAL.bone[3]); s.disc(44, 44 + hop, 1.5, PAL.bone[3]); s.disc(20, 30 + hop, 1, PAL.bone[3]); s.tri(30, 20 + hop, 32, 12 + hop, 34, 20 + hop, PAL.cyan[3]); famFace(s, 32, 38 + hop, 7, state, blink); s.dot(26 + Math.round(Math.sin(f) * 2), 46 + hop, PAL.cyan[3]); }
  else { const R = PAL.gold; s.orb(32, 40 + hop, 14, 12, R); s.tri(20, 30 + hop, 14, 14 + hop, 28, 28 + hop, R[2]); s.tri(44, 30 + hop, 50, 14 + hop, 36, 28 + hop, R[2]); s.tri(21, 28 + hop, 17, 18 + hop, 26, 27 + hop, PAL.ink); s.tri(43, 28 + hop, 47, 18 + hop, 38, 27 + hop, PAL.ink); s.disc(22, 44 + hop, 3, PAL.red[3], 0.7); s.disc(42, 44 + hop, 3, PAL.red[3], 0.7); const tw = Math.round(Math.sin(f * 2) * 2); s.line(46, 44 + hop, 54, 40 + hop + tw, PAL.gold[2]); s.tri(52, 42 + hop + tw, 58, 40 + hop + tw, 52, 46 + hop + tw, PAL.gold[3]); famFace(s, 32, 40 + hop, 7, state, blink); }
  s.outline(PAL.ink);
}
const FAMILIAR_VISUAL = {
  mossbit: 'mossbit', wispit: 'wispit', cindlet: 'cindlet', bramblet: 'bramblet', moonmote: 'moonmote', voltkit: 'voltkit',
  ledgerbat: 'wispit', gavelkin: 'voltkit', ashling: 'cindlet', bogmaw: 'mossbit', coaleye: 'bramblet', dewdrop: 'wispit',
  emberling: 'cindlet', fennec: 'moonmote', glint: 'voltkit', hexrat: 'bramblet', irisk: 'voltkit', jinx: 'wispit',
  kobold: 'mossbit', latchling: 'bramblet', murk: 'wispit', niblet: 'mossbit', owlet: 'moonmote', puck: 'cindlet',
  quill: 'wispit', ravel: 'moonmote', spindle: 'bramblet', scrollimp: 'wispit', taxwisp: 'moonmote', lienling: 'bramblet',
  clerkowl: 'moonmote', garnetbat: 'wispit', warrantling: 'bramblet', breachimp: 'cindlet', chambergeist: 'wispit',
};
const FAMILIAR_IDS = Object.keys(FAMILIAR_VISUAL);
for (const id of FAMILIAR_IDS) {
  addAnimFromLora(`familiar.${id}.idle`, 2, (s, f) => drawFamiliar(s, id, 'idle', f), 0.86);
  for (const st of ['cheer', 'sad']) {
    addSpriteFromLoraOrIdle(`familiar.${id}.${st}`, `familiar.${id}.idle`, (s) => drawFamiliar(s, id, st), 0.86);
  }
  addAnim(`familiar.${id}.active`, 2, (s, f) => drawFamiliar(s, id, 'active', f));
}

// ===========================================================================
// IMPACT / FEEDBACK EFFECTS — multi-frame bursts.
function drawEffect(s, kind, f, n) {
  const cx = 32, cy = 32, t = f / n, pulse = 0.5 + 0.5 * Math.sin(t * Math.PI * 2);
  const ramp = kind === 'score' ? PAL.gold : kind === 'damage' ? PAL.red : kind === 'heat' ? PAL.fire : PAL.white;
  const rays = kind === 'heat' ? 12 : 8, reach = 12 + t * 18 + (kind === 'contact' ? f * 4 : 0);
  for (let i = 0; i < rays; i += 1) {
    const a = (i / rays) * Math.PI * 2 + t * 0.8;
    const long = i % 2 === 0 ? reach : reach * 0.62;
    s.thickLine(cx, cy, cx + Math.cos(a) * long, cy + Math.sin(a) * long, kind === 'contact' ? 4 : 3, ramp[2], 0.85 - t * 0.2);
    s.line(cx, cy, cx + Math.cos(a) * (long - 5), cy + Math.sin(a) * (long - 5), ramp[4], pulse);
  }
  s.disc(cx, cy, 10 - t * 2, ramp[3]); s.disc(cx, cy, 6 - t, ramp[4]); s.disc(cx, cy, 2, '#ffffff');
  if (kind === 'heat') for (let k = 0; k < 6; k += 1) s.dot(cx + Math.cos(t * 6 + k) * 16, cy + Math.sin(t * 6 + k) * 16, PAL.gold[4]);
  if (kind === 'score') { s.ring(cx, cy, 14 + f * 2, PAL.gold[3], 0.6); s.gem(cx - 10, cy - 10, 3, PAL.gold); s.gem(cx + 12, cy + 8, 2, PAL.gold); }
  s.outline(PAL.ink);
}
for (const kind of ['contact', 'score', 'damage', 'heat']) addAnim(`effect.${kind}`, 4, (s, f, n) => drawEffect(s, kind, f, n));

// ===========================================================================
// ACHIEVEMENT BADGES + UI ICONS — House-themed pixel medals and menu glyphs.
// ===========================================================================
const DIGIT_ROWS = {
  0: '111,101,101,101,111', 1: '010,110,010,010,111', 2: '111,001,111,100,111', 3: '111,001,111,001,111',
  4: '101,101,111,001,001', 5: '111,100,111,001,111', 7: '111,001,010,010,010', 8: '111,101,111,101,111',
};
function pixelDigits(s, value, cx, cy, ramp, px = 3) {
  const text = String(value);
  const w = text.length * (px * 4);
  let x0 = cx - w / 2;
  for (const ch of text) {
    const rows = DIGIT_ROWS[ch];
    if (!rows) continue;
    rows.split(',').forEach((row, ri) => [...row].forEach((bit, ci) => { if (bit === '1') s.rect(x0 + ci * px, cy + ri * px, px, px, ramp[3]); }));
    x0 += px * 4;
  }
}
function badgeFrame(s, ramp) {
  s.disc(32, 34, 28, PAL.brass[1]); s.disc(32, 34, 25, ramp[1]); s.disc(32, 34, 21, PAL.shadow, 0.55);
  s.disc(32, 34, 19, ramp[2]); s.ring(32, 34, 22, PAL.brass[2], 0.9); s.ring(32, 34, 18, PAL.brass[0], 0.7);
  for (const [dx, dy] of [[-22, -22], [22, -22], [-22, 22], [22, 22]]) { s.rect(32 + dx - 2, 34 + dy - 2, 5, 5, PAL.brass[2]); s.dot(32 + dx, 34 + dy, PAL.gold[4]); }
  s.tri(18, 52, 32, 58, 46, 52, ramp[0]); s.tri(18, 52, 32, 48, 46, 52, ramp[1]);
}
function drawAchSymbol(s, key) {
  if (key === 'ach.firstWin') {
    s.rect(24, 28, 16, 14, PAL.gold[1]); s.tri(24, 28, 32, 20, 40, 28, PAL.gold[2]); s.rect(28, 36, 8, 6, PAL.brass[1]);
    s.gem(32, 24, 4, PAL.gold); s.disc(32, 42, 3, PAL.gold[3]);
  } else if (key.startsWith('ach.round')) pixelDigits(s, key.replace('ach.round', ''), 32, 28, PAL.white, 4);
  else if (key === 'ach.coinHoard') {
    for (const [x, y, r] of [[26, 34, 9], [32, 28, 10], [38, 34, 9]]) { s.disc(x, y, r, PAL.gold[1]); s.disc(x - 2, y - 2, r * 0.35, PAL.gold[4]); }
    s.hline(22, 24, 40, PAL.brass[2]);
  } else if (key === 'ach.maxUpgrades') {
    s.rect(28, 20, 8, 24, PAL.steel[2]); s.rect(20, 28, 24, 8, PAL.steel[2]); s.disc(32, 32, 8, PAL.green[2]); s.disc(32, 32, 5, PAL.green[4]); s.dot(32, 30, PAL.white[3]);
  } else if (key === 'ach.noDamage') {
    s.tri(32, 18, 18, 30, 32, 48, PAL.blue[2]); s.tri(32, 18, 32, 48, 46, 30, PAL.blue[2]); s.tri(32, 22, 22, 30, 32, 42, PAL.cyan[3]); s.tri(32, 22, 32, 42, 42, 30, PAL.cyan[3]); s.gem(32, 32, 4, PAL.cyan);
  }   else if (key === 'ach.multiball5') {
    for (const [x, y, r] of [[22, 34, 7], [32, 26, 8], [42, 34, 7]]) s.orb(x, y, r, r, x === 32 ? PAL.gold : x < 32 ? PAL.white : PAL.pink);
    pixelDigits(s, 5, 32, 44, PAL.fire, 2);
  } else if (key === 'ach.creature10') {
    s.orb(32, 34, 10, 9, PAL.moss); s.ellipse(20, 32, 5, 7, PAL.purple[2]); s.ellipse(44, 32, 5, 7, PAL.purple[2]); s.eye(28, 32, 2); s.eye(36, 32, 2); pixelDigits(s, 10, 32, 46, PAL.white, 2);
  } else if (key === 'ach.shieldBreak3') {
    s.tri(32, 20, 20, 30, 32, 46, PAL.blue[2]); s.tri(32, 20, 32, 46, 44, 30, PAL.blue[2]); s.line(32, 22, 32, 44, PAL.ink); s.line(28, 30, 36, 38, PAL.red[3]); pixelDigits(s, 3, 32, 48, PAL.red, 2);
  } else if (key === 'ach.mossbitWin') drawFamiliar(s, 'mossbit', 'cheer');
  else if (key === 'ach.wispitWin') drawFamiliar(s, 'wispit', 'cheer');
  else if (key === 'ach.cindletWin') drawFamiliar(s, 'cindlet', 'cheer');
  else if (key === 'ach.familiarUses20') {
    s.orb(22, 30, 7, 7, PAL.green); s.orb(42, 30, 7, 7, PAL.purple); s.orb(32, 40, 7, 7, PAL.fire);
    pixelDigits(s, 20, 32, 18, PAL.gold, 2);
  } else if (key === 'ach.paddleCollection') {
    s.rect(26, 18, 5, 26, PAL.steel[2]); s.rect(34, 18, 5, 26, PAL.gold[2]); s.rect(22, 42, 20, 4, PAL.wood[1]); s.tri(28, 18, 32, 12, 36, 18, PAL.brass[2]);
  } else if (key === 'ach.ballCollection') {
    s.orb(22, 32, 7, 7, PAL.white); s.orb(32, 26, 8, 8, PAL.pink); s.orb(42, 32, 7, 7, PAL.cyan);
  } else if (key === 'ach.courtCollection') {
    s.rect(18, 22, 28, 22, PAL.green[1]); s.vline(32, 20, 46, PAL.bone[3]); s.hline(36, 18, 46, PAL.bone[3]); s.rect(22, 26, 8, 14, PAL.brown[2]); s.rect(34, 26, 8, 14, PAL.brown[2]);
  } else if (key === 'ach.fullInventory') {
    s.rect(18, 28, 28, 18, PAL.wood[1]); s.rect(18, 24, 28, 6, PAL.gold[1]); s.rect(28, 30, 8, 12, PAL.bone[2]); s.gem(24, 22, 3, PAL.pink); s.gem(40, 22, 3, PAL.cyan);
  } else if (key === 'ach.dailyFirst') {
    s.rect(20, 22, 24, 22, PAL.bone[2]); s.rect(20, 22, 24, 7, PAL.red[2]); s.line(32, 30, 28, 36, PAL.green[3]); s.line(32, 30, 36, 36, PAL.green[3]); s.disc(32, 40, 3, PAL.gold[3]);
  } else if (key === 'ach.arenaMaster') {
    s.rect(16, 38, 32, 6, PAL.steel[1]); for (const x of [22, 32, 42]) { s.rect(x - 2, 24, 4, 14, PAL.gold[2]); s.tri(x, 20, x - 4, 24, x + 4, 24, PAL.gold[3]); }
  } else if (key === 'ach.enemyMaster') {
    s.orb(32, 32, 12, 11, PAL.steel); s.eye(26, 30, 3, 'open', PAL.red[2]); s.eye(38, 30, 3, 'open', PAL.red[2]); s.rect(28, 38, 8, 3, PAL.ink); for (let i = 0; i < 4; i += 1) s.dot(26 + i * 3, 39, PAL.white[3]);
  } else if (key === 'ach.contractSpecialist') {
    s.rect(20, 20, 24, 28, PAL.bone[2]); for (const y of [28, 34, 40]) s.hline(y, 24, 40, PAL.ink, 0.65); s.disc(38, 24, 5, PAL.red[2]); s.dot(37, 23, PAL.red[4]);
  } else if (key.startsWith('ach.dailyStreak')) {
    s.rect(20, 22, 24, 22, PAL.bone[2]); s.rect(20, 22, 24, 7, PAL.red[2]); pixelDigits(s, key.replace('ach.dailyStreak', ''), 32, 34, PAL.ink, 3);
  } else if (key.startsWith('ach.winStreak')) {
    s.tri(32, 16, 24, 30, 32, 42, PAL.fire[2]); s.tri(32, 16, 32, 42, 40, 30, PAL.fire[2]); s.tri(32, 20, 27, 30, 32, 38, PAL.gold[3]); s.tri(32, 20, 32, 38, 37, 30, PAL.gold[3]); pixelDigits(s, key.replace('ach.winStreak', ''), 32, 46, PAL.white, 3);
  } else if (key === 'ach.glassHero') {
    s.disc(32, 32, 14, PAL.cyan[3], 0.55); s.disc(32, 32, 10, PAL.white[2]); s.line(26, 26, 38, 38, PAL.red[3]); s.line(38, 26, 26, 38, PAL.red[3]);
  } else {
    s.orb(32, 30, 10, 12, PAL.gold); for (let i = 0; i < 4; i += 1) s.line(32, 30, 32 + Math.cos(i * 1.2) * 16, 30 + Math.sin(i * 1.2) * 10, PAL.fire[3], 0.8);
    s.tri(28, 42, 32, 48, 36, 42, PAL.red[2]);
  }
}
const BADGE_RAMPS = [PAL.gold, PAL.blue, PAL.moss, PAL.fire, PAL.purple, PAL.pink, PAL.cyan];
const achievementKeys = ['ach.firstWin', 'ach.round5', 'ach.round10', 'ach.round20', 'ach.coinHoard', 'ach.maxUpgrades', 'ach.noDamage', 'ach.multiball5', 'ach.creature10', 'ach.shieldBreak3', 'ach.mossbitWin', 'ach.wispitWin', 'ach.cindletWin', 'ach.familiarUses20', 'ach.paddleCollection', 'ach.ballCollection', 'ach.courtCollection', 'ach.fullInventory', 'ach.dailyFirst', 'ach.arenaMaster', 'ach.enemyMaster', 'ach.contractSpecialist', 'ach.dailyStreak2', 'ach.dailyStreak3', 'ach.dailyStreak7', 'ach.winStreak3', 'ach.winStreak5', 'ach.winStreak8', 'ach.winStreak12', 'ach.glassHero', 'ach.speedDemon'];
for (const [bi, key] of achievementKeys.entries()) addSpriteFromLora(key, (s) => { const ramp = BADGE_RAMPS[bi % BADGE_RAMPS.length]; badgeFrame(s, ramp); drawAchSymbol(s, key); s.outline(PAL.ink); }, 0.82);

function runeFrame(s, ramp, shape = 'diamond') {
  s.glow(32, 32, 27, ramp[2], 0.28);
  if (shape === 'shield') {
    s.tri(32, 5, 10, 18, 32, 59, ramp[0]); s.tri(32, 5, 54, 18, 32, 59, ramp[1]);
    s.tri(32, 10, 15, 20, 32, 52, ramp[2]); s.tri(32, 10, 49, 20, 32, 52, ramp[1]);
  } else if (shape === 'hex') {
    s.rect(13, 16, 38, 32, ramp[0]); s.tri(13, 16, 24, 5, 24, 16, ramp[1]); s.tri(51, 16, 40, 5, 40, 16, ramp[2]);
    s.tri(13, 48, 24, 59, 24, 48, ramp[0]); s.tri(51, 48, 40, 59, 40, 48, ramp[1]); s.rect(17, 18, 30, 28, PAL.shadow, 0.42);
  } else {
    s.tri(32, 3, 7, 32, 32, 61, ramp[0]); s.tri(32, 3, 57, 32, 32, 61, ramp[1]);
    s.tri(32, 9, 13, 32, 32, 54, ramp[2]); s.tri(32, 9, 51, 32, 32, 54, PAL.shadow, 0.35);
  }
  s.ring(32, 32, 20, ramp[4], 0.65);
}
function drawRune(s, id) {
  if (id === 'rune.vitality') {
    runeFrame(s, PAL.red, 'shield');
    s.disc(25, 27, 8, PAL.red[3]); s.disc(39, 27, 8, PAL.red[3]); s.tri(18, 29, 46, 29, 32, 48, PAL.red[2]);
    s.rect(29, 22, 6, 20, PAL.white[3]); s.rect(23, 29, 18, 6, PAL.white[3]); s.dot(27, 24, PAL.red[4]);
  } else if (id === 'rune.coinMagnet') {
    runeFrame(s, PAL.gold, 'hex');
    s.rect(17, 17, 8, 24, PAL.red[2]); s.rect(39, 17, 8, 24, PAL.red[2]); s.rect(17, 36, 30, 10, PAL.red[2]);
    s.rect(20, 18, 5, 9, PAL.white[2]); s.rect(39, 18, 5, 9, PAL.white[2]);
    s.disc(32, 28, 8, PAL.gold[1]); s.disc(32, 28, 5, PAL.gold[3]); s.vline(32, 24, 32, PAL.brass[0]);
  } else if (id === 'rune.fortune') {
    runeFrame(s, PAL.green, 'diamond');
    for (const [x, y] of [[25, 25], [39, 25], [25, 39], [39, 39]]) { s.disc(x, y, 7, PAL.green[2]); s.disc(x - 2, y - 2, 3, PAL.green[4]); }
    s.disc(32, 32, 4, PAL.gold[3]); s.thickLine(33, 35, 40, 48, 3, PAL.moss[1]);
  } else if (id === 'rune.paddleReach') {
    runeFrame(s, PAL.steel, 'shield');
    s.rect(27, 10, 10, 39, PAL.steel[1]); s.rect(29, 8, 6, 38, PAL.steel[4]); s.tri(27, 10, 32, 4, 37, 10, PAL.white[3]);
    s.rect(19, 43, 26, 6, PAL.brass[2]); s.rect(27, 49, 10, 8, PAL.wood[2]);
    for (const y of [16, 24, 32]) { s.hline(y, 17, 23, PAL.cyan[3]); s.hline(y, 41, 47, PAL.cyan[3]); }
  } else if (id === 'rune.rallyHeat') {
    runeFrame(s, PAL.fire, 'diamond');
    s.tri(32, 9, 20, 31, 32, 52, PAL.fire[1]); s.tri(32, 9, 44, 31, 32, 52, PAL.fire[2]);
    s.tri(32, 19, 25, 33, 32, 46, PAL.gold[2]); s.tri(32, 19, 39, 33, 32, 46, PAL.gold[3]);
    s.tri(32, 28, 29, 36, 32, 42, PAL.white[3]); s.tri(32, 28, 35, 36, 32, 42, PAL.gold[4]);
  } else {
    runeFrame(s, PAL.purple, 'hex');
    s.disc(32, 30, 12, PAL.purple[2]); s.orb(32, 29, 9, 9, PAL.purple); s.eye(28, 28, 2); s.eye(36, 28, 2);
    s.rect(29, 17, 6, 7, PAL.moss[2]); s.ellipse(25, 17, 6, 3, PAL.green[3]);
    s.ring(32, 31, 17, PAL.cyan[3], 0.85); s.line(44, 19, 48, 14, PAL.cyan[4]); s.line(48, 14, 52, 19, PAL.cyan[4]);
  }
  s.outline(PAL.ink);
}
for (const id of ['rune.vitality', 'rune.coinMagnet', 'rune.fortune', 'rune.paddleReach', 'rune.rallyHeat', 'rune.petCooldown']) {
  addAnimFromLora(id, 2, (s, f) => {
    drawRune(s, id);
    if (f === 1) s.glow(32, 32, 10, PAL.gold[3], 0.22);
  }, 0.86);
}

function drawLogoPaddle(s) {
  const cx = 32;
  s.glow(cx, 28, 22, PAL.cyan, 0.3);
  s.glow(cx, 28, 12, PAL.gold, 0.14);
  s.groundShadow(cx, 54, 12, 3, 0.32);
  s.rect(28, 34, 8, 18, PAL.wood[0]);
  s.rect(29, 35, 6, 16, PAL.brown[1]);
  for (let i = 0; i < 5; i += 1) s.hline(36 + i * 3, 29, 34, PAL.brass[1], 0.85);
  s.rect(27, 50, 10, 4, PAL.brass[1]);
  s.gem(cx, 52, 2, PAL.gold);
  s.rect(18, 10, 28, 26, PAL.brass[0]);
  s.rect(19, 11, 26, 24, PAL.gold[1]);
  s.rect(20, 12, 24, 22, PAL.iron[0]);
  s.rect(21, 13, 22, 20, PAL.night[1]);
  for (const [dx, dy] of [[20, 12], [42, 12], [20, 32], [42, 32]]) s.dot(dx, dy, PAL.gold[3]);
  s.ring(21, 13, 2, PAL.brass[2], 0.7);
  s.ring(41, 13, 2, PAL.brass[2], 0.7);
  s.line(22, 14, 40, 32, PAL.cyan[2], 0.55);
  s.line(40, 14, 22, 32, PAL.cyan[2], 0.55);
  s.gem(cx, 23, 3, PAL.cyan);
  s.hline(18, 20, 44, PAL.gold[2], 0.45);
  s.tri(32, 4, 26, 10, 38, 10, PAL.gold[2]);
  s.dot(32, 5, PAL.gold[4]);
  s.tri(28, 8, 24, 11, 28, 11, PAL.brass[2]);
  s.tri(36, 8, 36, 11, 40, 11, PAL.brass[2]);
  s.orb(44, 8, 6, 5, PAL.moss);
  s.eye(42, 7, 1.5);
  s.eye(46, 7, 1.5);
  s.rect(43, 4, 2, 4, PAL.moss[2]);
  s.ellipse(40, 4, 4, 2, PAL.green[3]);
  s.dot(14, 18, PAL.gold[4], 0.85);
  s.dot(50, 26, PAL.cyan[4], 0.75);
  s.disc(12, 14, 1.5, PAL.gold[3], 0.65);
}

function drawCoinIcon(s) {
  const cx = 32;
  const cy = 34;
  s.groundShadow(cx, cy + 14, 12, 4, 0.28);
  s.disc(cx, cy, 17, PAL.brass[0]);
  s.disc(cx, cy, 16, PAL.brass[1]);
  s.ring(cx, cy, 16, PAL.brass[3], 0.55);
  s.disc(cx, cy, 15, PAL.gold[0]);
  s.disc(cx - 1, cy - 1, 13, PAL.gold[1]);
  s.disc(cx - 1, cy - 1, 11, PAL.gold[2]);
  s.disc(cx - 2, cy - 2, 8, PAL.gold[3]);
  s.ring(cx, cy, 10, PAL.brass[2], 0.8);
  s.ring(cx, cy, 7, PAL.gold[0], 0.35);
  s.gem(cx, cy, 5, PAL.cyan);
  s.ellipse(cx - 5, cy - 5, 4, 3, PAL.white[4], 0.85);
  s.dot(cx - 4, cy - 4, PAL.gold[4], 0.45);
  for (const [dx, dy] of [[0, -12], [10, 0], [0, 10], [-10, 0]]) s.dot(cx + dx, cy + dy, PAL.gold[4], 0.55);
}
function drawUiIcon(s, id, ramp) {
  if (id === 'ui.coin') {
    drawCoinIcon(s);
    return;
  }
  if (id === 'ui.logo') {
    drawLogoPaddle(s);
    return;
  }
  s.disc(32, 32, 28, PAL.wood[0]); s.disc(32, 32, 25, PAL.brown[1]); s.disc(32, 32, 22, PAL.shadow, 0.45); s.ring(32, 32, 24, PAL.brass[1], 0.85);
  if (id === 'ui.menu.standard') {
    s.rect(18, 20, 28, 26, PAL.steel[1]); s.rect(22, 24, 20, 18, PAL.night[2]); s.disc(32, 33, 3, PAL.gold[3]); s.rect(30, 18, 4, 6, PAL.brass[2]);
  } else if (id === 'ui.menu.daily') {
    s.rect(18, 22, 28, 24, PAL.bone[2]); s.rect(18, 22, 28, 8, PAL.red[2]); s.disc(26, 36, 4, PAL.gold[2]); s.disc(38, 36, 4, PAL.cyan[2]); s.tri(32, 28, 28, 36, 36, 36, PAL.gold[3]);
  } else if (id === 'ui.menu.shop') {
    s.rect(20, 36, 24, 8, PAL.iron[1]); s.rect(24, 32, 16, 6, PAL.iron[2]); s.tri(32, 14, 22, 32, 42, 32, ramp[2]); s.rect(28, 30, 8, 4, PAL.brass[2]);
  } else if (id === 'ui.menu.board') {
    s.rect(20, 18, 24, 30, PAL.bone[2]); for (const y of [26, 34, 42]) s.hline(y, 24, 40, PAL.ink, 0.55); s.rect(36, 22, 8, 4, PAL.gold[2]); s.rect(36, 30, 8, 4, PAL.gold[1]); s.rect(36, 38, 8, 4, PAL.gold[1]);
  } else if (id === 'ui.menu.trophy') {
    s.rect(24, 28, 16, 14, PAL.gold[1]); s.tri(24, 28, 32, 16, 40, 28, PAL.gold[2]); s.rect(28, 36, 8, 6, PAL.brass[1]); s.tri(18, 20, 22, 12, 26, 20, PAL.gold[2]); s.tri(38, 20, 42, 12, 46, 20, PAL.gold[2]);
  } else if (id === 'ui.category.paddle') {
    s.rect(29, 14, 6, 34, PAL.steel[2]); s.tri(29, 14, 32, 6, 35, 14, PAL.steel[3]); s.rect(24, 36, 16, 4, PAL.brass[1]); s.rect(27, 40, 10, 3, PAL.wood[1]);
  } else if (id === 'ui.category.ball') {
    s.orb(32, 32, 13, 13, ramp); s.disc(26, 26, 3, PAL.white[3], 0.85);
  } else if (id === 'ui.category.court') {
    s.rect(16, 24, 32, 18, PAL.green[1]); s.vline(32, 18, 44, PAL.bone[3]); s.hline(38, 16, 48, PAL.bone[3]); s.tri(32, 18, 26, 24, 38, 24, PAL.gold[2]);
  } else if (id === 'ui.category.familiar') {
    s.rect(14, 38, 36, 8, PAL.wood[1]); s.orb(32, 30, 10, 9, ramp); s.eye(28, 28, 2); s.eye(36, 28, 2); s.rect(30, 18, 4, 8, PAL.moss[2]); s.ellipse(26, 18, 5, 3, PAL.green[3]);
  } else if (id === 'ui.category.upgrade') {
    s.rect(28, 14, 8, 32, ramp[2]); s.rect(18, 28, 28, 8, ramp[2]); s.disc(32, 28, 9, PAL.fire[2]); s.disc(32, 28, 6, PAL.fire[3]); s.dot(30, 26, PAL.gold[4]);
  }
}
for (const [id, ramp] of [
  ['ui.logo', PAL.gold], ['ui.menu.standard', PAL.steel], ['ui.menu.daily', PAL.cyan], ['ui.menu.shop', PAL.fire],
  ['ui.menu.board', PAL.blue], ['ui.menu.trophy', PAL.gold], ['ui.coin', PAL.gold], ['ui.category.paddle', PAL.steel],
  ['ui.category.ball', PAL.pink], ['ui.category.court', PAL.green], ['ui.category.familiar', PAL.purple], ['ui.category.upgrade', PAL.fire],
]) addSpriteFromLora(id, (s) => { drawUiIcon(s, id, ramp); s.outline(PAL.ink); }, id === 'ui.logo' ? 0.9 : 0.84);

// ===========================================================================
// COURT PREVIEWS — mini-scene icons for armory list + detail panel.
// ===========================================================================
const COURT_BG = {
  midnight: '#1a1520', synthwave: '#0d1a12', terminal: '#1a1408', sunset: '#1e0a0a', deep: '#0a0f1a',
  frost: '#102536', fungal: '#17251a', celestial: '#10152f', crypt: '#201c20',
  garnet: '#1a0a12', wick: '#18120a', moor: '#101820', rust: '#1a140e', thorn: '#0f1a0c',
  ink: '#0a0c18', verdict: '#141018', ash: '#181614', storm: '#0c1428',
};

function courtBackdrop(s, id, f = 0, n = 1) {
  const bg = COURT_BG[id] ?? '#141018';
  s.rect(0, 0, CELL, CELL, bg);
  s.rect(0, 0, CELL, 28, PAL.shadow, 0.35);
  const accent = id === 'sunset' || id === 'ash' || id === 'garnet' ? PAL.ember : id === 'frost' || id === 'deep' || id === 'storm' ? PAL.cyan : id === 'synthwave' || id === 'fungal' || id === 'thorn' ? PAL.green : id === 'celestial' || id === 'verdict' ? PAL.gold : PAL.brass;
  for (let i = -3; i <= 3; i += 1) {
    s.line(32 + i * 5, 38, 32 + i * 10, 62, accent[1], 0.12 + Math.abs(i) * 0.02);
  }
  s.vline(32, 34, 62, accent[2], 0.35);
  s.hline(48, 8, 56, accent[3], 0.45);
  if (f > 0) {
    const pulse = 0.5 + 0.5 * Math.sin((f / n) * Math.PI * 2);
    s.glow(32, 44, 10 + pulse * 4, accent[3], 0.08 * pulse);
  }
}

function drawCourtPreview(s, id, f = 0, n = 1) {
  courtBackdrop(s, id, f, n);
  const pulse = f > 0 ? 0.5 + 0.5 * Math.sin((f / n) * Math.PI * 2) : 0.65;

  if (id === 'midnight') {
    s.rect(14, 10, 36, 24, PAL.brown[1]); s.rect(16, 12, 32, 20, PAL.brown[2]);
    s.tri(32, 4, 14, 12, 50, 12, PAL.brown[0]); s.tri(32, 8, 18, 12, 46, 12, PAL.brown[3]);
    s.rect(28, 16, 8, 14, PAL.shadow, 0.75);
    for (const [x, y] of [[10, 30], [54, 30]]) {
      s.rect(x - 2, y, 4, 10, PAL.wood[0]); s.disc(x, y - 2, 4, PAL.fire[2]); s.disc(x, y - 4, 2, PAL.gold[4], 0.85);
      s.glow(x, y - 2, 7, PAL.fire[3], 0.25);
    }
  } else if (id === 'synthwave') {
    for (const [x, y, ch] of [[18, 42, '◊'], [32, 36, '☽'], [46, 44, '✦'], [24, 50, '⌁'], [40, 52, '☉']]) {
      s.glow(x, y, 6, PAL.green[3], 0.35 * pulse);
      s.disc(x, y, 2, PAL.green[4], 0.85);
      s.line(x - 3, y + 3, x + 3, y - 3, PAL.green[3], 0.75);
      s.line(x - 3, y - 3, x + 3, y + 3, PAL.green[3], 0.75);
      if (ch === '☽') s.tri(x, y - 4, x - 3, y + 2, x + 1, y + 2, PAL.green[4]);
    }
    s.hline(14, 16, 48, PAL.green[2], 0.55); s.hline(18, 20, 44, PAL.green[3], 0.45);
  } else if (id === 'terminal') {
    for (const x of [10, 22, 34, 46, 54]) {
      const len = 8 + (x % 3) * 4;
      s.tri(x, 6, x - 4, 6 + len, x + 4, 6 + len, PAL.brown[2]);
      s.tri(x + 1, 8, x - 2, 6 + len - 2, x + 3, 6 + len - 2, PAL.bone[1], 0.55);
      s.dot(x, 6 + len, PAL.gold[3], 0.75);
    }
    s.glow(32, 18, 12, PAL.gold[2], 0.18);
    for (const [x, y] of [[20, 46], [44, 50]]) { s.disc(x, y, 2, PAL.gold[3]); s.dot(x, y - 1, PAL.gold[4]); }
  } else if (id === 'sunset') {
    for (let x = 8; x < 56; x += 8) {
      s.line(x, 40 + (x % 5), x + 3, 52, PAL.ember[0], 0.85);
      s.line(x + 1, 42, x + 4, 54, PAL.fire[2], 0.55 + pulse * 0.25);
    }
    s.rect(20, 46, 24, 6, PAL.fire[1]); s.rect(22, 48, 20, 3, PAL.fire[3], 0.75 + pulse * 0.2);
    s.glow(32, 50, 10 + pulse * 4, PAL.fire[3], 0.35);
    for (const [x, y] of [[14, 52], [50, 50]]) s.disc(x, y, 2, PAL.gold[3], 0.85);
  } else if (id === 'deep') {
    s.rect(6, 34, 52, 24, PAL.blue[0]); s.rect(8, 36, 48, 20, PAL.blue[1], 0.85);
    for (let r = 4; r <= 14; r += 3) s.ring(32, 48, r + (f % 3), PAL.cyan[2], 0.25 + (14 - r) * 0.04);
    s.disc(32, 48, 3, PAL.cyan[3], 0.55 + pulse * 0.2);
    s.hline(48 + Math.round(pulse * 4), 14, 54, PAL.cyan[4], 0.65);
    for (const [x, y] of [[16, 44], [48, 42]]) s.disc(x, y, 1.5, PAL.cyan[4], 0.75);
  } else if (id === 'frost') {
    for (const [x, len] of [[12, 16], [22, 22], [32, 26], [42, 20], [52, 14]]) {
      s.tri(x, 6, x - 3, 6 + len, x + 3, 6 + len, PAL.cyan[2]);
      s.vline(x, 8, 6 + len - 2, PAL.white[3], 0.55);
      s.dot(x - 1, 8, PAL.white[4], 0.85);
    }
    s.hline(10, 10, 54, PAL.cyan[1], 0.35);
    for (const [x, y] of [[18, 50], [46, 48]]) s.disc(x, y, 2, PAL.white[3], 0.75);
  } else if (id === 'fungal') {
    for (const [x, y, cap, stem] of [[16, 44, PAL.purple, PAL.bone], [32, 40, PAL.pink, PAL.bone], [48, 46, PAL.green, PAL.bone], [24, 52, PAL.purple, PAL.bone], [40, 54, PAL.pink, PAL.bone]]) {
      s.rect(x - 2, y, 4, 8, stem[1]); s.ellipse(x, y - 2, 7, 5, cap[2]); s.dot(x - 2, y - 3, PAL.white[3], 0.75);
      s.disc(x + 3, y - 6, 1, PAL.green[4], 0.65);
    }
    s.glow(32, 46, 14, PAL.purple[2], 0.12);
  } else if (id === 'celestial') {
    s.disc(46, 16, 8, PAL.gold[1], 0.35); s.disc(46, 16, 5, PAL.gold[3], 0.85); s.disc(49, 14, 4, PAL.gold[2], 0.45);
    for (const [x, y, big] of [[14, 14, true], [24, 24, false], [36, 12, false], [18, 34, false], [52, 30, false], [28, 46, false], [44, 44, true]]) {
      if (big) { s.rect(x - 4, y - 1, 8, 2, PAL.gold[3]); s.rect(x - 1, y - 4, 2, 8, PAL.gold[3]); s.ring(x, y, 6, PAL.gold[2], 0.25); }
      else { s.dot(x, y, PAL.gold[4]); s.dot(x + 1, y, PAL.white[3], 0.65); }
    }
  } else if (id === 'crypt') {
    s.disc(32, 34, 11, PAL.bone[1]); s.disc(32, 34, 9, PAL.bone[2]);
    s.rect(26, 30, 12, 10, PAL.bone[2]); s.rect(28, 32, 3, 3, PAL.shadow); s.rect(37, 32, 3, 3, PAL.shadow);
    s.rect(30, 40, 4, 3, PAL.shadow); for (let i = 0; i < 4; i += 1) s.dot(27 + i * 2, 41, PAL.ink);
    s.rect(18, 48, 28, 4, PAL.bone[0]); s.rect(44, 44, 4, 12, PAL.bone[1]); s.rect(16, 44, 4, 12, PAL.bone[1]);
    for (const [x, y] of [[12, 52], [52, 50]]) { s.disc(x, y, 3, PAL.bone[2]); s.dot(x - 1, y - 1, PAL.bone[3]); }
  } else if (id === 'garnet') {
    s.rect(10, 18, 44, 8, PAL.iron[1]); for (let i = 0; i < 5; i += 1) { s.line(12 + i * 9, 18, 10 + i * 9, 8, PAL.steel[2], 0.75); s.disc(10 + i * 9, 7, 2, PAL.iron[3]); }
    s.gem(24, 46, 6, PAL.red); s.gem(38, 44, 5, PAL.pink); s.gem(32, 52, 4, PAL.gold);
    s.line(14, 50, 22, 42, PAL.brass[2], 0.65); s.line(50, 48, 42, 40, PAL.brass[2], 0.65);
  } else if (id === 'wick') {
    for (const [x, h] of [[16, 18], [26, 22], [36, 16], [46, 20]]) {
      s.rect(x - 2, 52 - h, 4, h, PAL.bone[1]); s.disc(x, 52 - h - 2, 3, PAL.gold[2]); s.disc(x, 52 - h - 3, 1.5, PAL.gold[4], 0.85);
      s.glow(x, 52 - h - 2, 5, PAL.amber[3], 0.2 + pulse * 0.15);
      for (let d = 0; d < 4; d += 1) s.dot(x + (d % 2), 54 - d, PAL.amber[2], 0.65);
    }
    s.hline(12, 12, 52, PAL.brass[1], 0.45);
  } else if (id === 'moor') {
    s.rect(0, 18, CELL, 16, PAL.blue[0], 0.45);
    for (const x of [8, 18, 28, 38, 48, 56]) {
      s.line(x, 52, x + (x % 3 === 0 ? -2 : 2), 34, PAL.moss[1], 0.85);
      s.tri(x - 2, 34, x, 28, x + 2, 34, PAL.green[2], 0.65);
    }
    s.disc(20, 26, 5, PAL.steel[2], 0.25); s.disc(44, 24, 6, PAL.steel[2], 0.22);
    s.hline(22, 10, 42, PAL.cyan[1], 0.35);
  } else if (id === 'rust') {
    s.rect(12, 14, 40, 34, PAL.iron[0]); for (let row = 0; row < 5; row += 1) for (let col = 0; col < 4; col += 1) {
      const gx = 16 + col * 10, gy = 18 + row * 6;
      s.rect(gx, gy, 8, 4, PAL.iron[1]); s.hline(gy + 1, gx + 1, gx + 6, PAL.ember[2], 0.55);
      if ((row + col) % 2 === 0) s.dot(gx + 4, gy + 2, PAL.ember[3], 0.65);
    }
    s.line(14, 48, 50, 16, PAL.ember[1], 0.45); s.line(50, 48, 14, 16, PAL.ember[1], 0.45);
  } else if (id === 'thorn') {
    s.tri(32, 8, 12, 58, 52, 58, PAL.green[0], 0.85);
    s.tri(32, 14, 18, 56, 46, 56, PAL.green[1], 0.75);
    for (const [x, y, sdy] of [[16, 30, -4], [48, 32, 4], [24, 44, -3], [40, 46, 3], [32, 24, 0]]) {
      s.tri(x, y, x + sdy, y - 8, x + sdy * 2, y, PAL.moss[2]);
      s.dot(x + sdy, y - 8, PAL.green[4]);
    }
    s.glow(32, 40, 10, PAL.green[3], 0.15);
  } else if (id === 'ink') {
    s.ellipse(32, 50, 22, 8, PAL.night[0]); s.ellipse(32, 50, 18, 6, PAL.purple[0], 0.85);
    s.ring(32, 50, 10 + (f % 2), PAL.purple[2], 0.25);
    s.line(40, 12, 34, 34, PAL.bone[2], 0.85); s.tri(40, 12, 44, 16, 38, 16, PAL.bone[3]);
    s.disc(36, 30, 2, PAL.night[1]); s.dot(28, 48, PAL.purple[3], 0.65);
  } else if (id === 'verdict') {
    s.rect(30, 10, 4, 28, PAL.brass[1]); s.rect(16, 16, 32, 4, PAL.brass[2]);
    s.line(20, 16, 14, 28, PAL.brass[1], 0.85); s.line(44, 16, 50, 28, PAL.brass[1], 0.85);
    s.disc(14, 30, 7, PAL.gold[1]); s.disc(50, 30, 7, PAL.gold[1]); s.disc(14, 30, 5, PAL.gold[3]); s.disc(50, 30, 5, PAL.gold[3]);
    s.tri(32, 38, 28, 48, 36, 48, PAL.brass[0]); s.gem(32, 22, 3, PAL.gold);
  } else if (id === 'ash') {
    s.tri(32, 10, 20, 54, 44, 54, PAL.bone[0], 0.75); s.rect(30, 18, 4, 28, PAL.bone[1]); s.rect(22, 30, 20, 4, PAL.bone[1]);
    for (const [x, y] of [[14, 48], [24, 52], [40, 50], [50, 46]]) { s.disc(x, y, 2, PAL.ember[2], 0.65 + pulse * 0.2); s.dot(x, y - 1, PAL.gold[4], 0.75); }
    s.rect(0, 56, CELL, 8, PAL.iron[0], 0.35);
  } else if (id === 'storm') {
    s.tri(32, 8, 22, 30, 42, 30, PAL.gold[3], 0.85); s.tri(32, 30, 18, 54, 46, 54, PAL.cyan[2], 0.75);
    s.thickLine(32, 30, 26, 48, 2, PAL.white[3], 0.85); s.thickLine(32, 30, 38, 46, 2, PAL.cyan[4], 0.75);
    s.glow(32, 28, 12 + pulse * 6, PAL.cyan[3], 0.35);
    for (const [x, y] of [[12, 18], [52, 22]]) s.line(x, y, x + 4, y + 8, PAL.cyan[3], 0.55);
  } else {
    const hash = [...id].reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
    const ramps = [PAL.purple, PAL.cyan, PAL.green, PAL.gold, PAL.ember];
    const ramp = ramps[hash % ramps.length];
    s.rect(8, 12, 48, 40, ramp[0]);
    s.rect(12, 16, 40, 32, ramp[1], 0.85);
    s.hline(22, 14, 50, ramp[3], 0.45);
    s.glow(32, 34, 10 + (hash % 4), ramp[2], 0.18 + pulse * 0.1);
    if (id.startsWith('daily.')) s.rect(24, 8, 16, 4, PAL.gold[2], 0.75);
  }
  s.outline(PAL.ink);
}

const COURT_PREVIEW_IDS = [
  'midnight', 'synthwave', 'terminal', 'sunset', 'deep', 'frost', 'fungal', 'celestial', 'crypt',
  'garnet', 'wick', 'moor', 'rust', 'thorn', 'ink', 'verdict', 'ash', 'storm',
  'bazaar', 'canal', 'echo', 'gravel', 'hollow', 'pillar', 'sigil',
  'daily.clerk', 'daily.auditor', 'daily.holding', 'daily.chamber', 'daily.tribunal',
  'daily.arraignment', 'daily.magistrate', 'daily.salvage', 'daily.escrow', 'daily.bankruptcy',
];
for (const id of COURT_PREVIEW_IDS) {
  addSpriteFromLora(`court.${id}`, (s) => drawCourtPreview(s, id), 0.92);
}

// ---------------------------------------------------------------------------
// PNG ENCODE + WRITE
// ---------------------------------------------------------------------------
function crc32(data) { let crc = 0xffffffff; for (const byte of data) { crc ^= byte; for (let b = 0; b < 8; b += 1) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0); } return (crc ^ 0xffffffff) >>> 0; }
function chunk(type, data) { const tb = Buffer.from(type); const out = Buffer.alloc(data.length + 12); out.writeUInt32BE(data.length, 0); tb.copy(out, 4); data.copy(out, 8); out.writeUInt32BE(crc32(Buffer.concat([tb, data])), data.length + 8); return out; }
const raw = Buffer.alloc((width * 4 + 1) * height);
for (let y = 0; y < height; y += 1) { raw[y * (width * 4 + 1)] = 0; Buffer.from(pixels.buffer, y * width * 4, width * 4).copy(raw, y * (width * 4 + 1) + 1); }
const header = Buffer.alloc(13); header.writeUInt32BE(width, 0); header.writeUInt32BE(height, 4); header[8] = 8; header[9] = 6;
const png = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', header), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
const out = new URL('../public/assets/game/', import.meta.url);
mkdirSync(out, { recursive: true });
writeFileSync(new URL('game-atlas.png', out), png);
writeFileSync(new URL('game-atlas.json', out), JSON.stringify({ frames, meta: { app: 'paddleborn', version: '3', image: 'game-atlas.png', format: 'RGBA8888', size: { w: width, h: height }, scale: '1' } }, null, 2));
console.log(`Built ${frameIndex} frames in ${COLS}x${ROWS} atlas`);
