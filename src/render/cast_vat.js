// THE VAT, SCULPTED (2026-12-31; the design is of 2026-12-23): a water tower that brews. Something in it has hands.
import * as THREE from 'three';
import { makeCreature, ease, clamp01 } from './choir_kit.js';
import { cellsOf } from './choir_cells.js';
import { carve, egg, melt, rod, smooth } from './figurekit.js';
import { flesh, lerp, worn } from './flesh.js';
import { along, face, soft } from './anatomy.js';

const S = Math.sin,
  K = Math.cos,
  PI = Math.PI,
  V2 = (pts) => pts.map(([r, y]) => new THREE.Vector2(r, y));
const C = cellsOf('vat');

const FACE = face({ s: 1, brow: 1.1, nose: 0.9, cheek: 1.3, hollow: 1.3, mouth: 1.2, ears: 0, eye: [0.036, 0.008, 0.022] });
/** the skin over the mouth of the tank. They push at it from below: two hands and, between them, a face */
const dome = (x, y, z) => {
  let d = egg(x, y, z, [0, 0, 0], [0.64, 0.46, 0.64]);
  d = melt(d, egg(x, y, z, [0.34, 0.12, -0.14], [0.27, 0.24, 0.27]), 0.08);
  // the face, half through it: tilted back with the slope, twice as large as life, the mouth open against the skin
  const [fy, fz] = [y - 0.235, z - 0.36],
    q = [x / 2.5, (fy * 0.88 - fz * 0.47) / 2.5, (fz * 0.88 + fy * 0.47) / 2.5];
  let f = FACE.field(...q);
  f = carve(f, egg(q[0], q[1], q[2], [0, -0.062, 0.1], [0.022, 0.026, 0.03]), 0.008);
  d = melt(d, f * 2.5, 0.05);
  // and its hands, flat against it on either side
  for (const s of [-1, 1]) {
    const w = (a, r, e) => [S(a) * r, e, K(a) * r];
    d = melt(d, egg(x, y, z, w(s * 1.02, 0.57, 0.13), [0.1, 0.1, 0.1]), 0.05);
    for (let i = 0; i < 4; i++)
      d = melt(d, rod(x, y, z, w(s * (0.86 + 0.1 * i), 0.61, 0.17), w(s * (0.78 + 0.15 * i), 0.52, 0.36 + 0.03 * S(i + 0.6)), 0.036, 0.027), 0.022);
  }
  const n = Math.atan2(x, z);
  d -= 0.011 * smooth(0.82, 0.98, S(n * 4 + 3 * S(y * 5 + n * 2)));
  return Math.max(d, -0.12 - y);
};
const sick = (x, y, z, n, shut) => lerp(lerp([0.85, 0.9, 0.8], [1.25, 1.2, 1.05], smooth(0.0, 0.45, y)), [0.34, 0.4, 0.22], 0.9 * smooth(0.12, 0.7, shut));
const rot = (a, t) => lerp([1.05, 1.02, 1.0], [1.9, 1.05, 0.62], 0.85 * smooth(0.55, 0.9, 0.5 + 0.5 * S(a * 5 + 1.7 * S(a * 11))) * smooth(0.95, 0.5, t));
const corner = (sx, sz, r, y) => [sx * r, y, sz * r];

