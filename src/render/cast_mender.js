// THE MENDER, SCULPTED (2026-12-31; the design is of 2026-12-23 and did not change): a pincushion on six needles, an old woman under it, sewing.
/**
 * She sews the dead back together. She has the pins in her mouth, the way a seamstress has. When she mends (`p.heal`) the cushion lights up from
 * inside and her arm goes fast. She is small and she runs; the front pair of needles is for whoever follows her.
 */
import * as THREE from 'three';
import { makeCreature, blowPhases, ease, clamp01 } from './choir_kit.js';
import { cellsOf } from './choir_cells.js';
import { reachFor } from './grasp.js';
import { ball, egg, melt, rod, smooth } from './figurekit.js';
import { cloth, flesh, lerp, times } from './flesh.js';
import { along, soft, blade, both, face, fingerTips, flush, hand } from './anatomy.js';

const S = Math.sin,
  K = Math.cos,
  PI = Math.PI,
  C = cellsOf('mender'),
  LEGS = [
    [0.75, 0.05],
    [1.57, 0],
    [2.4, -0.05],
  ].flatMap(([a, z]) => [
    [-a, z],
    [a, z],
  ]),
  UP = 0.36,
  LO = 0.98,
  HIP = 0.64,
  V2 = (pts) => pts.map(([r, y]) => new THREE.Vector2(r, y)),
  mix = (a, b, k) => a + (b - a) * k;

// ---------------------------------------------------------------------------------------------------------------------------------- the cushion
const lobe = (x, z) => Math.abs(K(4 * (Math.atan2(x, z) + 0.196)));
/** stuffed cloth, tied into eighths, sunk where the cords meet */
const cushion = (x, y, z) => {
  const l = lobe(x, z),
    r = Math.hypot(x, z),
    k = 1 - 0.13 * (1 - l) ** 2 * smooth(0.03, 0.16, r);
  let d = egg(x / k, y, z / k, [0, 0.235, 0], [0.305, 0.262, 0.3]);
  d += 0.03 * smooth(0.13, 0.0, r);
  return d + 0.005 * S(y * 44 + 5 * l) * S(Math.atan2(x, z) * 13) * smooth(0.05, 0.2, r); // it is lumpy; it was stuffed by hand
};
const PINS = [
  [0.5, 1.1, 0.2, 0],
  [-0.7, 0.95, 0.22, 1],
  [1.9, 0.75, 0.2, 2],
  [-1.9, 0.6, 0.22, 0],
  [2.9, 0.9, 0.2, 1],
  [-2.8, 0.4, 0.2, 2],
  [-0.1, 1.45, 0.19, 0],
  [1.25, 0.35, 0.13, 1],
  [-1.25, 0.2, 0.12, 0],
];

