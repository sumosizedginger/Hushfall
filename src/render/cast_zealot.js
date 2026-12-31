// THE ZEALOT, SCULPTED (2026-12-31; the design is of 2026-12-23 and did not change): a church bell for a head, its clapper for a club.
/**
 * He let them put the bell over his head himself. There is a slot sawn in it to see by and one to breathe by, and the two make a cross. What he drags
 * behind him is the clapper that hung in it. Before he runs the bell hums; when he is running nothing turns him but a wall.
 */
import * as THREE from 'three';
import { makeCreature, humanoidPose, blowPhases, ease, clamp01 } from './choir_kit.js';
import { cellsOf } from './choir_cells.js';
import { reachFor } from './grasp.js';
import { ball, carve, egg, melt, rod, smooth } from './figurekit.js';
import { castBell, cloth, flesh, lerp, times, worn } from './flesh.js';
import { both, foot, hand } from './anatomy.js';

const S = Math.sin,
  K = Math.cos,
  PI = Math.PI,
  C = cellsOf('zealot'),
  LEN = 1.127,
  mix = (a, b, k) => a + (b - a) * k;

const thigh = (x, y, z) => {
  let d = rod(x, y, z, [0, 0, 0], [0, -0.45, 0], 0.115, 0.07);
  d = melt(d, egg(x, y, z, [0, -0.15, 0.035], [0.105, 0.17, 0.09]), 0.05);
  return d + 0.007 * S(y * 46 + 2 * S(x * 21));
};
const shin = (x, y, z) => {
  let d = rod(x, y, z, [0, 0, 0], [0, -0.4, 0], 0.066, 0.042);
  d = melt(d, egg(x, y, z, [0, 0.0, 0.026], [0.066, 0.07, 0.056]), 0.025);
  d = melt(d, egg(x, y, z, [0.008, -0.13, -0.035], [0.066, 0.13, 0.058]), 0.035);
  return melt(d, rod(x, y, z, [0, -0.05, 0.05], [0, -0.38, 0.026], 0.015, 0.012), 0.025);
};
const FOOT = (s) => foot({ s: 1.12, side: s, fat: 1.2 });
/** a wrestler's back on a starved belly: the ribs, the ladder of the spine, the great bands that run up into the neck */
const trunk = (x, y, z) => {
  const ax = Math.abs(x);
  let d = egg(x, y, z, [0, 0.04, 0.0], [0.19, 0.17, 0.15]); // the hips
  d = melt(d, rod(x, y, z, [0, 0.0, -0.01], [0, 0.3, -0.07], 0.155, 0.17), 0.08);
  d = melt(d, egg(x, y, z, [0, 0.45, -0.085], [0.31, 0.235, 0.225]), 0.09); // the barrel of him
  d = melt(d, egg(ax, y, z, [0.14, 0.6, -0.16], [0.17, 0.155, 0.15]), 0.07); // the hump, in two halves
  d = melt(d, egg(ax, y, z, [0.33, 0.47, -0.005], [0.145, 0.15, 0.145]), 0.06);
  d = melt(d, egg(ax, y, z, [0.115, 0.475, 0.115], [0.135, 0.095, 0.06]), 0.035); // his breast
  d = melt(d, rod(ax, y, z, [0.27, 0.6, -0.08], [0.05, 0.76, 0.02], 0.075, 0.085), 0.05);
  d = carve(d, egg(x, y, z, [0, 0.21, 0.2], [0.13, 0.12, 0.09]), 0.06); // and nothing under it
  d -= 0.013 * Math.max(0, S((y + 0.55 * ax - 0.02) * 118)) * smooth(0.06, 0.12, ax) * smooth(0.13, 0.2, y) * smooth(0.42, 0.34, y); // the ribs one can count
  d += 0.024 * smooth(0.026, 0.0, ax) * smooth(-0.08, -0.16, z); // the gutter of the back
  for (let i = 0; i < 7; i++) d = melt(d, ball(x, y, z, [0, 0.12 + i * 0.09, -0.235 - 0.075 * S(i * 0.52)], 0.022), 0.022);
  return d;
};
/** where he has been whipped, by himself: [y in the middle, slope, side: -1 back, 1 breast] */
const LASHES = [[0.62, 0.36, -1], [0.55, -0.3, -1], [0.46, 0.27, -1], [0.38, -0.42, -1], [0.3, 0.2, -1], [0.7, -0.24, -1], [0.45, 0.5, 1], [0.36, -0.25, 1]]; // prettier-ignore
const lash = (x, y, z) =>
  Math.max(0, ...LASHES.map(([h, m, s]) => (z * s > 0.02 ? smooth(0.024, 0.008, Math.abs(y - h - m * x + 0.01 * S(x * 40)) * K(Math.atan(m))) : 0)));