export function vat(tex) {
  return makeCreature(
    tex,
    (R) => {
      const N = R.light ? 5 : 10,
        ride = (y) => 1.0 - 0.127 * y; // how far out a stilt stands at this height
      for (const sx of [-1, 1])
        for (const sz of [-1, 1]) {
          // a stilt: riveted angle iron, a plate for a foot
          for (const [ex, ez] of [
            [0.05, 0],
            [0, 0.05],
          ])
            R.tube(
              null,
              [
                [sx * (1.0 + ex), 0.06, sz * (1.0 + ez)],
                [sx * (ride(1.5) + ex), 1.5, sz * (ride(1.5) + ez)],
                [sx * (ride(3) + ex), 3.02, sz * (ride(3) + ez)],
              ],
              [0.085, 0.075, 0.07],
              4,
              C.ironDk,
            );
          R.lathe(null, V2([[0.3, 0], [0.3, 0.05], [0.24, 0.08], [0.15, 0.1], [0.12, 0.2]]), 10, C.iron, { pos: [sx, 0, sz] }); // prettier-ignore
          for (let i = 0; i < 4; i++) R.sph(null, 0.035, 6, 4, C.rust, { pos: [sx + S(i * 1.57 + 0.78) * 0.23, 0.085, sz + K(i * 1.57 + 0.78) * 0.23] });
          for (const y of R.light ? [1.5] : [0.75, 1.5, 2.25, 2.85])
            R.sph(null, 0.03, 6, 4, C.rust, { pos: [sx * (ride(y) + 0.09), y, sz * (ride(y) + 0.09)] });
        }
      for (let i = 0; i < 4; i++) {
        // the braces: a ring half way, and a cross on each side with a turnbuckle
        const [a, b] = [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]][i], // prettier-ignore
          mid = corner((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0.905, 0.85);
        R.tube(
          null,
          [corner(...a, ride(1.5), 1.5), corner((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, ride(1.5), 1.47), corner(...b, ride(1.5), 1.5)],
          0.045,
          6,
          C.iron,
        );
        for (const [p, q] of [[a, b], [b, a]]) R.tube(null, [corner(...p, ride(0.2), 0.2), mid, corner(...q, ride(1.45), 1.45)], 0.018, 5, C.pipe); // prettier-ignore
        R.cyl(null, 0.04, 0.04, 0.12, 8, C.rust, { pos: mid });
      }
      R.tor(null, 0.9, 0.075, 6, 26, C.rust, { pos: [0, 3.0, 0], rot: [PI / 2, 0, 0] }); // the platform ring
      R.joint('tank', null, [0, 0, 0]);
      R.prim(
        'tank',
        worn(
          V2([
            [0.3, 2.98],
            [0.5, 3.0],
            [0.74, 3.1],
            [0.92, 3.32],
            [0.98, 3.52],
            [0.985, 3.75],
            [0.965, 4.0],
            [0.88, 4.18],
            [0.72, 4.33],
            [0.64, 4.4],
            [0.6, 4.4],
          ]),
          R.light ? 14 : 28,
          { dent: 0.013, tone: rot },
        ),
        C.iron,
      );
      for (const [y, r] of [
        [3.5, 0.985],
        [3.98, 0.972],
      ]) {
        R.lathe('tank', V2([[r - 0.02, -0.055], [r + 0.028, -0.05], [r + 0.028, 0.05], [r - 0.02, 0.055]]), 28, C.copper, { pos: [0, y, 0] }); // prettier-ignore
        for (let i = 0; i < (R.light ? 8 : 16); i++) {
          const a = (i / (R.light ? 8 : 16)) * PI * 2 + 0.1;
          R.sph('tank', 0.03, 6, 4, C.rust, { pos: [S(a) * (r + 0.03), y, K(a) * (r + 0.03)] });
        }
      } // copper bands, riveted
      // a gauge, its needle far into the red; a valve wheel round the side
      R.lathe(
        'tank',
        V2(
          [
            [0.001, 0.02],
            [0.15, 0.02],
            [0.17, 0.05],
            [0.19, 0.05],
            [0.2, 0.0],
            [0.2, -0.05],
          ].reverse(),
        ),
        18,
        C.copper,
        { pos: [0, 3.74, 0.99], rot: [PI / 2, 0, 0] },
      );
      R.cyl('tank', 0.15, 0.15, 0.012, 16, C.ironDk, { pos: [0, 3.74, 1.012], rot: [PI / 2, 0, 0] });
      R.box('tank', 0.018, 0.12, 0.012, C.dome, { pos: [0.035, 3.71, 1.022], rot: [0, 0, 2.4] });
      R.tor('tank', 0.15, 0.022, 6, 16, C.rust, { pos: [1.12, 3.72, 0], rot: [0, PI / 2, 0] });
      for (let i = 0; i < 3; i++) R.cyl('tank', 0.013, 0.013, 0.29, 5, C.rust, { pos: [1.12, 3.72, 0], rot: [(i * PI) / 3, 0, 0] });
      R.cyl('tank', 0.035, 0.05, 0.18, 7, C.iron, { pos: [1.05, 3.72, 0], rot: [0, 0, PI / 2] });
      // the drain, and the light of what hangs from it
      R.tube('tank', soft([[0, 3.05, 0], [0.02, 2.4, 0.05], [0.0, 1.6, 0.1], [0, 0.95, 0.12]], N), along([0.2, 0.17, 0.15, 0.14], N), 10, C.pipe); // prettier-ignore
      for (const y of [2.55, 1.85, 1.2])
        R.lathe(
          'tank',
          V2([
            [0.15, -0.04],
            [0.215, -0.035],
            [0.215, 0.035],
            [0.15, 0.04],
          ]),
          12,
          C.rust,
          { pos: [0, y, 0.12 - 0.045 * (y - 0.95)] },
        );
      R.lathe('tank', V2([[0.34, 0.61], [0.35, 0.63], [0.26, 0.76], [0.16, 0.9], [0.14, 0.97]]), 16, C.copper, { pos: [0, 0, 0.12] }); // prettier-ignore
      R.lathe(
        'tank',
        V2([
          [0.33, 0.615],
          [0.24, 0.75],
          [0.02, 0.88],
        ]),
        16,
        C.ironDk,
        { pos: [0, 0, 0.12], inside: true },
      );
      for (const [x, l] of [
        [0.24, 0.2],
        [-0.2, 0.3],
        [0.03, 0.14],
      ])
        R.tube(
          'tank',
          soft(
            [
              [x, 0.63, 0.22],
              [x * 1.04, 0.63 - l * 0.6, 0.22],
              [x, 0.63 - l, 0.22],
            ],
            4,
          ),
          [0.026, 0.017, 0.013, 0.02, 0.006],
          6,
          C.slime,
        );
      R.sph('tank', 0.09, 9, 6, 'glow', { pos: [0, 0.52, 0.12], name: 'drip' });
      R.joint('dome', 'tank', [0, 4.38, 0]);
      flesh(R, 'dome', 'vat-dome', {
        field: dome,
        lo: [-0.7, -0.14, -0.7],
        hi: [0.72, 0.6, 0.74],
        grid: 0.036,
        most: 0.075,
        axis: [0, 0],
        wears: C.dome,
        tone: sick,
      });
      R.tor('dome', 0.655, 0.05, 7, 28, C.copper, { pos: [0, -0.04, 0], rot: [PI / 2, 0, 0] }); // the clamp ring
      for (let i = 0; i < 8; i++)
        R.box('dome', 0.07, 0.13, 0.1, C.rust, { pos: [S(i * 0.785 + 0.39) * 0.68, -0.05, K(i * 0.785 + 0.39) * 0.68], rot: [0, i * 0.785 + 0.39, 0] });
      for (let i = 0; i < 4; i++) {
        // pipes over the shoulder to vents
        const a = (i * PI) / 2 + PI / 4,
          q = (r, y) => [S(a) * r, y, K(a) * r],
          way = soft([q(0.9, 3.68), q(1.05, 3.85), q(1.07, 4.12), q(0.96, 4.38), q(0.8, 4.53), q(0.6, 4.6)], N);
        R.tube('tank', way, along([0.07, 0.07, 0.065, 0.062, 0.058, 0.055], N), 8, i % 2 ? C.copper : C.pipe);
        R.lathe('tank', V2([[0.05, -0.05], [0.07, -0.03], [0.06, 0], [0.085, 0.05], [0.07, 0.05], [0.02, 0.01]]), 10, C.copper, { pos: q(0.6, 4.6) }); // prettier-ignore
        R.sph('tank', 0.075, 9, 6, 'glow', { pos: [S(a) * 0.6, 4.66, K(a) * 0.6], name: 'vent' + i });
      }
      R.J.nvents = 4;
    },
    (p, J, R) => {
      const t = p.t,
        d = ease(clamp01(p.dead)),
        sw = p.swell ?? 0,
        br = S(t * 1.6);
      const sh = sw * 0.02 * S(t * 38); // the shudder of a vessel under pressure
      J.dome.scale.set(
        (1 + 0.02 * br + 0.5 * sw + sh) * (1 + 0.15 * d),
        (1 + 0.03 * br + 0.85 * sw) * (1 - 0.88 * d),
        (1 + 0.02 * br + 0.5 * sw - sh) * (1 + 0.15 * d),
      );
      J.dome.position.y = 4.38 - 0.12 * d;
      for (let i = 0; i < J.nvents; i++) J['vent' + i].scale.setScalar(d > 0.1 ? 0.001 : 0.5 + 0.3 * (0.5 + 0.5 * S(t * 2.2 + i * 1.3)) + 1.5 * sw);
      J.drip.scale.setScalar(d > 0.1 ? 0.001 : 0.8 + 0.3 * S(t * 3 + 1) + 1.2 * sw);
      J.tank.position.x = sh * 0.6;
      J.tank.position.y = -0.35 * d;
      J.tank.rotation.z = 0.06 * d;
    },
    { sculpted: 'vat', maxLift: 2 },
  );
}
