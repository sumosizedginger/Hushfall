// THE CANTOR, SCULPTED (2026-12-31; the design is of 2026-12-23 and did not change): a woman nearly five metres tall, and it is not only her in there.
/**
 * She conducts, blindfolded, with two arms that have grown into tuning forks. A second pair of hands holds her gown shut. When she sings (`p.attack`)
 * they let go, the gown opens from the throat to the floor, and there is the choir: seven people, packed in tiers, a child at the top.
 */
import * as THREE from 'three';
import { makeCreature, humanoidPose, clamp01 } from './choir_kit.js';
import { cellsOf } from './choir_cells.js';
import { ball, carve, egg, melt, rod, smooth } from './figurekit.js';
import { castBell, cloth, flesh, lerp, times } from './flesh.js';
import { along, soft, both, face, fingerTips, flush, hand, shoe } from './anatomy.js';

const S = Math.sin,
  K = Math.cos,
  PI = Math.PI,
  C = cellsOf('cantor'),
  V2 = (pts) => pts.map(([r, y]) => new THREE.Vector2(r, y)),
  mix = (a, b, k) => a + (b - a) * k;

// ------------------------------------------------------------------------------------------------------------------------------------- the gown
const GOWN = [[0.02, 0.92], [0.3, 0.84], [0.9, 0.72], [1.6, 0.62], [2.25, 0.52], [2.7, 0.4], [2.95, 0.24]]; // prettier-ignore
const gownR = (y) => {
  const i = Math.max(
    1,
    GOWN.findIndex((q) => q[0] >= y),
  );
  return mix(GOWN[i - 1][1], GOWN[i][1], clamp01((y - GOWN[i - 1][0]) / (GOWN[i][0] - GOWN[i - 1][0])));
};
/** heavy cloth, from `a0` round to `a1`: folds that begin at the shoulder and stand out at the floor, the hem trodden to rags */
const drape = (a0, a1, folds, hem = 1) => ({
  at: (u, v) => {
    const a = mix(a0, a1, u),
      ragged = hem * (0.05 * Math.abs(S(a * 13)) + 0.035 * S(a * 29 + 1)),
      y = 0.02 + ragged * (1 - v) ** 4 + 2.93 * v,
      deep = (0.02 + 0.115 * (1 - v) ** 1.1) * (0.75 + 0.25 * S(a * 3 + 2)),
      w = S((a - a0) * folds + 0.5 * S(v * 5 + a * 2)),
      r = gownR(y) + deep * (Math.sign(w) * Math.abs(w) ** 0.8);
    return [S(a) * r, y, K(a) * r];
  },
  thick: 0.022,
});
const velvet = (a0, a1, folds) => (u, v, inside) => {
  if (inside) return [2.1, 1.1, 1.3];
  const w = 0.5 + 0.5 * S((a1 - a0) * u * folds + 0.5 * S(v * 5 + mix(a0, a1, u) * 2)); // (light on the ridges, night in the folds)
  return times(lerp([0.62, 0.56, 0.52], [1.25, 1.17, 1.22], smooth(0.0, 0.5, v)), 0.36 + 0.88 * w);
};
/** a border of brocade along an edge of it at angle `a` */
const border = (a, w) => ({
  at: (u, v) => {
    const b = a + (u - 0.5) * w,
      y = 0.03 + 2.9 * v,
      r = gownR(y) + 0.02 + 0.03 * (1 - v);
    return [S(b) * r, y, K(b) * r];
  },
  nu: 1,
  nv: 12,
  thick: 0.03,
  wears: C.trim,
});

