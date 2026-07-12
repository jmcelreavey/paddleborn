#!/usr/bin/env node
/**
 * Sync LoRA PNG outputs into tools/lora-sources for build-pixel-atlas.mjs.
 * Also downscales brand emblem cutout to ui_crest when no generated source exists.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync, copyFileSync } from 'node:fs';
import { PNG } from 'pngjs';

const ROOT = new URL('../', import.meta.url);
const LORA_DIR = new URL('./lora-sources/', import.meta.url);
const EMBLEM = new URL('../../emberfall-lora/brand/paddleborn_emblem_cutout.png', import.meta.url);
const PB_OUT = new URL('../../emberfall-lora/paddleborn_out/', import.meta.url);

mkdirSync(LORA_DIR, { recursive: true });

/** Nearest-neighbor downscale RGBA PNG buffer to CELL×CELL. */
function downscaleNearest(src, cell = 64) {
  const out = new PNG({ width: cell, height: cell });
  for (let y = 0; y < cell; y += 1) {
    for (let x = 0; x < cell; x += 1) {
      const sx = Math.min(src.width - 1, Math.floor((x / cell) * src.width));
      const sy = Math.min(src.height - 1, Math.floor((y / cell) * src.height));
      const si = (sy * src.width + sx) << 2;
      const di = (y * cell + x) << 2;
      out.data[di] = src.data[si];
      out.data[di + 1] = src.data[si + 1];
      out.data[di + 2] = src.data[si + 2];
      out.data[di + 3] = src.data[si + 3];
    }
  }
  return out;
}

function writePng(url, png) {
  writeFileSync(url, PNG.sync.write(png));
}

function syncDir(subdir, rename = (name) => name.replace(/\.png$/, '')) {
  const dir = new URL(`${subdir}/`, PB_OUT);
  if (!existsSync(dir)) return 0;
  let n = 0;
  for (const file of readdirSync(dir)) {
    if (!file.endsWith('.png')) continue;
    const key = rename(file);
    copyFileSync(new URL(file, dir), new URL(`${key}.png`, LORA_DIR));
    n += 1;
  }
  return n;
}

let synced = 0;
synced += syncDir('achievements');
synced += syncDir('atlas_ui');
synced += syncDir('daily_arena');

const crestOut = new URL('ui_crest.png', LORA_DIR);
const crestGen = new URL('atlas_ui/ui_crest.png', PB_OUT);
if (existsSync(crestGen)) {
  copyFileSync(crestGen, crestOut);
  synced += 1;
} else if (existsSync(EMBLEM)) {
  const raw = PNG.sync.read(readFileSync(EMBLEM));
  writePng(crestOut, downscaleNearest(raw));
  console.log('prepared ui_crest from brand emblem cutout');
  synced += 1;
}

  console.log(`prepare-lora-sources: ${synced} atlas sources synced`);
  if (existsSync(crestOut)) console.log('  ui_crest ready');
