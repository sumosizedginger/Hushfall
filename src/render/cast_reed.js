// THE REED, SCULPTED (2026-12-31; the design is of 2026-12-23): bagpipes nobody has to blow. The bag is somebody's lung, and it has learnt to do it alone.
import * as THREE from 'three';
import { makeCreature, ease, clamp01 } from './choir_kit.js';
import { cellsOf } from './choir_cells.js';
import { egg, melt, rod, smooth } from './figurekit.js';
import { flesh, lerp, times } from './flesh.js';
import { plinth, soft, along } from './anatomy.js';

const S = Math.sin,
  PI = Math.PI,
  V2 = (pts) => pts.map(([r, y]) => new THREE.Vector2(r, y));
const C = cellsOf('reed');

/** a ring of bone round the pipe */
const KNUCKLE = [[-0.02, -0.06], [0.03, -0.045], [0.012, -0.02], [0.045, 0], [0.012, 0.02], [0.03, 0.045], [-0.02, 0.06]]; // prettier-ignore
const BLOCK = plinth(0.72, 0.22, 8);
/** the bag: three lobes, veins over them, and the seam down the front where it was sewn up */
const bag = (x, y, z) => {
  let d = egg(x, y, z, [-0.06, 0.02, -0.02], [0.52, 0.55, 0.5]);
  d = melt(d, egg(x, y, z, [0.34, -0.12, 0.16], [0.31, 0.36, 0.33]), 0.07);
  d = melt(d, egg(x, y, z, [-0.36, -0.16, 0.13], [0.25, 0.32, 0.3]), 0.06);
  d = melt(d, egg(x, y, z, [0.03, -0.12, -0.38], [0.33, 0.33, 0.25]), 0.07);
  d = melt(d, rod(x, y, z, [0, 0.4, 0], [0, 0.6, 0], 0.13, 0.11), 0.08);
  d = melt(d, rod(x, y, z, [0, -0.4, 0], [0, -0.62, 0], 0.2, 0.16), 0.09);
  const a = Math.atan2(x, z);
  d -= 0.017 * smooth(0.8, 0.97, S(a * 3 + 3.5 * S(y * 3.3 + a) + y * 5));
  return d + 0.035 * smooth(0.035, 0.0, Math.abs(x + 0.03 * S(y * 9))) * smooth(0.1, 0.3, z); // the seam
};
const seamZ = (y) => {
  let z = 0.8;
  while (z > 0.2 && bag(0, y, z) > 0) z -= 0.01;
  return z;
};
/** wet meat: dark in the folds, the veins livid */
const wet = (x, y, z, n, shut) =>
  lerp([1.12, 1.02, 1.0], [0.5, 0.34, 0.42], Math.max(0.85 * smooth(0.15, 0.8, shut), 0.6 * smooth(0.05, 0.02, Math.abs(x)) * smooth(0.1, 0.3, z)));

