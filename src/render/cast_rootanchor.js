// THE ANCHOR, SCULPTED (2026-12-31; the design is of 2026-10-13): where the deep holds on to the island. Roots wrung together round a coal that breathes.
import * as THREE from 'three';
import { makeCreature, ease, clamp01 } from './choir_kit.js';
import { cellsOf } from './choir_cells.js';
import { egg, melt, rod, smooth } from './figurekit.js';
import { flesh, lerp, times } from './flesh.js';
import { along, plinth, soft } from './anatomy.js';

const S = Math.sin,
  K = Math.cos,
  PI = Math.PI,
  V2 = (pts) => pts.map(([r, y]) => new THREE.Vector2(r, y));
const C = cellsOf('rootanchor');

const BLOCK = plinth(0.92, 0.4, 11);
/** a root that climbs: out at the foot, wrung tight at the waist, out again under the crown */
const strand = (a, tw, k, w = 1) => [0, 0.25, 0.55, 0.95, 1.4, 1.9, 2.4].map((y, i) => {
  const r = (0.1 + (i > 3 ? 0.55 : 0.85) * (Math.abs(i - 3) / 3) ** 1.3) * w;
  return [S(a + i * tw * 0.35) * r, y * k, K(a + i * tw * 0.35) * r];
}); // prettier-ignore
/** the knot at the waist, where they have grown into each other */
const knot = (x, y, z) => {
  const a = Math.atan2(x, z);
  let d = rod(x, y, z, [0, 0.35, 0], [0, 1.5, 0], 0.13 + 0.12 * smooth(0.8, 0.35, y), 0.12 + 0.08 * smooth(1.2, 1.5, y));
  for (let i = 0; i < 5; i++) d = melt(d, egg(x, y, z, [S(i * 2.3) * 0.14, 0.72 + i * 0.13, K(i * 2.3) * 0.14], [0.085, 0.1, 0.085]), 0.045);
  return d - 0.022 * S(a * 5 + y * 8) - 0.008 * S(a * 11 - y * 17);
};
/** a sepal of bone-hard bark that half covers the coal */
const sepal = (x, y, z) => {
  const t = Math.max(0, Math.min(1, (y + 0.22) / 0.72)),
    w = 0.17 * S(Math.min(1, t * 1.25) * PI * 0.72 + 0.35) * (1 - t * 0.55),
    out = 0.3 + 0.06 * S(t * 3) - 0.2 * t * t;
  return Math.max(Math.abs(x) - w, Math.abs(Math.hypot(x * 0.6, z) - out) - 0.022 - 0.02 * smooth(0.05, 0, Math.abs(x)), y - 0.5, -0.24 - y, -z) * 0.8;
};

