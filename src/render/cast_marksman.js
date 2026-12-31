// THE MARKSMAN, SCULPTED (2026-12-31; the design is of 2026-12-23 and did not change): a heron on stilts; the rifle is its beak.
/**
 * It stands in the shallows of a level on two impossible legs, and it is patient. Asleep, the long barrel is tucked down its breast like a heron's
 * beak and one foot is off the ground. Awake the neck unfolds. When it takes aim the whole bird levels into one straight line pointing at you, both
 * hands come up to hold the barrel the way you hold a flute, and the light at the muzzle swells (`p.snipe`, 0..1 over the whole tell). Up close it
 * pecks.
 */
import * as THREE from 'three';
import { makeCreature, blowPhases, ease, clamp01 } from './choir_kit.js';
import { walkLegs } from './gait.js';
import { reachFor } from './grasp.js';
import { cellsOf } from './choir_cells.js';
import { ball, carve, egg, melt, rod, smooth } from './figurekit.js';
import { cloth, flesh, lerp, times } from './flesh.js';
import { blade, both, fingerTips, hand } from './anatomy.js';

const S = Math.sin,
  K = Math.cos,
  PI = Math.PI,
  C = cellsOf('marksman'),
  A = 0.5,
  B = 0.68,
  HIP = 1.1,
  mix = (a, b, k) => a + (b - a) * k;

// ------------------------------------------------------------------------------------------------------------------------------------------- body
/** the body of a big wet bird, and the starved chest of whoever is inside it showing where the feathers part */
const TILT = 0.35,
  GAP = [0, 0.2, 0.33];
const trunk = (x, y, z) => {
  const yy = (y - 0.27) * K(TILT) + (z + 0.02) * S(TILT),
    zz = -(y - 0.27) * S(TILT) + (z + 0.02) * K(TILT),
    ax = Math.abs(x);
  let d = egg(x, yy, zz, [0, 0, 0], [0.305, 0.37, 0.38]);
  d += 0.011 * S(yy * 42 + 1.5 * S(x * 21)) * smooth(0.12, 0.2, Math.hypot(x, y - GAP[1])); // tufts, lying in rows
  d = melt(d, egg(x, y, z, [0, 0.02, -0.27], [0.15, 0.1, 0.22]), 0.12); // the rump
  d = melt(d, rod(x, y, z, [0, 0.42, 0.06], [0, 0.54, 0.09], 0.15, 0.1), 0.09); // up into the neck
  d = carve(d, egg(ax, y, z, GAP, [0.125, 0.19, 0.12]), 0.05);
  let c = egg(x, y, z, [0, 0.2, 0.17], [0.135, 0.22, 0.12]); // the breast in there: ribs, a breast bone, nothing under it
  c += 0.011 * S((y - 0.35 * ax) * 92) * smooth(0.01, 0.04, ax);
  c = melt(c, rod(x, y, z, [0, 0.33, 0.255], [0, 0.13, 0.29], 0.014, 0.01), 0.02);
  return Math.min(d, carve(c, egg(x, y, z, [0, 0.05, 0.28], [0.1, 0.07, 0.09]), 0.04));
};
const inGap = (x, y, z) => z > 0.1 && egg(x, y, z, GAP, [0.13, 0.195, 0.16]) < 0;

