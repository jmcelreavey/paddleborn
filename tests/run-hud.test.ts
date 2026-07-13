import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { runHudMetrics } from '../src/client/render/runHudMetrics.ts';

describe('runHudMetrics', () => {
  it('sizes desktop icons and type large enough to fill the HUD bar', () => {
    const m = runHudMetrics(false);
    assert.ok(m.icon >= 26, `desktop icon ${m.icon} should be glanceable`);
    assert.ok(m.heatBarH >= 10, `desktop heat bar ${m.heatBarH} should use bar height`);
    assert.match(m.coinFont, /^(1[6-9]|2\d)px$/);
    assert.match(m.roundFont, /^(1[6-9]|2\d)px$/);
  });

  it('makes portrait (compact) larger than desktop for FIT downscale', () => {
    const desktop = runHudMetrics(false);
    const portrait = runHudMetrics(true);
    assert.ok(portrait.icon > desktop.icon);
    assert.ok(parseInt(portrait.coinFont, 10) > parseInt(desktop.coinFont, 10));
    assert.ok(parseInt(portrait.roundFont, 10) > parseInt(desktop.roundFont, 10));
    assert.ok(portrait.expeditionY >= desktop.expeditionY);
  });

  it('uses even cluster gaps instead of oversized section gaps', () => {
    const m = runHudMetrics(false);
    assert.equal(m.gap, 12);
    assert.ok(m.heatTextGap <= m.gap);
  });
});
