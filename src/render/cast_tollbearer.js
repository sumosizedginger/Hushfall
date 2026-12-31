// THE TOLLBEARER, SCULPTED (2026-12-30; the design is of 2026-12-22 and did not change): a docker bent double under a church bell: low, wide, heavy; the one that SWINGS.
// The bell rides on his back and the crown of it is the top of him; his face hangs in its shadow, lit by one eye. One thin arm holds the strap, the other has grown to
// the size of the work, and what was a cargo hook in its hand is now a hook in its flesh. He tells you he will strike by lighting the bell over his own head.
// o.stage: 0 = early graft (Episode 1), 2 = grown (Episode 2 on: a greater bell, verdigris, bone roots). 2.25 m at every stage.
import * as THREE from 'three';
import { makeCreature, humanoidPose } from './choir_kit.js';
import { cellsOf } from './choir_cells.js';
import { ball, carve, egg, melt, rod, smooth } from './figurekit.js';
import { castBell, cloth, flesh, lerp, times, worn } from './flesh.js';

const S = Math.sin,
  K = Math.cos,
  PI = Math.PI,
  C = cellsOf('tollbearer');
const WET = [0.62, 0.66, 0.72],
  MUD = [1.25, 0.95, 0.62],
  /** cloth in slow folds: a wave that runs aslant, never the same twice */
  fold = (x, y, z, k = 1) => (S(y * 34 * k + x * 19 + S(z * 21) * 1.6) * 0.5 + S(y * 17 * k - z * 26 + 1.3) * 0.5) * 0.008,
  dirt = (x, y, z) => 0.86 + 0.28 * (0.5 + 0.5 * S(x * 23 + S(y * 17) * 2 + z * 29));

// ------------------------------------------------------------------------------------------------------------------------------------------- legs
const thigh = (x, y, z) => {
  const d = rod(x, y, z, [0, 0.02, 0], [0, -0.4, 0.005], 0.135, 0.1);
  return d + fold(x, y, z) + 0.012 * smooth(-0.24, -0.36, y) * S(y * 88 + z * 12); // (it bunches over the top of the boot)
};
/** a sea boot with its top turned down and creased at the ankle */
const boot = (x, y, z) => {
  const d = rod(x, y, z, [0, 0.0, 0], [0, -0.33, 0.0], 0.098, 0.078) + 0.007 * smooth(-0.18, -0.3, y) * S(y * 95 + z * 9);
  return melt(d, egg(x, y, z, [0, -0.075, 0], [0.128, 0.062, 0.125]), 0.02);
};
/** the foot of it, about the ankle: a toecap, a heel, a welt */
const foot = (x, y, z) => {
  let d = egg(x, y, z, [0, 0.015, 0.0], [0.084, 0.075, 0.086]);
  d = melt(d, egg(x, y, z, [0, -0.012, 0.055], [0.083, 0.062, 0.115]), 0.05);
  d = melt(d, egg(x, y, z, [0.005, -0.028, 0.14], [0.094, 0.058, 0.115]), 0.05);
  d = melt(d, egg(x, y, z, [0, -0.02, -0.035], [0.078, 0.06, 0.07]), 0.04);
  const sole = Math.max(egg(x, y, z, [0, -0.045, 0.075], [0.105, 0.09, 0.2]), y + 0.034, -0.062 - y);
  return Math.min(Math.max(d, -0.055 - y), sole);
};

