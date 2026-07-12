#!/usr/bin/env node
/**
 * Packs Kenney CC0 particle sequences into a Phaser atlas (128px cells, downscaled from 512).
 */
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PNG } from 'pngjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const srcDir = join(root, 'assets/kenney-src/particles');
const outDir = join(root, 'public/assets/kenney');
const CELL = 128;
const COLS = 8;
const SRC = 512;

function downscale(png) {
  const out = new PNG({ width: CELL, height: CELL });
  for (let y = 0; y < CELL; y += 1) {
    for (let x = 0; x < CELL; x += 1) {
      const sx = Math.min(SRC - 1, Math.floor((x / CELL) * SRC));
      const sy = Math.min(SRC - 1, Math.floor((y / CELL) * SRC));
      const si = (sy * SRC + sx) * 4;
      const di = (y * CELL + x) * 4;
      out.data[di] = png.data[si];
      out.data[di + 1] = png.data[si + 1];
      out.data[di + 2] = png.data[si + 2];
      out.data[di + 3] = png.data[si + 3];
    }
  }
  return out;
}

const files = readdirSync(srcDir).filter((f) => f.endsWith('.png')).sort();
if (!files.length) {
  console.error('No Kenney source PNGs — run: node tools/sync-kenney-assets.mjs');
  process.exit(1);
}

const rows = Math.ceil(files.length / COLS);
const width = COLS * CELL;
const height = rows * CELL;
const atlas = new PNG({ width, height });
const frames = {};

files.forEach((file, index) => {
  const png = PNG.sync.read(readFileSync(join(srcDir, file)));
  const cell = downscale(png);
  const ox = (index % COLS) * CELL;
  const oy = Math.floor(index / COLS) * CELL;
  const key = file.replace(/\.png$/, '');
  for (let y = 0; y < CELL; y += 1) {
    for (let x = 0; x < CELL; x += 1) {
      const si = (y * CELL + x) * 4;
      const di = ((oy + y) * width + ox + x) * 4;
      atlas.data[di] = cell.data[si];
      atlas.data[di + 1] = cell.data[si + 1];
      atlas.data[di + 2] = cell.data[si + 2];
      atlas.data[di + 3] = cell.data[si + 3];
    }
  }
  frames[key] = {
    frame: { x: ox, y: oy, w: CELL, h: CELL },
    rotated: false,
    trimmed: false,
    spriteSourceSize: { x: 0, y: 0, w: CELL, h: CELL },
    sourceSize: { w: CELL, h: CELL },
  };
});

mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, 'kenney-fx.png'), PNG.sync.write(atlas));
writeFileSync(
  join(outDir, 'kenney-fx.json'),
  JSON.stringify({
    frames,
    meta: {
      app: 'paddleborn',
      version: '1.0',
      image: 'kenney-fx.png',
      format: 'RGBA8888',
      size: { w: width, h: height },
      scale: '1',
    },
  }, null, 2),
);

const sequences = {};
for (const file of files) {
  const base = file.replace(/_\d+\.png$/, '');
  sequences[base] = (sequences[base] ?? 0) + 1;
}
writeFileSync(join(outDir, 'sequences.json'), JSON.stringify(sequences, null, 2));

console.log(`Built Kenney FX atlas: ${files.length} frames (${width}x${height})`);
