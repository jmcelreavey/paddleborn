import { readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..');
const MAX_ICON_BYTES = 500 * 1024;

const config = JSON.parse(readFileSync(resolve(ROOT, 'devvit.json'), 'utf8'));
const iconPath = resolve(ROOT, config.marketingAssets?.icon ?? 'assets/icon.png');
const iconSize = statSync(iconPath).size;

if (iconSize > MAX_ICON_BYTES) {
  console.error(
    `Devvit icon too large: ${(iconSize / 1024).toFixed(1)} KB (max 500 KB)\n` +
      `  ${config.marketingAssets.icon} — recompress with PNG optimize or reduce dimensions.`,
  );
  process.exit(1);
}

console.log(`Devvit icon OK: ${(iconSize / 1024).toFixed(1)} KB (${iconPath.replace(`${ROOT}/`, '')})`);
