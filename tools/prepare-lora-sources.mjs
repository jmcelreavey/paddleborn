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
synced += syncDir('balls');
synced += syncDir('orbs');
synced += syncDir('courts');
synced += syncDir('daily_exclusive', (name) => name.replace(/\.png$/, ''));
synced += syncDir('familiars', (name) => name.replace(/\.png$/, ''));

const COURTS_OUT = new URL('../public/assets/courts/', import.meta.url);
const FAMILIARS_OUT = new URL('../public/assets/familiars/', import.meta.url);
mkdirSync(COURTS_OUT, { recursive: true });
mkdirSync(FAMILIARS_OUT, { recursive: true });

/** Hoist nested LoRA outputs (exclusives/, achievements/) to lora-sources root for atlas lookup. */
function hoistSubdir(subdir) {
  const srcDir = new URL(`${subdir}/`, LORA_DIR);
  if (!existsSync(srcDir)) return 0;
  let n = 0;
  for (const file of readdirSync(srcDir)) {
    if (!file.endsWith('.png')) continue;
    const dest = new URL(file, LORA_DIR);
    if (!existsSync(dest)) {
      copyFileSync(new URL(file, srcDir), dest);
      n += 1;
    }
  }
  return n;
}

synced += hoistSubdir('exclusives');
synced += hoistSubdir('achievements');

/** Map LoRA output filenames → game-atlas frame keys (dots → underscores). */
function atlasAlias(srcKey, destKey) {
  const src = new URL(`${srcKey}.png`, LORA_DIR);
  const dest = new URL(`${destKey}.png`, LORA_DIR);
  if (!existsSync(src) || existsSync(dest)) return 0;
  copyFileSync(src, dest);
  return 1;
}

function ensureBobFrame(baseKey) {
  const base = new URL(`${baseKey}.png`, LORA_DIR);
  const bob = new URL(`${baseKey}_1.png`, LORA_DIR);
  if (!existsSync(base) || existsSync(bob)) return 0;
  copyFileSync(base, bob);
  return 1;
}

for (const file of readdirSync(LORA_DIR)) {
  if (!file.endsWith('.png')) continue;
  const stem = file.replace(/\.png$/, '');
  if (stem.startsWith('paddle_daily_') && !stem.endsWith('_idle')) {
    synced += atlasAlias(stem, `${stem}_idle`);
  }
  if (stem.startsWith('familiar_daily_') && !stem.endsWith('_idle')) {
    synced += atlasAlias(stem, `${stem}_idle`);
  }
  if (stem.startsWith('familiar_') && !stem.startsWith('familiar_daily_') && !stem.endsWith('_idle')) {
    synced += atlasAlias(stem, `${stem}_idle`);
  }
  if (stem.startsWith('ball_') && !stem.endsWith('_1') && !stem.includes('_idle')) {
    synced += ensureBobFrame(stem);
  }
}

/** Daily-exclusive familiar LoRA uses `familiar_daily_*` filenames; gameplay keys are `familiar.*`. */
for (const [src, dest] of [
  ['familiar_daily_garnetbat', 'familiar_garnetbat'],
  ['familiar_daily_chambergeist', 'familiar_chambergeist'],
]) {
  synced += atlasAlias(src, dest);
  synced += atlasAlias(`${src}_idle`, `${dest}_idle`);
}

function syncPublicPlates(prefix, outDir) {
  let n = 0;
  for (const file of readdirSync(LORA_DIR)) {
    if (!file.startsWith(prefix) || !file.endsWith('.png')) continue;
    if (file.includes('_idle')) continue;
    copyFileSync(new URL(file, LORA_DIR), new URL(file, outDir));
    n += 1;
  }
  return n;
}

synced += syncPublicPlates('court_', COURTS_OUT);
synced += syncPublicPlates('familiar_', FAMILIARS_OUT);

const CLIENT_EMBLEM = new URL('src/client/emblem.png', ROOT);

function prepareEmblemSlot(frameName, outName) {
  const out = new URL(`${outName}.png`, LORA_DIR);
  const gen = new URL(`atlas_ui/${outName}.png`, PB_OUT);
  if (existsSync(gen)) {
    copyFileSync(gen, out);
    return true;
  }
  if (existsSync(EMBLEM)) {
    const raw = PNG.sync.read(readFileSync(EMBLEM));
    writePng(out, downscaleNearest(raw));
    return true;
  }
  return false;
}

if (prepareEmblemSlot('ui.crest', 'ui_crest')) {
  console.log('prepared ui_crest from brand emblem cutout');
  synced += 1;
}
if (prepareEmblemSlot('ui.logo', 'ui_logo')) {
  console.log('prepared ui_logo from brand emblem cutout');
  synced += 1;
}

if (existsSync(EMBLEM)) {
  copyFileSync(EMBLEM, CLIENT_EMBLEM);
  console.log('synced src/client/emblem.png');
}

console.log(`prepare-lora-sources: ${synced} atlas sources synced`);
if (existsSync(new URL('ui_crest.png', LORA_DIR))) console.log('  ui_crest ready');
if (existsSync(new URL('ui_logo.png', LORA_DIR))) console.log('  ui_logo ready');