// ------------------------------------------------------------------------------------------------------------------------------------ the choir
const TIERS = [
  [0.74, 0.5, [-0.33, 0, 0.33], 0.19],
  [1.26, 0.46, [-0.21, 0.22], 0.195],
  [1.74, 0.42, [0.02], 0.185],
  [2.17, 0.34, [-0.02], 0.15],
]; // prettier-ignore
const SINGERS = /** @type {any[][]} */ (TIERS).flatMap(([y, z, xs, r], k) =>
  xs.map((x, i) => ({ x, y: y + 0.06 * S(i * 2.4 + k), z: z - Math.abs(x) * 0.62 + 0.02, r, i, k })),
);
/** a fisherman, his wife, somebody old; the child is the second of them, smaller and rounder */
const FACES = [
  face({ s: 1.6, brow: 1.4, nose: 1.3, hollow: 1.3, mouth: 0.32, ears: 0, wide: 1.06, long: 1.02, eye: [0.036, 0.008, 0.019] }),
  face({ s: 1.6, brow: 0.6, nose: 0.75, hollow: 0.7, cheek: 0.9, mouth: 0.32, ears: 0, eye: [0.035, 0.004, 0.02] }),
  face({ s: 1.6, brow: 1.1, nose: 1.6, hollow: 1.9, cheek: 1.4, mouth: 0.3, ears: 0, long: 1.12, eye: [0.036, 0.008, 0.021] }),
];
const FINGERS = { s: 1.35, curl: 0.34, spread: 0.26, bony: 1, fat: 0.95, long: 1.2 };
/** what they are standing in: each other */
const press = (x, y, z) => {
  let d = 9;
  for (const q of SINGERS) {
    d = melt(d, rod(x, y, z, [q.x * 0.75, q.y - 0.42, q.z - 0.26], [q.x, q.y - 0.12, q.z - 0.06], 0.15 * (q.r / 0.19), 0.07 * (q.r / 0.19)), 0.07);
    d = melt(d, rod(Math.abs(x - q.x), y, z, [0.05, q.y - 0.26, q.z - 0.12], [0.19 * (q.r / 0.19), q.y - 0.33, q.z - 0.17], 0.05, 0.055), 0.05); // shoulders
  }
  return d + 0.012 * S(y * 38 + x * 11) * S(x * 27);
};

// ----------------------------------------------------------------------------------------------------------------------------------- the woman
const bust = (x, y, z) => {
  const ax = Math.abs(x);
  let d = rod(x, y, z / 0.82, [0, -0.02, 0], [0, 0.38, 0], 0.27, 0.19);
  d = melt(d, rod(ax, y, z, [0.08, 0.56, 0], [0.36, 0.55, 0], 0.12, 0.115), 0.12); // the shoulders, wide and square
  d = melt(d, rod(ax, y, z, [0.05, 0.05, 0.17], [0.13, 0.5, 0.1], 0.045, 0.04), 0.05); // the seams of the bodice
  return d + 0.007 * S(Math.atan2(x, z) * 14) * smooth(0.2, -0.05, y);
};
const upperArm = (x, y, z) =>
  melt(rod(x, y, z, [0, 0, 0], [0, -0.62, 0], 0.13, 0.085), ball(x, y, z, [0, -0.02, 0], 0.15), 0.06) +
  0.012 * S(y * 32 + 2 * S(x * 14 + z * 9)) * smooth(-0.6, -0.2, y);
