// BIG BELL GUY, SCULPTED (the Bulwark Shell; 2026-12-31, the design is of 2026-12-23 and did not change). Something crawls under a cracked church bell.
/**
 * A great bell comes down the street on its own. Two long arms reach out from under the lip and pull it along; through the crack in the bronze an eye
 * is looking at you. From the front the bronze stops nearly everything. To hit you it must heave the lip up off itself (`shell` swings on its back
 * edge), and there it is: what lives under there, soft, all mouth. That is when you shoot (the sim's `armor.opens`).
 */
import * as THREE from 'three';
import { makeCreature, churchBell, blowPhases, ease, clamp01 } from './choir_kit.js';
import { cellsOf } from './choir_cells.js';
import { flatten, reachFor } from './grasp.js';
import { ball, carve, egg, melt, rod, smooth } from './figurekit.js';
import { cloth, flesh, lerp, times } from './flesh.js';
import { both, fingerTips, foot, hand } from './anatomy.js';

const S = Math.sin,
  K = Math.cos,
  PI = Math.PI,
  C = cellsOf('bulwark'),
  HB = 1.4,
  RB = 1.02,
  mix = (a, b, k) => a + (b - a) * k;

// --------------------------------------------------------------------------------------------------------------------------------------- the bell
const PROFILE = churchBell(HB, RB, { crown: 0.29, waist: 0.41 }).sort((a, b) => a.y - b.y);
const skinR = (y) => {
  const i = Math.max(
    1,
    PROFILE.findIndex((q) => q.y >= y),
  );
  return mix(PROFILE[i - 1].x, PROFILE[i].x, clamp01((y - PROFILE[i - 1].y) / (PROFILE[i].y - PROFILE[i - 1].y || 1))) + 0.012;
};
const between = (l, t) => {
  const i = Math.max(
    1,
    l.findIndex((q) => q[0] >= t),
  );
  return mix(l[i - 1][1], l[i][1], smooth(l[i - 1][0], l[i][0], t));
};
/** the crack: how far it reaches to the right and to the left of the middle (radians), by the share of the height */
const RIGHT = [[-1, 0.24], [0.1, 0.22], [0.17, 0.42], [0.3, 0.46], [0.38, 0.68], [0.46, 0.5], [0.58, 0.46], [0.7, 0.24], [0.86, 0.16], [0.93, -0.02], [2, -0.3]], // prettier-ignore
  LEFT = [[-1, 0.42], [0.08, 0.4], [0.15, 0.2], [0.3, 0.25], [0.44, 0.16], [0.54, 0.02], [0.6, -0.12], [2, -0.3]]; // prettier-ignore
/** how far (radians) a place of the bell lies from the edge of the crack: less than nothing = in it */
const toCrack = (a, f) => (a >= 0 ? a - between(RIGHT, f) : -a - between(LEFT, f)) - 0.035 * S(f * 61) - 0.02 * S(f * 113 + 2);
const PANES = 28,
  half = (s) => ({
    at: (u, v) => {
      let a = s > 0 ? u * PI : -PI + u * PI;
      const y = v * HB,
        f = v,
        r = Math.max(0.004, skinR(y) - 0.012) + 0.012 * S(a * 3 + y * 9) * S(y * 7 - a * 2) * (1 - f);
      // (the broken edge follows the crack, not the panes)
      const d = toCrack(a, f);
      if (Math.abs(d) < PI / PANES) a -= Math.sign(a || 1) * d;
      return [S(a) * r - s * RB, y, K(a) * r];
    },
    nu: PANES,
    nv: 14,
    thick: 0.035,
    wears: (x, y, z) => (toCrack(Math.atan2(x + s * RB, z), y / HB) < -0.012 ? null : C.shell),
    tone: (u, v, inside) => {
      const a = s > 0 ? u * PI : -PI + u * PI,
        near = smooth(0.13, 0.02, Math.abs(toCrack(a, v)));
      if (inside) return lerp([0.62, 0.52, 0.42], [1.5, 1.2, 0.9], near);
      const run = 0.5 + 0.5 * S(a * 9 + S(v * 11) * 1.4),
        c = lerp([1.12, 1.06, 0.98], [0.78, 0.86, 0.8], 0.75 * run * smooth(0.95, 0.35, v));
      return lerp(lerp(c, [0.6, 0.52, 0.44], 0.7 * smooth(0.14, 0.0, v)), [1.75, 1.45, 1.1], near); // (mud at the lip, bright metal where it broke)
    },
  });

