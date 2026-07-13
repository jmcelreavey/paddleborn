import assert from 'node:assert/strict';
import { test } from 'node:test';
import { knockoutNearBlackRgba } from '../src/shared/knockoutNearBlack.ts';

test('knockoutNearBlackRgba clears solid black plate while keeping bright subject', () => {
  const w = 8;
  const h = 8;
  const data = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < data.length; i += 4) {
    data[i] = 0;
    data[i + 1] = 0;
    data[i + 2] = 0;
    data[i + 3] = 255;
  }
  // Bright subject in the center that must survive.
  const cx = 3;
  const cy = 3;
  const pi = (cy * w + cx) << 2;
  data[pi] = 220;
  data[pi + 1] = 180;
  data[pi + 2] = 40;
  data[pi + 3] = 255;

  knockoutNearBlackRgba(data, w, h);

  assert.equal(data[3], 0, 'corner black becomes transparent');
  assert.equal(data[pi + 3], 255, 'subject stays opaque');
  assert.equal(data[pi], 220);
});

test('knockoutNearBlackRgba does not eat enclosed near-black that is not edge-connected', () => {
  const w = 6;
  const h = 6;
  const data = new Uint8ClampedArray(w * h * 4);
  // Fill with mid-grey opaque so flood cannot seed from edges into center.
  for (let i = 0; i < data.length; i += 4) {
    data[i] = 80;
    data[i + 1] = 80;
    data[i + 2] = 80;
    data[i + 3] = 255;
  }
  const pi = (2 * w + 2) << 2;
  data[pi] = 10;
  data[pi + 1] = 10;
  data[pi + 2] = 10;
  data[pi + 3] = 255;

  knockoutNearBlackRgba(data, w, h, 36);

  assert.equal(data[pi + 3], 255, 'interior dark pixel without edge path stays');
});
