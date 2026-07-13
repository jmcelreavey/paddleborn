#!/usr/bin/env node
/**
 * Sync LoRA PNG outputs into tools/lora-sources for build-pixel-atlas.mjs.
 * Also downscales brand emblem cutout to ui_crest when no generated source exists.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync, copyFileSync, renameSync, unlinkSync } from 'node:fs';
import { PNG } from 'pngjs';
import { isBadPublicPlate, knockoutNearBlackBackground } from './lora-png-utils.mjs';

const ROOT = new URL('../', import.meta.url);
const LORA_DIR = new URL('./lora-sources/', import.meta.url);
const QUARANTINE_DIR = new URL('./lora-sources/_quarantine/', import.meta.url);
const EMBLEM = new URL('../../emberfall-lora/brand/paddleborn_emblem_cutout.png', import.meta.url);
const PB_OUT = new URL('../../emberfall-lora/paddleborn_out/', import.meta.url);

mkdirSync(LORA_DIR, { recursive: true });
mkdirSync(QUARANTINE_DIR, { recursive: true });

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
    const src = new URL(file, dir);
    // Never re-import black plates or weapon LoRA (weapons stay all-or-nothing in atlas).
    if (file.startsWith('paddle_') || isBadPublicPlate(src)) continue;
    // Authored idle plates live in tools/lora-sources (Cursor GenerateImage).
    // Do not let stale emberfall-lora outputs overwrite coherent idle pairs.
    if (
      file.startsWith('powerup_')
      || file.startsWith('creature_')
      || file.startsWith('ball_')
      || file.startsWith('familiar_')
      || file.startsWith('paddle_')
    ) continue;
    const key = rename(file);
    copyFileSync(src, new URL(`${key}.png`, LORA_DIR));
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
    if (file.startsWith('paddle_')) continue;
    const src = new URL(file, srcDir);
    if (isBadPublicPlate(src)) continue;
    const dest = new URL(file, LORA_DIR);
    if (!existsSync(dest)) {
      copyFileSync(src, dest);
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

/**
 * Force idle_1 = frame0. AI often ships dual-subject storyboards as `_1`; looping
 * those makes orbs/pets flicker as twins. Prefer a static duplicate over a bad pair.
 */
function forceBobFrameFromIdle(baseKey) {
  const base = new URL(`${baseKey}.png`, LORA_DIR);
  const bob = new URL(`${baseKey}_1.png`, LORA_DIR);
  if (!existsSync(base)) return 0;
  copyFileSync(base, bob);
  return 1;
}

for (const file of readdirSync(LORA_DIR)) {
  if (!file.endsWith('.png')) continue;
  const stem = file.replace(/\.png$/, '');
  // Never alias animation frame suffixes (_1 / _idle_1) into *_idle.
  if (stem.endsWith('_1') || stem.includes('_idle_1')) continue;
  if (stem.startsWith('paddle_daily_') && !stem.endsWith('_idle')) {
    synced += atlasAlias(stem, `${stem}_idle`);
  }
  if (stem.startsWith('familiar_daily_') && !stem.endsWith('_idle')) {
    synced += atlasAlias(stem, `${stem}_idle`);
  }
  if (stem.startsWith('familiar_') && !stem.startsWith('familiar_daily_') && !stem.endsWith('_idle')) {
    synced += atlasAlias(stem, `${stem}_idle`);
  }
  if (stem.startsWith('ball_') && !stem.includes('_idle')) {
    synced += ensureBobFrame(stem);
  }
  // If _1 missing, duplicate frame0 for coherent idle loops (never mix procedural).
  if (
    (stem.startsWith('creature_') || stem.startsWith('powerup_') || stem.startsWith('paddle_') || stem.startsWith('familiar_'))
    && stem.endsWith('_idle')
  ) {
    synced += ensureBobFrame(stem);
  }
  // Familiars: always overwrite idle_1 from frame0 — dual-panel `_1` storyboards
  // survived earlier "copy if missing" and still flickered on the perch.
  if (stem.startsWith('familiar_') && stem.endsWith('_idle') && !stem.includes('_idle_1')) {
    synced += forceBobFrameFromIdle(stem);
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

/** Move empty LoRA tiles out of the atlas source dir so they cannot mix into anims.
 *  Do NOT quarantine dark-metal paddles — iron/obsidian weapons trip the dark-pixel ratio
 *  even when the plate is valid. Atlas still rejects empty plates via isBadLoraPng.
 */
function quarantineBadSources() {
  let n = 0;
  for (const file of readdirSync(LORA_DIR)) {
    if (!file.endsWith('.png')) continue;
    // Authored AI idle plates stay put; dark steel is intentional.
    if (
      file.startsWith('paddle_')
      || file.startsWith('ball_')
      || file.startsWith('familiar_')
      || file.startsWith('powerup_')
      || file.startsWith('creature_')
    ) continue;
    const src = new URL(file, LORA_DIR);
    if (!isBadPublicPlate(src)) continue;
    const dest = new URL(file, QUARANTINE_DIR);
    try {
      if (existsSync(dest)) unlinkSync(dest);
      renameSync(src, dest);
      n += 1;
    } catch {
      // leave in place; atlas builder still rejects via isBadLoraPng
    }
  }
  return n;
}

function syncPublicPlates(prefix, outDir) {
  let n = 0;
  let removed = 0;
  for (const file of readdirSync(outDir)) {
    if (!file.startsWith(prefix) || !file.endsWith('.png')) continue;
    if (file.includes('_alt') || isBadPublicPlate(new URL(file, outDir))) {
      unlinkSync(new URL(file, outDir));
      removed += 1;
    }
  }
  for (const file of readdirSync(LORA_DIR)) {
    if (!file.startsWith(prefix) || !file.endsWith('.png')) continue;
    if (file.includes('_idle') || file.includes('_alt')) continue;
    const src = new URL(file, LORA_DIR);
    if (isBadPublicPlate(src)) continue;
    // Knock out opaque AI blacks so public familiar/court plates aren't black boxes.
    const png = PNG.sync.read(readFileSync(src));
    knockoutNearBlackBackground(png);
    writePng(new URL(file, outDir), png);
    n += 1;
  }
  if (removed) console.log(`  removed ${removed} bad/alt ${prefix}* plates from ${outDir.pathname}`);
  return n;
}

const quarantined = quarantineBadSources();
if (quarantined) console.log(`quarantined ${quarantined} black/weapon LoRA tiles → tools/lora-sources/_quarantine`);

synced += syncPublicPlates('court_', COURTS_OUT);
synced += syncPublicPlates('familiar_', FAMILIARS_OUT);

const CLIENT_EMBLEM = new URL('src/client/emblem.png', ROOT);

function prepareEmblemSlot(frameName, outName) {
  const out = new URL(`${outName}.png`, LORA_DIR);
  // Keep a hand-authored / generated plate already in lora-sources.
  if (existsSync(out)) return false;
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

// Prefer the in-repo generated emblem; only fall back to the external cutout.
if (existsSync(CLIENT_EMBLEM)) {
  console.log('keeping existing src/client/emblem.png');
} else if (existsSync(EMBLEM)) {
  copyFileSync(EMBLEM, CLIENT_EMBLEM);
  console.log('synced src/client/emblem.png');
}

console.log(`prepare-lora-sources: ${synced} atlas sources synced`);
if (existsSync(new URL('ui_crest.png', LORA_DIR))) console.log('  ui_crest ready');
if (existsSync(new URL('ui_logo.png', LORA_DIR))) console.log('  ui_logo ready');