export function rootanchor(tex) {
  return makeCreature(
    tex,
    (R) => {
      const n = R.light ? 7 : 20,
        root = (joint, way, radii, sides, cell) =>
          R.tube(
            joint,
            soft(way, n),
            along(radii, n).map((r, i) => r * (1 + 0.13 * S(i * 2.3 + way[0][0] * 9))),
            sides,
            cell,
          );
      flesh(R, null, 'anch-block', {
        field: BLOCK,
        lo: [-1.12, -0.03, -1.12],
        hi: [1.12, 0.5, 1.12],
        grid: 0.095,
        axis: [0, 0],
        wears: C.stone,
        tone: (x, y, z, m, shut) => times([1.1, 1.08, 1.05], 1 - 0.45 * shut),
      });
      R.lathe(null, V2([[0.84, 0.36], [0.92, 0.37], [0.95, 0.4], [0.91, 0.44], [0.93, 0.47], [0.84, 0.49]]), 34, C.bronze); // prettier-ignore
      for (let i = 0; i < 8; i++) R.sph(null, 0.05, 7, 5, C.bronzeDk, { pos: [S(i * 0.785) * 0.93, 0.42, K(i * 0.785) * 0.93] });
      R.joint('roots', null, [0, 0.4, 0]);
      flesh(R, 'roots', 'anch-knot', {
        field: knot,
        lo: [-0.36, 0.2, -0.36],
        hi: [0.36, 1.72, 0.36],
        grid: 0.052,
        axis: [0, 0],
        wears: C.root,
        tone: (x, y, z, m, shut) => times([1.5, 1.35, 1.2], 1 - 0.55 * shut),
      });
      for (let i = 0; i < 4; i++)
        root('roots', strand((i / 4) * PI * 2 + 0.4, 0.9 + 0.2 * (i % 2), 1), [0.18, 0.15, 0.13, 0.11, 0.095, 0.08, 0.06], 9, i % 2 ? C.root : C.rootDk);
      for (let i = 0; i < 6; i++)
        root(
          'roots',
          strand((i / 6) * PI * 2 + 0.1, 1.5 - 0.3 * (i % 3), 0.96, 1.03),
          [0.07, 0.06, 0.05, 0.05, 0.045, 0.035, 0.02],
          6,
          i % 2 ? C.rootDk : C.root,
        );
      // others crawl off over the stone and down it
      for (const [a, r, l] of [
        [1.0, 0.1, 1.2],
        [2.7, 0.075, 1.05],
        [3.9, 0.085, 1.12],
        [5.4, 0.07, 1.08],
      ])
        root(
          'roots',
          [
            [S(a) * 0.3, 0.42, K(a) * 0.3],
            [S(a + 0.15) * 0.62, 0.16, K(a + 0.15) * 0.62],
            [S(a - 0.05) * 0.88, 0.1, K(a - 0.05) * 0.88],
            [S(a + 0.1) * (l - 0.06), -0.12, K(a + 0.1) * (l - 0.06)],
            [S(a) * l, -0.36, K(a) * l],
          ],
          [r, r * 0.9, r * 0.75, r * 0.5, r * 0.15],
          7,
          C.root,
        );
      // the hoop somebody forged round the crown, and that has been bent
      R.lathe(
        'roots',
        V2([
          [0.57, -0.07],
          [0.66, -0.065],
          [0.68, 0],
          [0.66, 0.065],
          [0.57, 0.07],
          [0.57, -0.07],
        ]),
        28,
        C.bronzeDk,
        { pos: [0, 2.3, 0], rot: [0.05, 0, -0.04] },
      );
      for (let i = 0; i < 6; i++) R.sph('roots', 0.035, 6, 4, C.bronze, { pos: [S(i * 1.047 + 0.3) * 0.68, 2.3, K(i * 1.047 + 0.3) * 0.68] });
      R.joint('bud', 'roots', [0, 2.55, 0]);
      R.sph('bud', 0.29, 16, 11, 'amber', {});
      for (let i = 0; i < 5; i++)
        flesh(R, 'bud', 'anch-sepal', {
          field: sepal,
          lo: [-0.2, -0.26, 0.0],
          hi: [0.2, 0.52, 0.42],
          grid: 0.04,
          most: 0.055,
          rot: [0, i * 1.2566, 0],
          wears: C.rootDk,
          tone: (x, y, z, m, shut) => lerp([1.5, 1.35, 1.15], [0.8, 0.6, 0.45], shut),
        });
      R.cone('bud', 0.05, 0.3, 8, C.bone, { pos: [0, 0.36, 0] });
      for (let i = 0; i < 4; i++) {
        const a = i * 1.57 + 0.6;
        root(
          'roots',
          [
            [S(a) * 0.62, 2.3, K(a) * 0.62],
            [S(a) * 0.5, 2.62, K(a) * 0.5],
            [S(a + 0.5) * 0.3, 2.92, K(a + 0.5) * 0.3],
            [S(a + 1) * 0.07, 3.1 + 0.06 * i, K(a + 1) * 0.07],
          ],
          [0.05, 0.04, 0.028, 0.008],
          6,
          i % 2 ? C.root : C.rootDk,
        );
      }
    },
    (p, J, R) => {
      const t = p.t,
        d = ease(clamp01(p.dead)),
        f = p.flash || 0;
      J.roots.scale.set(1 + 0.04 * f, Math.max(0.35, 1 - 0.55 * d), 1 + 0.04 * f);
      J.roots.rotation.z = S(t * 1.2) * 0.02 * (1 - d) + d * 0.2;
      J.bud.scale.setScalar(d > 0.1 ? 0.001 : 1 + 0.15 * S(t * 3) + 0.4 * f);
    },
    { sculpted: 'rootanchor' },
  );
}
