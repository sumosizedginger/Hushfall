// THE RESONATOR, SCULPTED (2026-12-31; the design is of 2026-12-23): a tuning fork of two thigh bones struck into the ground, a bell afloat between them.
import * as THREE from 'three';
import { makeCreature, ease, clamp01 } from './choir_kit.js';
import { cellsOf } from './choir_cells.js';
import { egg, melt, rod, smooth } from './figurekit.js';
import { castBell, flesh, lerp, times, worn } from './flesh.js';
import { plinth } from './anatomy.js';

const S = Math.sin,
  K = Math.cos,
  PI = Math.PI,
  C = cellsOf('bellnode');

const BLOCK = plinth(0.66, 0.26, 5);
/** one tine: a thigh bone longer than a man, its knuckles still on it */
const tine = (x, y, z) => {
  const cx = 0.2 + 0.33 * smooth(0.2, 2.5, y) + 0.09 * S((y - 0.25) * 1.45);
  let d = Math.hypot((x - cx) * 0.95, z) - (0.095 + 0.05 * smooth(1.0, 0.25, y) + 0.028 * smooth(1.9, 2.4, y) + 0.006 * S(Math.atan2(x - cx, z) * 5 + y * 7));
  d = Math.max(d * 0.9, y - 2.36, 0.12 - y);
  d = melt(d, egg(x, y, z, [0.62, 2.36, 0.045], [0.115, 0.1, 0.105]), 0.05);
  d = melt(d, egg(x, y, z, [0.7, 2.33, -0.05], [0.09, 0.115, 0.085]), 0.04);
  return melt(d, rod(x, y, z, [0.44, 1.05, 0.1], [0.56, 1.6, 0.085], 0.012, 0.012), 0.04); // the ridge where the sinew sat
};

export function bellnode(tex) {
  return makeCreature(
    tex,
    (R) => {
      flesh(R, null, 'node-block', {
        field: BLOCK,
        lo: [-0.76, -0.03, -0.76],
        hi: [0.76, 0.32, 0.76],
        grid: 0.075,
        axis: [0, 0],
        wears: C.stone,
        tone: (x, y, z, n, shut) => times([1.1, 1.08, 1.05], 1 - 0.45 * shut),
      });
      for (const s of [-1, 1]) {
        const [m] = flesh(R, null, 'node-tine', {
          field: tine,
          lo: [0.0, 0.05, -0.2],
          hi: [0.86, 2.5, 0.2],
          grid: 0.052,
          axis: [0.45, 0],
          wears: C.bone,
          tone: (x, y, z, n, shut) => lerp(times([1.06, 1.03, 0.98], 1 - 0.4 * shut), [0.5, 0.42, 0.34], smooth(0.75, 0.3, y)),
        });
        if (s < 0) m.rotation.y = PI;
        // held by a bronze collar, wedged and bolted
        R.lathe(
          null,
          [
            [0.185, 0.24],
            [0.2, 0.26],
            [0.19, 0.33],
            [0.165, 0.36],
            [0.172, 0.4],
            [0.15, 0.42],
          ].map(([r, y]) => new THREE.Vector2(r, y)),
          14,
          C.bronzeDk,
          { pos: [s * 0.22, 0, 0] },
        );
        for (let i = 0; i < 6; i++) R.sph(null, 0.024, 6, 4, C.bronze, { pos: [s * 0.22 + S(i * 1.047) * 0.19, 0.3, K(i * 1.047) * 0.19] });
        for (const y of [0.98, 1.72])
          R.tor(null, y < 1 ? 0.118 : 0.108, 0.017, 5, 14, C.verd, {
            pos: [s * (0.2 + 0.33 * smooth(0.2, 2.5, y) + 0.09 * S((y - 0.25) * 1.45)), y, 0],
            rot: [PI / 2, s * 0.22, 0],
          });
      }
      R.joint('bell', null, [0, 1.9, 0]);
      const cast = castBell(0.9, 0.32, { steps: R.light ? 10 : 20 }),
        run = (a, t) => lerp([1.1, 1.08, 1.05], [0.62, 0.95, 0.85], 0.8 * smooth(0.35, 0.75, 0.5 + 0.5 * S(a * 4 + 2 * S(a * 7))) * smooth(0.95, 0.3, t));
      R.prim('bell', worn(cast, R.light ? 12 : 24, { tone: run }), C.bronze, { pos: [0, -0.9, 0] });
      R.lathe(
        'bell',
        [
          [0.3, 0.0],
          [0.27, 0.05],
          [0.2, 0.25],
          [0.15, 0.55],
          [0.02, 0.62],
        ].map(([r, y]) => new THREE.Vector2(r, y)),
        16,
        C.bronzeDk,
        { pos: [0, -0.9, 0], inside: true },
      );
      R.tor('bell', 0.055, 0.02, 6, 12, C.bronzeDk, { pos: [0, 0.03, 0] });
      R.sph('bell', 0.05, 9, 6, 'glow', { pos: [0, -0.9, 0], name: 'clapper' });
      const plain = R.prim('bell', worn(castBell(0.9, 0.32, { steps: 7 }), 12), C.bronze, { pos: [0, -0.9, 0], name: 'hum' });
      R.J.bellEchoes = R.echo(plain, 1, 0.14);
      plain.removeFromParent();
      R.tor('bell', 0.62, 0.022, 6, 34, 'glow', { pos: [0, -0.35, 0], rot: [PI / 2, 0, 0], name: 'ring' });
    },
    (p, J, R) => {
      const t = p.t,
        d = ease(clamp01(p.dead));
      J.bell.position.y = 1.9 + 0.04 * S(t * 2.2) - 0.55 * d;
      J.bell.rotation.z = S(t * 1.4) * 0.03 * (1 - d);
      J.clapper.scale.setScalar(d > 0 ? 0.001 : 1 + 0.3 * S(t * 4) + 0.8 * (p.flash || 0));
      J.ring.scale.setScalar(d > 0.1 ? 0.001 : 1 + 0.12 * S(t * 3));
      R.ring(J.bellEchoes, d > 0 ? 0 : 0.5 + 0.5 * S(t * 2));
      J.rig.rotation.z = d * 0.1;
    },
    { sculpted: 'bellnode' },
  );
}
