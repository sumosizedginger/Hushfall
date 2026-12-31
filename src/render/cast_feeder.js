// THE FEEDER, SCULPTED (2026-12-31; the design is of 2026-12-23): somebody hung up in a cage of ribs, wound in cloth, kept alive to be listened to.
import * as THREE from 'three';
import { makeCreature, ease, clamp01 } from './choir_kit.js';
import { cellsOf } from './choir_cells.js';
import { ball, carve, egg, melt, rod, smooth } from './figurekit.js';
import { flesh, lerp, times } from './flesh.js';
import { along, face, flush, soft } from './anatomy.js';

const S = Math.sin,
  K = Math.cos,
  PI = Math.PI,
  V2 = (pts) => pts.map(([r, y]) => new THREE.Vector2(r, y));
const C = cellsOf('feeder');

/** which turn of the bandage lies here: it goes round and climbs */
const turn = (x, y, z) => y * 9.5 + 0.16 * Math.atan2(x, z) + 0.35 * S(y * 5) + 0.9 * x;
/** a grown person, arms crossed over the breast, feet hanging */
const wound = (x, y, z) => {
  const ax = Math.abs(x);
  let d = egg(x, y, z, [0, 1.12, -0.015], [0.215, 0.27, 0.155]);
  d = melt(d, egg(x, y, z, [0, 0.76, 0], [0.18, 0.17, 0.14]), 0.08);
  d = melt(d, rod(ax, y, z, [0.05, 1.37, -0.01], [0.235, 1.31, -0.01], 0.07, 0.075), 0.05);
  d = melt(d, rod(ax, y, z, [0.085, 0.7, 0.01], [0.068, 0.42, 0.075], 0.1, 0.072), 0.05);
  d = melt(d, rod(ax, y, z, [0.068, 0.42, 0.075], [0.05, 0.13, -0.005], 0.07, 0.044), 0.03);
  d = melt(d, rod(ax, y, z, [0.05, 0.12, -0.01], [0.042, 0.02, 0.075], 0.04, 0.027), 0.02);
  d = melt(d, rod(ax, y, z, [0.27, 1.29, 0], [0.29, 1.03, 0.055], 0.064, 0.056), 0.03);
  d = melt(d, rod(x, y, z, [0.29, 1.03, 0.055], [-0.08, 1.15, 0.185], 0.054, 0.042), 0.022);
  d = melt(d, rod(x, y, z, [-0.29, 1.03, 0.055], [0.08, 1.09, 0.2], 0.054, 0.042), 0.022);
  const w = turn(x, y, z) % 1;
  return d - 0.016 * w; // each turn laps over the one below
};
const bandage = (x, y, z, n, shut) => {
  const t = turn(x, y, z),
    w = t % 1,
    k = 0.78 + 0.32 * w - 0.35 * smooth(0.14, 0.0, w) + 0.16 * S(Math.floor(t) * 2.7);
  return lerp(times([1.12, 1.06, 1.0], k), [0.42, 0.24, 0.2], 0.8 * smooth(0.25, 0.85, shut));
};
const FACE = face({ s: 1.0, brow: 0.7, nose: 0.95, cheek: 1.3, hollow: 1.5, mouth: 1.1, ears: 0, eye: [0.036, 0.006, 0.02] });
const head = (x, y, z) => {
  let d = FACE.field(x, y, z);
  d = melt(d, rod(x, y, z, [0, -0.06, -0.03], [0, -0.2, -0.05], 0.05, 0.055), 0.03);
  d = melt(d, Math.max(egg(x, y, z, [0, 0.045, -0.012], [0.098, 0.112, 0.108]), Math.abs(y - 0.035 - 0.25 * z) - 0.036), 0.006); // blindfold
  return carve(d, ball(x, y, z, [0, -0.06, 0.09], 0.022), 0.006);
};
const sick = (x, y, z, n, shut) => {
  const b = Math.abs(y - 0.035 - 0.25 * z) < 0.042 ? [1.35, 0.85, 0.5] : [1.08, 1.05, 1.0];
  return lerp(b, [0.55, 0.42, 0.5], 0.8 * smooth(0.15, 0.85, shut)).map((v, i) => v * flush(FACE)(x, y, z)[i]);
};
const at = (a, r, y) => [S(a) * r, y, K(a) * r];

