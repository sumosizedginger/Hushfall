// THE CHORISTER, SCULPTED (2026-12-31; the design is of 2026-12-23 and did not change): four horns where the head was. The head is in its hands.
/**
 * Whoever wanted a choir needed throats, not faces. They cut it off at the ruff and four brass horns grew out of the windpipe; the boy's own head is
 * held out in front, and it still mouths the words. The horns light one after the other in the order they fire.
 */
import * as THREE from 'three';
import { makeCreature, humanoidPose, ease, clamp01 } from './choir_kit.js';
import { cellsOf } from './choir_cells.js';
import { reachFor } from './grasp.js';
import { carve, egg, melt, rod, smooth } from './figurekit.js';
import { cloth, flesh, lerp, times } from './flesh.js';
import { along, both, face, fingerTips, flush, hand, shoe, soft } from './anatomy.js';

const S = Math.sin,
  K = Math.cos,
  PI = Math.PI,
  C = cellsOf('chorister'),
  V2 = (pts) => pts.map(([r, y]) => new THREE.Vector2(r, y));
// where each horn's mouth points: x, y, z of its end from the collar, its size
const HORNS = [
  [-0.33, 0.34, 0.2, 0.17],
  [0.1, 0.48, 0.12, 0.2],
  [0.38, 0.24, 0.24, 0.155],
  [-0.05, 0.2, 0.4, 0.145],
];

const thigh = (x, y, z) => rod(x, y, z, [0, 0, 0], [0, -0.49, 0], 0.075, 0.052) + 0.006 * S(y * 50 + 2 * S(x * 30));
const shin = (x, y, z) =>
  melt(rod(x, y, z, [0, 0, 0], [0, -0.42, 0], 0.052, 0.036), egg(x, y, z, [0, -0.12, -0.014], [0.05, 0.11, 0.05]), 0.03) + 0.005 * S(y * 64);
const SHOE = shoe({ s: 0.82, up: 0.045 });
/** thin, and stooped by the weight in front of it */
const chest = (x, y, z) => {
  const ax = Math.abs(x);
  let d = egg(x, y, z / 0.82, [0, 0.3, 0], [0.2, 0.36, 0.2]);
  d = melt(d, rod(ax, y, z, [0.05, 0.57, -0.01], [0.225, 0.545, 0], 0.075, 0.07), 0.07);
  return d + 0.006 * S(Math.atan2(x, z) * 11 + y * 4);
};
/** the stump: what they left of his neck, and what has been pushed into it */
const stump = (x, y, z) => {
  const a = Math.atan2(x, z);
  let d = rod(x, y, z, [0, -0.14, 0.0], [0, 0.015 + 0.012 * S(a * 5), 0.0], 0.088, 0.078);
  d = Math.max(d, y - 0.02 - 0.014 * S(a * 7 + 1));
  for (const [hx, hy] of HORNS) d = melt(d, rod(x, y, z, [hx * 0.12, -0.04, -0.02], [hx * 0.3, 0.06 + hy * 0.12, -0.05], 0.058, 0.05), 0.028); // the skin has crept up them
  return d;
};
const sleeve = (x, y, z) => rod(x, y, z, [0, 0.01, 0], [0, -0.33, 0], 0.082, 0.058) + 0.008 * S(y * 44 + 2 * S(x * 24 + z * 13));
const fore = (x, y, z) => {
  let d = rod(x, y, z, [0, 0.01, 0], [0, -0.34, 0], 0.04, 0.026);
  d = melt(d, egg(x, y, z, [0, -0.09, 0], [0.045, 0.09, 0.043]), 0.025);
  return melt(d, rod(x, y, z, [0.02, -0.12, 0.024], [0.008, -0.33, 0.016], 0.008, 0.007), 0.014);
};
const PAW = { s: 0.98, curl: 0.3, bony: 0.8, fat: 1.15, spread: 0.12, long: 1.15 };
const FACE = face({ s: 1.04, brow: 0.7, nose: 0.85, cheek: 1.1, hollow: 1.3, mouth: 0.35, ears: 1.2, eye: [0.036, 0.006, 0.02], jaw: false });
/** his own head: a boy's, the parting still wet, cut off under the jaw */
const own = (x, y, z) => {
  let d = FACE.field(x, y, z);
  d = melt(d, rod(x, y, z, [0, -0.06, -0.025], [0, -0.155 + 0.01 * S(Math.atan2(x, z) * 5), -0.03], 0.055, 0.05), 0.03);
  return d;
};
/** hair, combed flat with water */
const hair = (x, y, z) => {
  const part = smooth(0.012, 0.0, Math.abs(x - 0.028)) * smooth(0.06, 0.1, y);
  let d = egg(x, y, z, [0, 0.05, -0.02], [0.093, 0.108, 0.109]) + 0.0035 * S(x * 150 + 3 * S(z * 24)) + 0.009 * part;
  d = Math.max(d, 0.012 - egg(x, y, z, [0.0, -0.06, 0.075], [0.084, 0.135 + 0.2 * Math.max(0, x), 0.09]));
  return Math.max(d, -0.03 + 0.35 * z - y);
};
const chin = (x, y, z) => {
  const ax = Math.abs(x);
  let d = rod(ax, y, z, [0.06, 0.02, -0.03], [0.024, -0.062, 0.042], 0.017, 0.019);
  d = melt(d, rod(ax, y, z, [0, -0.072, 0.052], [0.024, -0.062, 0.042], 0.024, 0.02), 0.018);
  d = melt(d, egg(x, y, z, [0, -0.045, 0.008], [0.052, 0.032, 0.05]), 0.024);
  return carve(d, egg(x, y, z, [0, -0.018, 0.034], [0.033, 0.026, 0.046]), 0.008);
};
const pale = (x, y, z, n, shut) => lerp([1.1, 1.08, 1.06], [0.62, 0.48, 0.6], 0.85 * smooth(0.15, 0.85, shut));
const linen = (x, y, z) => times([1.06, 1.05, 1.02], 0.7 + 0.35 * smooth(-0.1, 0.5, y));