// ------------------------------------------------------------------------------------------------------------------------------------------- legs
const thigh = (x, y, z) => {
  const d = melt(rod(x, y, z, [0, 0.02, 0], [0, -0.44, 0], 0.125, 0.045), egg(x, y, z, [0, -0.1, -0.03], [0.12, 0.17, 0.13]), 0.05);
  return d + 0.009 * S(y * 62 + 1.4 * S(Math.atan2(x, z) * 5)) * smooth(-0.46, -0.3, y); // breeches of feathers
};
/** a man's shin bone, pulled out to twice its length, and the cord that works the foot */
const shank = (x, y, z) => {
  let d = rod(x, y, z, [0, 0, 0], [0, -0.66, 0], 0.03, 0.024);
  d = melt(d, egg(x, y, z, [0, 0.004, -0.006], [0.056, 0.062, 0.06]), 0.03); // the backward knee
  d = melt(d, ball(Math.abs(x), y, z, [0.03, -0.01, 0.012], 0.03), 0.02);
  d = melt(d, rod(x, y, z, [0, -0.03, -0.045], [0, -0.64, -0.03], 0.012, 0.009), 0.014);
  d += 0.0035 * S(y * 120) * smooth(0.0, 0.03, z); // scutes, down the front
  return melt(d, egg(x, y, z, [0, -0.655, 0], [0.036, 0.034, 0.038]), 0.025);
};
const TOES = [[-0.52, 0.25], [0, 0.31], [0.52, 0.25], [PI, 0.15]]; // prettier-ignore
const claw = (x, y, z) => {
  let d = egg(x, y, z, [0, 0.014, 0], [0.04, 0.034, 0.044]);
  for (const [a, l] of TOES)
    for (let i = 0; i < 3; i++) {
      const at = (k) => [(S(a) * l * k) / 3, 0.012 + 0.014 * S((k / 3) * PI), (K(a) * l * k) / 3];
      d = melt(d, rod(x, y, z, at(i * 0.8), at((i + 1) * 0.8), 0.0205 - 0.003 * i, 0.0175 - 0.003 * i), 0.012);
    }
  return Math.max(d, -0.004 - y);
};

// ------------------------------------------------------------------------------------------------------------------------------- arms, neck, head
const upper = (x, y, z) =>
  melt(rod(x, y, z, [0, 0.01, 0], [0, -0.35, 0], 0.055, 0.036), egg(x, y, z, [0, -0.13, 0], [0.052, 0.11, 0.055]), 0.03) + 0.006 * S(y * 80 + x * 40);
const fore = (x, y, z) => {
  let d = Math.min(rod(x, y, z, [0.012, 0, 0], [0.01, -0.39, 0], 0.024, 0.016), rod(x, y, z, [-0.013, 0, 0], [-0.01, -0.39, 0], 0.022, 0.016));
  d = melt(d, egg(x, y, z, [0, -0.1, 0.006], [0.036, 0.1, 0.036]), 0.025);
  return melt(d, egg(x, y, z, [0, 0.008, -0.016], [0.032, 0.036, 0.03]), 0.02);
};
const HAND = { s: 1.12, curl: 0.4, long: 1.2, bony: 1, fat: 1.15, spread: 0.16 };
const throat = (r0, r1, l) => (x, y, z) => {
  const ax = Math.abs(x);
  let d = rod(x, y, z, [0, -0.02, 0], [0, l, 0], r0, r1);
  d = melt(d, rod(ax, y, z, [r0 * 0.85, 0, 0.01], [r1 * 0.5, l, r1 * 0.75], 0.016, 0.013), 0.016); // two cords
  d = melt(d, rod(x, y, z, [0, 0, r0 * 0.75], [0, l, r1 * 0.8], 0.02, 0.018), 0.012); // the windpipe
  d += 0.0035 * S(y * 150) * smooth(r0 * 0.5, r0 * 0.9, z);
  if (y < 0.0 || y > l) return d;
  return melt(d, Math.hypot(x, (((y + 0.03) % 0.068) - 0.034) * 1.2, z + r1 * 0.95) - 0.02, 0.016); // knuckles behind
};
const EYE = [0.085, 0.055, 0.1],
  SEWN = [-0.056, 0.052, 0.102];