export function feeder(tex) {
  return makeCreature(
    tex,
    (R) => {
      const N = R.light ? 7 : 14;
      R.lathe(null, V2([[0.76, 0], [0.76, 0.05], [0.72, 0.07], [0.71, 0.12], [0.66, 0.145], [0.56, 0.14], [0.5, 0.1], [0.02, 0.1]]), 28, C.stand); // prettier-ignore
      for (let i = 0; i < 12; i++) R.sph(null, 0.022, 6, 4, C.bronze, { pos: at(i * 0.5236, 0.61, 0.145) });
      R.cyl(null, 0.07, 0.09, 0.03, 10, C.mouth, { pos: [0, 0.105, 0] }); // the drain
      for (let i = 0; i < 6; i++) {
        // the cradle: six ribs grown from the base, bellying out and closing over the captive like a cage
        const a = (i / 6) * PI * 2 + 0.3,
          tw = 0.12 * S(i * 2.1),
          way = soft(
            [at(a, 0.62, 0.08), at(a + tw * 0.3, 0.72, 0.5), at(a + tw, 0.7, 0.95), at(a + tw, 0.58, 1.45), at(a + tw * 0.5, 0.33, 1.85), at(a, 0.07, 2.05)],
            N,
          );
        R.tube(null, way, along([0.085, 0.06, 0.055, 0.05, 0.042, 0.026], N), 7, C.bone);
        R.lathe(null, V2([[0.1, 0.12], [0.12, 0.15], [0.1, 0.19], [0.085, 0.25]]), 10, C.bronzeDk, { pos: [S(a) * 0.645, 0, K(a) * 0.645] }); // prettier-ignore
        if (!R.light) for (const q of [3, 8]) R.tor(null, 0.062, 0.014, 5, 10, C.bronze, { pos: way[q], rot: [PI / 2, 0, 0] });
      }
      for (const [y, r] of [
        [0.55, 0.73],
        [1.2, 0.665],
      ]) {
        R.tor(null, r, 0.026, 6, 34, C.bronzeDk, { pos: [0, y, 0], rot: [PI / 2, 0, 0] });
        for (let i = 0; i < 6; i++) R.sph(null, 0.045, 7, 5, C.bronze, { pos: at((i / 6) * PI * 2 + 0.3 + 0.12 * S(i * 2.1) * (y > 1 ? 1 : 0.4), r, y) });
      }
      R.lathe(null, V2([[0.02, 1.96], [0.1, 1.99], [0.12, 2.03], [0.06, 2.06], [0.05, 2.07]]), 12, C.bronzeDk); // prettier-ignore
      R.sph(null, 0.06, 9, 6, 'glow', { pos: [0, 2.085, 0] });
      R.joint('sac', null, [0, 0, 0]);
      flesh(R, 'sac', 'feed-wound', {
        field: wound,
        lo: [-0.4, -0.03, -0.22],
        hi: [0.4, 1.47, 0.28],
        grid: 0.03,
        most: 0.06,
        axis: [0, 0],
        wears: C.wrapA,
        tone: bandage,
      });
      // loose ends
      for (const [x, y, z, l] of [
        [0.16, 0.62, 0.1, 0.3],
        [-0.13, 0.4, 0.12, 0.24],
        [-0.24, 1.0, 0.08, 0.34],
      ])
        R.tube(
          'sac',
          soft(
            [
              [x, y, z],
              [x * 1.25, y - l * 0.4, z + 0.05],
              [x * 1.1, y - l, z + 0.02],
            ],
            5,
          ),
          [0.02, 0.02, 0.018, 0.016, 0.014, 0.006],
          4,
          C.wrapB,
        );
      R.joint('hd', 'sac', [0, 1.46, 0.02], [0.55, 0, 0.18]); // the head, fallen forward and aside
      flesh(R, 'hd', 'feed-head', {
        field: head,
        lo: [-0.13, -0.24, -0.14],
        hi: [0.13, 0.18, 0.15],
        grid: 0.0185,
        most: 0.032,
        pos: [0, 0.13, 0],
        wears: C.skin,
        tone: sick,
      });
      // the brass reed grown from the mouth, and what it stands in
      const reed = soft([[0, 0.065, 0.075], [0.01, 0.1, 0.16], [0.025, 0.24, 0.29], [0.02, 0.4, 0.34], [0.0, 0.52, 0.35]], 8); // prettier-ignore
      R.tube('hd', reed, along([0.021, 0.024, 0.022, 0.024, 0.04], 8), 7, C.bronze);
      for (const q of [2, 5]) R.tor('hd', 0.028, 0.009, 5, 9, C.bronzeDk, { pos: reed[q], rot: [PI / 2 - 0.4, 0, 0] });
      for (const s of [-1, 1]) {
        // cables to the apex, a hook in each shoulder
        const c = soft([[s * 0.2, 1.36, 0], [s * 0.3, 1.52, -s * 0.03], [s * 0.42, 1.74, s * 0.06], [s * 0.4, 1.93, s * 0.12]], 6); // prettier-ignore
        R.tube('sac', c, 0.016, 6, C.cable);
        R.tor('sac', 0.045, 0.012, 5, 10, C.iron, { pos: [s * 0.2, 1.38, 0], rot: [0, 0.4, 0] });
      }
      const plain = R.lathe('sac', V2([[0.05, 0.05], [0.15, 0.42], [0.24, 0.75], [0.33, 1.08], [0.32, 1.32], [0.1, 1.48]]), 12, C.wrapA, { name: 'shroud' }); // prettier-ignore
      R.J.sacEchoes = R.echo(plain, 1, 0.08);
      plain.removeFromParent();
    },
    (p, J, R) => {
      const t = p.t,
        d = ease(clamp01(p.dead));
      J.sac.rotation.z = S(t * 0.9) * 0.025 * (1 - d);
      J.sac.rotation.x = S(t * 0.7) * 0.02;
      J.sac.scale.set(1 + 0.025 * S(t * 3) * (1 - d), (1 - 0.5 * d) * (1 + 0.02 * S(t * 3 + 1)), 1 + 0.025 * S(t * 3) * (1 - d));
      J.sac.position.y = 0.15 - 0.15 * d;
      J.hd.rotation.x = 0.55 + 0.05 * S(t * 1.3);
      R.ring(J.sacEchoes, d > 0 ? 0 : Math.max(0, S(t * 2.2) - 0.7) * 3 + (p.flash || 0));
      J.rig.rotation.z = d * 0.1;
    },
    { sculpted: 'feeder' },
  );
}