// ------------------------------------------------------------------------------------------------------------------------------------------- body
/** a starved chest on a bent back: ribs, a hollow belly, collar bones, a breastbone */
const chest = (x, y, z) => {
  const ax = Math.abs(x);
  let d = egg(x, y, z, [0, 0.5, 0.0], [0.27, 0.27, 0.205]);
  d = melt(d, egg(x, y, z, [0, 0.17, -0.01], [0.215, 0.24, 0.165]), 0.1);
  d = melt(d, rod(ax, y, z, [0.03, 0.665, 0.14], [0.2, 0.7, 0.06], 0.022, 0.026), 0.04); // collar bones
  if (z > 0) {
    const r = S((y - 0.05 * ax * 4 + 0.02) * 74);
    d += 0.0085 * r * smooth(0.2, 0.3, y) * smooth(0.62, 0.52, y) * smooth(0.02, 0.07, ax);
    d += 0.012 * smooth(0.035, 0.0, ax) * smooth(0.3, 0.4, y); // between the breasts it is hollow
    d = carve(d, egg(x, y, z, [0, 0.16, 0.2], [0.13, 0.11, 0.07]), 0.08); // the belly has fallen in
  }
  return d;
};
/** the open coat: (u round him from one lapel to the other, v from the hem up) */
const OPEN = 0.5,
  coatAt = (big) => (u, v) => {
    const a = OPEN + 0.12 * (1 - v) + u * (PI * 2 - 2 * OPEN - 0.24 * (1 - v)),
      back = smooth(-0.1, -0.9, K(a)),
      y0 = -0.2 - 0.05 * S(a * 7.3) - 0.045 * S(a * 17.1 + 2) - 0.09 * back, // a torn hem, longer behind
      y = y0 + v * (0.76 - y0),
      low = smooth(0.35, -0.25, y),
      r =
        0.2 +
        0.135 * smooth(0.78, 0.58, y) +
        0.02 * low +
        0.055 * low * low +
        (0.012 + 0.024 * low) * S(a * 8 + 1.2 * S(y * 5)) +
        0.006 * S(y * 46 + a * 3) * smooth(0.16, 0.02, Math.abs(y - 0.1)) + // it creases where he bends
        (big ? 0.012 : 0) * back,
      lapel = 0.03 * (smooth(0.09, 0, u) + smooth(0.91, 1, u)) * smooth(0.1, 0.5, v);
    return [S(a) * (r + lapel), y, K(a) * (r + lapel) * 0.82 + 0.0];
  };

// ------------------------------------------------------------------------------------------------------------------------------------------- arms
const sleeveThin = (x, y, z) =>
  melt(rod(x, y, z, [0, 0.0, 0], [0, -0.31, 0], 0.092, 0.066), egg(x, y, z, [0, -0.29, 0], [0.082, 0.045, 0.082]), 0.02) + fold(x, y, z, 1.3);
/** one curled finger of the hand on the strap: k = 0..3 */
const grip = (x, y, z, k, w) => {
  const q = (k - 1.5) * 0.026 * w;
  return Math.min(
    rod(x, y, z, [q, -0.385, 0.028], [q * 1.05, -0.43, 0.052], 0.0155 * w, 0.0145 * w),
    rod(x, y, z, [q * 1.05, -0.43, 0.052], [q, -0.448, 0.018], 0.0145 * w, 0.0125 * w),
  );
};
const foreThin = (x, y, z) => {
  let d = rod(x, y, z, [0, 0.0, 0], [0, -0.3, 0], 0.052, 0.034);
  d = melt(d, egg(x, y, z, [0, -0.09, -0.012], [0.05, 0.1, 0.048]), 0.04);
  d = melt(d, rod(x, y, z, [0.022, -0.1, 0.03], [0.012, -0.3, 0.022], 0.012, 0.01), 0.018); // a sinew
  d = melt(d, egg(x, y, z, [0, -0.355, 0.006], [0.054, 0.056, 0.032]), 0.03);
  for (let k = 0; k < 4; k++) d = melt(d, grip(x, y, z, k, 1), 0.007);
  return melt(d, rod(x, y, z, [0.045, -0.345, 0.012], [0.03, -0.405, 0.055], 0.019, 0.014), 0.014);
};
const sleeveBig = (x, y, z) => {
  let d = egg(x, y, z, [0.02, 0.0, 0], [0.205, 0.2, 0.19]);
  d = melt(d, rod(x, y, z, [0, -0.08, 0], [0, -0.33, 0], 0.142, 0.13), 0.09);
  d = melt(d, egg(x, y, z, [0, -0.325, 0], [0.152, 0.045, 0.152]), 0.02); // the rags of the cuff
  return d + fold(x, y, z, 0.9) * 1.5;
};
/** the arm that works: swollen, corded, and the hand has closed round the iron and stayed closed */
const foreBig = (x, y, z) => {
  let d = rod(x, y, z, [0, 0.02, 0], [0, -0.34, 0], 0.118, 0.128);
  d = melt(d, egg(x, y, z, [0.01, -0.2, 0.0], [0.152, 0.17, 0.146]), 0.06);
  d = melt(d, rod(x, y, z, [0.1, -0.03, 0.09], [-0.03, -0.38, 0.13], 0.016, 0.014), 0.03); // veins as thick as a finger
  d = melt(d, rod(x, y, z, [-0.11, -0.05, 0.06], [-0.07, -0.36, 0.11], 0.015, 0.012), 0.03);
  for (const k of [-0.13, -0.265]) d += 0.016 * smooth(0.05, 0.02, Math.abs(y - k - 0.05 * z)); // the rope has bitten in
  d = melt(d, egg(x, y, z, [0, -0.425, 0.015], [0.128, 0.095, 0.105]), 0.04);
  for (let k = 0; k < 4; k++) {
    const q = (k - 1.5) * 0.058;
    d = melt(d, rod(x, y, z, [q, -0.43, 0.09], [q * 0.85, -0.51, 0.1], 0.034, 0.032), 0.012);
    d = melt(d, rod(x, y, z, [q * 0.85, -0.51, 0.1], [q * 0.7, -0.525, 0.035], 0.032, 0.028), 0.012);
  }
  return melt(d, rod(x, y, z, [-0.115, -0.4, 0.05], [-0.05, -0.485, 0.125], 0.036, 0.03), 0.016);
};