/** a long narrow skull; the mouth has been pulled open round the breech and has healed onto it */
const skull = (x, y, z) => {
  const ax = Math.abs(x);
  let d = egg(x, y, z, [0, 0.035, -0.035], [0.098, 0.108, 0.155]);
  d = melt(d, egg(x, y, z, [0, 0.0, 0.07], [0.074, 0.08, 0.1]), 0.05);
  d = melt(d, rod(ax, y, z, [0.008, 0.088, 0.128], [0.078, 0.082, 0.075], 0.016, 0.014), 0.02);
  d = melt(d, rod(ax, y, z, [0.09, 0.025, 0.02], [0.05, 0.012, 0.135], 0.017, 0.016), 0.024);
  d = carve(d, egg(x, y, z, [EYE[0], EYE[1], EYE[2] + 0.02], [0.05, 0.046, 0.05]), 0.014);
  d = melt(d, egg(x, y, z, SEWN, [0.026, 0.018, 0.02]), 0.014);
  d += 0.007 * smooth(0.007, 0.001, Math.abs(y - SEWN[1] + 0.003 - 5 * (x - SEWN[0]) ** 2)) * smooth(0.032, 0.022, Math.abs(x - SEWN[0]));
  for (const a of [0.5, 1.5, 2.6, 3.7, 4.8, 5.8])
    d = melt(d, rod(x, y, z, [S(a) * 0.075, 0.0 + K(a) * 0.07, 0.09], [S(a) * 0.05, K(a) * 0.045, 0.235], 0.014, 0.006), 0.016); // lips like roots
  return melt(d, rod(ax, y, z, [0.07, -0.02, 0.0], [0.05, -0.075, 0.1], 0.015, 0.011), 0.02);
};
const pale = (x, y, z, n, shut) => lerp([1.08, 1.05, 1.02], [0.72, 0.6, 0.7], 0.8 * smooth(0.15, 0.85, shut));
const wet = (x, y, z, n, shut) => times([1.08, 1.08, 1.05], (0.75 + 0.35 * smooth(-0.2, 0.7, n[1])) * (1 - 0.4 * shut));
const vane = (u, v) => {
  const q = Math.abs(u - 0.5) * 2;
  return times(q < 0.2 ? [1.7, 1.65, 1.5] : [1, 1, 1], (0.72 + 0.4 * v) * (0.88 + 0.16 * S(v * 40)));
};