/** one of the drowned, cast on the bronze: a hood, a long shirt, hands together */
const saint = (x, y, z) => {
  const ax = Math.abs(x);
  let d = rod(x, y, z, [0, -0.13, 0], [0, 0.07, 0], 0.062, 0.036) + 0.004 * S(x * 150) * smooth(0, -0.1, y);
  d = melt(d, egg(x, y, z, [0, 0.135, 0.004], [0.036, 0.046, 0.036]), 0.012);
  d = carve(d, egg(x, y, z, [0, 0.13, 0.044], [0.02, 0.026, 0.018]), 0.008);
  d = melt(d, rod(ax, y, z, [0.048, 0.06, 0.015], [0.034, 0.0, 0.048], 0.017, 0.015), 0.008);
  return melt(d, rod(ax, y, z, [0.034, 0.0, 0.048], [0.004, 0.06, 0.062], 0.015, 0.01), 0.008);
};

// ------------------------------------------------------------------------------------------------------------------------------- what lives in it
const SOFT = [1.12, 1.02, 0.98];
/** like a crab out of its shell: rolls of it, the ribs of a man lost somewhere inside, the row of his back */
const back = (a, out = 1, x = 0) => [x, 0.18 + 0.33 * out * K(a), 0.3 - 0.56 * out * S(a)];
const KNOBS = Array.from({ length: 7 }, (_, i) => back(-0.25 + i * 0.32, 0.99));
const trunk = (x, y, z) => {
  const ax = Math.abs(x);
  let d = egg(x, y, z, [0, 0.18, 0.3], [0.4, 0.33, 0.56]);
  d += 0.02 * S(z * 24 + 0.6 * S(y * 9) + 1.2 * ax) * smooth(-0.3, 0.1, z) * (1 - 0.5 * smooth(0.35, 0.5, y)); // rolls
  d += 0.012 * S(y * 31 + z * 11) * S(x * 17) * smooth(0.25, 0.0, y);
  d = melt(d, egg(ax, y, z, [0.35, 0.2, 0.58], [0.2, 0.2, 0.2]), 0.13); // the shoulders are still a docker's
  d = melt(d, rod(x, y, z, [0, 0.24, 0.62], [0, 0.29, 0.86], 0.2, 0.17), 0.12);
  for (const q of [0.12, 0.3, 0.48])
    d = melt(d, Math.abs(Math.hypot(x / 1.18, (y - 0.17) / 0.98) - 0.335 + 0.2 * Math.abs(z - 0.3) ** 2) + Math.abs(z - q) * 0.8 - 0.012, 0.03);
  for (const k of KNOBS) d = melt(d, ball(x, y, z, k, 0.05), 0.035);
  return d;
};
const shoulderArm = (x, y, z) => {
  let d = rod(x, y, z, [0, 0.02, 0], [0, -0.56, 0], 0.145, 0.095);
  d = melt(d, egg(x, y, z, [0, -0.06, 0], [0.18, 0.18, 0.175]), 0.07);
  d = melt(d, egg(x, y, z, [0.02, -0.26, 0.05], [0.115, 0.18, 0.105]), 0.05);
  return melt(d, rod(x, y, z, [-0.07, -0.12, -0.08], [0, -0.52, -0.07], 0.04, 0.026), 0.04);
};
const foreArm = (x, y, z) => {
  let d = rod(x, y, z, [0, 0, 0], [0, -0.66, 0], 0.1, 0.066);
  d = melt(d, egg(x, y, z, [0.01, -0.17, -0.01], [0.132, 0.2, 0.125]), 0.06);
  d = melt(d, egg(x, y, z, [0, 0.02, -0.055], [0.07, 0.075, 0.06]), 0.04); // the elbow
  d = melt(d, rod(x, y, z, [0.06, -0.1, 0.1], [0.012, -0.62, 0.05], 0.017, 0.014), 0.026);
  return melt(d, rod(x, y, z, [-0.075, -0.12, 0.05], [-0.03, -0.6, 0.045], 0.015, 0.012), 0.024);
};
const PAW = { s: 2.05, curl: 0.42, spread: 0.24, long: 1.05, bony: 1, fat: 1.12 };
const thigh = (x, y, z) =>
  melt(rod(x, y, z, [0, 0, 0], [0, -0.36, 0], 0.165, 0.105), egg(x, y, z, [0, -0.12, -0.05], [0.16, 0.2, 0.15]), 0.06) + 0.008 * S(y * 40 + x * 20);