// ------------------------------------------------------------------------------------------------------------------------------------------- head
// his middle is at (0, 0.09, 0); the eye that is lit is on -x (the left of the picture)
const EYE = [0.06, 0.113, 0.118];
const bare = (x, y, z) => {
  const ax = Math.abs(x);
  let d = egg(x, y, z, [0, 0.13, -0.018], [0.13, 0.135, 0.148]);
  d = melt(d, egg(x, y, z, [0, 0.045, 0.045], [0.092, 0.11, 0.1]), 0.06); // the face under it
  d = melt(d, rod(ax, y, z, [0.012, 0.152, 0.137], [0.088, 0.142, 0.098], 0.021, 0.019), 0.03); // a heavy brow
  d = melt(d, rod(ax, y, z, [0.1, 0.07, 0.04], [0.056, 0.052, 0.112], 0.02, 0.022), 0.03); // cheek bones
  d = melt(d, rod(x, y, z, [0.0, 0.125, 0.142], [0.004, 0.052, 0.172], 0.013, 0.022), 0.022); // a nose broken once
  d = melt(d, ball(ax, y, z, [0.019, 0.05, 0.158], 0.013), 0.012);
  d = carve(d, egg(ax, y, z, [EYE[0], EYE[1], EYE[2] + 0.03], [0.033, 0.024, 0.036]), 0.02);
  d = carve(d, egg(ax, y, z, [0.078, 0.005, 0.092], [0.03, 0.045, 0.034]), 0.04); // the cheeks have fallen in
  d = melt(d, rod(ax, y, z, [0.084, 0.05, 0.058], [0.082, -0.075, 0.022], 0.017, 0.013), 0.03); // and are stretched over the jaw
  d = carve(d, egg(x, y, z, [0, -0.028, 0.118], [0.05, 0.028, 0.06]), 0.012); // the mouth hangs open
  d = melt(d, rod(x, y, z, [-0.04, 0.012, 0.128], [0.04, 0.012, 0.128], 0.0125, 0.0125), 0.016); // the lip over it
  // ears: a shell and its hollow
  d = melt(d, egg(ax, y, z, [0.13, 0.095, -0.005], [0.015, 0.042, 0.027]), 0.014);
  return carve(d, egg(ax, y, z, [0.146, 0.098, 0.005], [0.012, 0.024, 0.014]), 0.008);
};
/** what is left of his hair, wet, from ear to ear behind */
const hair = (x, y, z) => {
  const a = Math.atan2(x, -z - 0.02),
    d = egg(x, y, z, [0, 0.075, -0.03], [0.141, 0.155, 0.146]) + 0.007 * S(a * 17 + S(y * 30) * 0.8);
  return Math.max(d, y - 0.165 - 0.012 * S(a * 9), z - 0.012 - 0.3 * (0.1 - y), -0.055 - 0.05 * S(a * 8 + 1) - 0.02 * S(a * 19) - y);
};
const skull = (x, y, z) => Math.min(bare(x, y, z), hair(x, y, z));
/** the lids: open round the eye that is lit; the other one is shut, for good */
const lids = (x, y, z) =>
  Math.min(
    Math.max(ball(x, y, z, [-EYE[0], EYE[1], EYE[2] - 0.004], 0.03), 0.012 * (1 - Math.hypot((x + EYE[0]) / 0.03, (y - EYE[1]) / 0.017))),
    egg(x, y, z, [EYE[0], EYE[1] - 0.001, EYE[2] - 0.006], [0.031, 0.022, 0.031]) +
      0.004 * smooth(0.006, 0.001, Math.abs(y - EYE[1] + 0.008 - 6 * (x - EYE[0]) ** 2)),
  );
