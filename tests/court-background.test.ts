import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { test } from 'node:test';
import { DAILY_EXCLUSIVES } from '../src/shared/dailyExclusives.ts';
import { COURT_SKINS } from '../src/shared/items.ts';
import { courtPngPath, courtTextureKey } from '../src/client/render/courtBackground.ts';

function assertCourtPlate(files: Set<string>, assetKey: string, id: string) {
  const path = courtPngPath(assetKey);
  const file = path.replace('assets/courts/', '');
  assert.ok(files.has(file), `missing court plate ${file} for ${id}`);
  assert.equal(courtTextureKey(assetKey), `court-bg.${assetKey.replace(/^court\./, '')}`);
}

test('court PNG paths cover every shop court skin', () => {
  const files = new Set(readdirSync(new URL('../public/assets/courts/', import.meta.url)));
  for (const court of Object.values(COURT_SKINS)) {
    assertCourtPlate(files, court.assetKey, court.id);
  }
});

test('court PNG paths cover daily exclusive courts', () => {
  const files = new Set(readdirSync(new URL('../public/assets/courts/', import.meta.url)));
  for (const def of Object.values(DAILY_EXCLUSIVES)) {
    if (def.kind !== 'court' || !def.court) continue;
    assertCourtPlate(files, def.court.assetKey, def.court.id);
  }
});