export function reed(tex) {
  return makeCreature(
    tex,
    (R) => {
      flesh(R, null, 'reed-block', {
        field: BLOCK,
        lo: [-0.86, -0.03, -0.86],
        hi: [0.86, 0.29, 0.86],
        grid: 0.07,
        axis: [0, 0],
        wears: C.stone,
        tone: (x, y, z, n, shut) => times([1.1, 1.08, 1.05], 1 - 0.45 * shut),
      });
      R.joint('pipes', null, [0, 0, 0]);
      // the chanter, turned like a table's leg, bone at every joint of it
      R.lathe(
        'pipes',
        V2([
          [0.27, 0.2],
          [0.25, 0.24],
          [0.21, 0.27],
          [0.2, 0.5],
          [0.185, 0.53],
          [0.18, 1.06],
          [0.17, 1.1],
          [0.165, 1.6],
          [0.155, 1.66],
          [0.15, 2.1],
          [0.19, 2.16],
          [0.2, 2.22],
        ]),
        14,
        C.bronze,
      );
      for (const [y, r] of [
        [0.52, 0.205],
        [1.08, 0.19],
        [1.63, 0.175],
        [2.1, 0.165],
      ])
        R.lathe('pipes', V2(KNUCKLE.map(([q, h]) => [r + q, h])), 14, C.bone, { pos: [0, y, 0] });
      for (let i = 0; i < 5; i++) {
        const y = 0.68 + i * 0.2 + (i > 1 ? 0.1 : 0) + (i > 3 ? 0.12 : 0);
        R.tor('pipes', 0.042, 0.014, 5, 10, C.bronzeDk, { pos: [0, y, 0.176 - 0.008 * i] });
        R.sph('pipes', 0.038, 8, 5, C.mouth, { pos: [0, y, 0.168 - 0.008 * i], scale: [1, 1, 0.35] });
      }
      // the keys, and the long rod they turn on
      R.cyl('pipes', 0.012, 0.012, 1.1, 6, C.verd, { pos: [0.19, 1.2, 0.04] });
      for (const y of [0.78, 1.1, 1.42, 1.72])
        R.tube(
          'pipes',
          [
            [0.19, y, 0.04],
            [0.21, y + 0.04, 0.1],
            [0.12, y + 0.05, 0.19],
          ],
          [0.013, 0.012, 0.022],
          5,
          C.verd,
        );
      R.joint('bag', 'pipes', [0, 2.62, 0]);
      flesh(R, 'bag', 'reed-bag', { field: bag, lo: [-0.72, -0.68, -0.72], hi: [0.76, 0.66, 0.66], grid: 0.062, axis: [0, 0], wears: C.flesh, tone: wet });
      // the stitches: cord, each knot pulled into the meat
      for (let i = 0; i < 7; i++) {
        const y = -0.36 + i * 0.12,
          z = seamZ(y) + 0.012,
          q = i % 2 ? 0.03 : -0.02;
        R.tube('bag', soft([[-0.105, y + q, z - 0.03], [0, y, z + 0.035], [0.105, y - q, z - 0.03]], 5), 0.021, 6, C.cord); // prettier-ignore
      }
      for (const [y, r] of [
        [-0.5, 0.2],
        [-0.545, 0.19],
        [0.5, 0.135],
        [0.54, 0.128],
      ])
        R.tor('bag', r, 0.02, 5, 14, C.cord, { pos: [0, y, 0], rot: [PI / 2, 0.06, 0] });
      // two drones that stand up behind it
      for (const [x, h] of [
        [-0.3, 0.72],
        [0.2, 0.56],
      ])
        R.lathe(
          'bag',
          V2([
            [0.05, 0],
            [0.06, 0.05],
            [0.042, 0.1],
            [0.04, h * 0.6],
            [0.058, h * 0.64],
            [0.045, h * 0.7],
            [0.05, h * 0.94],
            [0.085, h],
          ]),
          9,
          C.bronzeDk,
          { pos: [x, 0.24, -0.3], rot: [-0.28, 0, -x * 0.8] },
        );
      // the crook
      const way = [[0, 3.05, 0], [0.04, 3.25, 0], [0.24, 3.39, 0], [0.6, 3.41, 0], [0.87, 3.24, 0], [0.96, 2.95, 0], [0.96, 2.8, 0]], // prettier-ignore
        n = R.light ? 8 : 16;
      R.tube('pipes', soft(way, n), along([0.115, 0.1, 0.09, 0.08, 0.072, 0.066, 0.064], n), 9, C.bronzeDk);
      R.lathe('pipes', V2([[0.2, -0.3], [0.205, -0.285], [0.15, -0.2], [0.1, -0.1], [0.072, 0], [0.07, 0.06]]), 16, C.bronze, { pos: [0.96, 2.84, 0] }); // prettier-ignore
      R.lathe('pipes', V2([[0.19, -0.295], [0.135, -0.2], [0.085, -0.1], [0.01, -0.02]]), 16, C.mouth, { pos: [0.96, 2.84, 0], inside: true }); // prettier-ignore
      for (const y of [2.86, 3.0]) R.tor('pipes', 0.075, 0.016, 5, 12, C.bone, { pos: [0.96, y, 0], rot: [PI / 2, 0, 0] });
      R.sph('pipes', 0.075, 9, 6, 'glow', { pos: [0.96, 2.54, 0], name: 'mouthGlow' });
    },
    (p, J, R) => {
      const t = p.t,
        d = ease(clamp01(p.dead)),
        br = S(t * 1.4),
        fl = p.flash || 0;
      J.bag.scale.set((1 + 0.05 * br) * (1 + 0.2 * d), (1 - 0.06 * br) * (1 - 0.8 * d), (1 + 0.05 * br) * (1 + 0.2 * d));
      J.bag.position.y = 2.62 - 0.35 * d;
      J.pipes.rotation.z = 0.012 * S(t * 23) * (1 - d) + 0.5 * d;
      J.pipes.rotation.x = 0.004 * S(t * 31) * (1 - d); // they hum; dead, they lean over
      J.mouthGlow.scale.setScalar(d > 0.1 ? 0.001 : 1 + 0.3 * S(t * 4) + 1.6 * fl);
    },
    { sculpted: 'reed', maxLift: 2 },
  );
}
