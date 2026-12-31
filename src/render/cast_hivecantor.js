// THE HIVE CANTOR, SCULPTED (2026-12-31; the design is of 2026-12-23): the nest where her head was.
/**
 * A wasps' nest has grown where her head was, as big as a pulpit, lapped paper over lapped paper, with an amber light in every hole; and it conducts.
 * What is left of her face looks out of the largest hole, eyes shut, mouth open: she only listens. Under it hangs a child's thin body, and under that
 * the long banded belly of a wasp with the sting curled forward. One arm is up, one is out, as a conductor's are, and they beat time. The choir's
 * threads run from her ten fingertips (the view draws them from the `tip` joints). To draw a ring she lifts both hands and the whole nest swells.
 */
import * as THREE from 'three';
import { makeCreature, ease, clamp01 } from './choir_kit.js';
import { cellsOf } from './choir_cells.js';
import { ball, carve, egg, melt, rod, smooth } from './figurekit.js';
import { cloth, flesh, lerp, times } from './flesh.js';
import { along, blade, both, face, flush, soft } from './anatomy.js';
import { reachFor } from './grasp.js';

const S = Math.sin,
  K = Math.cos,
  PI = Math.PI,
  mix = (a, b, k) => a + (b - a) * k,
  C = cellsOf('hivecantor'),
  ARM = 0.92,
  HC_HOVER = 1.1;

