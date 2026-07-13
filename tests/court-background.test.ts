import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { test } from 'node:test';
import { COURT_SKINS } from '../src/shared/items.ts';
import { courtPngPath, courtTextureKey } from '../src/client/render/courtBackground.ts';

test('court PNG paths cover every shop court skin', () => {
  const files = new Set(readdirSync(new URL('../public/assets/courts/', import.meta.url)));
  for (const court of Object.values(COURT_SKINS)) {
    const path = courtPngPath(court.assetKey);
    const file = path.replace('assets/courts/', '');
    assert.ok(files.has(file), `missing court plate ${file} for ${court.id}`);
    assert.equal(courtTextureKey(court.assetKey), `court-bg.${court.id}`);
  }
});
