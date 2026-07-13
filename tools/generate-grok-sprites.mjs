#!/usr/bin/env node
/**
 * Pilot: call xAI / Grok Imagine for stills + 2-frame idle plates into tools/lora-sources/.
 *
 * Requires XAI_API_KEY or GROK_API_KEY.
 * Naming matches build-pixel-atlas.mjs loraKey(frameName) — dots → underscores.
 *
 * Usage:
 *   node tools/generate-grok-sprites.mjs              # generate pilot set
 *   node tools/generate-grok-sprites.mjs --dry-run     # print prompts only
 *   node tools/generate-grok-sprites.mjs --list        # list catalog keys
 */
import { existsSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = dirname(fileURLToPath(import.meta.url));
const LORA_DIR = join(ROOT, 'lora-sources');
const API_URL = 'https://api.x.ai/v1/images/generations';
const MODEL = process.env.GROK_IMAGE_MODEL ?? 'grok-imagine-image-quality';

const STYLE = [
  'emberfall_style',
  '64x64 game sprite sheet cell',
  'pixel art RPG icon',
  'centered subject',
  'solid pure black background',
  'crisp silhouette readable at 32px',
  'no text',
  'no watermark',
  'no beige stamp or seal on the blade',
].join(', ');

/**
 * Pilot batch requested for atlas wiring.
 * `base` is the atlas frame base (before idle / _1 suffixes).
 * `kind` drives whether we emit idle + idle_1 or base + base_1.
 */
export const GROK_SPRITE_CATALOG = [
  {
    id: 'iron',
    label: 'Iron',
    files: ['paddle_classic_idle', 'paddle_classic_idle_1'],
    prompts: [
      `${STYLE}, vertical iron longsword, steel grey blade, brass crossguard, brown leather grip, gold pommel, idle pose`,
      `${STYLE}, same iron longsword, slight gleam shift on blade, subtle idle bob, brass crossguard, brown grip`,
    ],
  },
  {
    id: 'mithril',
    label: 'Mithril',
    files: ['paddle_neon_idle', 'paddle_neon_idle_1'],
    prompts: [
      `${STYLE}, slender mithril rapier, icy blue-silver blade, ring guard, cyan edge glow, idle pose`,
      `${STYLE}, same mithril rapier, soft cyan pulse along blade, idle shimmer, ring guard`,
    ],
  },
  {
    id: 'battle-axe',
    label: 'Battle Axe',
    files: ['paddle_inferno_idle', 'paddle_inferno_idle_1'],
    prompts: [
      `${STYLE}, double-bit battle axe, wide crescent axe heads left and right, thin wooden haft, brass socket, NOT a sword, idle pose`,
      `${STYLE}, same double-bit battle axe, ember edge gleam on both bits, thin haft, idle bob, clearly an axe not a sword`,
    ],
  },
  {
    id: 'war-hammer',
    label: 'War Hammer',
    files: ['paddle_matrix_idle', 'paddle_matrix_idle_1'],
    prompts: [
      `${STYLE}, rune-bound war hammer, heavy rectangular iron head, wooden haft, green rune inlays, idle pose`,
      `${STYLE}, same war hammer, green rune glow pulse on head, idle bob, heavy hammer silhouette`,
    ],
  },
  {
    id: 'mossbit',
    label: 'Mossbit',
    files: ['familiar_mossbit_idle', 'familiar_mossbit_idle_1'],
    prompts: [
      `${STYLE}, cute moss sprite familiar, round green body, two leaf sprout on head, big eyes, tiny paws, idle pose`,
      `${STYLE}, same moss sprite familiar, blink or soft hop, leaf bob, green bog creature, idle frame 2`,
    ],
  },
  {
    id: 'stubborn-heart',
    label: 'Stubborn Heart',
    files: ['rune_vitality', 'rune_vitality_1'],
    prompts: [
      `${STYLE}, diamond red shield rune badge, heart in center with white cross, vitality talisman, idle`,
      `${STYLE}, same stubborn heart vitality rune, soft red pulse glow, heart shield badge, idle frame 2`,
    ],
  },
];

function apiKey() {
  return process.env.XAI_API_KEY || process.env.GROK_API_KEY || '';
}

async function generateOne(prompt) {
  const key = apiKey();
  const res = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${key}`,
    },
    body: JSON.stringify({
      model: MODEL,
      prompt,
      n: 1,
      response_format: 'b64_json',
    }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = body?.error?.message || body?.error || res.statusText;
    throw new Error(`xAI image API ${res.status}: ${msg}`);
  }
  const b64 = body?.data?.[0]?.b64_json;
  const url = body?.data?.[0]?.url;
  if (b64) return Buffer.from(b64, 'base64');
  if (url) {
    const img = await fetch(url);
    if (!img.ok) throw new Error(`Failed to download image URL (${img.status})`);
    return Buffer.from(await img.arrayBuffer());
  }
  throw new Error('xAI response missing image data');
}

function writePlate(fileStem, buf) {
  mkdirSync(LORA_DIR, { recursive: true });
  const out = join(LORA_DIR, `${fileStem}.png`);
  writeFileSync(out, buf);
  return out;
}

async function run() {
  const args = new Set(process.argv.slice(2));
  if (args.has('--list')) {
    for (const item of GROK_SPRITE_CATALOG) {
      console.log(`${item.id}\t${item.label}\t${item.files.join(',')}`);
    }
    return;
  }

  console.log(`Grok sprite pilot — ${GROK_SPRITE_CATALOG.length} subjects × 2 frames`);
  console.log(`Model: ${MODEL}`);
  console.log(`Output: ${LORA_DIR}`);

  if (args.has('--dry-run')) {
    for (const item of GROK_SPRITE_CATALOG) {
      console.log(`\n## ${item.label}`);
      item.files.forEach((file, i) => {
        console.log(`- ${file}.png`);
        console.log(`  ${item.prompts[i]}`);
      });
    }
    return;
  }

  if (!apiKey()) {
    console.error(`
BLOCKER: No XAI_API_KEY or GROK_API_KEY in the environment.

  export XAI_API_KEY=...   # or GROK_API_KEY
  node tools/generate-grok-sprites.mjs

Prompt catalog is ready (see --dry-run / --list). Refusing to invent placeholder PNGs.
`);
    process.exit(2);
  }

  const manifest = [];
  for (const item of GROK_SPRITE_CATALOG) {
    console.log(`\nGenerating ${item.label}…`);
    for (let i = 0; i < item.files.length; i += 1) {
      const file = item.files[i];
      const prompt = item.prompts[i];
      process.stdout.write(`  ${file}.png … `);
      const buf = await generateOne(prompt);
      const path = writePlate(file, buf);
      console.log(`ok (${buf.length} bytes)`);
      manifest.push({ id: item.id, file, path, bytes: buf.length });
    }
  }

  const manifestPath = join(LORA_DIR, 'grok-pilot-manifest.json');
  writeFileSync(manifestPath, `${JSON.stringify({ model: MODEL, generatedAt: new Date().toISOString(), items: manifest }, null, 2)}\n`);
  console.log(`\nWrote ${manifest.length} plates. Manifest: ${manifestPath}`);
  console.log('Next: npm run assets:build  # or node tools/build-pixel-atlas.mjs');
}

run().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