const upper = (x, y, z) => {
  let d = rod(x, y, z, [0, 0.02, 0], [0, -0.36, 0], 0.09, 0.066);
  d = melt(d, egg(x, y, z, [0, -0.02, 0], [0.115, 0.13, 0.115]), 0.045);
  d = melt(d, egg(x, y, z, [0, -0.19, 0.032], [0.078, 0.115, 0.07]), 0.028);
  return melt(d, egg(x, y, z, [0, -0.2, -0.042], [0.07, 0.13, 0.055]), 0.026);
};
const fore = (x, y, z) => {
  let d = rod(x, y, z, [0, 0, 0], [0, -0.37, 0], 0.062, 0.043);
  d = melt(d, egg(x, y, z, [0.008, -0.1, 0.004], [0.083, 0.125, 0.078]), 0.035);
  d = melt(d, ball(x, y, z, [0, 0.01, -0.035], 0.045), 0.025);
  return melt(d, rod(x, y, z, [0.035, -0.12, 0.045], [0.01, -0.36, 0.03], 0.011, 0.009), 0.018);
};
const FIST = { s: 1.3, curl: 1.02, bony: 0.9, fat: 1.18, spread: 0.02 };
const throat = (x, y, z) => {
  let d = rod(x, y, z, [0, -0.04, -0.03], [0, 0.16, 0], 0.09, 0.082);
  return melt(d, rod(Math.abs(x), y, z, [0.05, -0.08, 0.075], [0.065, 0.14, 0.03], 0.024, 0.02), 0.022);
};
/** all that is left to see of him: a chin, unshaven, a split lip */
const chin = (x, y, z) => {
  const ax = Math.abs(x);
  let d = rod(ax, y, z, [0.075, 0.04, -0.03], [0.035, -0.075, 0.075], 0.028, 0.032);
  d = melt(d, rod(ax, y, z, [0, -0.082, 0.088], [0.035, -0.075, 0.075], 0.036, 0.032), 0.022);
  d = melt(d, rod(ax, y, z, [0, -0.026, 0.108], [0.034, -0.018, 0.092], 0.0125, 0.009), 0.012);
  return melt(d, egg(x, y, z, [0, -0.05, 0.02], [0.07, 0.045, 0.07]), 0.03);
};
/** the bell on his head: the slot and the slit are sawn through the bronze */
const BELL = castBell(0.5, 0.33, { crown: 0.44, waist: 0.56, steps: 22 });
const bellR = (y) => {
  const i = Math.max(
    1,
    BELL.findIndex((q) => q.y >= y),
  );
  return mix(BELL[i - 1].x, BELL[i].x, clamp01((y - BELL[i - 1].y) / (BELL[i].y - BELL[i - 1].y || 1)));
};
const headBell = (x, y, z) => {
  const r = Math.hypot(x, z),
    a = Math.atan2(x, z),
    R0 = bellR(Math.max(0, Math.min(0.5, y))) + 0.004 * S(a * 5 + y * 13);
  let d = (r - R0) * 0.82;
  d = Math.max(d, -y, y - 0.5);
  d = Math.max(d, -Math.max(r - 0.25 + 1.1 * Math.max(0, y), y - 0.09)); // open below, for the chin; the rest of him is in the dark
  d = melt(d, rod(x, y, z, [0, 0.49, 0], [0, 0.52, 0], 0.05, 0.04), 0.03);
  const cut = (w, h, y0, b) => Math.max(Math.abs(x) - w, Math.abs(y - y0 - b * x) - h, -z, R0 - 0.055 - r);
  d = Math.max(d, -cut(0.125, 0.0265, 0.21, 0.05)); // to see by
  return Math.max(d, -cut(0.0175, 0.085, 0.115, 0)); // and to breathe by
};
const sawn = (x, y, z) =>
  z < 0
    ? 0
    : Math.max(
        smooth(0.05, 0.028, Math.abs(y - 0.21 - 0.05 * x)) * smooth(0.15, 0.125, Math.abs(x)),
        smooth(0.036, 0.018, Math.abs(x)) * smooth(0.11, 0.085, Math.abs(y - 0.115)),
      );