const shin = (x, y, z) => melt(rod(x, y, z, [0, 0, 0], [0, -0.34, 0], 0.098, 0.062), egg(x, y, z, [0, -0.12, -0.03], [0.095, 0.12, 0.095]), 0.04);

// ------------------------------------------------------------------------------------------------------------------------------------------- head
const EYE = [0.1, 0.2, 0.215],
  SEWN = [-0.115, 0.195, 0.2];
/** a man's head that went on growing where the mouth is */
const skull = (x, y, z) => {
  const ax = Math.abs(x);
  let d = egg(x, y, z, [0, 0.15, -0.04], [0.235, 0.2, 0.24]);
  d = melt(d, egg(x, y, z, [0, 0.04, 0.08], [0.285, 0.13, 0.2]), 0.09); // the upper jaw, wider than the head
  d = melt(d, rod(ax, y, z, [0.02, 0.262, 0.2], [0.2, 0.235, 0.12], 0.034, 0.03), 0.045); // the brow
  d = melt(d, rod(ax, y, z, [0.24, 0.1, 0.03], [0.17, 0.075, 0.21], 0.04, 0.036), 0.05);
  d = melt(d, rod(x, y, z, [0, 0.2, 0.215], [0, 0.125, 0.265], 0.024, 0.036), 0.035); // what was a nose
  d = carve(d, egg(ax, y, z, [0.02, 0.105, 0.29], [0.012, 0.012, 0.03]), 0.012);
  d = carve(d, egg(x, y, z, [EYE[0], EYE[1], EYE[2] + 0.05], [0.076, 0.064, 0.075]), 0.02);
  d = melt(d, Math.max(ball(x, y, z, [EYE[0], EYE[1], EYE[2] - 0.012], 0.08), 0.02 - Math.hypot(x - EYE[0], (y - EYE[1]) * 1.35) + 0.034), 0.012); // the lids
  d = melt(d, egg(x, y, z, SEWN, [0.05, 0.034, 0.035]), 0.03); // the other lies shut under its lid
  d += 0.012 * smooth(0.012, 0.002, Math.abs(y - SEWN[1] + 0.006 - 2.4 * (x - SEWN[0]) ** 2)) * smooth(0.06, 0.045, Math.abs(x - SEWN[0]));
  d = carve(d, egg(x, y, z, [0, -0.07, 0.14], [0.225, 0.115, 0.24]), 0.03); // and all the rest of it is mouth
  d = melt(d, rod(ax, y, z, [0, 0.032, 0.275], [0.15, 0.022, 0.205], 0.022, 0.019), 0.018);
  d = melt(d, rod(ax, y, z, [0.15, 0.022, 0.205], [0.225, -0.04, 0.06], 0.019, 0.017), 0.018);
  // it frowns to the back of the head
  d = melt(d, rod(ax, y, z, [0.03, 0.325, 0.02], [0.12, 0.3, 0], 0.009, 0.006), 0.022);
  d = melt(d, rod(ax, y, z, [0.03, 0.304, 0.139], [0.12, 0.279, 0.112], 0.009, 0.006), 0.022);
  return d;
};
const jaw = (x, y, z) => {
  const ax = Math.abs(x);
  let d = rod(ax, y, z, [0.215, 0.05, -0.06], [0.19, -0.04, 0.06], 0.036, 0.036);
  d = melt(d, rod(ax, y, z, [0.19, -0.04, 0.06], [0.0, -0.06, 0.245], 0.036, 0.042), 0.04);
  d = melt(d, egg(x, y, z, [0, -0.075, 0.08], [0.17, 0.035, 0.18]), 0.05);
  d = melt(d, egg(x, y, z, [0, -0.1, 0.225], [0.07, 0.05, 0.045]), 0.05); // the chin
  d = melt(d, egg(x, y, z, [0, -0.13, 0.06], [0.1, 0.07, 0.13]), 0.06); // a bag of skin under it
  return melt(d, egg(x, y, z, [0.01, -0.03, 0.09], [0.085, 0.03, 0.14]), 0.02); // the tongue
};
const mould = (x, y, z, n, shut) =>
  lerp(times([1.08, 1.05, 1.0], 0.82 + 0.3 * (0.5 + 0.5 * S(x * 19 + S(y * 15) * 2 + z * 17))), [0.8, 0.52, 0.55], 0.75 * smooth(0.2, 0.9, shut));
