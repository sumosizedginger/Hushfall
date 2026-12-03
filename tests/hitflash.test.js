import test from 'node:test';
import assert from 'node:assert/strict';
import { hitTint, HIT_FLASH_PEAK } from '../src/render/hitflash.js';

// the post pass multiplies by this exposure and the glow starts at this level (post.js, haze.js)
const EXPOSURE = 2.2,
  GLOW_THRESHOLD = 1.5;

test('a hit tint can never push a surface into the white-out zone', () => {
  for (let f = 0; f <= 1.0001; f += 0.05) {
    const t = hitTint(f);
    for (const c of t) assert.ok(c * EXPOSURE < GLOW_THRESHOLD * 0.5, `flash ${f}: ${c}`);
  }
  assert.deepEqual(hitTint(1), [...HIT_FLASH_PEAK]);
});

test('no flash, no tint; the tint falls monotonically and tolerates bad input', () => {
  assert.deepEqual(hitTint(0), [0, 0, 0]);
  assert.deepEqual(hitTint(undefined), [0, 0, 0]);
  assert.deepEqual(hitTint(7), [...HIT_FLASH_PEAK]);
  let last = Infinity;
  for (let f = 1; f >= 0; f -= 0.1) {
    const r = hitTint(f)[0];
    assert.ok(r <= last + 1e-12);
    last = r;
  }
});