// -------------------------------------------------------------------------------------------------------------------------------- the old woman
const bodice = (x, y, z) => {
  const a = Math.atan2(x, z);
  let d = egg(x, y, z, [0, 0.03, 0], [0.165, 0.2, 0.135]);
  d = melt(d, egg(Math.abs(x), y, z, [0.12, 0.145, 0.0], [0.07, 0.06, 0.07]), 0.06); // round shoulders
  d = melt(d, rod(x, y, z, [0, 0.1, -0.08], [0, 0.21, -0.02], 0.085, 0.06), 0.06); // a hump
  return d + 0.009 * S(a * 9 + 2 * S(y * 14)) * smooth(0.12, -0.12, y);
};
const FACE = face({ s: 0.88, nose: 1.75, brow: 1.25, cheek: 1.35, hollow: 1.5, mouth: 0.18, ears: 0, eye: [0.041, 0.006, 0.02], long: 1.03, wide: 1.08 });
const old = (x, y, z) => {
  let d = FACE.field(x, y, z);
  if (z > 0.02) {
    d += 0.0035 * smooth(0.0035, 0.0008, Math.abs(((y - 0.06 + 6 * x * x + 0.1) % 0.017) - 0.0085)) * smooth(0.045, 0.055, y); // the forehead
    for (const a of [-0.5, 0.0, 0.5])
      d += 0.003 * smooth(0.005, 0.001, Math.abs(y + 0.058 - a * (Math.abs(x) - 0.012))) * smooth(0.014, 0.022, Math.abs(x)) * smooth(0.045, 0.03, Math.abs(x)); // round the lips
  }
  return melt(d, ball(x, y, z, [0.034, -0.042, 0.082], 0.008), 0.006); // a wart
};
/** a headscarf, tied under the chin */
const scarf = (x, y, z) => {
  const ax = Math.abs(x);
  let d = egg(x, y, z, [0, 0.03, -0.022], [0.107, 0.118, 0.118]) + 0.004 * S(y * 60 + ax * 34 + z * 20);
  d = melt(d, rod(ax, y, z, [0.092, 0.0, 0.02], [0.03, -0.112, 0.055], 0.021, 0.018), 0.03);
  d = Math.max(d, 0.012 - egg(x, y, z, [0, -0.012, 0.09], [0.078, 0.096, 0.11]));
  d = melt(d, ball(x, y, z, [0, -0.125, 0.07], 0.022), 0.012); // the knot
  return melt(d, rod(x, y, z, [0, 0.0, -0.12], [0, -0.13, -0.135], 0.045, 0.01), 0.04); // the corner of it, behind
};
const sleeve = (x, y, z) => rod(x, y, z, [0, 0.01, 0], [0, -0.2, 0], 0.052, 0.045) + 0.005 * S(y * 70 + 1.5 * S(x * 40));
const arm = (x, y, z) => {
  let d = rod(x, y, z, [0, 0.0, 0], [0, -0.23, 0], 0.027, 0.018);
  d = melt(d, egg(x, y, z, [0, -0.06, 0.004], [0.032, 0.055, 0.03]), 0.02);
  d = melt(d, ball(x, y, z, [0, 0.004, -0.014], 0.026), 0.014);
  return melt(d, rod(x, y, z, [0.012, -0.08, 0.018], [0.003, -0.22, 0.014], 0.006, 0.005), 0.01);
};
const PAW = { s: 0.78, curl: 0.85, bony: 1, fat: 1.1, spread: 0.08, long: 1.12 };
const pale = (x, y, z, n, shut) => lerp([1.05, 1.02, 1], [0.7, 0.52, 0.58], 0.8 * smooth(0.15, 0.85, shut));