/** a torso no wider than a child's */
const trunk = (x, y, z) => {
  const ax = Math.abs(x);
  let d = egg(x, y, z, [0, 0.42, 0], [0.225, 0.215, 0.15]);
  d = melt(d, rod(x, y, z, [0, 0.0, 0], [0, 0.25, 0], 0.095, 0.1), 0.08);
  d = melt(d, rod(ax, y, z, [0.03, 0.58, 0], [0.22, 0.56, 0], 0.055, 0.058), 0.05);
  d = melt(d, rod(x, y, z, [0, 0.55, 0], [0, 0.72, 0], 0.07, 0.06), 0.04);
  d = melt(d, rod(ax, y, z, [0.02, 0.585, 0.08], [0.18, 0.605, 0.03], 0.015, 0.013), 0.02);
  d = carve(d, egg(x, y, z, [0, 0.2, 0.15], [0.11, 0.1, 0.07]), 0.05);
  const rib = Math.max(0, S((y - ax * 0.5) * 66 + 0.6)) * smooth(0.02, 0.06, ax) * smooth(0.22, 0.28, y) * smooth(0.56, 0.5, y);
  return d - 0.017 * rib - 0.012 * Math.max(0, S(y * 70)) * smooth(0.03, 0.01, ax) * smooth(-0.02, -0.07, z);
};
const upper = (x, y, z) => melt(rod(x, y, z, [0, 0.0, 0], [0, -ARM, 0], 0.062, 0.042), egg(x, y, z, [0, -0.3, 0.01], [0.064, 0.24, 0.06]), 0.04);
const fore = (x, y, z) => {
  let d = melt(rod(x, y, z, [0, 0, 0], [0, -ARM, 0], 0.046, 0.03), egg(x, y, z, [0, -0.2, 0.005], [0.054, 0.2, 0.05]), 0.03);
  return melt(d, ball(x, y, z, [0, 0, -0.012], 0.052), 0.015);
};
/** where finger `f` of five ends (the threads hang from there), and where it bends */
const tip = (f) => {
  const sp = (f - 2) * 0.075,
    L = 0.3 + 0.07 * (2 - Math.abs(f - 2));
  return { sp, L, end: [sp * 1.7, -ARM - 0.06 - L, 0.1 + 0.02 * Math.abs(f - 2)] };
};
const palm = (x, y, z) => {
  let d = egg(x, y, z, [0, -ARM - 0.02, 0], [0.066, 0.11, 0.04]);
  for (let f = 0; f < 5; f++) d = melt(d, rod(x, y, z, [0, -ARM, 0], [tip(f).sp * 0.7, -ARM - 0.1, -0.004], 0.03, 0.026), 0.02);
  return d;
};
/** a finger: long bones between swollen knuckles, a nail like a thorn */
const finger = (f) => {
  const { sp, L, end } = tip(f),
    y = -ARM - 0.06,
    at = (k, x, z) => [x, y - L * k, z];
  return [
    at(0.02, sp * 0.65, -0.002),
    at(0.2, sp * 0.95, -0.012),
    at(0.4, sp * 1.22, -0.022),
    at(0.5, sp * 1.32, -0.02),
    at(0.6, sp * 1.42, -0.004),
    at(0.74, sp * 1.54, 0.03),
    at(0.84, sp * 1.62, 0.058),
    end,
  ];
};
const THICK = [0.024, 0.0185, 0.019, 0.0265, 0.0185, 0.0215, 0.015, 0.003];
/** the shells: height, radius, depth, and how far off the plumb line: nothing a wasp builds is straight */
const SHELLS = [
  [1.17, 0.17, 0.3, 0.03, -0.04],
  [1.0, 0.32, 0.32, -0.02, -0.03],
  [0.79, 0.44, 0.34, 0.03, -0.05],
  [0.55, 0.48, 0.34, -0.02, -0.05],
  [0.32, 0.45, 0.32, 0.03, -0.04],
  [0.13, 0.29, 0.3, 0.0, 0.0],
];
/** the holes of shell `i`: [angle, size], none before her window */
const holes = (i) => {
  const m = [0, 3, 4, 5, 4, 3][i],
    list = [];
  for (let k = 0; k < m; k++) {
    const a = ((k + 0.5) / m) * PI * 2 + i * 0.4;
    if (i > 1 && i < 5 && Math.abs(Math.atan2(S(a), K(a))) < 0.75) continue;
    list.push([a, 0.06 + 0.03 * ((k + i) % 2)]);
  }
  return list;
};
/** paper: chewed, laid on in half moons, each row over the one under it */
const paper = (i) => {
  const [high, r, h, ox, oz] = SHELLS[i];
  return (x, y, z) => {
    const q = Math.hypot(x, z),
      a = Math.atan2(x, z),
      t = clamp01((y / h + 0.42) / 1.04),
      row = (0.62 - y / h) * 2.1 + 0.42 * Math.abs(S(a * (3 + (i % 2)) + i + Math.floor((0.62 - y / h) * 2.1) * 1.3)),
      lap = row - Math.floor(row),
      R = r * (1.09 - 0.1 * t - (i ? 0.42 : 0.95) * t ** (i ? 2.4 : 1.7)) * (1 + 0.03 * S(a * 3 + i)) + 0.045 * lap;
    let d = Math.max((q - R) * 0.82, y - h * 0.6, -h * 0.44 - y + 0.018 * S(a * 9 + i * 2));
    if (!i) d = melt(d, rod(x, y, z, [0, 0.1, 0], [0.03, h * 1.2, 0], 0.09, 0.034), 0.05); // it goes on building
    return i > 1 && i < 5 ? carve(d, egg(x, y, z, [-ox, 0.53 - high, 0.58 - oz], [0.235, 0.33, 0.24]), 0.02) : d; // (room for her window)
  };
};
const chewed = (i) => {
  const [, , h] = SHELLS[i];
  return (x, y, z, n, shut) => {
    const a = Math.atan2(x, z),
      row = (0.62 - y / h) * 2.1 + 0.42 * Math.abs(S(a * (3 + (i % 2)) + i + Math.floor((0.62 - y / h) * 2.1) * 1.3)),
      lap = row - Math.floor(row),
      hue = [1.2, 1.06, 0.92, 1.12][(Math.floor(row) + i) & 3];
    return lerp(times([1.05, 1.0, 0.94], hue * (0.72 + 0.4 * lap)), [0.3, 0.2, 0.16], 0.85 * smooth(0.2, 0.9, shut));
  };
};
/** the hole she looks out of */
const pane = (x, y, z) => {
  const q = Math.hypot(x / 0.88, y / 1.22);
  let d = Math.hypot(q - 0.27, z * 0.9) - 0.055 - 0.012 * S(Math.atan2(x, y) * 7 + z * 20);
  return Math.min(d, egg(x, y, z, [0, 0, -0.06], [0.25, 0.34, 0.07])) * 0.85;
};
const MASK = face({ s: 1.42, brow: 0.9, nose: 0.9, cheek: 1.1, hollow: 1.3, mouth: 1.7, ears: 0, long: 1.12, wide: 0.9, eye: [0.036, 0.004, 0.02] });
const mask = (x, y, z) => {
  let d = MASK.field(x, y, z);
  for (const s of [-1, 1]) {
    d = melt(d, egg(x, y, z, [s * MASK.eye[0], MASK.eye[1], MASK.eye[2] - 0.008], [0.03, 0.021, 0.02]), 0.006); // the lids are closed
    d +=
      0.004 *
      smooth(0.004, 0, Math.abs(y - MASK.eye[1] + 0.007 - 5 * (x - s * MASK.eye[0]) ** 2)) *
      smooth(0.03, 0.024, Math.abs(x - s * MASK.eye[0])) *
      smooth(0.06, 0.1, z);
  }
  return d;
};
const wept = (x, y, z, n, shut) => {
  const run =
    smooth(0.011, 0.004, Math.abs(Math.abs(x) - MASK.eye[0] - 0.004 * S(y * 60))) * smooth(MASK.eye[1] - 0.01, MASK.eye[1] - 0.03, y) * smooth(-0.13, -0.05, y);
  return lerp(lerp([1.15, 1.1, 1.05], [0.5, 0.36, 0.34], 0.85 * smooth(0.12, 0.8, shut)), [0.35, 0.12, 0.05], 0.8 * run).map(
    (v, i) => v * flush(MASK, 0.4)(x, y, z)[i],
  );
};
const pale = (x, y, z, n, shut) => lerp([1.12, 1.08, 1.04], [0.45, 0.36, 0.42], 0.85 * smooth(0.12, 0.8, shut));
/** @type {[number, number, number][]} */
const AB = [[0.09, 0.2, 0.36], [0.2, 0.275, 0.38], [0.275, 0.285, 0.39], [0.28, 0.24, 0.38], [0.235, 0.165, 0.36], [0.16, 0.07, 0.34]]; // prettier-ignore
/** a ring of a wasp: swollen, its hind edge standing over the next one, bristles all round the edge */
const belly =
  ([r0, r1, h]) =>
  (x, y, z) => {
    const q = Math.hypot(x, z * 1.04),
      t = clamp01(-y / h),
      a = Math.atan2(x, z),
      r = mix(r0 * 0.85, r1 * 1.1, t ** 0.8) + 0.028 * S(PI * t) + 0.012 * smooth(0.8, 1, t) - 0.012 * smooth(0.06, 0, Math.abs(t - 0.42));
    return Math.max((q - r) * 0.9, y - 0.03, -h * 1.03 - y - 0.02 * Math.max(0, S(a * 14)));
  };

