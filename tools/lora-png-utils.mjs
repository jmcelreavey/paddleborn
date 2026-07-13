/**
 * Shared LoRA plate helpers: near-black background knockout + quality gate.
 * AI plates often ship as opaque #000 squares; atlas blit only skips a=0.
 */
import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';

/**
 * Full-edge flood-fill of near-black → transparent, then fringe erode.
 * Corner-only flood left enclosed black plates under shields/weapons;
 * seeding every edge pixel + a higher threshold clears solid AI backdrops.
 * Fringe pass eats soft dark halos without eating interior metal (only
 * near-black pixels that already touch transparency).
 */
export function knockoutNearBlackBackground(png, threshold = 36) {
  const { width: w, height: h, data } = png;
  const isBg = (pi, thr = threshold) => {
    if (data[pi + 3] < 8) return true;
    return data[pi] <= thr && data[pi + 1] <= thr && data[pi + 2] <= thr;
  };

  const visited = new Uint8Array(w * h);
  const stack = [];
  const pushSeed = (x, y) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    const idx = y * w + x;
    if (visited[idx]) return;
    const pi = idx << 2;
    if (!isBg(pi)) return;
    stack.push(x, y);
  };

  // Seed every edge pixel — not just corners / stepped samples.
  for (let x = 0; x < w; x += 1) {
    pushSeed(x, 0);
    pushSeed(x, h - 1);
  }
  for (let y = 0; y < h; y += 1) {
    pushSeed(0, y);
    pushSeed(w - 1, y);
  }

  while (stack.length) {
    const y = stack.pop();
    const x = stack.pop();
    if (x < 0 || y < 0 || x >= w || y >= h) continue;
    const idx = y * w + x;
    if (visited[idx]) continue;
    const pi = idx << 2;
    if (!isBg(pi)) continue;
    visited[idx] = 1;
    data[pi + 3] = 0;
    stack.push(x + 1, y, x - 1, y, x, y + 1, x, y - 1);
  }

  // Erode soft near-black fringes adjacent to already-transparent pixels.
  const fringeThr = Math.max(threshold + 12, 48);
  for (let pass = 0; pass < 3; pass += 1) {
    const kill = [];
    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        const idx = y * w + x;
        const pi = idx << 2;
        if (data[pi + 3] < 8) continue;
        if (!isBg(pi, fringeThr)) continue;
        let touchClear = false;
        for (let dy = -1; dy <= 1 && !touchClear; dy += 1) {
          for (let dx = -1; dx <= 1; dx += 1) {
            if (dx === 0 && dy === 0) continue;
            const nx = x + dx;
            const ny = y + dy;
            if (nx < 0 || ny < 0 || nx >= w || ny >= h) {
              touchClear = true;
              break;
            }
            if (data[((ny * w + nx) << 2) + 3] < 8) {
              touchClear = true;
              break;
            }
          }
        }
        if (touchClear) kill.push(pi);
      }
    }
    for (const pi of kill) data[pi + 3] = 0;
  }

  return png;
}

/**
 * Reject empty plates and solid near-black placeholders.
 * After knockout, dark metal subjects keep a low opaque/canvas ratio so they pass.
 */
export function isBadLoraPng(png) {
  let opaque = 0;
  let dark = 0;
  const total = png.width * png.height;
  for (let i = 0; i < png.data.length; i += 4) {
    const a = png.data[i + 3];
    if (a < 16) continue;
    opaque += 1;
    if (png.data[i] < 24 && png.data[i + 1] < 24 && png.data[i + 2] < 24) dark += 1;
  }
  if (opaque < 48) return true;
  // Full-canvas black plate only — not a dark subject on transparent bg.
  if (opaque / total > 0.85 && dark / opaque > 0.92) return true;
  return false;
}

export function isBadPublicPlate(filePath) {
  try {
    const png = PNG.sync.read(readFileSync(filePath));
    knockoutNearBlackBackground(png);
    return isBadLoraPng(png);
  } catch {
    return true;
  }
}