const foreArm = (x, y, z) => {
  let d = rod(x, y, z, [0, 0.02, 0], [0, -0.56, 0], 0.078, 0.05);
  d = melt(d, egg(x, y, z, [0.008, -0.16, 0], [0.09, 0.17, 0.085]), 0.05);
  d = melt(d, rod(x, y, z, [0.045, -0.2, 0.05], [0.02, -0.6, 0.03], 0.016, 0.014), 0.03);
  return melt(d, rod(x, y, z, [-0.05, -0.2, 0.04], [-0.02, -0.6, 0.03], 0.015, 0.013), 0.03);
};
/** where the wrist was, the bone went on and split in two */
const fork = (x, y, z) => {
  const ax = Math.abs(x);
  let d = rod(x, y, z, [0, -0.5, 0], [0, -0.68, 0], 0.048, 0.052);
  d = melt(d, ball(x, y, z, [0, -0.62, 0], 0.064), 0.03);
  d = melt(d, Math.max(Math.abs(Math.hypot(x, y + 0.8) - 0.12) - 0.036, -0.79 - y, Math.abs(z) - 0.042), 0.025);
  const prong = Math.max(Math.abs(ax - 0.12 - 0.006 * S(y * 9)) - 0.036, Math.abs(z) - 0.042, y + 0.77, -1.33 - y);
  return melt(d, prong, 0.016);
};
const thin = (r0, r1, l) => (x, y, z) => {
  let d = rod(x, y, z, [0, 0, 0], [0, -l, 0], r0, r1);
  d = melt(d, egg(x, y, z, [0, -l * 0.28, 0.004], [r0 * 1.12, l * 0.24, r0 * 1.08]), 0.03);
  return melt(d, ball(x, y, z, [0, 0, -0.014], r0 * 1.04), 0.02);
};
const NAILS = { s: 1.5, curl: 0.62, spread: 0.16, bony: 1, fat: 0.92, long: 1.45 };
const throat = (x, y, z) => {
  const ax = Math.abs(x);
  let d = rod(x, y, z, [0, -0.12, 0], [0, 0.36, 0.0], 0.085, 0.066);
  d = melt(d, rod(ax, y, z, [0.03, -0.1, 0.07], [0.06, 0.32, 0.0], 0.02, 0.018), 0.022);
  return melt(d, egg(x, y, z, [0, 0.13, 0.07], [0.03, 0.045, 0.03]), 0.02);
};
const FACE = face({ s: 2.0, brow: 1.1, nose: 1.25, cheek: 1.5, hollow: 1.2, mouth: 0.4, ears: 0.8, long: 1.16, wide: 0.92, jaw: false });
const mask = (x, y, z) => {
  let d = FACE.field(x, y, z);
  d = melt(d, egg(x, y, z, [0, 0.17, -0.05], [0.15, 0.17, 0.17]), 0.05); // a high bald skull
  return Math.max(d, -0.16 - y);
};
const chin = (x, y, z) => {
  const ax = Math.abs(x);
  let d = rod(ax, y, z, [0.098, 0.05, -0.05], [0.045, -0.125, 0.07], 0.03, 0.034);
  d = melt(d, rod(ax, y, z, [0.0, -0.14, 0.092], [0.045, -0.125, 0.07], 0.046, 0.038), 0.03);
  d = melt(d, egg(x, y, z, [0, -0.08, 0.02], [0.1, 0.09, 0.09]), 0.05);
  return carve(d, egg(x, y, z, [0, -0.035, 0.07], [0.06, 0.055, 0.09]), 0.015);
};
const pale = (x, y, z, n, shut) => lerp([1.12, 1.08, 1.05], [0.66, 0.5, 0.62], 0.85 * smooth(0.15, 0.85, shut));

