/**
 * Shared LoRA plate helpers: near-black background knockout + quality gate.
 * AI plates often ship as opaque #000 squares; atlas blit only skips a=0.
 */
import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';

/** Corner-connected near-black → transparent. Safe for dark metal after knockout
 *  because isBadLoraPng only rejects full-canvas black plates. */
export function knockoutNearBlackBackground(png, threshold = 18) {
  const { width: w, height: h, data } = png;
  const isBg = (pi) => {
    if (data[pi + 3] < 8) return true;
    return data[pi] <= threshold && data[pi + 1] <= threshold && data[pi + 2] <= threshold;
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

  pushSeed(0, 0);
  pushSeed(w - 1, 0);
  pushSeed(0, h - 1);
  pushSeed(w - 1, h - 1);
  const stepX = Math.max(1, Math.floor(w / 32));
  const stepY = Math.max(1, Math.floor(h / 32));
  for (let x = 0; x < w; x += stepX) {
    pushSeed(x, 0);
    pushSeed(x, h - 1);
  }
  for (let y = 0; y < h; y += stepY) {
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