export function marksman(tex) {
  return makeCreature(
    tex,
    (R) => {
      R.joint('hips', null, [0, HIP, -0.04]);
      for (const [n, s] of both('legA', 'legB')) {
        R.joint(n, 'hips', [s * 0.13, 0, 0]);
        R.joint(n + 'M', n, [0, -A, 0]);
        flesh(R, n, 'mark-thigh', { field: thigh, lo: [-0.17, -0.52, -0.2], hi: [0.17, 0.18, 0.17], grid: 0.045, wears: C.cloakDk, tone: wet });
        flesh(R, n + 'M', 'mark-shank', {
          field: shank,
          lo: [-0.09, -0.7, -0.09],
          hi: [0.09, 0.09, 0.09],
          grid: 0.03,
          most: 0.04,
          wears: C.bone,
          tone: (x, y) => lerp([1.1, 1.08, 1], [0.55, 0.5, 0.42], smooth(-0.35, -0.68, y)),
        });
        // where the bone did not hold it has been lashed
        for (const y of R.light ? [-0.29, -0.51] : [-0.27, -0.295, -0.32, -0.5, -0.525])
          R.tor(n + 'M', 0.031, 0.013, 5, 9, C.cord, { pos: [0, y, -0.004], rot: [PI / 2 + 0.12, 0, 0] });
        R.joint(n + 'F', n + 'M', [0, -B, 0]);
        flesh(R, n + 'F', 'mark-claw', {
          field: claw,
          lo: [-0.2, -0.03, -0.18],
          hi: [0.2, 0.08, 0.32],
          grid: 0.026,
          most: 0.032,
          wears: C.iron,
          tone: () => [1.3, 1.25, 1.15],
        });
        for (const [a, l] of TOES)
          R.cone(n + 'F', 0.014, 0.085, 5, C.bone, { pos: [S(a) * (l * 0.8 + 0.036), 0.012, K(a) * (l * 0.8 + 0.036)], rot: [PI / 2 + 0.14, 0, -a] });
      }
      R.joint('spine', 'hips', [0, 0.02, 0]);
      flesh(R, 'spine', 'mark-trunk', {
        field: trunk,
        lo: [-0.38, -0.2, -0.52],
        hi: [0.38, 0.66, 0.42],
        grid: 0.052,
        axis: [0, 0],
        wears: (x, y, z) => (inGap(x, y, z) ? C.skin : C.cloakDk),
        tone: (x, y, z, n, shut) => (inGap(x, y, z) ? pale(x, y, z, n, shut) : wet(x, y, z, n, shut)),
      });
      // the cloak folded like wings: the coverts, then the primaries, long quills laid one over the other down the flank and out behind
      for (const [w, s] of both('wingA', 'wingB')) {
        R.joint(w, 'spine', [s * 0.215, 0.5, 0.05]);
        flesh(R, w, 'mark-shoulder', {
          field: (x, y, z) => egg(x, y, z, [0, -0.05, -0.02], [0.155, 0.13, 0.205]) + 0.01 * S(y * 70 + 2 * S(x * 25 + z * 20)),
          lo: [-0.2, -0.22, -0.27],
          hi: [0.2, 0.12, 0.23],
          grid: 0.046,
          wears: C.cloak,
          tone: wet,
        });
        for (let i = 0; i < 7; i++) {
          const back = 0.32 + 0.15 * i;
          cloth(R, w, 'mark-quill' + i, {
            ...blade({ len: 0.68 + 0.075 * i, w: 0.085, bend: 0.05, seed: i, torn: 0.1 }),
            pos: [s * (0.13 - 0.02 * i), 0.0, 0.03 - 0.045 * i],
            rot: new THREE.Euler(back, s * 1.15, s * (0.62 - 0.075 * i), 'XZY'),
            wears: i % 2 ? C.cloakDk : C.cloak,
            tone: vane,
          });
        }
        for (let i = 0; i < 6; i += R.light ? 2 : 1)
          cloth(R, w, 'mark-covert' + i, {
            ...blade({ len: 0.3 + 0.03 * i, w: 0.075, bend: 0.03, seed: i + 9, torn: 0.14, blunt: 0.4 }),
            nv: 4,
            pos: [s * (0.165 - 0.012 * i), 0.02, 0.13 - 0.06 * i],
            rot: new THREE.Euler(0.2 + 0.12 * i, s * 1.2, s * (0.75 - 0.05 * i), 'XZY'),
            wears: C.cloak,
            tone: (u, v) => times(vane(u, v), 1.2),
          });
      }
      for (let i = 0; i < 5; i++)
        cloth(R, 'spine', 'mark-tail' + i, {
          ...blade({ len: 0.44 - 0.05 * Math.abs(i - 2), w: 0.07, bend: 0.06, seed: i + 20 }),
          nv: 4,
          pos: [(i - 2) * 0.045, 0.0, -0.36],
          rot: [0.9, 0, (i - 2) * 0.16],
          wears: i % 2 ? C.cloak : C.cloakDk,
          tone: vane,
        });
      // the collar the neck comes out of: a diver's, with its bolts
      R.tor('spine', 0.185, 0.034, 7, 16, C.brass, { pos: [0, 0.52, 0.08], rot: [PI / 2 + 0.4, 0, 0] });
      for (let i = 0; i < (R.light ? 1 : 8); i++) {
        const a = (i / 8) * PI * 2;
        R.sph('spine', 0.017, 6, 4, C.iron, { pos: [S(a) * 0.185, 0.548 - K(a) * 0.185 * S(0.4), 0.092 + K(a) * 0.185 * K(0.4)] });
      }
      for (const [n, s] of both('armA', 'armB')) {
        R.joint(n, 'spine', [s * 0.2, 0.4, 0.14]);
        R.joint(n + 'M', n, [0, -0.36, 0]);
        flesh(R, n, 'mark-upper', { field: upper, lo: [-0.09, -0.43, -0.09], hi: [0.09, 0.09, 0.09], grid: 0.034, wears: C.cloak, tone: wet });
        flesh(R, n + 'M', 'mark-fore', { field: fore, lo: [-0.06, -0.43, -0.07], hi: [0.06, 0.07, 0.07], grid: 0.024, most: 0.034, wears: C.skin, tone: pale });
        const o = { ...HAND, thumb: -s };
        flesh(R, n + 'M', 'mark-hand' + s, {
          field: hand(o),
          lo: [-0.11, -0.28, -0.06],
          hi: [0.11, 0.06, 0.14],
          grid: 0.02,
          most: 0.034,
          pos: [0, -0.39, 0],
          wears: C.skin,
          tone: pale,
        });
        for (const [[x, y, z], [, dy, dz]] of R.light ? [] : fingerTips(o))
          R.cone(n + 'M', 0.0075, 0.05, 4, C.bone, { pos: [x, y - 0.39 + dy * 0.018, z + dz * 0.018], rot: [Math.atan2(dz, dy), 0, 0] });
      }
      // the neck: two long lengths of it
      R.joint('neck', 'spine', [0, 0.46, 0.1]);
      flesh(R, 'neck', 'mark-neck', {
        field: throat(0.07, 0.048, 0.4),
        lo: [-0.12, -0.1, -0.12],
        hi: [0.12, 0.47, 0.13],
        grid: 0.036,
        most: 0.05,
        wears: C.skin,
        tone: pale,
      });
      R.joint('neckM', 'neck', [0, 0.4, 0]);
      flesh(R, 'neckM', 'mark-neckM', {
        field: throat(0.052, 0.045, 0.35),
        lo: [-0.1, -0.09, -0.1],
        hi: [0.1, 0.42, 0.1],
        grid: 0.028,
        most: 0.042,
        wears: C.skin,
        tone: pale,
      });
      for (const y of [0.08, 0.2, 0.32]) R.tor('neck', 0.082 - y * 0.05, 0.011, 5, 12, C.brass, { pos: [0, y, 0.004], rot: [PI / 2, 0, 0] });
      R.joint('head', 'neckM', [0, 0.35, 0]);
      flesh(R, 'head', 'mark-skull', {
        field: skull,
        lo: [-0.14, -0.13, -0.22],
        hi: [0.14, 0.17, 0.26],
        grid: 0.024,
        wears: C.skin,
        tone: (x, y, z, n, shut) => {
          const c = lerp(
            pale(x, y, z, n, shut),
            [0.55, 0.34, 0.42],
            0.8 * smooth(1.4, 0.7, Math.hypot((x - SEWN[0]) / 0.036, (y - SEWN[1]) / 0.03)) * smooth(0.05, 0.09, z),
          );
          return lerp(c, [0.75, 0.3, 0.34], 0.85 * smooth(0.13, 0.22, z)); // sore, where it meets the wood
        },
      });
      for (let i = 0; i < 3; i++)
        R.box('head', 0.0055, 0.032, 0.008, C.mouth, { pos: [SEWN[0] - 0.016 + i * 0.016, SEWN[1] - 0.002, SEWN[2] + 0.021], rot: [0, 0, 0.35 - 0.3 * i] });
      // the breech, and the barrel the face became: a reed a metre long, whipped with cord, a horn's mouth at the end
      flesh(R, 'head', 'mark-stock', {
        field: (x, y, z) => {
          let d = Math.max(egg(x, y, z, [0, 0, 0.22], [0.056, 0.05, 0.19]), z - 0.35);
          d = melt(d, rod(x, y, z, [0, -0.03, 0.12], [0, -0.075, 0.2], 0.022, 0.012), 0.03);
          return d;
        },
        lo: [-0.09, -0.11, 0.02],
        hi: [0.09, 0.08, 0.38],
        grid: 0.026,
        wears: C.reedDk,
        tone: (x, y, z) => times([1.15, 1.02, 0.85], 0.9 + 0.2 * S(z * 60)),
      });
      R.box('head', 0.075, 0.03, 0.12, C.iron, { pos: [0.012, 0.055, 0.21] });
      R.cyl('head', 0.012, 0.014, 0.07, 7, C.iron, { pos: [0.06, 0.05, 0.24], rot: [0, 0, 1.2] }); // the bolt
      const reed = [];
      const joints = R.light ? 6 : 20;
      for (let i = 0; i <= joints; i++) {
        const t = i / joints,
          node = Math.max(0, 1 - Math.abs(((t * 4.6) % 1) - 0.5) * 14);
        reed.push(new THREE.Vector2(mix(0.036, 0.023, t) + 0.007 * node, 0.32 + 0.94 * t));
      }
      R.lathe('head', reed, 10, C.reed, { rot: [PI / 2, 0, 0] });
      for (const z of [0.38, 0.62, 0.86, 1.1]) R.cyl('head', 0.038, 0.038, 0.034, 10, C.brass, { pos: [0, 0, z], rot: [PI / 2, 0, 0] });
      for (let i = 0; i < (R.light ? 1 : 5); i++) R.tor('head', 0.034, 0.0085, 4, 9, C.cord, { pos: [0, 0, 0.47 + 0.017 * i], rot: [0, 0, 0] });
      const horn = [[0.024, 0], [0.028, 0.05], [0.04, 0.1], [0.062, 0.135], [0.08, 0.15], [0.076, 0.156], [0.058, 0.142], [0.034, 0.1]]; // prettier-ignore
      R.prim(
        'head',
        new THREE.LatheGeometry(
          horn.map(([r, y]) => new THREE.Vector2(r, y)),
          R.round(14),
        ),
        C.brass,
        { pos: [0, 0, 1.2], rot: [PI / 2, 0, 0] },
      );
      R.cyl('head', 0.04, 0.04, 0.01, 10, C.mouth, { pos: [0, 0, 1.31], rot: [PI / 2, 0, 0] });
      R.sph('head', 0.035, 8, 6, 'glow', { pos: [0, 0, 1.345], name: 'lens' });
      // one great eye behind glass, the brass of it screwed to the bone
      const glass = [[0.02, -0.075], [0.06, -0.06], [0.066, 0.02], [0.062, 0.045], [0.052, 0.045], [0.05, 0.01]]; // prettier-ignore
      R.prim(
        'head',
        new THREE.LatheGeometry(
          glass.map(([r, y]) => new THREE.Vector2(r, y)),
          R.round(14),
        ),
        C.brass,
        { pos: [EYE[0], EYE[1], 0.075], rot: [PI / 2, 0, 0] },
      );
      R.tor('head', 0.108, 0.011, 4, 14, C.cord, { pos: [0, 0.06, -0.03], rot: [PI / 2 - 0.12, 0, 0], scale: [0.98, 1.42, 1] }); // its strap
      for (const a of R.light ? [] : [0.7, 2.3, 3.9, 5.5]) R.sph('head', 0.0095, 5, 4, C.iron, { pos: [EYE[0] + S(a) * 0.06, EYE[1] + K(a) * 0.06, 0.119] });
      R.sph('head', 0.05, 11, 8, 'glow', { pos: [EYE[0], EYE[1], 0.084], name: 'eye' });
      // the plume, which a heron has and which shows you where the head is
      for (const [i, x, l, r] of /** @type {any[]} */ ([
        [0, -0.03, 0.42, -1.9],
        [1, 0.035, 0.32, -1.65],
        [2, 0, 0.2, -1.25],
        [3, -0.01, 0.36, -2.1],
      ]))
        // prettier-ignore
        cloth(R, 'head', 'mark-plume' + i, {
          ...blade({ len: l, w: 0.024, bend: -0.05, seed: i, blunt: 0.1 }),
          nu: 2,
          nv: 5,
          pos: [x, 0.1, -0.1],
          rot: [PI + r, 0, x * 4],
          wears: C.plate,
          tone: () => [1.2, 1.2, 1.3],
        });
    },
    (p, J) => {
      const t = p.t,
        w = p.walk,
        ph = p.phase,
        sn = p.snipe ?? 0,
        up = p.awake || sn > 0 || w > 0.05 || p.attack > 0 ? 1 : 0,
        aim = ease(clamp01(sn * 4)),
        b = blowPhases(p),
        d = ease(clamp01(p.dead)),
        doze = 1 - up;
      // the walk of a wader: the knee goes backward, the foot folds as it comes up, and is placed (gait.js)
      const G = walkLegs({ phase: ph, pace: p.pace, a: A, b: B, lift: 0.24, bird: true });
      for (const n of ['A', 'B']) {
        const perch = n === 'B' ? doze * (1 - d) : 0, // it sleeps on one leg
          leg = J['leg' + n];
        leg.rotation.set(mix(0.42 - 0.95 * perch, G[n][0], w), 0, n === 'A' ? -0.07 + 0.09 * doze : 0.07);
        J['leg' + n + 'M'].rotation.x = mix(-0.78 + 2.05 * perch, G[n][1], w);
        J['leg' + n + 'F'].rotation.x = -(leg.rotation.x + J['leg' + n + 'M'].rotation.x) + G[n][2] * w + 0.9 * perch;
      }
      J.hips.position.y = mix(HIP, A + B - G.drop + 0.01, w) - 0.1 * aim;
      J.hips.position.x = 0.06 * doze + 0.03 * K(ph) * w;
      const peck = b.slam * (1 - b.rec),
        cock = b.coil;
      J.spine.rotation.set(0.05 + 0.03 * S(t * 1.2) + 0.22 * up + 0.32 * aim + 0.45 * peck - 0.3 * cock, 0, 0.03 * S(t * 0.7) - 0.04 * doze);
      // the neck: folded in sleep, an S awake, a straight line at the shot
      const n1 = mix(mix(-1.05, -0.75, up), 0.42, aim),
        n2 = mix(mix(1.75, 1.15, up), 0.5, aim);
      J.neck.rotation.set(n1 + 0.95 * peck - 0.35 * cock + 0.05 * S(ph * 2) * w, 0, 0);
      J.neckM.rotation.set(n2 - 0.35 * peck + 0.3 * cock, 0, 0);
      // what the head must add so that the barrel points where it should: down the breast asleep, low and searching awake, dead level at the shot
      const pitch = mix(mix(0.92, 0.5 + 0.12 * S(t * 0.8), up), 0, aim) * (1 - Math.max(peck, cock)) + 0.55 * peck + 0.1 * cock,
        L = p.awake ? Math.max(-0.7, Math.min(0.7, p.look ?? 0)) : 0;
      J.head.rotation.set(
        pitch - J.spine.rotation.x - J.neck.rotation.x - J.neckM.rotation.x,
        0.75 * L * (1 - aim) + 0.35 * S(t * 0.55) * up * (1 - aim) * (1 - b.w),
        0.1 * doze,
      );
      const breath = S(t * 1.6) * 0.03;
      J.wingA.rotation.set(0.05 * aim, 0, -0.06 + breath - 0.55 * cock - 0.25 * aim - 0.2 * peck);
      J.wingB.rotation.set(0.05 * aim, 0, 0.06 - breath + 0.55 * cock + 0.25 * aim + 0.2 * peck);
      // the hands: folded on the breast like a dead man's; at the shot they hold the barrel like a flute
      J.armA.rotation.set(0.12 * d, 0, -0.35 * d);
      J.armB.rotation.set(0.1 * d, 0, 0.5 * d);
      J.armAM.rotation.x = J.armBM.rotation.x = -0.3;
      if (d === 0) {
        reachFor(J, 'armA', J.spine, [0.07, 0.24, 0.36], { a: 0.36, b: 0.48, twist: 0.7 });
        reachFor(J, 'armB', J.spine, [-0.07, 0.17, 0.37], { a: 0.36, b: 0.48, twist: -0.7 });
      }
      if (d === 0 && aim > 0) {
        reachFor(J, 'armA', J.head, [-0.03, -0.09, 0.62], { a: 0.36, b: 0.48, w: aim });
        reachFor(J, 'armB', J.head, [0.03, -0.09, 0.36], { a: 0.36, b: 0.48, w: aim });
      }
      J.lens.scale.setScalar(0.55 + 1.6 * sn + 0.2 * S(t * 30) * aim);
      J.eye.scale.setScalar((0.5 + 0.5 * up) * (S(t * 0.9) > 0.985 ? 0.3 : 1) * (1 - 0.8 * d));
      if (d > 0) {
        J.rig.rotation.x = -1.5 * d;
        J.head.rotation.y = 1.55 * d; // the barrel falls to one side: a body does not lie on its own beak
        J.head.rotation.x = mix(J.head.rotation.x, 0.1, d);
        J.neck.rotation.x = mix(J.neck.rotation.x, 0, d);
        J.neckM.rotation.x = mix(J.neckM.rotation.x, 0, d);
        J.wingA.rotation.x = J.wingB.rotation.x = -0.75 * d;
      } else J.rig.rotation.x = 0;
    },
    { sculpted: 'marksman', varies: { wide: { head: 0.05 } } },
  );
}