export function cantor(tex) {
  return makeCreature(
    tex,
    (R) => {
      R.joint('hips', null, [0, 1.0, 0]);
      for (const [n, s] of both('legA', 'legB')) {
        R.joint(n, 'hips', [s * 0.14, 0, 0]);
        R.joint(n + 'M', n, [0, -0.5, 0]);
        flesh(R, n, 'cant-thigh', { field: thin(0.1, 0.075, 0.5), lo: [-0.15, -0.6, -0.15], hi: [0.15, 0.13, 0.15], grid: 0.085, wears: C.robeDk });
        flesh(R, n + 'M', 'cant-shin', { field: thin(0.078, 0.055, 0.46), lo: [-0.12, -0.54, -0.12], hi: [0.12, 0.11, 0.12], grid: 0.075, wears: C.robeDk });
        R.joint(n + 'F', n + 'M', [0, -0.44, 0]);
        flesh(R, n + 'F', 'cant-shoe', {
          field: (x, y, z) => shoe({ s: 0.86, up: 0.09 })(x, y, z),
          lo: [-0.08, -0.08, -0.09],
          hi: [0.08, 0.12, 0.22],
          grid: 0.045,
          most: 0.06,
          wears: C.iron,
        });
      }
      cloth(R, 'hips', 'cant-back', {
        ...drape(1.0, PI * 2 - 1.0, 6.2),
        nu: R.light ? 56 : 36,
        nv: 9,
        pos: [0, -0.98, 0],
        wears: C.robe,
        tone: velvet(1.0, PI * 2 - 1.0, 6.2),
      });
      R.lathe(
        'hips',
        V2([
          [0.2, 2.9],
          [0.42, 2.3],
          [0.5, 1.5],
          [0.62, 0.6],
          [0.7, 0.04],
        ]),
        10,
        C.mouth,
        { pos: [0, -0.98, -0.1], scale: [1, 1, 0.72] },
      ); // the dark in there // prettier-ignore
      // the two halves of the front, each hung from the shoulder on its own side
      for (const [n, s] of both('curtA', 'curtB')) {
        R.joint(n, 'hips', [0, -0.98, 0]);
        const [a0, a1] = s > 0 ? [0.1, 1.11] : [-1.11, -0.1];
        cloth(R, n, 'cant-' + n, { ...drape(a0, a1, 8.5), nu: 11, nv: 10, wears: C.robe, tone: velvet(a0, a1, 8.5) });
        cloth(R, n, 'cant-hem' + s, border(s * 0.12, 0.1));
        for (const y of [2.9, 2.42, 1.95, 1.48, 1.0, 0.55]) {
          const r = gownR(y) + 0.03;
          R.sph(n, 0.042, 8, 6, C.bronze, { pos: [s * S(0.1) * r, y, K(0.1) * r], scale: [1, 1, 0.7] }); // the clasps, torn off their thread
          R.tor(n, 0.05, 0.01, 4, 9, C.bronzeDk, { pos: [s * S(0.13) * r, y, K(0.13) * r], rot: [0, s * 0.13, 0] });
        }
      }
      // THE CHOIR: three, two, one, and a child at the top
      R.joint('sing', 'hips', [0, -0.98, 0]);
      R.joint('mouths', 'sing', [0, 0, 0]);
      flesh(R, 'sing', 'cant-press', {
        field: press,
        lo: [-0.6, 0.1, -0.2],
        hi: [0.6, 2.25, 0.52],
        grid: 0.085,
        most: 0.13,
        wears: C.flesh,
        tone: (x, y, z) => times([1.0, 0.9, 0.95], 0.35 + 0.7 * smooth(0.05, 0.4, z)),
      });
      SINGERS.forEach(({ x, y, z, r, i, k }, q) => {
        const f = k === 3 ? 1 : [0, 1, 2, 2, 0, 1][q],
          F = FACES[f],
          at = r / 0.19,
          turn = [0.3 * x, x * 0.7, [0.1, -0.12, 0.06, 0.16, -0.1, 0.05, -0.18][q]];
        const [m] = flesh(R, 'sing', 'cant-face' + f, {
          field: F.field,
          lo: F.lo,
          hi: F.hi,
          grid: 0.038,
          most: 0.058,
          hidden: (a, b, c) => c < -0.09,
          pos: [x, y, z],
          rot: turn,
          wears: C.skin,
          tone: (a, b, c, n, shut) => pale(a, b, c, n, shut).map((v, j) => v * flush(F)(a, b, c)[j]),
        });
        m.scale.setScalar(at);
        const put = (v) =>
          new THREE.Vector3(...v)
            .multiplyScalar(at)
            .applyEuler(new THREE.Euler(turn[0], turn[1], turn[2]))
            .add(new THREE.Vector3(x, y, z))
            .toArray();
        for (const s of [-1, 1]) R.sph('sing', 0.026 * at, 6, 4, 'glow', { pos: put([s * F.eye[0], F.eye[1], F.eye[2] + 0.004]) });
        R.sph('mouths', r * 0.36, 8, 6, C.mouth, { pos: put([0, F.mouth[1] - 0.006, F.mouth[2] + 0.012]), scale: [0.78, 1.2, 0.6] });
        if (i % 2 === 0 && k < 3) {
          // hands, laid against whoever stands in front
          const o = { ...FINGERS, thumb: k % 2 ? 1 : -1 };
          flesh(R, 'sing', 'cant-press-hand' + o.thumb, {
            field: hand(o),
            lo: [-0.15, -0.31, -0.06],
            hi: [0.15, 0.06, 0.15],
            grid: 0.029,
            most: 0.05,
            pos: [x * 0.6 + (k % 2 ? -0.24 : 0.17), y - 0.2, z + 0.1],
            rot: [0.35 + PI * 0.92, 0.3, k % 2 ? 0.7 : -0.6],
            wears: C.skin,
            tone: pale,
          });
        }
      });
      R.joint('spine', 'hips', [0, 1.95, 0]);
      flesh(R, 'spine', 'cant-bust', {
        field: bust,
        lo: [-0.52, -0.22, -0.3],
        hi: [0.52, 0.76, 0.3],
        grid: 0.056,
        most: 0.09,
        axis: [0, 0],
        wears: C.robe,
        tone: (x, y) => times([1.15, 1.1, 1.12], 0.8 + 0.3 * smooth(-0.1, 0.5, y)),
      });
      for (let i = 0; i < 6; i++) R.sph('spine', 0.021, 7, 5, C.bronze, { pos: [0, 0.03 + i * 0.085, 0.222 - i * 0.0125], scale: [1, 1, 0.6] });
      // the ruff: it opens upward, a horn she stands in; starched, in pleats, a wire in its edge
      cloth(R, 'spine', 'cant-ruff', {
        at: (u, v) => {
          const a = u * PI * 2,
            f = S(a * 14),
            r = 0.12 + 0.35 * v ** 0.85 + 0.018 * f * v;
          return [S(a) * r, 0.56 + 0.36 * v ** 1.15 + 0.03 * f * v * (1 - 0.3 * v) - 0.08 * v * K(a), K(a) * r];
        },
        round: true,
        nu: R.light ? 80 : 42,
        nv: 3,
        thick: 0.014,
        wears: C.trim,
        tone: (u, v, inside) => times(inside ? [2.1, 2.05, 1.9] : [1.15, 1.12, 1.02], 0.62 + 0.45 * v),
      });
      for (const [n, s] of both('armA', 'armB')) {
        // the arms that beat the time end in tuning forks
        R.joint(n, 'spine', [s * 0.36, 0.56, 0]);
        R.joint(n + 'M', n, [0, -0.62, 0]);
        flesh(R, n, 'cant-upper', { field: upperArm, lo: [-0.2, -0.74, -0.2], hi: [0.2, 0.18, 0.2], grid: 0.06, most: 0.095, wears: C.robe });
        cloth(R, n, 'cant-sleeve', {
          at: (u, v) => {
            const a = u * PI * 2,
              d = 1 - v,
              r = 0.1 + 0.15 * d + 0.022 * S(a * 7) * d;
            return [S(a) * r, -0.3 - 0.36 * d - (0.16 + 0.05 * S(a * 12)) * d * d * smooth(0.6, -1, K(a)), K(a) * r];
          },
          round: true,
          nu: 22,
          nv: 4,
          thick: 0.016,
          wears: C.robeDk,
          tone: (u, v, inside) => (inside ? [2.4, 1.2, 1.4] : times([1.5, 1.4, 1.5], 0.75 + 0.35 * v)),
        });
        flesh(R, n + 'M', 'cant-fore', {
          field: foreArm,
          lo: [-0.12, -0.66, -0.12],
          hi: [0.12, 0.12, 0.12],
          grid: 0.042,
          most: 0.07,
          wears: C.skin,
          tone: pale,
        });
        flesh(R, n + 'M', 'cant-fork', {
          field: fork,
          lo: [-0.19, -1.36, -0.09],
          hi: [0.19, -0.44, 0.09],
          grid: 0.04,
          most: 0.06,
          wears: C.bone,
          tone: (x, y) => lerp([1.15, 1.1, 1.02], [1.0, 0.5, 0.46], smooth(-0.66, -0.52, y)),
        });
      }
      for (const [n, s] of both('handA', 'handB')) {
        // and the ones that hold the gown
        R.joint(n, 'spine', [s * 0.3, 0.3, 0.12]);
        R.joint(n + 'M', n, [0, -0.42, 0]);
        flesh(R, n, 'cant-thin', {
          field: thin(0.058, 0.044, 0.42),
          lo: [-0.09, -0.5, -0.1],
          hi: [0.09, 0.09, 0.09],
          grid: 0.042,
          most: 0.065,
          wears: C.skin,
          tone: pale,
        });
        flesh(R, n + 'M', 'cant-wrist', {
          field: thin(0.045, 0.031, 0.4),
          lo: [-0.07, -0.45, -0.08],
          hi: [0.07, 0.07, 0.07],
          grid: 0.034,
          most: 0.055,
          wears: C.skin,
          tone: pale,
        });
        const o = { ...NAILS, thumb: -s };
        flesh(R, n + 'M', 'cant-hand' + s, {
          field: hand(o),
          lo: [-0.15, -0.35, -0.07],
          hi: [0.15, 0.08, 0.2],
          grid: 0.026,
          most: 0.044,
          pos: [0, -0.41, 0],
          wears: C.skin,
          tone: pale,
        });
        for (const [[x, y, z], [, dy, dz]] of fingerTips(o))
          R.cone(n + 'M', 0.0125, 0.09, 4, C.bone, { pos: [x, y - 0.41 + dy * 0.035, z + dz * 0.035], rot: [Math.atan2(dz, dy), 0, 0] });
      }
      R.joint('neck', 'spine', [0, 0.66, 0.03]);
      flesh(R, 'neck', 'cant-neck', { field: throat, lo: [-0.13, -0.18, -0.12], hi: [0.13, 0.42, 0.14], grid: 0.038, most: 0.06, wears: C.skin, tone: pale });
      R.joint('head', 'neck', [0, 0.3, 0]);
      flesh(R, 'head', 'cant-head', {
        field: mask,
        lo: [-0.22, -0.2, -0.27],
        hi: [0.22, 0.38, 0.27],
        grid: 0.034,
        most: 0.054,
        pos: [0, 0.2, -0.02],
        wears: C.skin,
        tone: (x, y, z, n, shut) => pale(x, y, z, n, shut).map((v, i) => v * flush(FACE)(x, y, z)[i]),
      });
      // blindfolded: she does not need to see you. It shines through the cloth
      cloth(R, 'head', 'cant-blind', {
        at: (u, v) => {
          const a = u * PI * 2,
            w = 0.055 + 0.018 * K(a);
          return [
            S(a) * (0.172 + 0.004 * S(a * 7 + v * 9)),
            0.222 + (v - 0.5) * 2 * w + 0.008 * S(a * 3) - 0.012 * K(a),
            -0.03 + K(a) * 0.212 + 0.012 * S(v * PI),
          ];
        },
        round: true,
        nu: 22,
        nv: 3,
        thick: 0.018,
        wears: C.trim,
        tone: (u, v) => times([1.1, 1.05, 0.95], 0.78 + 0.3 * S(v * PI)),
      });
      for (const s of [-1, 1]) {
        R.sph('head', 0.046, 8, 6, 'glow', { pos: [s * 0.074, 0.22, 0.158], scale: [1.1, 0.8, 1] });
        R.tube(
          'head',
          soft(
            [
              [0, 0.23, -0.25],
              [s * 0.05, 0.16, -0.3],
              [s * 0.06, 0.02, -0.3],
              [s * 0.1, -0.14, -0.32],
            ],
            R.light ? 4 : 7,
          ),
          along([0.03, 0.034, 0.03, 0.012], R.light ? 4 : 7),
          5,
          C.trim,
        ); // its tails // prettier-ignore
      }
      R.joint('jaw', 'head', [0, 0.06, 0.05]);
      flesh(R, 'jaw', 'cant-jaw', { field: chin, lo: [-0.17, -0.22, -0.1], hi: [0.17, 0.1, 0.18], grid: 0.034, most: 0.05, wears: C.skin, tone: pale });
      R.sph('jaw', 0.05, 8, 6, C.mouth, { pos: [0, -0.045, 0.075], scale: [1.05, 0.7, 1] });
      for (let i = 0; i < 5; i++) R.cone('jaw', 0.0115, 0.036, 4, C.bone, { pos: [(i - 2) * 0.021, -0.05 + 0.004 * (i % 2), 0.128 - 0.007 * (i - 2) ** 2] });
      // six bells orbit the head
      R.joint('halo', 'head', [0, 0.5, -0.04]);
      const cast = castBell(0.32, 0.16, { crown: 0.5, waist: 0.6, steps: R.light ? 8 : 11 });
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * PI * 2,
          at = [K(a) * 0.68, -0.1, S(a) * 0.68];
        R.lathe('halo', cast, 10, C.bronze, { pos: at });
        R.cyl('halo', 0.145, 0.145, 0.01, 11, C.mouth, { pos: [at[0], at[1] + 0.02, at[2]] });
        R.tor('halo', 0.035, 0.012, 4, 8, C.bronzeDk, { pos: [at[0], at[1] + 0.345, at[2]], rot: [0, -a, 0] });
        R.sph('halo', 0.045, 7, 5, 'glow', { pos: at });
      }
      R.tor('halo', 0.68, 0.028, 6, 28, 'glow', { rot: [PI / 2, 0, 0], name: 'haloRing' });
    },
    (p, J) => {
      const t = p.t,
        h = humanoidPose(p, J, { stoop: 0.03, headX: 0.1, hipY: 1.0, jawOpen: 0.1 }),
        open = p.attack > 0 ? h.raise * (1 - h.rec) : 0,
        dead = clamp01(p.dead * 1.6),
        wide = Math.max(open, dead * 0.8);
      // she conducts: out and up, always a little in motion while she is awake
      const beat = p.awake ? S(t * 2.4) : 0.3 * S(t * 0.8);
      J.armA.rotation.set(-0.25 - 0.15 * beat - 0.35 * open, 0, -0.85 - 0.75 * open);
      J.armB.rotation.set(-0.25 + 0.15 * beat - 0.35 * open - (p.dur ? 1.6 * h.raise * (1 - h.slam) : 0), 0, 0.85 + 0.75 * open);
      J.armAM.rotation.set(-0.3, 0, -1.1 + 0.18 * beat + 0.45 * open);
      J.armBM.rotation.set(-0.3, 0, 1.1 + 0.18 * beat - 0.45 * open);
      // the gown
      J.curtA.rotation.y = -0.05 - 0.03 * S(t * 0.9) - 0.85 * wide;
      J.curtB.rotation.y = 0.05 + 0.03 * S(t * 0.9 + 1) + 0.85 * wide;
      for (const [n, s] of both('handA', 'handB')) {
        J[n].rotation.set(-0.75 + 0.2 * wide, 0, s * (0.12 + 0.75 * wide));
        J[n + 'M'].rotation.set(0.15, 0, -s * (0.55 - 0.4 * wide));
      }
      // and the choir: it breathes, sways, and sings when she lets it
      J.sing.rotation.y = 0.05 * S(t * 0.7);
      J.mouths.position.y = -0.03 * open - 0.012 * S(t * 7) * open;
      J.mouths.position.z = -0.05 + 0.085 * open + 0.01 * S(t * 9) * open;
      J.halo.rotation.set(0.07 * S(t * 0.9), t * 0.7 + open * 2, 0.07 * K(t * 0.9));
      J.halo.scale.setScalar(1 + 0.6 * open);
      J.haloRing.scale.setScalar(1 + 0.05 * S(t * 4));
    },
    { sculpted: 'cantor', maxLift: 5 },
  );
}