export function hivecantor(tex) {
  return makeCreature(
    tex,
    (R) => {
      R.joint('body', null, [0, 0, 0]);
      R.joint('waist', 'body', [0, 1.83, 0]);
      R.J.waist.scale.setScalar(0.92);
      flesh(R, 'waist', 'hc-trunk', {
        field: trunk,
        lo: [-0.31, -0.11, -0.18],
        hi: [0.31, 0.8, 0.18],
        grid: 0.026,
        most: 0.055,
        axis: [0, 0],
        wears: C.skin,
        tone: pale,
      });
      // below the waist she is a wasp: six banded rings, each hung from the one above, the sting curled forward under her
      R.joint('ab0', 'waist', [0, 0.02, 0]);
      AB.forEach((q, i) => {
        if (i) R.joint('ab' + i, 'ab' + (i - 1), [0, -AB[i - 1][2] * 0.92, 0]);
        const r = Math.max(q[0], q[1]) * 1.25 + 0.04,
          h = q[2];
        flesh(R, 'ab' + i, 'hc-belly' + i, {
          field: belly(q),
          lo: [-r, -h - 0.06, -r],
          hi: [r, 0.06, r],
          grid: 0.052,
          most: 0.07,
          axis: [0, 0],
          wears: (x, y) => (y > -h * (0.42 + 0.05 * S(Math.atan2(x, 1) * 9)) ? C.nerveDk : C.stripe),
          tone: (x, y, z, n, shut) => times([1.15, 1.1, 1.0], (1 - 0.6 * shut) * (0.75 + 0.4 * smooth(-h * 0.4, -h, y))),
        });
        for (let k = 0; k < (R.light ? 0 : 9); k++) {
          const a = k * 0.698 + i,
            e = q[1] * 1.12;
          R.cone('ab' + i, 0.008, 0.09, 4, C.nerveDk, { pos: [S(a) * (e + 0.02), -h * 1.0, K(a) * (e + 0.02)], rot: [PI - K(a) * 0.7, 0, S(a) * 0.7] });
        }
      });
      const n = R.light ? 4 : 8;
      R.tube('ab5', soft([[0, -0.3, 0], [0, -0.44, 0.0], [0, -0.6, 0.03], [0, -0.73, 0.1]], n), along([0.06, 0.05, 0.028, 0.004], n), 8, C.iron); // prettier-ignore
      // THE NEST: six lapped shells, each its own joint, so that it breathes from the crown down
      R.joint('neck', 'waist', [0, 0.66, 0]);
      for (let i = 0; i < 7; i++) {
        const a = i * 0.898; // sinews that go up into it
        R.tube(
          'neck',
          [
            [S(a) * 0.06, -0.06, K(a) * 0.05],
            [S(a) * 0.065, 0.06, K(a) * 0.06],
            [S(a) * 0.14, 0.17, K(a) * 0.13],
          ],
          [0.024, 0.02, 0.03],
          5,
          i % 2 ? C.nerve : C.skin,
        );
      }
      R.joint('head', 'neck', [0, 0.1, 0.0]);
      SHELLS.forEach(([y, r, h, ox, oz], i) => {
        const j = 'ring' + i,
          w = r * 1.2 + 0.05;
        R.joint(j, 'head', [ox, y, oz]);
        flesh(R, j, 'hc-shell' + i, {
          field: paper(i),
          lo: [-w, -h * 0.55, -w],
          hi: [w, h * (i ? 0.68 : 1.4), w],
          grid: 0.054,
          most: i ? 0.1 : 0.05,
          axis: [0, 0],
          wears: i % 2 ? C.skin : C.shroud,
          tone: chewed(i),
        });
        for (const [a, e] of holes(i)) {
          // a hole with a lip of its own, and a light well inside it
          const at = (q) => [S(a) * q, -h * 0.05, K(a) * q],
            out = r * 1.03 + 0.02;
          R.lathe(
            j,
            [
              [e * 0.7, 0.05],
              [e * 1.1, 0.045],
              [e * 1.35, 0.0],
              [e * 1.5, -0.07],
            ]
              .map(([q, u]) => new THREE.Vector2(q, u))
              .reverse(),
            10,
            i % 2 ? C.shroud : C.skin,
            { pos: at(out), rot: [PI / 2, 0, -a] },
          );
          R.cyl(j, e * 0.95, e * 0.95, 0.03, 10, C.mouth, { pos: at(out + 0.005), rot: [PI / 2, 0, -a] });
          R.sph(j, e * 0.62, 8, 5, 'amber', { pos: at(out + 0.012), scale: [1, 1, 1] });
        }
      });
      // the window, and what is left of her in it
      R.joint('face', 'head', [0, 0.53, 0.46]);
      R.J.face.scale.setScalar(0.95);
      flesh(R, 'face', 'hc-window', {
        field: pane,
        lo: [-0.32, -0.42, -0.15],
        hi: [0.32, 0.42, 0.08],
        grid: 0.036,
        most: 0.06,
        wears: (x, y, z) => (z < 0.02 && Math.hypot(x / 0.88, y / 1.22) < 0.235 ? C.mouth : C.shroud),
        tone: (x, y, z, m, shut) => times([1.05, 1, 0.95], 1 - 0.6 * shut),
      });
      R.tor('face', 0.235, 0.014, 4, 26, 'amber', { pos: [0, 0, 0.035], scale: [0.86, 1.23, 1], name: 'lit' });
      R.joint('mask', 'face', [0, 0.02, 0.05]);
      flesh(R, 'mask', 'hc-mask', {
        field: mask,
        lo: [-0.15, -0.23, -0.17],
        hi: [0.15, 0.22, 0.18],
        grid: 0.0195,
        most: 0.031,
        pos: [0, 0, -0.045],
        wears: C.bone,
        tone: wept,
      });
      R.sph('mask', 0.026, 9, 6, 'glow', { pos: [0, 0.115, 0.09], name: 'third' });
      // the arms, very long, in torn sleeves; ten long fingers
      for (const [q, s] of both('armA', 'armB')) {
        R.joint(q, 'waist', [s * 0.22, 0.56, 0]);
        R.joint(q + 'M', q, [0, -ARM, 0]);
        flesh(R, q, 'hc-upper', { field: upper, lo: [-0.08, -ARM - 0.06, -0.08], hi: [0.08, 0.08, 0.08], grid: 0.038, most: 0.06, wears: C.skin, tone: pale });
        flesh(R, q + 'M', 'hc-fore', {
          field: fore,
          lo: [-0.07, -ARM - 0.05, -0.08],
          hi: [0.07, 0.07, 0.07],
          grid: 0.05,
          most: 0.05,
          wears: C.skin,
          tone: pale,
        });
        flesh(R, q + 'M', 'hc-hand', {
          field: palm,
          lo: [-0.12, -ARM - 0.17, -0.07],
          hi: [0.12, -ARM + 0.11, 0.07],
          grid: 0.026,
          most: 0.036,
          wears: C.bone,
          tone: pale,
        });
        for (let i = 0; i < 4; i++) {
          const a = i * 1.571 + 0.3,
            l = 0.42 + 0.13 * ((i * 3) % 4) * 0.5;
          cloth(R, q + 'M', 'hc-sleeve' + i, {
            ...blade({ len: l, w: 0.075, bend: 0.06, torn: 0.26, cup: 0.7, blunt: 0.75, seed: i }),
            nu: 3,
            nv: 4,
            pos: [S(a) * 0.055, 0.05, K(a) * 0.055],
            rot: [0, a, 0],
            wears: i % 3 ? C.shroud : C.skinDk,
            tone: (u, v) => times([1.1, 1.05, 1], 0.5 + 0.6 * v),
          });
        }
        for (let f = 0; f < 5; f++) {
          R.tube(q + 'M', finger(f), THICK, R.light ? 4 : 6, C.bone);
          R.joint('tip' + (s < 0 ? 'A' : 'B') + f, q + 'M', tip(f).end);
        }
      }
    },
    (p, J) => {
      const t = p.t,
        d = ease(clamp01(p.dead)),
        a = p.attack,
        beat = p.beat ?? 0,
        up = a > 0 ? (a < 0.55 ? ease(a / 0.55) : 1) : 0,
        live = 1 - d,
        sway = S(t * 0.9);
      J.body.position.y = (sway * 0.03 - 0.2 * up) * live; // (she sinks a little as the sting comes round)
      J.body.rotation.z = 0.05 * S(t * 0.55) * live;
      J.waist.rotation.set(-0.06 - 0.1 * up, 0.12 * S(t * 0.4) * live, (-0.09 + 0.05 * S(t * 0.8)) * live); // the hip out to one side, the shoulders back over it
      for (let i = 0; i < 6; i++)
        // the abdomen hangs back, then curls under; it pumps as a wasp's does, and the sting comes up with the hands
        J['ab' + i].rotation.set(
          (i === 0 ? 0.28 : -0.1 - 0.035 * i - 0.05 * S(t * 2.2 - i * 0.5) - 0.04 * up) * (1 - 0.7 * d),
          0,
          (i ? 0.02 : 0.08) * S(t * 0.8 - i * 0.5),
        );
      J.neck.rotation.set(0.04 - 0.14 * up, 0, 0.1 * live);
      J.head.rotation.set(0.05 + 0.04 * S(t * 0.7) - 0.1 * beat * live, 0.12 * S(t * 0.4), 0.06 * S(t * 0.5));
      for (let i = 0; i < 6; i++) {
        const k = 1 + (0.012 * S(t * 1.8 - i * 0.7) + 0.06 * beat * S(PI * clamp01(beat * 1.4 - i * 0.06)) + (0.07 + 0.03 * S(t * 16 - i)) * up) * live;
        J['ring' + i].scale.set(k, 1 - 0.25 * d, k);
        J['ring' + i].rotation.set(0, 0.05 * S(t * 0.35 + i), (i % 2 ? 0.07 : -0.05) + 0.02 * S(t * 0.9 - i * 0.6));
      }
      J.face.position.z = 0.46 + 0.04 * up + 0.03 * beat * live;
      J.mask.rotation.set(-0.12 - 0.25 * up, 0.1 * S(t * 0.6), 0.14 + 0.05 * S(t * 0.5));
      J.lit.scale.set(0.86, 1.23, 1).multiplyScalar(d > 0.4 ? 0.001 : 1 + 0.06 * beat);
      J.third.scale.setScalar(Math.max(0.001, (0.8 + 0.2 * S(t * 2) + 0.8 * beat + 1.2 * up) * (1 - 1.05 * d)));
      if (d === 0) {
        // she conducts: the high hand gives the beat, the low one holds the line; both go up to draw a ring
        const dip = 0.28 * beat,
          tr = 0.03 * S(t * 15) * up;
        reachFor(
          J,
          'armA',
          J.waist,
          [mix(-1.35 + 0.1 * S(t * 0.8), -1.0, up), mix(0.2 + 0.12 * S(t * 0.8 + 1) - 0.4 * dip, 1.95, up) + tr, mix(0.62, 0.35, up)],
          { a: ARM, b: ARM, twist: 0.5 },
        );
        reachFor(J, 'armB', J.waist, [mix(1.0 + 0.12 * S(t * 1.6), 1.0, up), mix(1.32 + 0.1 * S(t * 0.8) - dip, 1.95, up) - tr, mix(0.6, 0.35, up)], {
          a: ARM,
          b: ARM,
          twist: -0.9,
        });
      } else {
        J.armA.rotation.set(-0.15, 0, -1.2 * d);
        J.armB.rotation.set(-0.15, 0, 0.9 * d);
        J.armAM.rotation.set(-0.2, 0, 0);
        J.armBM.rotation.set(-0.2, 0, 0);
      }
      J.rig.rotation.x = -d * 1.5;
    },
    {
      sculpted: 'hivecantor',
      maxLift: 5,
      afterGround: (p, J) => {
        J.rig.position.y += (HC_HOVER + 0.02 * S(p.t * 1.7)) * (1 - ease(clamp01(p.dead)));
      },
    },
  );
}