const GUM = [0.42, 0.1, 0.12];
const TEETH = [-0.185, -0.15, -0.115, -0.078, -0.04, 0.0, 0.036, 0.08, 0.118, 0.152, 0.186];

export function bulwark(tex) {
  return makeCreature(
    tex,
    (R) => {
      R.joint('hips', null, [0, 0.47, -0.35]);
      for (const [n, s] of both('legA', 'legB')) {
        R.joint(n, 'hips', [s * 0.4, 0, 0]);
        R.joint(n + 'M', n, [0, -0.36, 0]);
        flesh(R, n, 'bulw-thigh', {
          field: thigh,
          lo: [-0.24, -0.5, -0.26],
          hi: [0.24, 0.22, 0.24],
          grid: 0.058,
          most: 0.06,
          wears: C.flesh,
          tone: () => SOFT,
        });
        flesh(R, n + 'M', 'bulw-shin', { field: shin, lo: [-0.14, -0.44, -0.16], hi: [0.14, 0.12, 0.14], grid: 0.055, wears: C.skin, tone: mould });
        flesh(R, n + 'M', 'bulw-foot' + s, {
          field: foot({ s: 1.55, side: s, fat: 1.15 }),
          lo: [-0.15, -0.12, -0.13],
          hi: [0.15, 0.12, 0.34],
          grid: 0.04,
          most: 0.05,
          pos: [0, -0.36, 0],
          rot: [-0.45, 0, 0],
          wears: C.skin,
          tone: (x, y, z, m, shut) => times(mould(x, y, z, m, shut), 0.72 + 0.28 * smooth(-0.1, 0.05, y)),
        });
        R.tor(n + 'M', 0.082, 0.022, 6, 12, C.iron, { pos: [0, -0.29, 0], rot: [PI / 2, 0, 0] });
      }
      R.joint('spine', 'hips', [0, 0.03, 0]);
      flesh(R, 'spine', 'bulw-trunk', {
        field: trunk,
        lo: [-0.6, -0.22, -0.34],
        hi: [0.6, 0.6, 1.06],
        grid: 0.07,
        wears: (x, y, z) => (KNOBS.some((k) => ball(x, y, z, k, 0.05) < 0.012) ? C.bone : z > 0.66 || (Math.abs(x) > 0.36 && z > 0.42) ? C.skin : C.flesh),
        tone: (x, y, z, n, shut) => lerp(SOFT, [0.62, 0.36, 0.42], 0.8 * smooth(0.15, 0.9, shut)),
      });
      // the face: a mouth that takes up the whole of it
      R.joint('neck', 'spine', [0, 0.28, 0.9]);
      R.joint('head', 'neck', [0, 0, 0]);
      flesh(R, 'head', 'bulw-skull', {
        field: skull,
        lo: [-0.33, -0.1, -0.32],
        hi: [0.33, 0.39, 0.33],
        grid: 0.031,
        axis: [0, -0.05],
        wears: C.skin,
        tone: (x, y, z, n, shut) => {
          let c = mould(x, y, z, n, shut);
          c = lerp(c, [0.3, 0.2, 0.26], 0.9 * smooth(1.25, 0.7, Math.hypot((x - EYE[0]) / 0.085, (y - EYE[1]) / 0.075)) * smooth(0.1, 0.16, z));
          c = lerp(c, [0.75, 0.42, 0.5], 0.7 * smooth(1.2, 0.5, Math.hypot((x - SEWN[0]) / 0.075, (y - SEWN[1]) / 0.05)) * smooth(0.1, 0.16, z));
          return lerp(c, GUM, smooth(0.02, -0.005, egg(x, y, z, [0, -0.07, 0.14], [0.225, 0.115, 0.24])));
        },
      });
      R.sph('head', 0.062, 12, 9, 'glow', { pos: [EYE[0], EYE[1], EYE[2] - 0.004], name: 'eye' });
      for (let i = 0; i < 4; i++)
        R.box('head', 0.009, 0.05, 0.012, C.mouth, {
          pos: [SEWN[0] - 0.036 + i * 0.024, SEWN[1] - 0.006, SEWN[2] + 0.037 - 0.004 * i],
          rot: [0, 0, 0.3 - 0.2 * i],
        }); // sewn
      TEETH.forEach((x, i) => {
        const l = 0.085 + 0.045 * S(i * 5.3);
        R.cone('head', 0.021, l, 6, C.bone, { pos: [x, 0.012 - l / 2, 0.268 - x * x * 2.7], rot: [PI + 0.12, 0, x * 0.8 + 0.12 * S(i * 9)] });
      });
      R.joint('jaw', 'head', [0, -0.06, 0.0]);
      flesh(R, 'jaw', 'bulw-jaw', {
        field: jaw,
        lo: [-0.28, -0.24, -0.14],
        hi: [0.28, 0.12, 0.31],
        grid: 0.038,
        wears: (x, y, z) => (egg(x, y, z, [0.01, -0.03, 0.09], [0.085, 0.03, 0.14]) < 0.008 && y > -0.045 ? C.flesh : C.skin),
        tone: (x, y, z, n, shut) => lerp(mould(x, y, z, n, shut), GUM, smooth(0.2, 0.7, n[1]) * smooth(0.02, -0.02, Math.hypot(x / 1.1, z - 0.06) - 0.18)),
      });
      TEETH.slice(1, -1).forEach((x, i) => {
        const l = 0.085 + 0.05 * S(i * 3.7 + 1);
        R.cone('jaw', 0.019, l, 6, C.bone, { pos: [x + 0.014, l / 2 - 0.035, 0.25 - x * x * 3.4], rot: [0.08, 0, -x * 0.9 + 0.14 * S(i * 7)] });
      });
      // the arms: too long, a docker's to the elbow and then something else's
      for (const [n, s] of both('armA', 'armB')) {
        R.joint(n, 'spine', [s * 0.42, 0.2, 0.55]);
        R.joint(n + 'M', n, [0, -0.56, 0]);
        flesh(R, n, 'bulw-arm', { field: shoulderArm, lo: [-0.24, -0.68, -0.24], hi: [0.24, 0.2, 0.24], grid: 0.062, wears: C.skin, tone: mould });
        flesh(R, n + 'M', 'bulw-fore', { field: foreArm, lo: [-0.18, -0.74, -0.18], hi: [0.18, 0.14, 0.18], grid: 0.066, wears: C.skin, tone: mould });
        // a shackle, and what is left of its chain: he was chained to the bell first
        for (const y of [-0.42, -0.53]) R.tor(n + 'M', 0.096, 0.027, 6, 14, C.iron, { pos: [0, y, 0], rot: [PI / 2, 0, 0] });
        R.cyl(n + 'M', 0.105, 0.1, 0.1, 12, C.iron, { pos: [0, -0.475, 0] });
        R.joint(n + 'C', n + 'M', [0, -0.475, 0.11]);
        for (let i = 0; i < 4; i++)
          R.tor(n + 'C', 0.03, 0.01, 5, 8, C.iron, { pos: [0, -0.045 * i, 0.012], rot: [0, (i % 2) * (PI / 2), 0], scale: [0.72, 1.12, 1] });
        R.joint(n + 'H', n + 'M', [0, -0.66, 0]);
        const o = { ...PAW, thumb: -s },
          H = hand(o);
        flesh(R, n + 'H', 'bulw-hand' + s, {
          field: (x, y, z) => H(x, -z, -y),
          lo: [-0.22, -0.2, -0.1],
          hi: [0.22, 0.09, 0.42],
          grid: 0.039,
          wears: C.skin,
          tone: (x, y, z, m, shut) => lerp(mould(x, y, z, m, shut), [0.62, 0.54, 0.46], 0.75 * smooth(0.12, 0.34, z)),
        });
        for (const [[x, y, z], [dx, dy, dz]] of fingerTips(o)) {
          const L = 0.13,
            to = new THREE.Vector3(dx, -dz, -dy),
            e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), to));
          R.cone(n + 'H', 0.021, L, 6, C.bone, { pos: [x + (to.x * L) / 3, -z + (to.y * L) / 3, -y + (to.z * L) / 3], rot: [e.x, e.y, e.z] });
        }
      }
      // THE BELL, hinged on its back edge
      R.joint('shell', null, [0, 0.26, -0.98]);
      const at = [0, 0, 0.98]; // it is two halves that hold together until it dies: the crack in front, a hair line behind
      for (const [n, s] of both('halfA', 'halfB')) {
        R.joint(n, 'shell', [s * RB, 0, at[2]]); // each falls about its own edge of the lip
        cloth(R, n, 'bulw-bell' + s, half(s));
      }
      // the lip, bound; it stops at the crack. The bands above it, and the great iron staples somebody tried to close the crack with
      const arc = (s, y, r, a0) => Array.from({ length: 11 }, (_, i) => mix(a0, PI, i / 10)).map((a) => [s * S(a) * r - s * RB, y, K(a) * r]);
      for (const [n, s, a0] of /** @type {any[]} */ ([
        ['halfA', -1, 0.42],
        ['halfB', 1, 0.24],
      ])) {
        R.tube(n, arc(s, 0.03, RB, a0), Array(11).fill(0.07), 7, C.bronze, { name: n + 'Lip' });
        R.tube(n, arc(s, 0.35 * HB, skinR(0.35 * HB), s < 0 ? 0.3 : 0.72), Array(11).fill(0.03), 5, C.bronze);
        R.tube(n, arc(s, 0.4 * HB, skinR(0.4 * HB), s < 0 ? 0.3 : 0.74), Array(11).fill(0.02), 5, C.shellDk);
        R.tube(n, arc(s, 0.74 * HB, skinR(0.74 * HB), s < 0 ? 0.05 : 0.26), Array(11).fill(0.026), 5, C.bronze);
        R.tube(n, arc(s, 0.87 * HB, skinR(0.87 * HB), 0.02), Array(11).fill(0.034), 5, C.shellDk);
        // the parish that paid for it, cast on: a row of the drowned, praying
        for (let i = 0; i < 5; i++) {
          const a = 0.98 + i * 0.46,
            r = skinR(0.5 * HB) - 0.004;
          flesh(R, n, 'bulw-saint', {
            field: saint,
            lo: [-0.09, -0.17, -0.05],
            hi: [0.09, 0.21, 0.09],
            grid: R.light ? 0.03 : 0.034,

            pos: [s * S(a) * r - s * RB, 0.53 * HB, K(a) * r],
            rot: new THREE.Euler(-0.13, s * a, 0, 'YXZ'),
            wears: C.bronze,
            tone: (x, y) => times([1.05, 1, 0.95], 0.7 + 0.4 * smooth(-0.15, 0.1, y)),
          });
        }
        // barnacles, where it lay in the harbour
        for (let i = 0; i < 7; i++) {
          const a = 1.0 + ((i * 1.37) % 1.9),
            y = 0.09 + 0.05 * ((i * 7) % 5),
            r = skinR(y * HB);
          R.cyl(n, 0.016, 0.034, 0.036, 6, C.bone, { pos: [s * S(a) * r - s * RB, y * HB, K(a) * r], rot: [PI / 2 - 0.5, s * a, 0, 'YXZ'] });
        }
      }
      for (const [y, a0, a1] of [
        [0.8, -0.2, 0.36],
        [0.66, -0.22, 0.48],
      ]) {
        const P = (a, o) => [S(a) * (skinR(y * HB) + o) + RB, y * HB + 0.02 * a, K(a) * (skinR(y * HB) + o)];
        const nail = [P(a0, -0.03), P(a0, 0.05), P(mix(a0, a1, 0.35), 0.075), P(mix(a0, a1, 0.7), 0.075), P(a1, 0.05), P(a1, -0.03)];
        R.tube('halfA', nail, Array(6).fill(0.024), 6, C.iron);
      }
      R.J.lipEchoes = [...R.echo(R.J.halfALip, 1, 0.05), ...R.echo(R.J.halfBLip, 1, 0.05)];
      // it cracks as he is worn down (`p.worn`, src/engine/heavy.js): [half, name, [[angle from the front, share of the height], ...]]
      for (const [n, s, name, pts] of /** @type {any[]} */ ([
        ['halfB', 1, 'crack1', [[0.95, 0.03], [0.78, 0.14], [1.02, 0.25], [0.72, 0.38], [0.98, 0.5], [0.7, 0.66], [0.9, 0.8]]], // prettier-ignore
        ['halfB', 1, 'crack1b', [[1.02, 0.25], [1.4, 0.32], [1.55, 0.45]]], // prettier-ignore
        ['halfA', -1, 'crack2', [[0.8, 0.03], [1.05, 0.12], [0.75, 0.24], [1.1, 0.36], [0.8, 0.52], [1.2, 0.62]]], // prettier-ignore
        ['halfA', -1, 'crack2b', [[1.1, 0.36], [1.6, 0.4], [1.9, 0.56], [2.2, 0.6]]], // prettier-ignore
      ]))
        R.tube(
          n,
          pts.map(([a, y]) => [s * S(a) * skinR(y * HB) - s * RB, y * HB, K(a) * skinR(y * HB)]),
          pts.map((_, i) => 0.05 - (0.032 * i) / (pts.length - 1)),
          4,
          'glow',
          { name },
        );
    },
    (p, J, R) => {
      const t = p.t,
        w = p.walk,
        ph = p.phase,
        a = p.attack,
        d = ease(clamp01(p.dead)),
        stuck = ease(clamp01(p.stuck ?? 0)), // he ran into a wall: the bell has ridden up on him, and he cannot get it down
        low = clamp01(p.ram ?? 0) * (1 - stuck), // about to run (0..1), and running (2): the lip on the floor in front, like a ram's head
        runs = (p.ram ?? 0) > 1 ? low : 0,
        open = Math.max(stuck, a > 0 ? ease(clamp01(a / 0.2)) * (1 - ease(clamp01((a - 0.86) / 0.14))) : 0),
        b = blowPhases(p),
        lurch = b.slam * (1 - b.rec),
        coil = b.coil;
      for (const [n, q, s] of /** @type {any[]} */ ([
        ['legA', S(ph), -1],
        ['legB', -S(ph), 1],
      ])) {
        J[n].rotation.set(-1.25 + 0.3 * q * w, 0, s * 0.2);
        J[n + 'M'].rotation.x = 1.7 - 0.15 * q * w;
      }
      J.hips.position.y = 0.47 + 0.03 * Math.abs(S(ph)) * w;
      J.hips.position.z = -0.35 + 0.3 * lurch - 0.1 * coil;
      J.spine.rotation.set(-0.12 * coil + 0.12 * lurch, 0.06 * S(ph) * w, 0);
      // the bell: it drags, it rocks, one heave for each pull of an arm
      // (it sits on him crooked)
      const drag = 0.07 * Math.abs(S(ph)) * w + 0.02 * (1 + S(t * 1.5)) * (1 - d);
      const rattle = 0.03 * S(t * 47) * (low - runs) + 0.05 * S(t * 13) * stuck;
      J.shell.rotation.set(-0.82 * open - 0.22 * stuck - drag * (1 - low) - 0.05 + 0.17 * low, 0, 0.08 * (1 - 0.6 * open) + 0.05 * S(ph) * w + rattle);
      for (const [n, k] of Object.entries({ crack1: 0.3, crack1b: 0.45, crack2: 0.6, crack2b: 0.75 })) {
        const seen = (J[n].visible = (p.worn ?? 0) >= k);
        J[n].scale.setScalar(seen ? 1 : 1e-4); // (a sleeping body is merged into one mesh, and a merge keeps what is only hidden)
      }
      J.shell.position.x = 0.18;
      J.shell.position.z = -0.98 - 0.12 * lurch;
      J.rig.position.z = 0.5 * lurch - 0.45 * ease(low) * (runs ? 0 : 1) + 0.15 * runs;
      J.neck.rotation.x = -0.1 - 0.25 * open;
      J.neck.position.z = 0.9 - 0.62 * ease(low); // for the run the head goes in, and the bell goes first
      const eyes = p.awake ? Math.max(-0.7, Math.min(0.7, p.look ?? 0)) : 0.2 * S(t * 0.4);
      J.head.rotation.set(0.05 * S(t * 0.9) - 0.3 * stuck, 0.45 * S(t * 7) * stuck + 0.5 * (1 - stuck) * eyes, 0.1 * S(t * 0.6));
      J.jaw.rotation.x = 0.12 + 0.75 * open + 0.08 * S(t * 11) * open;
      J.eye.scale.setScalar((p.awake || a > 0 ? 1.1 : 0.7) * (S(t * 0.8) > 0.985 ? 0.2 : 1) * (1 - 0.9 * d));
      // the hands: flat on the ground in front, pulling in turn; both go up for the blow and come down where you stand
      for (const [n, q, s] of /** @type {any[]} */ ([
        ['armA', S(ph), -1],
        ['armB', -S(ph), 1],
      ])) {
        const c = n === 'armA' ? K(ph) : -K(ph),
          y = 0.07 - J.hips.position.y + 0.16 * Math.max(0, c) * w + 1.05 * coil - 0.02 * lurch + (0.75 + 0.25 * S(t * 9 + s)) * stuck,
          z = 1.62 + 0.24 * q * w * (1 + runs) - 0.05 * coil + 0.12 * lurch - 0.35 * (low - runs);
        reachFor(J, n, J.hips, [s * (1.15 - 0.3 * open), y, z], { a: 0.56, b: 0.66, twist: s * 0.35 + PI });
        flatten(J, n + 'H', -0.9 * coil + 0.35 * Math.max(0, c) * w);
      }
      R.ring(J.lipEchoes, open * (1 - lurch));
      if (d > 0) {
        // dead: the crack runs all the way round. The bell falls open in two halves and rocks still, and what lived in it lies there in the light
        const T = p.dead,
          fall = clamp01((T - 0.12) / 0.5) ** 2,
          rock = 0.07 * S(Math.max(0, T - 0.62) * 26) * (1 - clamp01((T - 0.62) / 0.36));
        J.shell.rotation.set(0, 0, 0);
        J.shell.position.y = 0.26 - 0.24 * fall;
        J.halfA.rotation.z = (1.98 + rock) * fall;
        J.halfB.rotation.z = -(1.94 - rock) * fall;
        J.halfA.position.set(-RB + 0.45 * fall, 0.05 * fall, 0.98 - 0.1 * fall);
        J.halfB.position.set(RB - 0.45 * fall, 0.05 * fall, 0.98 + 0.16 * fall);
        J.hips.position.y = mix(J.hips.position.y, 0.22, d);
        J.legA.rotation.set(mix(J.legA.rotation.x, 1.35, d), 0, -0.45);
        J.legB.rotation.set(mix(J.legB.rotation.x, 1.45, d), 0, 0.3);
        J.legAM.rotation.x = mix(J.legAM.rotation.x, 0.1, d);
        J.legBM.rotation.x = mix(J.legBM.rotation.x, 0.05, d);
        J.neck.rotation.x = 0.5 * d;
        J.head.rotation.z = 0.5 * d;
        J.jaw.rotation.x = 0.6 * d;
      } else {
        for (const [n, s] of both('halfA', 'halfB')) {
          J[n].rotation.z = 0;
          J[n].position.set(s * RB, 0, 0.98);
        }
        J.shell.position.y = 0.26;
      }
    },
    {
      sculpted: 'bulwark',
      late: { armAC: { f: 1.7, damp: 0.2, max: 0.7 }, armBC: { f: 1.7, damp: 0.2, max: 0.7 }, jaw: { f: 4, damp: 0.3, max: 0.1, turn: 0.03, push: 0.02 } },
    },
  );
}
