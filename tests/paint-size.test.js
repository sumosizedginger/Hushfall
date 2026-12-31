// THE PAINT AT ITS REAL SIZE (src/render/tiles.js, 2026-12-31). Until now a creature's paint was stretched to whatever wore it, and nobody could say why it looked cheap.
import test from 'node:test';
import assert from 'node:assert/strict';
import { FACTORIES } from '../src/render/models_choir.js';
import { TILED } from '../src/render/choir_cells.js';
import { METRES, PERIOD, SQUARE, onSheet } from '../src/render/tiles.js';

/** how many texels lie on a metre of each triangle's longest side (weighed by its area): [the tenth, the middle, the ninetieth of a hundred] */
function density(root, texels = 4 * SQUARE) {
  const all = [];
  root.traverse((o) => {
    if (!o.isMesh || o.material.isMeshBasicMaterial) return;
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry,
      [P, U] = [g.attributes.position, g.attributes.uv];
    for (let i = 0; i < P.count; i += 3) {
      const d = (B, a, b, k) => Math.hypot(...[0, 1, 2].slice(0, k).map((c) => B.getComponent(a, c) - B.getComponent(b, c))),
        sides = [
          [i, i + 1],
          [i + 1, i + 2],
          [i + 2, i],
        ].map(([a, b]) => [d(P, a, b, 3), d(U, a, b, 2)]);
      const [l, u] = sides.reduce((m, q) => (q[0] > m[0] ? q : m)),
        s = (sides[0][0] + sides[1][0] + sides[2][0]) / 2,
        area = Math.sqrt(Math.max(0, s * (s - sides[0][0]) * (s - sides[1][0]) * (s - sides[2][0])));
      if (area > 1e-6) all.push([(u * texels) / l, area]);
    }
  });
  all.sort((a, b) => a[0] - b[0]);
  const sum = all.reduce((t, q) => t + q[1], 0);
  return [0.1, 0.5, 0.9].map((k) => {
    let t = 0;
    return all.find((q) => (t += q[1]) >= sum * k)[0];
  });
}

test('the paint of a sculpted creature has one size, from its hat to its boots', () => {
  const meant = PERIOD / METRES;
  for (const kind of TILED) {
    if (!FACTORIES[kind](null).detail) continue; // (one still put together from cones and boxes)
    const [lo, mid, hi] = density(FACTORIES[kind](null).root);
    assert.ok(Math.abs(mid / meant - 1) < 0.25, `${kind}: ${mid.toFixed(0)} texels to a metre, meant ${meant}`);
    assert.ok(lo > meant * 0.45 && hi < meant * 2.2, `${kind}: from ${lo.toFixed(0)} to ${hi.toFixed(0)} texels to a metre`);
  }
});
test('it can fail: a body whose coat was pulled to four times its size with the paint on it', () => {
  const { root } = FACTORIES.tollbearer(null),
    all = [];
  root.traverse((o) => void (o.isMesh && all.push(o)));
  for (const o of all.slice(0, all.length / 2)) o.geometry = o.geometry.clone().scale(4, 4, 4);
  const [lo] = density(root);
  assert.ok(lo < (PERIOD / METRES) * 0.45, `${lo.toFixed(0)} texels to a metre`);
});
test('a triangle over the edge of a material is moved whole, and never touches the square next door', () => {
  for (const cell of [0, 6, 15])
    for (const a of [-3.02, 0.97, 7.5]) {
      const uv = onSheet(
        [
          [a, a],
          [a + 0.1, a],
          [a, a + 0.1],
        ],
        cell,
      );
      const [x, y] = [cell % 4, Math.floor(cell / 4)];
      for (const [u, v] of uv) assert.ok(u * 4 > x && u * 4 < x + 1 && (1 - v) * 4 > y && (1 - v) * 4 < y + 1, `${cell}: ${u}, ${v}`);
      assert.ok(Math.abs((uv[1][0] - uv[0][0]) * 4 * SQUARE - 0.1 * PERIOD) < 0.01, 'and not stretched');
    }
});
