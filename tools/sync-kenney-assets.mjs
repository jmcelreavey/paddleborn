#!/usr/bin/env node
/**
 * Fetches Kenney CC0 particle sprites (Calinou mirror) into assets/kenney-src/.
 * License: CC0 — see public/assets/kenney/LICENSE.txt
 */
import { cpSync, existsSync, mkdirSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const cache = join(root, '.cache/kenney-particle-pack');
const repo = 'https://github.com/Calinou/kenney-particle-pack.git';
const srcDir = join(root, 'assets/kenney-src/particles');
const licenseSrc = join(cache, 'LICENSE.txt');
const licenseDst = join(root, 'public/assets/kenney/LICENSE.txt');

const SEQUENCES = ['spark', 'star', 'flame', 'smoke', 'magic', 'muzzle', 'slash', 'scorch'];

if (!existsSync(cache)) {
  console.log('Cloning Kenney particle pack (CC0)...');
  mkdirSync(join(root, '.cache'), { recursive: true });
  execSync(`git clone --depth 1 ${repo} ${cache}`, { stdio: 'inherit' });
}

mkdirSync(srcDir, { recursive: true });
mkdirSync(dirname(licenseDst), { recursive: true });
cpSync(licenseSrc, licenseDst);

const particleDir = join(cache, 'addons/kenney_particle_pack');
let copied = 0;
for (const seq of SEQUENCES) {
  for (let i = 1; i <= 20; i += 1) {
    const name = `${seq}_${String(i).padStart(2, '0')}.png`;
    const from = join(particleDir, name);
    if (!existsSync(from)) break;
    cpSync(from, join(srcDir, name));
    copied += 1;
  }
}
console.log(`Synced ${copied} Kenney particle frames to assets/kenney-src/particles/`);