export function mender(tex) {
  return makeCreature(
    tex,
    (R) => {
      R.joint('hips', null, [0, HIP, 0]);
      // the needles, thick enough to be afraid of; the knee is the eye of each, and one thread goes through them all
      LEGS.forEach(([a, z], i) => {
        R.joint('hip' + i, 'hips', [S(a) * 0.1, 0.04, K(a) * 0.1 + z], [0, a, 0]);
        R.joint('up' + i, 'hip' + i, [0, 0, 0]);
        R.lathe(
          'up' + i,
          V2([
            [0.05, -0.03],
            [0.055, 0.03],
            [0.04, 0.09],
            [0.028, 0.2],
            [0.024, 0.32],
            [0.03, 0.37],
            [0.004, 0.4],
          ]),
          7,
          C.bronzeDk,
          { rot: [PI / 2, 0, 0] },
        );
        for (const q of R.light ? [0.24] : [0.215, 0.235, 0.255]) R.tor('up' + i, 0.029, 0.0095, 4, 8, C.cord, { pos: [0, 0, q] });
        R.joint('lo' + i, 'up' + i, [0, 0, UP]);
        R.lathe(
          'lo' + i,
          V2([
            [0.022, 0.03],
            [0.036, 0.07],
            [0.034, 0.12],
            [0.026, 0.5],
            [0.016, 0.8],
            [0.001, LO - 0.05],
          ]),
          5,
          C.bronze,
          { rot: [PI / 2, 0, 0] },
        );
        R.tor('lo' + i, 0.034, 0.0135, 5, 10, C.bronze, { pos: [0, 0, 0.0], rot: [0, PI / 2, 0], scale: [1.5, 1, 1] }); // the eye
        R.tube(
          'lo' + i,
          soft(
            [
              [0.035, 0.02, 0.0],
              [0, -0.004, -0.012],
              [-0.04, -0.05, 0.02],
              [-0.05, -0.15 - 0.03 * (i % 3), 0.05],
              [-0.035, -0.24 - 0.04 * (i % 2), 0.05],
            ],
            R.light ? 3 : 5,
          ),
          along([0.008, 0.009, 0.009, 0.008, 0.004], R.light ? 3 : 5),
          4,
          C.cord,
        );
      });
      // THE CUSHION: a tomato in eight eighths, tied with cord, a cap of leaves
      R.joint('sack', 'hips', [0, 0.05, -0.02]);
      flesh(R, 'sack', 'mend-cushion', {
        field: cushion,
        lo: [-0.34, -0.06, -0.34],
        hi: [0.34, 0.54, 0.34],
        grid: 0.054,
        most: 0.065,
        axis: [0, 0],
        wears: C.amber,
        tone: (x, y, z) => times(lerp([0.62, 0.36, 0.34], [1.06, 0.92, 0.84], smooth(0.05, 0.7, lobe(x, z))), 0.62 + 0.45 * smooth(-0.02, 0.36, y)),
      });
      for (let i = 0; i < 4; i++) R.tor('sack', 0.281, 0.0135, 5, 26, C.cord, { pos: [0, 0.235, 0], rot: [0, (i * PI) / 4, 0], scale: [1, 0.895, 1] });
      for (let i = 0; i < 6; i++)
        cloth(R, 'sack', 'mend-leaf' + i, {
          ...blade({ len: 0.2 + 0.03 * (i % 2), w: 0.052, bend: 0.07, seed: i, blunt: 0.1, cup: 0.4 }),
          nv: 5,
          pos: [S(i * 1.047) * 0.02, 0.487, K(i * 1.047) * 0.02],
          rot: new THREE.Euler(-1.42, i * 1.047, 0, 'YXZ'),
          wears: C.robeDk,
          tone: (u, v) => times([1.25, 1.15, 0.9], 0.75 + 0.4 * v),
        });
      R.sph('sack', 0.03, 8, 5, C.robeDk, { pos: [0, 0.5, 0], scale: [1, 0.8, 1] });
      // patched, more than once
      for (const [i, a, y, w, c] of /** @type {any[]} */ ([
        [0, 0.55, 0.2, 0.085, C.robe],
        [1, -2.2, 0.27, 0.1, C.robeDk],
        [2, 2.0, 0.15, 0.075, C.robe],
      ])) {
        // prettier-ignore
        const at = (u, v, out = 0.008) => {
          const b = a + ((u - 0.5) * 2 * w) / 0.3,
            h = y + (v - 0.5) * 1.8 * w + 0.01 * S(u * 5 + i),
            m = K(Math.asin(Math.max(-1, Math.min(1, (h - 0.235) / 0.262)))),
            k = 1 - 0.13 * (1 - lobe(S(b), K(b))) ** 2;
          return [S(b) * 0.305 * m * k * (1 + out * 3), h, K(b) * 0.3 * m * k * (1 + out * 3)];
        };
        cloth(R, 'sack', 'mend-patch' + i, { at, nu: 4, nv: 4, thick: 0.012, wears: c, tone: () => [1.25, 1.2, 1.2] });
        if (!R.light)
          for (let q = 0; q < 8; q++) {
            const e = (q % 4) / 4 + 0.13,
              [p, o] = q < 4 ? [at(e, 1, 0.014), at(e + 0.04, 1.22, 0.012)] : [at(q % 2, e, 0.014), at((q % 2) * 1.34 - 0.17, e, 0.012)];
            R.tube('sack', [p, o], [0.0055, 0.0055], 3, C.cord);
          }
      }
      // the pins, fat-headed, all ways
      for (const [a, e, l, c] of PINS) {
        const v = new THREE.Vector3(S(a) * K(e), S(e), K(a) * K(e)),
          q = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v)),
          at = (r) => [v.x * r, 0.235 + v.y * r * 0.9, v.z * r];
        R.cyl('sack', 0.0095, 0.007, l + 0.08, 5, C.bronzeDk, { pos: at(0.27 + l / 2 - 0.02), rot: [q.x, q.y, q.z] });
        R.sph('sack', 0.04, 6, 5, [C.bone, C.mouth, C.bronze][c], { pos: at(0.27 + l), scale: [1, 0.92, 1] });
      }
      R.sph('sack', 0.36, 12, 8, 'amber', { pos: [0, 0.235, 0], scale: 0.001, name: 'warm' }); // (the cushion alight, when she is mending)
      // the old woman, under the eaves of it
      R.joint('spine', 'hips', [0, -0.12, 0.09]);
      flesh(R, 'spine', 'mend-bodice', {
        field: bodice,
        lo: [-0.24, -0.21, -0.2],
        hi: [0.24, 0.29, 0.18],
        grid: 0.03,
        most: 0.055,
        axis: [0, 0],
        wears: C.robe,
      });
      cloth(R, 'spine', 'mend-skirt', {
        at: (u, v) => {
          const a = u * PI * 2,
            r = 0.135 + 0.055 * (1 - v) + 0.017 * S(a * 8) * (1 - v);
          return [S(a) * r * 1.1, -0.08 - 0.19 * (1 - v) + 0.022 * S(a * 5 + 1) * (1 - v), K(a) * r * 0.85];
        },
        round: true,
        nu: 24,
        nv: 3,
        thick: 0.01,
        wears: C.robeDk,
        tone: (u, v) => times([1.2, 1.15, 1.15], 0.6 + 0.5 * v),
      });
      // a shawl over the shoulders, and the tape round her neck
      cloth(R, 'spine', 'mend-shawl', {
        at: (u, v) => {
          const a = 0.5 + u * (PI * 2 - 1.0),
            d = 1 - v,
            r = 0.075 + 0.14 * Math.sqrt(d) + 0.009 * S(a * 9) * d;
          return [S(a) * r * 1.12, 0.215 - 0.17 * d * d - 0.03 * d + 0.014 * S(a * 17) * d, K(a) * r * 0.95 - 0.012];
        },
        nu: 22,
        nv: 5,
        thick: 0.01,
        wears: C.robeDk,
        tone: (u, v) => times([1.45, 1.3, 1.25], 0.8 + 0.3 * v),
      });
      for (const s of [-1, 1])
        R.tube(
          'spine',
          soft(
            [
              [s * 0.07, 0.2, 0.05],
              [s * 0.062, 0.12, 0.145],
              [s * 0.05, 0.02, 0.16],
              [s * 0.056, -0.09 - 0.03 * s, 0.15],
            ],
            R.light ? 3 : 5,
          ),
          along([0.011, 0.012, 0.012, 0.011], R.light ? 3 : 5),
          4,
          C.bone,
        );
      R.joint('neck', 'spine', [0, 0.15, -0.015]);
      R.J.neck.scale.setScalar(1.26);
      R.joint('head', 'neck', [0, 0.02, 0.03]);
      flesh(R, 'head', 'mend-face', {
        field: old,
        lo: FACE.lo,
        hi: [FACE.hi[0], FACE.hi[1], 0.15],
        grid: 0.0145,
        most: 0.027,
        hidden: (x, y, z) => z < -0.03,
        pos: [0, 0.075, 0.0],
        wears: C.skin,
        tone: (x, y, z, n, shut) => pale(x, y, z, n, shut).map((v, i) => v * flush(FACE)(x, y, z)[i]),
      });
      flesh(R, 'head', 'mend-scarf', {
        field: scarf,
        lo: [-0.14, -0.17, -0.18],
        hi: [0.14, 0.17, 0.13],
        grid: 0.021,
        most: 0.036,
        pos: [0, 0.075, 0.0],
        wears: C.robeDk,
        tone: (x, y) => (Math.abs(((y * 26 + 50) % 1) - 0.5) < 0.16 ? [2, 1.7, 1.5] : [1.2, 1.1, 1.1]),
      });
      for (const s of [-1, 1]) {
        R.tor('head', 0.034, 0.0065, 5, 14, C.bronze, { pos: [s * 0.041, 0.08, 0.1], rot: [0, s * 0.2, 0] }); // spectacles
        R.sph('head', 0.0235, 8, 6, 'glow', { pos: [s * 0.041, 0.08, 0.084] });
      }
      R.tube('head', [[-0.012, 0.084, 0.104], [0, 0.092, 0.112], [0.012, 0.084, 0.104]], [0.005, 0.005, 0.005], 4, C.bronze); // prettier-ignore
      R.joint('jaw', 'head', [0, 0.01, 0.06]);
      for (const [x, a] of [
        [-0.014, -0.5],
        [0.0, 0.1],
        [0.012, 0.62],
      ]) {
        // prettier-ignore
        R.cyl('jaw', 0.0035, 0.0035, 0.07, 4, C.bronze, { pos: [x + S(a) * 0.03, 0.005, 0.04], rot: [PI / 2 + 0.2, 0, -a] }); // pins, held in the lips
        R.sph('jaw', 0.0085, 6, 4, C.bone, { pos: [x + S(a) * 0.064, -0.002, 0.04 + 0.034 * K(a)] });
      }
      for (const [n, s] of both('armA', 'armB')) {
        R.joint(n, 'spine', [s * 0.15, 0.14, 0.04]);
        R.joint(n + 'M', n, [0, -0.2, 0]);
        flesh(R, n, 'mend-sleeve', { field: sleeve, lo: [-0.08, -0.26, -0.08], hi: [0.08, 0.08, 0.08], grid: 0.031, most: 0.045, wears: C.robe });
        cloth(R, n, 'mend-cuff', {
          at: (u, v) => [S(u * 2 * PI) * (0.044 + 0.022 * (1 - v)), -0.19 - 0.05 * (1 - v) + 0.006 * S(u * 25), K(u * 2 * PI) * (0.044 + 0.022 * (1 - v))],
          round: true,
          nu: 12,
          nv: 2,
          thick: 0.008,
          wears: C.robeDk,
          tone: () => [1.4, 1.3, 1.3],
        });
        flesh(R, n + 'M', 'mend-arm', { field: arm, lo: [-0.05, -0.27, -0.05], hi: [0.05, 0.05, 0.05], grid: 0.025, most: 0.032, wears: C.skin, tone: pale });
        const o = { ...PAW, thumb: -s };
        flesh(R, n + 'M', 'mend-hand' + s, {
          field: hand(o),
          lo: [-0.09, -0.19, -0.05],
          hi: [0.09, 0.05, 0.11],
          grid: 0.02,
          most: 0.028,
          pos: [0, -0.235, 0],
          wears: C.skin,
          tone: pale,
        });
        if (!R.light)
          for (const [[x, y, z], [, dy, dz]] of fingerTips(o))
            R.cone(n + 'M', 0.007, 0.028, 4, C.bone, { pos: [x, y - 0.235 + dy * 0.012, z + dz * 0.012], rot: [Math.atan2(dz, dy), 0, 0] });
      }
      R.joint('needle', 'armBM', [0, -0.27, 0.01], [-0.8, 0, 0]);
      R.cone('needle', 0.013, 0.36, 6, C.bronze, { pos: [0, 0.08, 0.02] });
      R.tor('needle', 0.02, 0.006, 4, 8, C.bronze, { pos: [0, -0.115, 0.02], scale: [1, 1.7, 1] });
      R.tube(
        'needle',
        soft(
          [
            [0, -0.12, 0.02],
            [0.03, -0.17, 0.04],
            [0.0, -0.24, 0.05],
            [-0.05, -0.27, 0.01],
            [-0.08, -0.35, 0.0],
          ],
          R.light ? 3 : 5,
        ),
        along([0.006, 0.006, 0.006, 0.006, 0.003], R.light ? 3 : 5),
        4,
        C.cord,
      );
      R.sph('needle', 0.03, 8, 6, 'glow', { pos: [0, 0.26, 0.02], name: 'flame' });
    },
    (p, J) => {
      const t = p.t,
        w = p.walk,
        ph = p.phase,
        hl = p.heal ?? 0,
        b = blowPhases(p),
        d = ease(clamp01(p.dead)),
        coil = b.coil,
        jab = b.slam * (1 - b.rec),
        on = p.awake || w > 0.05 || p.attack > 0 ? 1 : 0;
      J.hips.position.y = HIP + 0.01 * S(t * 2.1) - 0.03 * Math.abs(S(ph * 2)) * w + 0.06 * coil - 0.04 * jab;
      J.hips.position.z = 0.1 * jab - 0.05 * coil;
      J.hips.rotation.set(-0.22 * coil + 0.2 * jab, 0, 0.06 * S(ph) * w);
      LEGS.forEach(([a], i) => {
        // two sets of three, one always down
        const set = i % 2 === (i >> 1) % 2 ? 0 : PI,
          q = S(ph + set),
          lift = Math.max(0, K(ph + set)) * w,
          front = Math.abs(a) < 1 ? 1 : 0; // the front pair is what she stabs with
        J['hip' + i].rotation.y = a + 0.32 * q * w * Math.sign(a) * -1;
        const u = -0.72 - 0.35 * lift - 0.6 * front * coil + 0.4 * front * jab + 0.02 * S(t * 2.1 + i),
          knee = J.hips.position.y + 0.04 + S(-u) * UP,
          reach = Math.asin(Math.max(-1, Math.min(1, (knee - 0.14 * lift - 0.6 * front * coil) / (LO - 0.05))));
        J['up' + i].rotation.x = mix(u, 0.05, d);
        J['lo' + i].rotation.x = mix(reach - u, 2.6 + 0.08 * (i % 3), d); // dead, they close over her
      });
      J.sack.rotation.set(-0.1 + 0.03 * S(t * 2.1 + 1) + 0.07 * S(ph * 2 - 0.6) * w - 0.12 * coil, 0, 0.07 * S(ph - 0.5) * w);
      const br = 1 + 0.015 * S(t * 2.1) + 0.05 * hl * (0.5 + 0.5 * S(t * 9)); // it breathes, and fills as she works
      J.sack.scale.set(br, 1, br);
      J.warm.scale.setScalar(0.001 + 0.9 * hl);
      J.spine.rotation.set(0.12 + 0.03 * S(t * 1.4) - 0.2 * coil + 0.1 * jab, 0.1 * S(t * 0.8) * (1 - hl), 0);
      J.neck.rotation.x = 0.0;
      const L = p.awake ? Math.max(-0.7, Math.min(0.7, p.look ?? 0)) : 0;
      J.head.rotation.set(0.12 - 0.25 * on + 0.05 * S(t * 1.7) - 0.2 * coil, 0.7 * L, 0.12 * S(t * 0.7) + 0.08);
      J.jaw.rotation.x = 0.08 * S(t * 6);
      // the stitch: one hand holds the cloth, the other goes in, through, and far out to the side
      const T = t * (2.2 + 5.5 * hl),
        pull = 0.5 - 0.5 * K(T);
      reachFor(J, 'armA', J.spine, [-0.06, -0.02 + 0.01 * S(T), 0.26], { a: 0.2, b: 0.27, twist: 0.9 });
      reachFor(J, 'armB', J.spine, [0.04 + 0.26 * pull, 0.0 + 0.16 * pull + 0.1 * hl, 0.25 + (0.02 + 0.14 * hl) * pull], { a: 0.2, b: 0.27, twist: -0.9 });
      J.flame.scale.setScalar((0.6 + 0.8 * hl + 0.12 * S(t * 7) + 0.3 * on) * (1 - 0.95 * d));
      J.rig.rotation.x = 0;
      if (d > 0) {
        J.rig.rotation.z = 2.6 * d; // over on her back
        J.armA.rotation.set(-0.4, 0, -0.5);
        J.armB.rotation.set(-0.3, 0, 0.6);
      } else J.rig.rotation.z = 0;
    },
    { sculpted: 'mender', ownDeath: true },
  );
}