/** the turn that threads a ring on a pipe going from `a` to `b` */
const ringAt = (a, b) => {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(),
    e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), d));
  return [e.x, e.y, e.z];
};

/** what ran down him when they did it, in five runs of their own length */
const bled = (x, y) =>
  Math.max(
    0,
    ...[
      [-0.085, 0.3],
      [-0.045, 0.12],
      [0.0, -0.02],
      [0.04, 0.17],
      [0.085, 0.34],
    ].map(([q, end]) => smooth(0.024, 0.012, Math.abs(x - q - 0.008 * S(y * 23 + q * 40))) * smooth(end - 0.05, end + 0.05, y)),
  );

export function chorister(tex) {
  return makeCreature(
    tex,
    (R) => {
      R.joint('hips', null, [0, 1.0, 0]);
      for (const [n, s] of both('legA', 'legB')) {
        R.joint(n, 'hips', [s * 0.1, 0, 0]);
        R.joint(n + 'M', n, [0, -0.49, 0]);
        flesh(R, n, 'chor-thigh', { field: thigh, lo: [-0.11, -0.57, -0.11], hi: [0.11, 0.1, 0.11], grid: 0.046, wears: C.robeDk });
        flesh(R, n + 'M', 'chor-shin', { field: shin, lo: [-0.08, -0.48, -0.09], hi: [0.08, 0.08, 0.08], grid: 0.036, most: 0.056, wears: C.robeDk });
        R.joint(n + 'F', n + 'M', [0, -0.42, 0]);
        flesh(R, n + 'F', 'chor-shoe', {
          field: SHOE,
          pos: [0, -0.033, 0],
          lo: [-0.08, -0.07, -0.08],
          hi: [0.08, 0.13, 0.21],
          grid: 0.03,
          most: 0.042,
          wears: C.chitinDk,
          tone: () => [0.62, 0.6, 0.62],
        });
      }
      // the cassock, and the short white surplice over it
      cloth(R, 'hips', 'chor-cassock', {
        at: (u, v) => {
          const a = u * 2 * PI,
            d = 1 - v,
            r = 0.16 + 0.05 * d + 0.018 * S(a * 9 + 0.6 * S(a * 2)) * d;
          return [S(a) * r, 0.18 - 0.5 * d + 0.03 * Math.abs(S(a * 7)) * d * d, K(a) * r * 0.86];
        },
        round: true,
        nu: 27,
        nv: 2,
        thick: 0.012,
        wears: C.robeDk,
        tone: (u, v) => times([1, 1, 1], 0.55 + 0.35 * v + 0.25 * S(u * 2 * PI * 9)),
      });
      R.joint('spine', 'hips', [0, -0.05, 0]);
      flesh(R, 'spine', 'chor-chest', {
        field: chest,
        lo: [-0.33, -0.08, -0.22],
        hi: [0.33, 0.7, 0.22],
        grid: 0.064,
        most: 0.07,
        axis: [0, 0],
        wears: C.robe,
        tone: (x, y, z) => lerp(linen(x, y, z), [0.75, 0.12, 0.12], z > 0 ? bled(x, y) : 0),
      });
      cloth(R, 'spine', 'chor-surplice', {
        at: (u, v) => {
          const a = u * 2 * PI,
            d = 1 - v,
            r = 0.2 + 0.07 * d ** 1.1 + 0.022 * S(a * 8 + 1.2 * S(a * 3)) * d;
          return [S(a) * r, 0.36 - 0.46 * d - 0.035 * Math.abs(S(a * 11)) * d ** 3, K(a) * r * 0.84];
        },
        round: true,
        nu: 32,
        nv: 4,
        thick: 0.012,
        wears: C.robe,
        tone: (u, v) =>
          lerp(
            lerp(times([1.05, 1.04, 1.0], 0.78 + 0.22 * S(u * 2 * PI * 8 + 1.2 * S(u * 6 * PI))), [0.62, 0.56, 0.48], 0.75 * smooth(0.22, 0, v)),
            [0.75, 0.12, 0.12],
            K(u * 2 * PI) > 0 ? bled(0.24 * S(u * 2 * PI), 0.36 - 0.46 * (1 - v)) : 0,
          ),
      });
      // the stole, both ends of it, and what has run down between them
      for (const s of [-1, 1])
        cloth(R, 'spine', 'chor-stole' + s, {
          at: (u, v) => [
            s * (0.075 + 0.02 * (1 - v)) + (u - 0.5) * 0.075,
            0.56 - 0.62 * (1 - v),
            0.168 + 0.06 * (1 - v) ** 1.1 - 0.05 * smooth(0.8, 1, v) + 0.008 * S(v * 14 + s),
          ],
          nu: 1,
          nv: 6,
          thick: 0.012,
          wears: C.stole,
          tone: (u, v) => times([1.3, 1.2, 1.1], 0.75 + 0.3 * v),
        });
      // the ruff it was cut off at
      cloth(R, 'spine', 'chor-ruff', {
        at: (u, v) => {
          const a = u * PI * 2,
            f = S(a * 12);
          return [S(a) * (0.075 + 0.185 * v), 0.645 + 0.05 * v + 0.028 * f * v, K(a) * (0.075 + 0.175 * v)];
        },
        round: true,
        nu: 48,
        nv: 1,
        thick: 0.02,
        wears: C.robe,
        tone: (u, v) => lerp([1.0, 0.42, 0.4], [1.5, 1.48, 1.42], smooth(0.1, 0.7, v)),
      });
      // THE HORNS
      R.joint('neck', 'spine', [0, 0.64, 0]);
      flesh(R, 'neck', 'chor-stump', {
        field: stump,
        lo: [-0.2, -0.24, -0.16],
        hi: [0.21, 0.2, 0.12],
        grid: 0.044,
        most: 0.06,
        wears: C.skin,
        tone: (x, y, z, n, shut) => lerp(pale(x, y, z, n, shut), [0.95, 0.4, 0.42], smooth(0.09, 0.0, Math.abs(y - 0.02))),
      });
      HORNS.forEach(([x, y, z, r], i) => {
        const n = 'horn' + i,
          dir = new THREE.Vector3(x * 0.8, 0.1 + y * 0.35, 0.75).normalize(),
          e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir)),
          N = R.light ? 5 : 9,
          way = [[x * 0.12, -0.06, -0.02], [x * 0.42, y * 0.38, -0.1], [x * 0.8, y * 0.86, -0.1], [x * 0.98, y * 1.02, z * 0.45], [x, y, z]], // prettier-ignore
          pipe = soft(way, N),
          flare = [[r * 0.24, -0.02], [r * 0.27, 0.05], [r * 0.36, 0.11], [r * 0.56, 0.17], [r * 0.82, 0.212], [r, 0.23]]; // prettier-ignore
        R.tube('neck', pipe, along([0.042, 0.04, 0.036, 0.034, r * 0.24], N), 6, C.horn);
        for (const q of R.light ? [3] : [3, 5, 8])
          R.tor('neck', 0.04, 0.011, 4, 9, C.hornDk, { pos: pipe[q], rot: ringAt(pipe[q - 1], pipe[Math.min(N, q + 1)]) });
        R.joint(n, 'neck', [x, y, z], [e.x, e.y, e.z]);
        R.lathe(n, V2(flare), 26, C.horn);
        R.lathe(n, V2(flare.map(([q, h]) => [Math.max(0.001, q - 0.012), h - 0.002])), 14, C.hornDk, { inside: true });
        R.tor(n, r, 0.0135, 6, 26, C.horn, { pos: [0, 0.23, 0], rot: [PI / 2, 0, 0] });
        R.sph(n, r * 0.42, 9, 6, 'glow', { pos: [0, 0.13, 0], name: 'note' + i });
        // the valves, three to a horn, and a loop of pipe
        if (i !== 3) {
          for (const q of [-1, 0, 1]) {
            const p = pipe[Math.round(N * 0.6)];
            R.cyl('neck', 0.013, 0.013, 0.08, 6, C.hornDk, { pos: [p[0] + q * 0.032, p[1] + 0.035, p[2] - 0.035] });
            R.sph('neck', 0.016, 6, 4, C.bone, { pos: [p[0] + q * 0.032, p[1] + 0.078, p[2] - 0.035], scale: [1, 0.5, 1] });
          }
          if (!R.light) R.tor('neck', 0.062, 0.013, 5, 12, C.horn, { pos: [x * 0.62, y * 0.62 - 0.02, -0.13], rot: [0, 0.4 * x, 0], scale: [0.7, 1.2, 1] });
        }
      });
      for (const [n, s] of both('armA', 'armB')) {
        R.joint(n, 'spine', [s * 0.23, 0.56, 0]);
        R.joint(n + 'M', n, [0, -0.32, 0]);
        flesh(R, n, 'chor-sleeve', {
          field: sleeve,
          lo: [-0.12, -0.42, -0.12],
          hi: [0.12, 0.12, 0.12],
          grid: 0.042,
          most: 0.062,
          wears: C.robe,
          tone: () => [1, 0.99, 0.96],
        });
        cloth(R, n, 'chor-cuff', {
          at: (u, v) => {
            const a = u * PI * 2,
              d = 1 - v,
              r = 0.075 + 0.105 * d + 0.015 * S(a * 6) * d;
            return [S(a) * r, -0.12 - 0.24 * d - 0.1 * d * d * smooth(0.5, -1, K(a)), K(a) * r];
          },
          round: true,
          nu: 18,
          nv: 4,
          thick: 0.011,
          wears: C.robe,
          tone: (u, v) => times([1.1, 1.08, 1.05], 0.72 + 0.32 * v),
        }); // a choirboy's wide sleeve
        flesh(R, n + 'M', 'chor-fore', { field: fore, lo: [-0.07, -0.39, -0.07], hi: [0.07, 0.07, 0.07], grid: 0.029, most: 0.044, wears: C.skin, tone: pale });
        const o = { ...PAW, thumb: -s };
        flesh(R, n + 'M', 'chor-hand' + s, {
          field: hand(o),
          lo: [-0.12, -0.29, -0.06],
          hi: [0.12, 0.05, 0.17],
          grid: 0.0165,
          most: 0.025,
          pos: [0, -0.33, 0],
          wears: C.skin,
          tone: pale,
        });
        for (const [[x, y, z], [, dy, dz]] of fingerTips(o))
          R.cone(n + 'M', 0.0075, 0.03, 4, C.bone, { pos: [x, y - 0.33 + dy * 0.012, z + dz * 0.012], rot: [Math.atan2(dz, dy), 0, 0] });
      }
      // ITS HEAD, in its hands
      R.joint('head', 'spine', [0, 0.24, 0.42]);
      flesh(R, 'head', 'chor-face', {
        field: own,
        lo: [-0.13, -0.19, -0.14],
        hi: [0.13, 0.17, 0.15],
        grid: 0.0185,
        most: 0.03,
        pos: [0, 0.05, 0],
        wears: C.skin,
        tone: (x, y, z, n, shut) => {
          const c = pale(x, y, z, n, shut).map((v, i) => v * flush(FACE, 1.15)(x, y, z)[i]);
          return lerp(c, [0.9, 0.3, 0.32], smooth(-0.115, -0.145, y));
        },
      });
      flesh(R, 'head', 'chor-hair', {
        field: hair,
        lo: [-0.12, -0.08, -0.16],
        hi: [0.12, 0.18, 0.12],
        grid: 0.027,
        most: 0.03,
        pos: [0, 0.05, 0],
        wears: C.hornDk,
        tone: () => [0.75, 0.68, 0.7],
      });
      for (const s of [-1, 1]) R.sph('head', 0.0195, 8, 6, 'glow', { pos: [s * FACE.eye[0], 0.05 + FACE.eye[1], FACE.eye[2] + 0.004] });
      for (const [a, l] of [
        [0.5, 0.1],
        [2.4, 0.15],
        [4.3, 0.08],
      ])
        R.tube(
          'head',
          soft(
            [
              [S(a) * 0.03, -0.09, K(a) * 0.03 - 0.03],
              [S(a) * 0.036, -0.13, K(a) * 0.036 - 0.03],
              [S(a) * 0.03, -0.11 - l, K(a) * 0.02 - 0.03],
            ],
            4,
          ),
          [0.011, 0.012, 0.011, 0.009, 0.004],
          5,
          C.mouth,
        );
      R.joint('jaw', 'head', [0, -0.03, 0.05]);
      flesh(R, 'jaw', 'chor-jaw', {
        field: chin,
        lo: [-0.09, -0.11, -0.06],
        hi: [0.09, 0.05, 0.09],
        grid: 0.019,
        most: 0.028,
        pos: [0, 0.012, -0.01],
        wears: C.skin,
        tone: pale,
      });
      R.sph('jaw', 0.027, 8, 6, C.mouth, { pos: [0, -0.012, 0.026], scale: [1.05, 0.7, 1.1] });
    },
    (p, J) => {
      const t = p.t,
        h = humanoidPose(p, J, { stoop: 0.05, lean: -0.1, headX: -0.05, jawOpen: 0.05, hipY: 1.0, leg: 0.96 }),
        a = p.attack > 0 ? 1 - h.rec : 0,
        d = ease(clamp01(p.dead)),
        read = p.awake ? 1 : 0.15; // the hold: both hands round it, held out at the chest; on the burst it is lifted to you
      J.legA.rotation.z = -0.13;
      J.legB.rotation.z = 0.13;
      const up = h.raise * a;
      J.armA.rotation.set(-0.2 * d, 0, -0.75 * d);
      J.armB.rotation.set(-0.3 * d, 0, 0.75 * d);
      J.armAM.rotation.set(-0.3 * d, 0, 0);
      J.armBM.rotation.set(-0.2 * d, 0, 0);
      J.head.position.set(0, 0.24 + 0.1 * up + 0.012 * S(t * 1.7) - 0.25 * d, 0.485 + 0.02 * up - 0.25 * d);
      // the palms under its cheeks, the elbows out: the way one carries a full bowl
      reachFor(J, 'armA', J.head, [-0.088, -0.06, -0.115], { a: 0.32, b: 0.35, twist: -1.35, w: 1 - d });
      reachFor(J, 'armB', J.head, [0.088, -0.06, -0.115], { a: 0.32, b: 0.35, twist: 1.35, w: 1 - d });
      J.jaw.rotation.x = 0.08 + read * (0.22 + 0.22 * S(t * 7) * S(t * 2.3)) + 0.45 * up; // it knows all the words
      J.neck.rotation.set(-0.06 + 0.05 * S(t * 1.1) - 0.12 * up - 0.75 * d, 0.1 * S(t * 0.7) * (1 - a), 0.1 + 0.04 * S(t * 0.9));
      for (let i = 0; i < 4; i++) {
        // the notes light in the order they are fired
        const lit = up * ease(clamp01((h.raise - 0.18 * i) * 3)),
          idle = 0.35 + 0.12 * read * Math.max(0, S(t * 2.6 - i * 1.5));
        J['note' + i].scale.setScalar(idle + 1.5 * lit * (0.85 + 0.15 * S(t * 40 + i)));
        J['horn' + i].scale.setScalar(1 + 0.22 * lit);
      }
    },
    { sculpted: 'chorister' },
  );
}