const jaw = (x, y, z) => {
  const ax = Math.abs(x);
  let d = rod(ax, y, z, [0.085, 0.045, -0.02], [0.072, -0.035, 0.03], 0.021, 0.022);
  d = melt(d, rod(ax, y, z, [0.072, -0.035, 0.03], [0.0, -0.058, 0.093], 0.022, 0.028), 0.025);
  d = melt(d, egg(x, y, z, [0, -0.07, 0.092], [0.036, 0.03, 0.028]), 0.02); // the chin
  d = melt(d, rod(ax, y, z, [0.055, -0.018, 0.06], [0, -0.022, 0.108], 0.011, 0.012), 0.012); // the lower lip
  return melt(d, egg(x, y, z, [0, -0.045, 0.03], [0.062, 0.018, 0.066]), 0.02); // and what is under the tongue
};
const GUM = [0.2, 0.035, 0.045];
const face = (x, y, z, n, shut) => {
  let c = [1.12, 1.1, 1.04];
  const ax = Math.abs(x),
    e = Math.hypot((ax - EYE[0]) / 0.042, (y - EYE[1]) / 0.034);
  if (z > 0.05) {
    c = lerp(c, [0.72, 0.55, 0.62], 0.85 * smooth(1.35, 0.7, e)); // bruised round the eyes
    c = lerp(c, [1.25, 0.86, 0.8], 0.7 * smooth(0.035, 0.01, Math.hypot(x - 0.003, y - 0.055))); // a red nose, still
    c = lerp(c, GUM, smooth(0.066, 0.05, Math.hypot(x, (y + 0.03) * 1.5, z - 0.112)) * smooth(0.004, -0.008, y)); // the hole of his mouth
    c = lerp(c, [0.82, 0.5, 0.52], smooth(0.02, 0.008, Math.abs(y - 0.012)) * smooth(0.055, 0.035, ax));
  }
  return times(c, dirt(x * 2, y * 2, z * 2) * (1 - 0.25 * shut));
};
const skinTone = (red) => (x, y, z, n, shut) => lerp(times([1.05, 1.03, 1], dirt(x, y, z)), [0.95, 0.6, 0.6], red * (0.35 + 0.65 * shut));