/** the ball of the clapper: cast iron, and one flat worn on it by the bronze */
const shot = (x, y, z) => {
  let d = egg(x, y, z, [0, 0, 0], [0.19, 0.212, 0.19]);
  d += 0.007 * S(x * 41 + 1) * S(y * 37) * S(z * 43 + 2);
  d = Math.max(d, z - 0.168, -z - 0.172);
  d = melt(d, rod(x, y, z, [0, -0.24, 0], [0, -0.15, 0], 0.045, 0.08), 0.04);
  return melt(d, rod(x, y, z, [0, 0.17, 0], [0, 0.31, 0], 0.06, 0.036), 0.03);
};
const raw = (x, y, z, n, shut) => lerp([1.1, 1.06, 1.02], [0.6, 0.42, 0.46], 0.85 * smooth(0.15, 0.85, shut));

export function zealot(tex) {
  return makeCreature(
    tex,
    (R) => {
      R.joint('hips', null, [0, 0.92, 0]);
      for (const [n, s] of both('legA', 'legB')) {
        R.joint(n, 'hips', [s * 0.15, 0, 0]);
        R.joint(n + 'M', n, [0, -0.46, 0]);
        flesh(R, n, 'zeal-thigh', {
          field: thigh,
          lo: [-0.15, -0.54, -0.15],
          hi: [0.15, 0.13, 0.16],
          grid: 0.05,
          most: 0.075,
          wears: C.hoodDk,
          tone: () => [1.5, 1.35, 1.35],
        });
        flesh(R, n + 'M', 'zeal-shin', { field: shin, lo: [-0.1, -0.46, -0.12], hi: [0.1, 0.1, 0.1], grid: 0.037, most: 0.055, wears: C.skin, tone: raw });
        flesh(R, n + 'M', 'zeal-foot' + s, {
          field: FOOT(s),
          lo: [-0.09, -0.09, -0.1],
          hi: [0.09, 0.08, 0.24],
          grid: 0.026,
          most: 0.042,
          pos: [0, -0.41, 0],
          wears: C.skin,
          tone: (x, y, z, n2, shut) => times(raw(x, y, z, n2, shut), 0.6 + 0.4 * smooth(-0.07, 0.02, y)),
        }); // barefoot
        R.tor(n + 'M', 0.062, 0.021, 5, 12, C.iron, { pos: [0, -0.355, 0], rot: [PI / 2 + 0.12, 0, 0] }); // the irons are still on his ankles
        for (let i = 0; i < 3; i++)
          R.tor(n + 'M', 0.024, 0.008, 4, 7, C.iron, { pos: [s * 0.075, -0.385 - 0.028 * i, 0.02], rot: [0, i % 2 ? PI / 2 : 0.3, 0], scale: [1, 1.35, 1] });
      }
      // a skirt of sackcloth, in strips; a rope for a belt, and what hangs from it
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * PI * 2 + 0.45,
          len = 0.46 + 0.12 * ((i * 3) % 3);
        R.joint('tat' + i, 'hips', [S(a) * 0.21, 0.06, K(a) * 0.17], [0, a, 0]);
        cloth(R, 'tat' + i, 'zeal-tat' + i, {
          at: (u, v) => {
            const d = 1 - v,
              q = (u - 0.5) * 2;
            return [
              q * (0.115 + 0.02 * d) * (1 - 0.22 * d * Math.abs(S(d * 19 + i))),
              0.03 - len * d * (1 - 0.13 * Math.abs(S(u * 9 + i * 2))),
              0.012 + 0.09 * d - 0.03 * q * q + 0.016 * S(u * 9 + i) * d,
            ];
          },
          nu: 5,
          nv: 6,
          thick: 0.012,
          wears: i % 2 ? C.hood : C.hoodDk,
          tone: (u, v) => times(i % 2 ? [1.15, 1.05, 1.05] : [1.7, 1.5, 1.5], 0.55 + 0.45 * v + 0.12 * S(u * 9 + i)),
        });
      }
      for (const q of [0, 1])
        R.tor('hips', 0.2, 0.026, 6, 20, C.cord, { pos: [0, 0.058 + 0.042 * q, 0.005], rot: [PI / 2 + 0.05 - 0.1 * q, 0, 0], scale: [1.04, 0.86, 1] });
      R.sph('hips', 0.042, 7, 5, C.cord, { pos: [0.07, 0.07, 0.185] });
      for (const [x, l] of [
        [0.05, 0.42],
        [0.1, 0.3],
      ])
        R.tube(
          'hips',
          [
            [0.07, 0.06, 0.2],
            [x, -0.08, 0.235],
            [x + 0.02, -0.2, 0.24],
            [x, 0.06 - l, 0.25],
          ],
          [0.018, 0.018, 0.017, 0.013],
          5,
          C.cord,
        );
      R.joint('spine', 'hips', [0, 0.05, 0]);
      flesh(R, 'spine', 'zeal-trunk', {
        field: trunk,
        lo: [-0.52, -0.16, -0.38],
        hi: [0.52, 0.9, 0.24],
        grid: 0.042,
        most: 0.07,
        axis: [0, -0.05],
        wears: C.skin,
        tone: (x, y, z, n, shut) => {
          const l = lash(x, y, z);
          return lerp(raw(x, y, z, n, shut), [0.72, 0.13, 0.13], l);
        },
      });
      // a collar of iron, and the chain from it (drawn slack, down his front)
      R.tor('spine', 0.142, 0.036, 6, 16, C.iron, { pos: [0, 0.755, 0.02], rot: [PI / 2 + 0.12, 0, 0] });
      R.box('spine', 0.075, 0.085, 0.045, C.iron, { pos: [0, 0.735, 0.165], rot: [0.12, 0, 0] });
      for (let i = 0; i < 7; i++) {
        const q = i / 6;
        R.tor('spine', 0.026, 0.0085, 4, 8, C.iron, {
          pos: [0.012 * S(i * 2), 0.675 - 0.05 * i, 0.19 + 0.022 * S(q * 3)],
          rot: [0.1, i % 2 ? 1.5 : 0.1, 0],
          scale: [1, 1.4, 1],
        });
      }
      for (const [n, s] of both('armA', 'armB')) {
        R.joint(n, 'spine', [s * 0.38, 0.44, 0]);
        R.joint(n + 'M', n, [0, -0.36, 0]);
        flesh(R, n, 'zeal-upper', { field: upper, lo: [-0.15, -0.46, -0.15], hi: [0.15, 0.16, 0.15], grid: 0.043, most: 0.065, wears: C.skin, tone: raw });
        flesh(R, n + 'M', 'zeal-fore', { field: fore, lo: [-0.11, -0.44, -0.1], hi: [0.11, 0.09, 0.1], grid: 0.036, most: 0.055, wears: C.skin, tone: raw });
        for (const y of [-0.16, -0.195, -0.23, -0.265, -0.3, -0.335])
          if (!R.light || y === -0.23 || y === -0.3)
            R.tor(n + 'M', 0.05 - 0.02 * (y + 0.16) * -1, 0.0165, 4, 10, C.cord, { pos: [0, y, 0], rot: [PI / 2 + 0.12 * S(y * 90), 0.1, 0] });
        flesh(R, n + 'M', 'zeal-fist' + s, {
          field: hand({ ...FIST, thumb: -s }),
          lo: [-0.13, -0.24, -0.08],
          hi: [0.13, 0.08, 0.17],
          grid: 0.024,
          most: 0.042,
          pos: [0, -0.355, 0],
          wears: C.skin,
          tone: raw,
        });
      }
      // THE BELL ON HIS HEAD, a slot sawn in it, and the chin that shows under the lip
      R.joint('neck', 'spine', [0, 0.8, 0.08]);
      flesh(R, 'neck', 'zeal-neck', { field: throat, lo: [-0.14, -0.2, -0.14], hi: [0.14, 0.25, 0.14], grid: 0.043, most: 0.06, wears: C.skin, tone: raw });
      R.joint('head', 'neck', [0, 0.1, 0.02]);
      R.sph('head', 0.15, 10, 8, C.mouth, { pos: [0, 0.2, 0.0], scale: [1.1, 1.1, 0.85] }); // the dark in there
      R.joint('jaw', 'head', [0, -0.02, 0.05]);
      flesh(R, 'jaw', 'zeal-chin', {
        field: chin,
        lo: [-0.12, -0.13, -0.08],
        hi: [0.12, 0.08, 0.14],
        grid: 0.025,
        most: 0.04,
        wears: C.skin,
        tone: (x, y, z, n, shut) => times(raw(x, y, z, n, shut), 1 - 0.3 * smooth(-0.045, -0.07, y)),
      });
      flesh(R, 'head', 'zeal-bell', {
        field: headBell,
        lo: [-0.37, -0.03, -0.37],
        hi: [0.37, 0.58, 0.37],
        grid: 0.035,
        most: 0.054,
        axis: [0, 0],
        pos: [0, 0.02, 0],
        rot: [0.06, 0, 0.05],
        wears: C.bronze,
        tone: (x, y, z) => {
          const out = Math.hypot(x, z) > bellR(clamp01(y / 0.5) * 0.5) - 0.018;
          if (!out) return [0.3, 0.26, 0.25];
          return lerp(times([1.05, 1.03, 1], 0.72 + 0.32 * smooth(0, 0.35, y)), [1.75, 1.45, 1.1], sawn(x, y, z)); // (bright where the saw went)
        },
      });
      // (what hums is a plain bell, the light of which stands round this one)
      const plain = R.prim('head', worn(castBell(0.5, 0.33, { crown: 0.44, waist: 0.56, steps: 8 }), 14), C.bronzeDk, {
        pos: [0, 0.02, 0],
        rot: [0.06, 0, 0.05],
        name: 'hb',
      });
      R.J.hbEchoes = R.echo(plain, 1, 0.12);
      plain.removeFromParent();
      R.box('head', 0.25, 0.058, 0.05, C.mouth, { pos: [0, 0.23, 0.142], rot: [0, 0, 0.05] });
      R.box('head', 0.036, 0.17, 0.05, C.mouth, { pos: [0, 0.135, 0.172], rot: [-0.35, 0, 0] });
      for (const [y, r] of [
        [0.045, 0.012],
        [0.085, 0.008],
        [0.345, 0.009],
        [0.375, 0.012],
      ])
        R.tor('head', bellR(y) + 0.004, r, 5, 22, C.bronzeDk, { pos: [0, 0.02 + y, 0.06 * y], rot: [PI / 2 + 0.06, 0.05, 0] });
      R.tor('head', 0.05, 0.018, 5, 10, C.iron, { pos: [-0.02, 0.565, 0.03] });
      for (const s of [-1, 1]) R.sph('head', 0.029, 8, 6, 'glow', { pos: [s * 0.062, 0.232 + s * 0.003, 0.172] });
      // THE CLAPPER: a rod as thick as a wrist, an eye at one end, a ball like a cannon's at the other. Local +y runs from his hands to the ball
      R.joint('club', null, [0.4, 1.3, 0.2]);
      R.lathe('club', [[0.036, -0.1], [0.04, 0.0], [0.036, 0.28], [0.043, 0.6], [0.056, LEN - 0.12]].map(([r, y]) => new THREE.Vector2(r, y)), 9, C.iron); // prettier-ignore
      R.tor('club', 0.055, 0.019, 5, 11, C.iron, { pos: [0, -0.145, 0], scale: [1, 1.15, 1] });
      for (let i = 0; i < 9; i++)
        if (!R.light || i % 3 === 0) R.tor('club', 0.044, 0.0135, 4, 9, C.cord, { pos: [0, -0.04 + 0.032 * i, 0], rot: [PI / 2 + 0.1, 0, 0] });
      flesh(R, 'club', 'zeal-shot', {
        field: shot,
        lo: [-0.23, -0.28, -0.22],
        hi: [0.23, 0.35, 0.22],
        grid: 0.046,
        most: 0.07,
        pos: [0, LEN, 0],
        axis: [0, 0],
        wears: C.plateDk,
        tone: (x, y, z) => (Math.abs(z) > 0.158 ? [3.4, 2.5, 1.5] : [1.2, 1.18, 1.15]),
      }); // bronze worn onto it by years of ringing
    },
    (p, J, R) => {
      const t = p.t,
        cr = Math.max(0, -p.lunge),
        ex = Math.max(0, p.lunge),
        on = p.awake || p.walk > 0.05 || p.attack > 0 || p.lunge ? 1 : 0,
        h = humanoidPose(p, J, { stoop: 0.18, lean: 0.03, headX: 0.12, headZ: 0.04, jawOpen: 0.1, hipY: 0.92, leg: 0.92, bob: 0.03 }),
        b = blowPhases(p),
        d = h.d;
      // he never stands up straight: the knees stay bent under the weight
      for (const l of ['legA', 'legB']) {
        J[l].rotation.x -= 0.5 * (1 - d);
        J[l + 'M'].rotation.x += 0.72 * (1 - d);
      }
      J.legA.rotation.z = -0.55 + 0.12 * p.walk;
      J.legB.rotation.z = 0.55 - 0.12 * p.walk;
      J.hips.position.y -= 0.1 * cr + 0.05 * ex;
      J.spine.rotation.x += 0.14 * (1 - b.w) * (1 - cr) * (1 - ex) * (1 - d) + 0.2 * ex - 0.12 * cr;
      J.spine.rotation.y += (0.3 * (1 - b.w) * (1 - ex) - 0.35 * b.coil * b.w) * on; // turned by the weight he drags on his right
      J.spine.rotation.z += -0.09 * on * (1 - b.w) * (1 - ex); // at rest he hangs on it with his whole weight
      J.hips.position.z = -0.054 * (1 - d);
      J.hips.position.y -= 0.09 * (1 - d); // (a wide stance is a low one)
      J.head.rotation.x += 0.024 * (1 - b.w) * (1 - d) - 0.25 * ex;
      J.head.rotation.y -= J.spine.rotation.y * 0.8;
      // where the clapper is: [x, y, z, turn], turn 0 = ball up, half a turn = ball down, a quarter forward = straight at you
      const drag = [0.5, 0.74 + 0.03 * S(p.phase * 2) * p.walk, -0.137, -2.22],
        set = (o, q, k) => o.map((v, i) => mix(v, q[i], k));
      let c = drag,
        side = -0.8 * (1 - d) * (1 - ease(cr)) * (ex > 0 ? 0 : 1); // how far the ball swings out to his side
      if (cr > 0) c = set(c, [0.36, 1.12, -0.25, -1.9], ease(cr));
      if (ex > 0) c = set([0.36, 1.12, -0.25, -1.9], [0.12, 1.2, 0.5, 1.5], ease(clamp01(ex * 1.0)));
      if (b.w > 0 || b.raise > 0) {
        // up and OUT to his side: seen in the real game (2026-12-23), straight up it hid behind his own bell from where you stand
        c = set(drag, [0.42, 1.6, 0.02, -0.3], b.raise);
        side = mix(mix(mix(side, -0.72, b.raise), 0, b.slam), -0.8, b.rec);
        c = set(c, [0.1, 1.12, 0.62, 1.86], b.slam);
        c = set(c, [drag[0], drag[1], drag[2], drag[3] + PI * 2], b.rec); // the swing carries through past his feet and out behind him again
      }
      if (d > 0) c = set(c, [0.62, 0.9, 0, -PI], d); // it lies along him
      J.club.position.set(c[0], c[1], c[2]);
      J.club.rotation.set(c[3], 0, side);
      const two = Math.max(b.w, cr, ex); // one hand drags it, two hands swing it
      if (d === 0) {
        // the free arm hangs out in front of him, long and open
        J.armA.rotation.set(-0.6 + J.armA.rotation.x, 0, -0.08);
        J.armAM.rotation.x = -0.35;
        reachFor(J, 'armB', J.club, [0.02, 0.04, 0], { a: 0.36, b: 0.42, twist: 0.35 });
        if (two > 0) reachFor(J, 'armA', J.club, [-0.02, 0.2, 0], { a: 0.36, b: 0.42, twist: -0.35, w: two });
      }
      R.ring(J.hbEchoes, Math.max(b.w * b.coil, cr) * (0.75 + 0.25 * S(t * 30))); // the bell on his head hums before he moves
      for (let i = 0; J['tat' + i]; i++) J['tat' + i].rotation.x = -0.02 + S(t * 1.5 + i * 1.2) * 0.05 + 0.3 * p.walk * S(p.phase + i * 0.8);
    },
    { sculpted: 'zealot' },
  );
}
