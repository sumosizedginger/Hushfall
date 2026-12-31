// THE SEAL, SCULPTED (2026-12-31; the design is of 2026-12-23): an armillary sphere, a cage of rings round a light, held up by a hand of bone.
import * as THREE from 'three';
import { makeCreature, ease, clamp01 } from './choir_kit.js';
import { cellsOf } from './choir_cells.js';
import { ball, egg, melt, rod, smooth } from './figurekit.js';
import { flesh, times } from './flesh.js';
import { along, plinth, soft } from './anatomy.js';

const S = Math.sin,
  K = Math.cos,
  PI = Math.PI,
  V2 = (pts) => pts.map(([r, y]) => new THREE.Vector2(r, y));
const C = cellsOf('seal');

const BLOCK = plinth(0.46, 0.2, 3);
/** a forearm out of the stone, five long fingers opened under the sphere */
const arm = (x, y, z) => {
  let d = rod(x, y, z, [0.022, 0.1, 0], [0.02, 0.44, 0.012], 0.062, 0.042);
  d = melt(d, rod(x, y, z, [-0.036, 0.1, 0], [-0.028, 0.44, -0.008], 0.045, 0.034), 0.012);
  d = melt(d, egg(x, y, z, [0, 0.49, 0], [0.085, 0.066, 0.06]), 0.03);
  for (let i = 0; i < 5; i++) {
    const a = i * 1.2566 + 0.35,
      q = (r, h) => [S(a) * r, h, K(a) * r];
    d = melt(d, rod(x, y, z, q(0.04, 0.5), q(0.15, 0.585), 0.03, 0.024), 0.018);
    d = melt(d, rod(x, y, z, q(0.15, 0.585), q(0.235, 0.68), 0.022, 0.018), 0.008);
    d = melt(d, rod(x, y, z, q(0.235, 0.68), q(0.275, 0.79), 0.018, 0.008), 0.006);
    d = melt(d, ball(x, y, z, q(0.15, 0.585), 0.031), 0.008);
    d = melt(d, ball(x, y, z, q(0.235, 0.68), 0.025), 0.006);
  }
  return d;
};
/** a flat hoop with a raised edge, such as instrument makers turn */
const HOOP = (r, w) =>
  V2([
    [r - 0.02, -w],
    [r + 0.022, -w],
    [r + 0.026, -w * 0.72],
    [r + 0.008, -w * 0.62],
    [r + 0.008, w * 0.62],
    [r + 0.026, w * 0.72],
    [r + 0.022, w],
    [r - 0.02, w],
    [r - 0.02, -w],
  ]);

export function seal(tex) {
  return makeCreature(
    tex,
    (R) => {
      flesh(R, null, 'seal-block', {
        field: BLOCK,
        lo: [-0.56, -0.03, -0.56],
        hi: [0.56, 0.27, 0.56],
        grid: 0.062,
        axis: [0, 0],
        wears: C.stone,
        tone: (x, y, z, n, shut) => times([1.05, 1.03, 1.0], 1 - 0.45 * shut),
      });
      flesh(R, null, 'seal-arm', {
        field: arm,
        lo: [-0.33, 0.08, -0.33],
        hi: [0.33, 0.83, 0.33],
        grid: 0.028,
        most: 0.044,
        axis: [0, 0],
        wears: C.bone,
        tone: (x, y, z, n, shut) => times([1.1, 1.06, 1.0], (1 - 0.45 * shut) * (0.7 + 0.35 * smooth(0.2, 0.5, y))),
      });
      R.tor(null, 0.09, 0.024, 6, 16, C.bronzeDk, { pos: [0, 0.27, 0], rot: [PI / 2, 0, 0] });
      R.joint('gem', null, [0, 1.56, 0]);
      R.prim('gem', new THREE.OctahedronGeometry(0.3, 0), 'glow', { scale: [1, 1.5, 1], name: 'core' });
      const sides = R.light ? 26 : 44;
      // three hoops from pole to pole, a third of a turn apart: round from every side
      for (let i = 0; i < 3; i++) {
        R.lathe('gem', HOOP(0.95, 0.07), sides, i === 0 ? C.trim : C.bronze, { rot: [PI / 2, 0, (i * PI) / 3] });
        // the hours, cut round each of them
        for (let q = 0; q < (R.light ? 0 : 12); q++) {
          const e = new THREE.Euler(PI / 2, 0, (i * PI) / 3),
            v = new THREE.Vector3(S((q * PI) / 6 + 0.26) * 0.967, 0, K((q * PI) / 6 + 0.26) * 0.967).applyEuler(e);
          R.sph('gem', 0.021, 6, 4, C.bronzeDk, { pos: v.toArray() });
        }
      }
      R.lathe('gem', HOOP(0.99, 0.05), sides, C.bronzeDk); // and the equator
      R.lathe('gem', HOOP(0.7, 0.035), sides, C.trim, { rot: [0.41, 0, 0.2] }); // the way of the sun, askew inside it
      for (const s of [-1, 1]) {
        R.lathe(
          'gem',
          V2([
            [0.09, 0.9],
            [0.1, 0.95],
            [0.05, 0.97],
            [0.035, 0.985],
            [0.045, 0.995],
            [0.004, 1.01],
          ]),
          12,
          C.bronze,
          { rot: [s < 0 ? PI : 0, 0, 0] },
        );
        // four claws of iron that hold the light
        for (let i = 0; i < 4; i++) {
          const a = i * 1.571 + 0.4,
            q = (r, y) => [S(a) * r, s * y, K(a) * r];
          R.tube('gem', soft([q(0.03, 0.93), q(0.1, 0.72), q(0.16, 0.5), q(0.13, 0.36)], 7), along([0.018, 0.02, 0.018, 0.006], 7), 5, C.iron);
        }
      }
    },
    (p, J, R) => {
      const t = p.t,
        d = ease(clamp01(p.dead));
      J.gem.position.y = 1.56 + 0.05 * S(t * 1.6) * (1 - d) - 0.8 * d;
      J.gem.rotation.y = t * 0.5;
      J.gem.rotation.z = 0.9 * d;
      J.gem.scale.setScalar(1 - 0.55 * d); // dead: the rings fold in as the cage drops
      J.core.scale.set(1, 1.5, 1).multiplyScalar(d > 0.1 ? 0.001 : 1 + 0.1 * S(t * 3) + 0.8 * (p.flash || 0));
      J.rig.rotation.z = 1.5 * d;
    },
    { sculpted: 'seal' },
  );
}