export function tollbearer(tex, o = {}) {
  const big = (o.stage ?? 2) >= 2,
    bh = big ? 0.78 : 0.68,
    rl = big ? 0.38 : 0.34;
  return makeCreature(
    tex,
    (R) => {
      R.joint('hips', null, [-0.05, 0.8, -0.16]);
      flesh(R, 'hips', 'toll-seat', {
        field: (x, y, z) => egg(x, y, z, [0, 0.06, 0.01], [0.3, 0.13, 0.17]) + fold(x, y, z),
        lo: [-0.32, -0.16, -0.2],
        hi: [0.32, 0.18, 0.22],
        grid: 0.0732,
        wears: C.trou,
        tone: (x, y, z) => times(WET, 1.2 * dirt(x, y, z)),
      });
      for (const s of [-1, 1]) {
        const n = s < 0 ? 'legA' : 'legB';
        R.joint(n, 'hips', [s * 0.22, 0, 0]);
        R.joint(n + 'M', n, [0, -0.4, 0]);
        flesh(R, n, 'toll-thigh', {
          field: thigh,
          lo: [-0.17, -0.54, -0.17],
          hi: [0.17, 0.18, 0.17],
          grid: 0.0649,
          wears: C.trou,
          tone: (x, y, z) => times([1.1, 1.1, 1.1], dirt(x, y, z)),
        });
        const mud = (h) => (x, y, z) =>
          lerp(
            y > h + 0.21 && y < h + 0.33 ? [1.5, 1.35, 1.15] : [1.15, 1.12, 1.1],
            times(MUD, 2.3),
            0.85 * smooth(h + 0.15, h - 0.03, y + 0.05 * S(x * 40 + z * 31)),
          );
        flesh(R, n + 'M', 'toll-boot', {
          field: boot,
          lo: [-0.15, -0.44, -0.15],
          hi: [0.15, 0.12, 0.15],
          grid: 0.052,
          wears: C.trou,
          patch: [0, 0.1, 0.3, 0.9],
          tone: mud(-0.345),
        });
        R.joint('leg' + (s < 0 ? 'A' : 'B') + 'F', n + 'M', [0, -0.345, 0]); // the ankle (choir_kit.js: the sole lies on the floor)
        flesh(R, 'leg' + (s < 0 ? 'A' : 'B') + 'F', 'toll-foot' + s, {
          field: (x, y, z) => foot(x * s, y, z),
          lo: [-0.13, -0.09, -0.13],
          hi: [0.13, 0.12, 0.29],
          grid: 0.049,
          wears: C.trou,
          patch: [0, 0.1, 0.3, 0.4],
          tone: mud(0),
        });
      }
      // a rope for a belt, and the end of it
      R.tor('hips', 0.268, 0.023, 6, 22, C.rope, { pos: [0, 0.13, 0.012], rot: [PI / 2 + 0.1, 0.05, 0], scale: [1, 0.68, 1] });
      R.tube(
        'hips',
        [
          [0.07, 0.12, 0.19],
          [0.085, 0.05, 0.215],
          [0.075, -0.06, 0.205],
          [0.09, -0.17, 0.2],
        ],
        [0.022, 0.02, 0.019, 0.026],
        6,
        C.rope,
      );
      R.joint('spine', 'hips', [0, 0.04, 0]);
      flesh(R, 'spine', 'toll-chest', {
        field: chest,
        lo: [-0.32, -0.1, -0.24],
        hi: [0.32, 0.8, 0.26],
        grid: 0.059,
        wears: C.skin,
        patch: [0.8, 0.1, 1, 0.95],
        tone: skinTone(0.5),
        hidden: (x, y, z) => z < -0.05 && y < 0.6,
      });
      cloth(R, 'spine', 'toll-coat' + big, {
        at: coatAt(big),
        nu: 32,
        nv: 8,
        thick: 0.016,
        wears: C.coat,
        patch: [0, 0, 1, 0.86],
        tone: (u, v, inside, p) =>
          lerp(
            times([1.05, 1, 1], 0.72 + 0.5 * smooth(-0.03, 0.03, S((OPEN + u * (PI * 2 - 2 * OPEN)) * 8 + 1.2 * S(p[1] * 5)) * 0.04)),
            times(MUD, 0.55),
            0.7 * smooth(0.22, 0.0, v),
          ),
      });
      // rags that swing under the hem
      for (let i = 0; i < 4; i++) {
        const a = 0.75 + (i / 3) * (PI * 2 - 1.5),
          len = 0.24 + 0.08 * ((i * 5) % 3);
        R.joint('tat' + i, 'spine', [S(a) * 0.31, -0.12, K(a) * 0.24], [0, a, 0]);
        cloth(R, 'tat' + i, 'toll-tat' + i, {
          at: (u, v) => {
            const d = 1 - v,
              w = (0.11 - 0.055 * d) * (1 + 0.25 * S(d * 9 + i));
            return [(u - 0.5) * 2 * w, -d * len * (1 - 0.24 * Math.abs(S(u * 7 + i * 2)) * d), 0.02 * S(u * 8 + i) + 0.05 * d * d];
          },
          nu: 6,
          nv: 5,
          thick: 0.01,
          wears: i % 2 ? C.coat : C.coatDk,
          tone: (u, v) => lerp([1, 1, 1], times(MUD, 0.6), 0.6 * (1 - v)),
        });
      }
      // the strap, taut from the loaded shoulder to the other hip: a flat band of plaited rope
      R.tube(
        'spine',
        [
          [0.24, 0.73, 0.1],
          [0.17, 0.64, 0.215],
          [0.08, 0.5, 0.262],
          [-0.06, 0.32, 0.262],
          [-0.18, 0.17, 0.235],
          [-0.27, 0.05, 0.16],
        ],
        [0.045, 0.042, 0.04, 0.04, 0.042, 0.045],
        9,
        C.rope,
      );
      // the arm that holds it: thin
      R.joint('armA', 'spine', [-0.29, 0.56, 0.04]);
      R.joint('armAM', 'armA', [0, -0.3, 0]);
      flesh(R, 'armA', 'toll-sleeveA', {
        field: sleeveThin,
        lo: [-0.12, -0.42, -0.12],
        hi: [0.12, 0.12, 0.12],
        grid: 0.0543,
        wears: C.coat,
        patch: [0, 0, 0.5, 1],
        tone: (x, y, z) => times([1, 1, 1], dirt(x, y, z)),
      });
      flesh(R, 'armAM', 'toll-foreA', {
        field: foreThin,
        lo: [-0.09, -0.49, -0.08],
        hi: [0.09, 0.07, 0.1],
        grid: 0.0319,
        wears: C.skin,
        patch: [0.75, 0, 1, 1],
        tone: (x, y, z, n, shut) => lerp(skinTone(0.5)(x, y, z, n, shut), [0.8, 0.62, 0.6], 0.5 * smooth(-0.36, -0.44, y)),
      });
      // the arm that works: a shoulder like a sack of coal, a rope-bound forearm, a cargo hook
      R.joint('armB', 'spine', [0.27, 0.54, 0.0]);
      R.joint('armBM', 'armB', [0, -0.4, 0]);
      flesh(R, 'armB', 'toll-sleeveB', {
        field: sleeveBig,
        lo: [-0.24, -0.44, -0.24],
        hi: [0.27, 0.25, 0.24],
        grid: 0.0684,
        wears: C.coat,
        tone: (x, y, z) => times([1, 1, 1], dirt(x, y, z)),
      });
      flesh(R, 'armBM', 'toll-foreB', {
        field: foreBig,
        lo: [-0.2, -0.6, -0.2],
        hi: [0.2, 0.17, 0.2],
        grid: 0.0484,
        wears: C.skin,
        patch: [0.78, 0.1, 0.98, 0.9],
        tone: (x, y, z, n, shut) => lerp(skinTone(0.7)(x, y, z, n, shut), [0.92, 0.55, 0.52], 0.75 * smooth(-0.36, -0.5, y)),
      });
      for (const y of [-0.13, -0.265])
        for (const q of [-0.021, 0.021]) R.tor('armBM', 0.138, 0.021, 6, 14, C.rope, { pos: [0.004, y + q, 0], rot: [PI / 2 + 0.05, q * 3, 0] });
      R.tube(
        'armBM',
        [
          [0, -0.44, 0.07],
          [0, -0.58, 0.055],
          [0, -0.68, 0.075],
          [0, -0.745, 0.13],
          [0, -0.76, 0.205],
          [0, -0.725, 0.28],
          [0, -0.65, 0.325],
          [0, -0.54, 0.32],
        ],
        [0.03, 0.031, 0.034, 0.036, 0.035, 0.031, 0.023, 0.003],
        8,
        C.iron,
      );
      // the head: thrust forward from under the lip, on a neck that has given up
      R.joint('neck', 'spine', [-0.07, 0.64, 0.13]);
      flesh(R, 'neck', 'toll-neck', {
        field: (x, y, z) => {
          const ax = Math.abs(x);
          let d = rod(x, y, z, [0, -0.06, -0.03], [0, 0.14, 0.0], 0.075, 0.058);
          d = melt(d, rod(ax, y, z, [0.085, 0.12, 0.0], [0.02, -0.06, 0.05], 0.016, 0.018), 0.022); // the two cords of it
          return melt(d, ball(x, y, z, [0, 0.045, 0.06], 0.017), 0.02);
        },
        lo: [-0.13, -0.16, -0.13],
        hi: [0.13, 0.22, 0.1],
        grid: 0.0472,
        wears: C.skin,
        patch: [0.75, 0, 1, 1],
        tone: skinTone(0.5),
      });
      R.joint('head', 'neck', [0, 0.12, 0]);
      flesh(R, 'head', 'toll-skull', {
        field: skull,
        lo: [-0.17, -0.09, -0.19],
        hi: [0.17, 0.29, 0.21],
        grid: 0.0225,
        axis: [0, -0.02],
        tone: face,
        patch: [0, 0.1, 0.1, 0.95],
        wears: (x, y, z) => (hair(x, y, z) < bare(x, y, z) ? C.trou : C.skin),
      });
      flesh(R, 'head', 'toll-lids', {
        field: lids,
        lo: [-0.1, 0.07, 0.06],
        hi: [0.1, 0.155, 0.155],
        grid: 0.0145,
        wears: C.skin,
        patch: [0.2, 0.5, 0.3, 0.9],
        tone: () => [0.78, 0.62, 0.66],
      });
      R.joint('jaw', 'head', [0, -0.05, 0.033]);
      flesh(R, 'jaw', 'toll-jaw', {
        field: jaw,
        lo: [-0.13, -0.12, -0.06],
        hi: [0.13, 0.08, 0.14],
        grid: 0.021,
        wears: C.skin,
        patch: [0, 0.1, 0.1, 0.95],
        tone: (x, y, z, n, shut) => lerp(skinTone(0.7)(x, y, z, n, shut), GUM, smooth(0.2, 0.7, n[1]) * smooth(0.075, 0.06, Math.hypot(x, z - 0.03))),
      });
      for (const x of R.light ? [-0.03, 0.011] : [-0.034, -0.012, 0.011, 0.033])
        R.cone('head', 0.0085, 0.03, 5, C.bone, { pos: [x, -0.008, 0.125 - x * x * 6], rot: [PI, 0, x * 4] });
      for (const x of R.light ? [0.002] : [-0.026, 0.002, 0.029])
        R.cone('jaw', 0.0085, 0.027, 5, C.bone, { pos: [x, -0.004, 0.092 - x * x * 6], rot: [0, 0, -x * 5] });
      R.sph('head', R.light ? 0.027 : 0.02, 8, 6, 'glow', { pos: [-EYE[0], EYE[1], EYE[2] + 0.004] });
      // THE BELL
      R.joint('bellPivot', 'spine', [0.1, big ? 0.46 : 0.55, -0.17]);
      R.joint('bell', 'bellPivot', [0, 0, 0]);
      const bell = R.prim(
        'bell',
        worn(castBell(bh, rl, { steps: R.light ? 9 : 20 }), R.round(26), {
          tone: (a, t) => {
            const run = smooth(0.35, 0.95, 0.5 + 0.5 * S(a * 5 + S(a * 11) * 1.4)) * smooth(0.95, 0.2, t); // verdigris has run down from the beads
            return times(lerp([0.8, 0.78, 0.76], [0.42, 0.72, 0.52], 0.75 * run), 0.8 + 0.3 * smooth(0, 0.5, t));
          },
        }),
        C.bronze,
        { name: 'bellMesh' },
      );
      bell.userData.profile = castBell(bh, rl);
      R.lathe(
        'bell',
        [
          [rl * 0.6, 0.42],
          [rl * 0.8, 0.18],
          [rl * 0.96, 0.012],
        ].map(([a, b]) => new THREE.Vector2(a, b)),
        24,
        C.bronzeDk,
        { inside: true },
      );
      R.tor('bell', rl * 0.985, 0.027, 7, 30, C.bronzeDk, { pos: [0, 0.022, 0], rot: [PI / 2, 0, 0] });
      if (big) R.cyl('bell', rl * 0.875, rl * 0.985, 0.1, 30, C.verd, { pos: [0, 0.1, 0] });
      for (const q of [-1, 1])
        R.tube(
          'bell',
          [
            [q * 0.075, bh - 0.02, 0],
            [q * 0.085, bh + 0.045, 0],
            [q * 0.03, bh + 0.085, 0],
            [0, bh + 0.09, 0],
          ],
          [0.024, 0.022, 0.024, 0.026],
          7,
          C.iron,
        );
      R.sph('bell', 0.06, 10, 7, 'glow', { pos: [-0.1, -0.03, rl * 0.8], name: 'clapper' }); // light leaks from under the lip, over his face
      R.J.bellEchoes = R.echo(bell, 1, 0.1, { solid: true });
      if (big)
        for (const [x, z, y] of [
          [-0.26, -0.2, 0.5],
          [0.3, -0.24, 0.44],
          [0.02, -0.34, 0.4],
        ])
          R.tube(
            'spine',
            [
              [x * 0.7, y - 0.26, z * 0.7],
              [x * 1.05, y - 0.12, z * 1.03],
              [x * 1.25, y + 0.02, z * 1.2],
              [x * 1.27, y + 0.13, z * 1.2],
              [x * 1.19, y + 0.24, z * 1.13],
            ],
            [0.055, 0.05, 0.043, 0.03, 0.006],
            8,
            C.bone,
          ); // it has grown into him: bone roots climb the bronze
    },
    (p, J, R) => {
      const t = p.t,
        h = humanoidPose(p, J, { stoop: 0.36, lean: 0.08, headX: -0.3, headZ: -0.14, jawOpen: 0.35, hipY: 0.8, bob: 0.06, leg: 0.8, squat: 0.03 }),
        ring = h.raise * (1 - h.rec),
        coil = h.raise * (1 - h.slam),
        hit = h.slam * (1 - h.rec);
      // the knees never straighten under that weight
      const bent = 0.2 * (1 - p.walk);
      for (const n of ['legA', 'legB']) {
        J[n].rotation.x -= bent;
        J[n + 'M'].rotation.x += bent * 1.5;
        J[n + 'F'].rotation.x -= bent * 0.5;
      }
      J.spine.rotation.x += 0.12 * hit;
      J.legA.rotation.z = -0.11; // a wide, braced stance
      J.legB.rotation.z = 0.11;
      J.legAM.rotation.z = 0.08;
      J.legBM.rotation.z = -0.08;
      // the thin arm stays on the strap
      J.armA.rotation.set(-0.35 + 0.05 * S(t * 1.1) + 0.3 * coil, 0, -0.3);
      J.armAM.rotation.set(-1.9, 0, 0.75);
      J.armB.rotation.z = 0.1 + 0.25 * coil;
      if (p.lunge) {
        // over a window sill (vault.js): he beats on the glass with the hook and then with the other hand, and goes over it on his arms, legs last
        const c = Math.max(0, -p.lunge),
          o = Math.max(0, p.lunge),
          beat = (from) => S(PI * Math.min(1, Math.max(0, (c - from) / 0.4))),
          to = (j, x, z) => {
            j.rotation.x += (x - j.rotation.x) * (o || Math.min(1, c * 5));
            j.rotation.z += (z - j.rotation.z) * (o || Math.min(1, c * 5));
          };
        to(J.armB, o ? -2.3 : -1.7 - 0.7 * beat(0.35), 0.1);
        to(J.armBM, o ? -0.15 : -1.1 + 0.95 * beat(0), 0);
        to(J.armA, o ? -2.2 : -1.5, -0.15);
        to(J.armAM, o ? -0.2 : -1.2 + 1.05 * beat(0.45), 0);
        J.spine.rotation.x += 0.16 * c + 0.2 * o;
        to(J.legA, o ? 0.75 : -0.35, -0.11);
        to(J.legB, o ? 0.35 : -0.35, 0.11);
        to(J.legAM, o ? 0.5 : 0.6, 0);
        to(J.legBM, o ? 1.3 : 0.6, 0);
      }
      // the load: it settles a beat after each step, tips back as he winds up and rolls over him as he strikes
      J.bellPivot.rotation.set(
        -0.56 - 0.16 * coil + 0.3 * hit + S(p.phase * 2 - 0.8) * 0.05 * p.walk,
        0,
        -0.11 + S(p.phase - 0.9) * 0.1 * p.walk + S(t * 1.3) * 0.015,
      );
      J.bell.rotation.y = 0.3 * ring * S(t * 26) * 0.15;
      J.clapper.scale.setScalar(1 + 0.25 * S(t * 3) + 1.4 * ring);
      R.ring(J.bellEchoes, p.attack > 0 ? ring : 0);
      for (let i = 0; J['tat' + i]; i++) J['tat' + i].rotation.x = 0.15 + S(t * 1.6 + i * 1.3) * 0.1 + 0.35 * p.walk * S(p.phase + i);
    },
    {
      sculpted: 'tollbearer' + big,
      varies: {
        wide: { spine: 0.05, head: 0.05 },
        rags: ['tat0', 'tat1', 'tat2', 'tat3'],
        tilt: 0.16,
        lean: 0.05,
        stoop: 0.07,
        cloth: [
          {},
          { [C.coat]: [1.05, 2.1, 1.9], [C.coatDk]: [1.05, 2.1, 1.9], [C.trou]: [1.5, 1.2, 0.95] }, // red, once, before the salt had it
          { [C.coat]: [0.5, 0.75, 0.9], [C.coatDk]: [0.5, 0.75, 0.9] }, // dried
          { [C.coat]: [1.0, 3.6, 1.3], [C.coatDk]: [1.0, 3.6, 1.3], [C.trou]: [1.2, 1.1, 0.9] }, // oilskin
          { [C.coat]: [0.34, 2.0, 3.2], [C.coatDk]: [0.34, 2.0, 3.2], [C.trou]: [1.7, 1.3, 0.9] }, // a deckhand's slate
        ],
        skins: [{}, { [C.skin]: [1.25, 1.02, 0.75] }, { [C.skin]: [0.68, 0.86, 1.05] }, { [C.skin]: [1.28, 0.84, 0.78] }, { [C.skin]: [0.72, 0.62, 0.55] }],
      }, // (individual.js, wardrobe.js)
      late: {
        bellPivot: { f: 2.2, damp: 0.32, max: 0.13, turn: 0.05, push: 0.03 },
        ...Object.fromEntries([0, 1, 2, 3].map((i) => ['tat' + i, { f: 1.7 + 0.2 * i, damp: 0.22, max: 0.6 }])),
      },
    },
  );
}
