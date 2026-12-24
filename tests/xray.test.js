// THE X-RAY (src/render/xray.js): the picture peeled into what it is made of. What node can hold: the order of the waves, that it ends by itself, that every way of
// showing it is one the shader knows, and that it is really off when it is off. Whether it is beautiful is for eyes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PEELS, XRAY, XRAY_GLSL, runXray, stepAt, sunTint, waveAt } from '../src/render/xray.js';
import { POST_FRAG } from '../src/render/post.js';
import { ACTIONS, DEFAULT_BINDINGS } from '../src/engine/input.js';
import { PHOTO_HELP, PHOTO_KEYS } from '../src/game/photo.js';

test('a sweep goes shapes, paint, light, ink at every distance, near before far, and leaves the whole picture as it was', () => {
  for (const d of [1, 4, 12, 40, 200]) {
    const seen = [];
    for (let at = 0; at <= 1.0001; at += 0.002) if (seen.at(-1) !== stepAt(at, d)) seen.push(stepAt(at, d));
    assert.deepEqual(seen, [3, 0, 1, 2, 3], `${d} m off`);
  }
  const first = (d) => { let at = 0; while (stepAt(at, d) !== 0) at += 0.001; return at; }; // prettier-ignore
  assert.ok(first(3) < first(12) && first(12) < first(60), 'the wave runs outward');
  assert.ok(waveAt(1, 3) >= 1, 'the last wave reaches the sky before the sweep is over');
});
test('the sweep ends by itself; a slice or a single step stays until it is changed; off is off', () => {
  let x = { mode: 1, at: 0 },
    t = 0;
  while (x && t < 60) ((x = runXray(x, 1 / 60)), (t += 1 / 60));
  assert.equal(x, null);
  assert.ok(Math.abs(t - XRAY.secs) < 0.1, `it took ${t.toFixed(2)} s`);
  for (const p of PEELS) assert.equal(runXray(p, 5), p);
  assert.equal(runXray(undefined, 1), undefined);
});
test('the shader holds it behind one switch, and the numbers in it are the ones here', () => {
  assert.ok(POST_FRAG.includes(XRAY_GLSL), 'it is in the picture');
  assert.match(XRAY_GLSL, /if \(uXray\.x > 0\.5\) \{/);
  assert.ok(XRAY_GLSL.includes(`reach = away / (away + ${XRAY.half}.0)`));
  assert.ok(PEELS.every((p) => p === null || (p.mode >= 2 && p.at >= 0 && p.at <= 3)));
});
test('the light is taken out of the paint without making it darker', () => {
  for (const c of [[1, 0.6, 0.3], [0.5, 0.7, 1], [1, 1, 1], [0, 0, 0]]) { const [r, g, b] = sunTint(...c); assert.ok(Math.abs(0.299 * r + 0.587 * g + 0.114 * b - 1) < 1e-9); } // prettier-ignore
  assert.deepEqual(
    sunTint(1, 1, 1).map((v) => +v.toFixed(6)),
    [1, 1, 1],
  );
});
test('X is free for it in play, may be changed, and does not fly the camera in photo mode', () => {
  assert.ok(ACTIONS.includes('xray'));
  const taken = Object.entries(DEFAULT_BINDINGS).filter(([, codes]) => codes.includes('KeyX'));
  assert.deepEqual(taken.map(([a]) => a), ['xray']); // prettier-ignore
  assert.equal(PHOTO_KEYS.KeyX, undefined);
  assert.match(PHOTO_HELP.keys, /X peels the picture apart/);
});
