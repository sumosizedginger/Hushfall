// THE BELLHAND, SCULPTED (2026-12-30; the design is of 2026-12-22 and did not change): the town crier. Tall, thin, vain, full of gaps; the one that SHOOTS.
// One fist on his hip, the other brandishing a hand-bell out at arm's length: three holes of daylight (elbow, bell, hat) that no other creature has. A tail-coat, a crooked
// stovepipe somebody has sat on. He rings the bell up beside his hat for the tell and throws its mouth at you for the shot. He still waxes his moustache.
import * as THREE from 'three';
import { makeCreature, humanoidPose } from './choir_kit.js';
import { cellsOf } from './choir_cells.js';
import { ball, carve, egg, melt, rod, smooth } from './figurekit.js';
import { castBell, cloth, flesh, lerp, times, worn } from './flesh.js';

const S = Math.sin,
  K = Math.cos,
  PI = Math.PI,
  C = cellsOf('bellhand'),
  CLEAN = [0.9, 0.05, 1, 0.95],
  V = (l) => l.map(([x, y]) => new THREE.Vector2(x, y));
const dirt = (x, y, z) => 0.88 + 0.24 * (0.5 + 0.5 * S(x * 21 + S(y * 15) * 2 + z * 27)),
  fold = (x, y, z) => 0.0045 * (S(y * 42 + x * 23 + S(z * 25) * 1.5) + S(y * 19 - z * 31 + 1));

// ------------------------------------------------------------------------------------------------------------------------------------------- legs
const thigh = (x, y, z) => {
  const d = melt(rod(x, y, z, [0, 0.01, 0], [0, -0.52, 0.004], 0.086, 0.05), egg(x, y, z, [0, -0.5, 0.014], [0.055, 0.06, 0.056]), 0.03);
  return d + fold(x, y, z) * (0.4 + 0.9 * smooth(-0.34, -0.5, y));
};
/** a dress boot, too good for him: a flared top, a creased ankle */
const boot = (x, y, z) => {
  let d = rod(x, y, z, [0, 0.0, 0], [0, -0.41, 0], 0.062, 0.043) + 0.004 * smooth(-0.27, -0.38, y) * S(y * 120 + z * 14);
  d = melt(d, egg(x, y, z, [0, -0.14, -0.022], [0.056, 0.13, 0.058]), 0.04); // a calf, still
  return Math.min(d, Math.max(rod(x, y, z, [0, -0.075, 0], [0, -0.01, 0.004], 0.064, 0.084), y - 0.012, -0.09 - y)); // the top
};
/** the foot, about the ankle: a long narrow toe that turns up, a heel */
const foot = (x, y, z) => {
  let d = egg(x, y, z, [0, 0.0, 0.0], [0.047, 0.05, 0.05]);
  d = melt(d, egg(x, y, z, [0, -0.005, 0.03], [0.048, 0.045, 0.085]), 0.04);
  d = melt(d, rod(x, y, z, [0, -0.02, 0.06], [0, -0.025, 0.2], 0.043, 0.026), 0.035);
  d = melt(d, rod(x, y, z, [0, -0.025, 0.2], [0, -0.005, 0.24], 0.024, 0.012), 0.02);
  d = melt(d, egg(x, y, z, [0, 0.0, -0.035], [0.042, 0.055, 0.042]), 0.025);
  d = Math.max(d, -0.048 - y);
  return Math.min(d, Math.max(egg(x, y, z, [0, -0.04, -0.04], [0.044, 0.09, 0.045]), -0.07 - y));
};

// ------------------------------------------------------------------------------------------------------------------------------------------- body
const vee = (x, y) => (y - 0.3) * 0.33 - Math.abs(x);
/** the coat: a pigeon's chest buttoned over nothing, a waist you could close two hands round, a short skirt */
const coat = (x, y, z) => {
  const ax = Math.abs(x);
  let d = egg(x, y, z, [0, 0.47, 0.004], [0.178, 0.21, 0.135]);
  d = melt(d, rod(x, y, z, [0, 0.42, 0], [0, 0.17, 0], 0.13, 0.098), 0.08);
  d = melt(d, rod(ax, y, z, [0.07, 0.6, -0.01], [0.19, 0.575, 0], 0.06, 0.066), 0.05);
  const w = 0.106 + 0.075 * smooth(0.2, -0.08, y) + 0.008 * S(Math.atan2(x, z) * 7) * smooth(0.12, -0.08, y);
  d = melt(d, Math.max(Math.hypot(x, z * 1.28) - w, y - 0.2, -0.085 - y), 0.035);
  if (z > 0) {
    d -= 0.013 * smooth(0.026, 0.012, Math.abs(vee(x, y) + 0.012)) * smooth(0.3, 0.36, y) * smooth(0.66, 0.6, y); // the lapels stand up
    d += 0.004 * smooth(0.006, 0.0, Math.abs(ax - 0.006 - 0.02 * y)) * smooth(0.3, 0.26, y); // where it closes
  }
  // cut open down to a point: what is under it is a shirt front
  return Math.max(d + fold(x, y, z) * 0.8 * smooth(0.36, 0.2, y), z > 0 && y > 0.28 ? 0.9 * vee(x, y) : -1);
};
const shirt = (x, y, z) => egg(x, y, z, [0, 0.47, 0.004], [0.16, 0.2, 0.124]) + 0.003 * S(x * 160);
/** one tail of it, cut like a swallow's, frayed at the end */
const tail = (s) => (u, v) => {
  const d = 1 - v,
    w = 0.085 * (1 - 0.42 * d);
  return [(u - 0.5) * 2 * w + s * 0.02 * d, -d * (0.72 - 0.1 * (s > 0 ? u : 1 - u) * d - 0.03 * S(u * 19) * d), -0.18 * d * d + 0.014 * S(u * 9 + 1) * d];
};
const ruffle = (x, y, z) => egg(x, y, z, [0, -0.02, 0], [0.05, 0.085, 0.034]) + 0.011 * S(y * 88 + 5 * Math.abs(x) * 12) * smooth(0, 0.03, z);

// ------------------------------------------------------------------------------------------------------------------------------------------- arms
const sleeve = (len) => (x, y, z) =>
  melt(rod(x, y, z, [0, 0, 0], [0, -len, 0], 0.066, 0.048), egg(x, y, z, [0, -len + 0.012, 0], [0.066, 0.034, 0.066]), 0.016) + fold(x, y, z) * 1.2;
/** skin and two bones and what works the fingers */
const bare = (x, y, z, len) => {
  let d = Math.min(rod(x, y, z, [0.015, 0, 0], [0.014, -len, 0], 0.03, 0.02), rod(x, y, z, [-0.015, 0, -0.005], [-0.013, -len, 0], 0.029, 0.02));
  d = melt(d, egg(x, y, z, [0, -0.08, -0.004], [0.047, 0.09, 0.045]), 0.03);
  return melt(d, rod(x, y, z, [0.01, -0.12, 0.03], [0.004, -len, 0.017], 0.009, 0.008), 0.014);
};
/** a hand shut on something that goes on where the arm ends: knuckles, four fingers laid over it, the thumb across them */
const fist = (x, y, z, at) => {
  let d = egg(x, y, z, [0, at, -0.004], [0.046, 0.045, 0.034]);
  for (let k = 0; k < 4; k++) {
    const q = (k - 1.5) * 0.0225;
    d = melt(d, rod(x, y, z, [q, at - 0.03, 0.014], [q * 0.95, at - 0.062, 0.036], 0.0135, 0.0125), 0.006);
    d = melt(d, rod(x, y, z, [q * 0.95, at - 0.062, 0.036], [q * 0.9, at - 0.084, 0.012], 0.0125, 0.0105), 0.006);
  }
  return melt(d, rod(x, y, z, [0.044, at - 0.012, 0.012], [0.014, at - 0.055, 0.052], 0.0155, 0.012), 0.01);
};
const foreA = (x, y, z) => melt(bare(x, y, z, 0.25), fist(x, y, z, -0.285), 0.022),
  foreB = (x, y, z) => melt(bare(x, y, z, 0.29), fist(x, y, z, -0.325), 0.022);

// ------------------------------------------------------------------------------------------------------------------------------------------- head
const EYE = [0.05, 0.106, 0.092];
const skull = (x, y, z) => {
  const ax = Math.abs(x);
  let d = egg(x, y, z, [0, 0.145, -0.022], [0.108, 0.125, 0.128]);
  d = melt(d, egg(x, y, z, [0, 0.04, 0.032], [0.072, 0.115, 0.08]), 0.055);
  d = melt(d, rod(ax, y, z, [0.016, 0.142, 0.112], [0.082, 0.156, 0.07], 0.0145, 0.012), 0.02); // one is raised at you: he thinks nothing of you
  d = melt(d, rod(ax, y, z, [0.09, 0.075, 0.02], [0.05, 0.062, 0.093], 0.015, 0.018), 0.022); // cheek bones to hang a hat on
  d = melt(d, rod(x, y, z, [0, 0.125, 0.115], [0, 0.073, 0.158], 0.012, 0.0145), 0.016); // a beak
  d = melt(d, rod(x, y, z, [0, 0.073, 0.158], [0, 0.04, 0.142], 0.0145, 0.011), 0.01);
  d = melt(d, ball(ax, y, z, [0.015, 0.048, 0.132], 0.011), 0.01);
  d = carve(d, egg(ax, y, z, [EYE[0], EYE[1], EYE[2] + 0.024], [0.03, 0.019, 0.03]), 0.014);
  d = carve(d, egg(ax, y, z, [0.074, 0.012, 0.07], [0.025, 0.052, 0.034]), 0.03);
  d = carve(d, egg(x, y, z, [0, -0.032, 0.09], [0.042, 0.022, 0.05]), 0.01);
  d = melt(d, rod(ax, y, z, [0, 0.006, 0.112], [0.036, 0.0, 0.092], 0.0105, 0.009), 0.012);
  d = melt(d, rod(ax, y, z, [0.074, 0.05, 0.03], [0.07, -0.06, 0.015], 0.013, 0.01), 0.022);
  d = melt(d, egg(ax, y, z, [0.108, 0.09, -0.012], [0.012, 0.04, 0.025]), 0.012);
  return carve(d, egg(ax, y, z, [0.121, 0.093, -0.004], [0.009, 0.023, 0.013]), 0.007);
};
/** a long chin, carried high */
const jaw = (x, y, z) => {
  const ax = Math.abs(x);
  let d = rod(ax, y, z, [0.068, 0.045, -0.015], [0.055, -0.03, 0.018], 0.014, 0.015);
  d = melt(d, rod(ax, y, z, [0.055, -0.03, 0.018], [0, -0.056, 0.074], 0.016, 0.02), 0.02);
  d = melt(d, rod(x, y, z, [0, -0.056, 0.072], [0, -0.096, 0.088], 0.021, 0.015), 0.02);
  d = melt(d, rod(ax, y, z, [0.036, -0.018, 0.05], [0, -0.024, 0.081], 0.009, 0.0095), 0.01);
  return melt(d, egg(x, y, z, [0, -0.042, 0.025], [0.046, 0.013, 0.05]), 0.016);
};

// ------------------------------------------------------------------------------------------------------------------------------------------- paint
const GUM = [0.26, 0.04, 0.05];
const waxen = (red) => (x, y, z, n, shut) => lerp(times([1.12, 1.08, 1], dirt(x, y, z)), [0.95, 0.52, 0.48], red * smooth(0.1, 0.8, shut));
const face = (x, y, z, n, shut) => {
  const ax = Math.abs(x);
  let c = waxen(0.5)(x, y, z, n, shut);
  if (z > 0.03) {
    c = lerp(c, [0.45, 0.32, 0.4], 0.85 * smooth(1.35, 0.75, Math.hypot((ax - EYE[0]) / 0.036, (y - EYE[1]) / 0.026)));
    c = lerp(c, [1.25, 0.72, 0.62], 0.55 * smooth(0.03, 0.008, Math.hypot(ax - 0.066, y - 0.058))); // rouge
    c = lerp(c, [0.3, 0.26, 0.28], smooth(0.011, 0.005, Math.abs(y - 0.158 - 0.16 * (ax - 0.05))) * smooth(0.016, 0.022, ax) * smooth(0.092, 0.084, ax)); // brows, drawn on
    c = lerp(c, [0.8, 0.32, 0.32], smooth(0.012, 0.006, Math.abs(y - 0.003)) * smooth(0.042, 0.032, ax));
    c = lerp(c, GUM, smooth(1.15, 0.9, Math.hypot(x / 0.043, (y + 0.032) / 0.022)));
  }
  return c;
};
const cloths =
  (k = 1) =>
  (x, y, z) =>
    times([1.08, 1.05, 1.05], k * dirt(x, y, z));

export function bellhand(tex) {
  return makeCreature(
    tex,
    (R) => {
      R.joint('hips', null, [0, 1.0, 0]);
      flesh(R, 'hips', 'crier-seat', {
        field: (x, y, z) => egg(x, y, z, [0, 0.02, 0], [0.155, 0.1, 0.105]),
        lo: [-0.19, -0.12, -0.14],
        hi: [0.19, 0.15, 0.14],
        grid: 0.0552,
        wears: C.trou,
        tone: cloths(1.1),
      });
      for (const s of [-1, 1]) {
        const n = s < 0 ? 'legA' : 'legB';
        R.joint(n, 'hips', [s * 0.085, 0, 0]);
        R.joint(n + 'M', n, [0, -0.52, 0]);
        flesh(R, n, 'crier-thigh', {
          field: thigh,
          lo: [-0.12, -0.6, -0.12],
          hi: [0.12, 0.13, 0.12],
          grid: 0.0432,
          most: 0.074,
          wears: C.trou,
          tone: cloths(1.25),
        });
        flesh(R, n + 'M', 'crier-boot', {
          field: boot,
          lo: [-0.11, -0.49, -0.11],
          hi: [0.11, 0.05, 0.11],
          grid: 0.041,
          most: 0.068,
          wears: C.trou,
          patch: [0, 0.1, 0.08, 0.95],
          tone: (x, y) => (y > -0.088 ? [1.9, 1.5, 1.1] : [1.0, 0.95, 0.95]),
        });
        R.joint(n.slice(0, 4) + 'F', n + 'M', [0, -0.42, 0]); // the ankle (choir_kit.js: the sole lies on the floor)
        flesh(R, n.slice(0, 4) + 'F', 'crier-foot', {
          field: foot,
          lo: [-0.08, -0.09, -0.11],
          hi: [0.08, 0.08, 0.27],
          grid: 0.037,
          most: 0.058,
          wears: C.trou,
          patch: [0, 0.1, 0.08, 0.6],
          tone: (x, y, z) => lerp([1.0, 0.95, 0.95], [2.2, 1.7, 1.15], 0.75 * smooth(0.02, -0.05, y + 0.02 * S(z * 40 + x * 30))),
        });
      }
      R.joint('spine', 'hips', [0, 0.03, 0]);
      flesh(R, 'spine', 'crier-coat', {
        field: coat,
        lo: [-0.28, -0.12, -0.17],
        hi: [0.28, 0.72, 0.18],
        grid: 0.0348,
        wears: C.coat,
        patch: [0, 0, 0.4, 1],
        tone: cloths(1.05),
      });
      flesh(R, 'spine', 'crier-shirt', {
        field: shirt,
        lo: [-0.13, 0.26, 0.03],
        hi: [0.13, 0.69, 0.16],
        grid: 0.0432,
        wears: C.bone,
        patch: [0.75, 0.3, 0.95, 1],
        tone: (x, y) => times([1.05, 1.03, 1], 0.7 + 0.35 * smooth(0.3, 0.5, y)),
      });
      flesh(R, 'spine', 'crier-ruffle', {
        field: ruffle,
        lo: [-0.08, -0.13, -0.05],
        hi: [0.08, 0.09, 0.06],
        grid: 0.0264,
        wears: C.bone,
        patch: [0.75, 0.3, 0.95, 1],
        tone: () => [1.1, 1.1, 1.12],
        pos: [0, 0.6, 0.115],
      });
      for (const x of [-1, 1])
        for (const y of R.light ? [0.09, 0.25] : [0.05, 0.13, 0.21, 0.29])
          R.sph('spine', 0.0135, 7, 5, C.bronze, { pos: [x * (0.03 + 0.07 * y), y, 0.083 + 0.115 * y] });
      for (const s of [-1, 1]) {
        const n = 'tail' + (s < 0 ? 'A' : 'B');
        R.joint(n, 'spine', [s * 0.08, -0.02, -0.1], [0, 0, s * 0.1]);
        cloth(R, n, 'crier-' + n, {
          at: tail(s),
          nu: 7,
          nv: 9,
          thick: 0.011,
          wears: s < 0 ? C.coat : C.coatDk,
          tone: (u, v) => lerp([1.1, 1.05, 1.05], [0.75, 0.6, 0.45], smooth(0.35, 0, v)),
        });
      }
      // the collar: up to his ears
      R.lathe(
        'spine',
        V([
          [0.172, 0.742],
          [0.166, 0.744],
          [0.142, 0.7],
          [0.108, 0.645],
          [0.092, 0.6],
        ]),
        20,
        C.coatDk,
        { pos: [0, 0, 0.01] },
      );
      R.lathe(
        'spine',
        V([
          [0.164, 0.744],
          [0.138, 0.702],
          [0.1, 0.645],
        ]),
        20,
        C.bronzeDk,
        { pos: [0, 0, 0.01], inside: true },
      );
      R.tor('spine', 0.169, 0.0125, 5, 18, C.bronze, { pos: [0, 0.742, 0.01], rot: [PI / 2, 0, 0] });
      for (const s of [-1, 1]) {
        // braid on the shoulders, with a fringe that has lost a few
        R.sph('spine', 0.08, 10, 6, C.bronze, { pos: [s * 0.208, 0.612, 0], scale: [1.05, 0.38, 1] });
        for (let k = 0; k < 7; k += R.light ? 3 : 1)
          if (k !== (s < 0 ? 2 : 4)) {
            const a = -1.35 + k * 0.45;
            R.cyl('spine', 0.009, 0.012, 0.075, 4, C.bronzeDk, { pos: [s * (0.208 + K(a) * 0.076), 0.574, S(a) * 0.072] });
          }
      }
      // armA (screen-left): out from the shoulder, up from the elbow, and the bell beyond it
      R.joint('armA', 'spine', [-0.2, 0.57, 0]);
      R.joint('armAM', 'armA', [0, -0.3, 0]);
      flesh(R, 'armA', 'crier-sleeveA', {
        field: sleeve(0.3),
        lo: [-0.1, -0.36, -0.1],
        hi: [0.1, 0.1, 0.1],
        grid: 0.039,
        most: 0.064,
        wears: C.coat,
        patch: [0, 0, 0.4, 1],
        tone: cloths(),
      });
      flesh(R, 'armAM', 'crier-foreA', {
        field: foreA,
        lo: [-0.08, -0.4, -0.07],
        hi: [0.08, 0.05, 0.08],
        grid: 0.0252,
        most: 0.046,
        wears: C.skin,
        patch: CLEAN,
        tone: waxen(0.8),
      });
      R.joint('hb', 'armAM', [0, -0.32, 0]);
      R.cyl('hb', 0.018, 0.024, 0.16, 9, C.bone, { pos: [0, 0.0, 0] });
      R.tor('hb', 0.024, 0.01, 6, 12, C.bronze, { pos: [0, -0.055, 0], rot: [PI / 2, 0, 0] });
      const shape = castBell(0.31, 0.19, { steps: R.light ? 9 : 17 }),
        hbell = R.prim(
          'hb',
          worn(shape, R.round(24), { dent: 0.0025, tone: (a, t) => times([1.05, 1.02, 1], 0.78 + 0.3 * t + 0.1 * S(a * 3 + 1)) }),
          C.bronze,
          { pos: [0, -0.37, 0], name: 'hbellMesh' },
        );
      hbell.userData.profile = shape;
      R.lathe(
        'hb',
        V([
          [0.12, 0.2],
          [0.155, 0.09],
          [0.181, 0.006],
        ]),
        18,
        C.bronzeDk,
        { pos: [0, -0.37, 0], inside: true },
      );
      R.tor('hb', 0.187, 0.011, 5, 18, C.bronzeDk, { pos: [0, -0.362, 0], rot: [PI / 2, 0, 0] });
      R.sph('hb', 0.055, 9, 7, 'glow', { pos: [0, -0.38, 0], name: 'hclapper' });
      R.J.hbEchoes = R.echo(hbell, 1, 0.14, { solid: true });
      // armB (screen-right): the fist on the hip
      R.joint('armB', 'spine', [0.2, 0.57, 0]);
      R.joint('armBM', 'armB', [0, -0.34, 0]);
      flesh(R, 'armB', 'crier-sleeveB', {
        field: sleeve(0.34),
        lo: [-0.1, -0.4, -0.1],
        hi: [0.1, 0.1, 0.1],
        grid: 0.039,
        most: 0.064,
        wears: C.coat,
        patch: [0, 0, 0.4, 1],
        tone: cloths(),
      });
      flesh(R, 'armBM', 'crier-foreB', {
        field: foreB,
        lo: [-0.08, -0.44, -0.07],
        hi: [0.08, 0.05, 0.08],
        grid: 0.0252,
        most: 0.046,
        wears: C.skin,
        patch: CLEAN,
        tone: waxen(0.8),
      });
      for (const [n, y] of [
        ['armA', -0.29],
        ['armB', -0.33],
      ])
        R.tor(n, 0.056, 0.009, 5, 12, C.bronze, { pos: [0, +y, 0], rot: [PI / 2, 0, 0] });
      // the head
      R.joint('neck', 'spine', [0, 0.67, 0.03]);
      flesh(R, 'neck', 'crier-neck', {
        field: (x, y, z) =>
          melt(
            rod(x, y, z, [0, -0.06, -0.01], [0, 0.13, 0], 0.046, 0.042),
            rod(Math.abs(x), y, z, [0.05, 0.12, 0], [0.014, -0.05, 0.036], 0.011, 0.012),
            0.016,
          ),
        lo: [-0.08, -0.13, -0.08],
        hi: [0.08, 0.19, 0.07],
        grid: 0.036,
        most: 0.045,
        wears: C.skin,
        patch: CLEAN,
        tone: waxen(0.8),
      });
      R.joint('head', 'neck', [0, 0.11, 0]);
      flesh(R, 'head', 'crier-skull', {
        field: skull,
        lo: [-0.14, -0.08, -0.17],
        hi: [0.14, 0.29, 0.19],
        grid: 0.0204,
        most: 0.036,
        axis: [0, -0.02],
        wears: C.skin,
        patch: CLEAN,
        tone: face,
      });
      for (const s of [-1, 1]) {
        R.sph('head', R.light ? 0.021 : 0.0175, 8, 6, 'glow', { pos: [s * EYE[0], EYE[1], EYE[2] + 0.005] });
        R.tube(
          'head',
          [
            [s * 0.004, 0.024, 0.133],
            [s * 0.034, 0.012, 0.13],
            [s * 0.066, 0.01, 0.114],
            [s * 0.098, 0.03, 0.104],
            [s * 0.108, 0.058, 0.106],
            [s * 0.094, 0.068, 0.112],
          ],
          [0.008, 0.0125, 0.0105, 0.0075, 0.0055, 0.002],
          6,
          C.trou,
        );
      }
      for (const x of [-0.024, -0.008, 0.008, 0.024]) R.cone('head', 0.0072, 0.024, 5, C.bone, { pos: [x, -0.016, 0.107 - x * x * 14], rot: [PI, 0, x * 4] });
      R.joint('jaw', 'head', [0, -0.05, 0.029]);
      flesh(R, 'jaw', 'crier-jaw', {
        field: jaw,
        lo: [-0.1, -0.13, -0.05],
        hi: [0.1, 0.08, 0.13],
        grid: 0.0204,
        most: 0.036,
        wears: C.skin,
        patch: CLEAN,
        tone: (x, y, z, n, shut) => lerp(waxen(0.6)(x, y, z, n, shut), GUM, smooth(0.2, 0.7, n[1]) * smooth(0.062, 0.05, Math.hypot(x, z - 0.025))),
      });
      for (const x of [-0.018, 0.001, 0.02]) R.cone('jaw', 0.0068, 0.02, 5, C.bone, { pos: [x, -0.01, 0.07 - x * x * 14], rot: [0, 0, -x * 5] });
      // the stovepipe: taller than it has any right to be, and it has been sat on
      R.joint('hatJ', 'head', [0, 0.215, -0.02], [-0.12, 0, 0.12]);
      const bent = (g, f) => {
        const P = g.attributes.position;
        for (let i = 0; i < P.count; i++) P.setXYZ(i, ...f(P.getX(i), P.getY(i), P.getZ(i)));
        g.computeVertexNormals();
        return g;
      };
      const crown = [
        [0.119, 0],
        [0.12, 0.07],
        [0.122, 0.135],
        [0.117, 0.16],
        [0.128, 0.18],
        [0.14, 0.24],
        [0.15, 0.3],
        [0.143, 0.308],
        [0.08, 0.298],
        [0.001, 0.29],
      ];
      R.prim(
        'hatJ',
        bent(
          worn(V(crown), R.round(22), {
            dent: 0.005,
            tone: (a, t) => times([1.15, 1.1, 1.1], 0.85 + 0.3 * smooth(0.5, 0.56, t) - 0.35 * smooth(0.46, 0.53, t) * smooth(0.6, 0.54, t)),
          }),
          (x, y, z) => [x + 0.06 * smooth(0.14, 0.34, y), y - 0.2 * x * smooth(0.14, 0.3, y), z],
        ),
        C.hat,
        { name: 'hat' },
      );
      R.prim(
        'hatJ',
        bent(
          worn(
            V([
              [0.1, -0.008],
              [0.17, -0.009],
              [0.226, -0.003],
              [0.23, 0.004],
              [0.224, 0.01],
              [0.17, 0.004],
              [0.1, 0.008],
            ]),
            R.round(22),
            { dent: 0.003 },
          ),
          (x, y, z) => [x, y + 0.75 * x * x - 0.45 * z * z + 0.006 * S(z * 22 + x * 9), z],
        ),
        C.hat,
      );
      R.tor('hatJ', 0.123, 0.0125, 5, 16, C.bronze, { pos: [0, 0.036, 0], rot: [PI / 2, 0, 0] });
      // a gull's feather in the band
      cloth(R, 'hatJ', 'crier-feather', {
        at: (u, v) => [0, v * 0.25, (u - 0.5) * 0.055 * S(PI * Math.min(1, 0.12 + v * 0.93)) - 0.13 * v * v + 0.004 * S(v * 40)],
        nu: 3,
        nv: 7,
        thick: 0.007,
        wears: C.bone,
        patch: [0.78, 0.2, 0.95, 1],
        tone: (u, v) => lerp([1.15, 1.15, 1.15], [0.35, 0.35, 0.4], smooth(0.72, 0.8, v)),
        pos: [-0.126, 0.02, -0.02],
        rot: [0, 0, 0.22],
      });
    },
    (p, J, R) => {
      const t = p.t,
        h = humanoidPose(p, J, { stoop: -0.08, lean: 0.14, headX: 0.2, headZ: -0.1, jawOpen: 0.3, hipY: 1.0, leg: 1.0 });
      const ring = h.raise * (1 - h.rec),
        up = p.attack > 0 ? h.raise * (1 - h.slam) : 0,
        sl = p.attack > 0 ? h.slam * (1 - h.rec) : 0;
      // the tell lifts the bell to the sky; the strike throws its mouth at you
      J.armA.rotation.set(1.35 * sl, 0, -1.72 - 0.55 * up - 0.5 * sl);
      J.armAM.rotation.set(0, 0, -1.3 + 0.65 * up + 0.95 * sl);
      const live = p.awake ? 1 : 0; // a sleeper is silent; awake, the bell is always ringing, faster and harder on the tell
      const toll = S(t * 6.3 + p.phase) * (live * (0.2 + 0.1 * p.walk) + 0.5 * ring) * (1 - sl);
      J.hb.rotation.set(0.12 * S(t * 4.1) * live, 0, 0.12 + toll);
      J.hclapper.scale.setScalar(1 + 0.9 * Math.abs(toll) + 1.2 * ring);
      R.ring(J.hbEchoes, live * (0.15 + Math.min(1, Math.abs(toll) * 3) * 0.5) + ring);
      J.armB.rotation.set(0.15 + S(p.phase) * 0.1 * p.walk, 0, 0.85 + 0.03 * S(t * 1.1));
      J.armBM.rotation.set(-0.15, 0, -1.75);
      J.tailA.rotation.x = 0.25 + 0.3 * p.walk + 0.06 * S(t * 1.4) + 0.1 * p.walk * S(p.phase * 2);
      J.tailB.rotation.x = 0.25 + 0.3 * p.walk + 0.06 * S(t * 1.4 + 1) - 0.1 * p.walk * S(p.phase * 2);
    },
    {
      sculpted: 'bellhand',
      varies: {
        wide: { spine: 0.06, head: 0.05 },
        rags: ['tailB'],
        tilt: 0.12,
        lean: 0.04,
        stoop: 0.04,
        hat: 0.22,
        cloth: [
          {},
          { [C.coat]: [0.8, 2.3, 0.45], [C.coatDk]: [0.8, 2.3, 0.45], [C.hat]: [0.8, 1.7, 0.5] }, // bottle green
          { [C.coat]: [3.4, 0.6, 0.55], [C.coatDk]: [3.4, 0.6, 0.55], [C.hat]: [2.2, 0.7, 0.6] }, // plum
          { [C.coat]: [1.5, 1.2, 0.38], [C.coatDk]: [1.5, 1.2, 0.38], [C.hat]: [1.3, 1.1, 0.5], [C.trou]: [1.5, 1.3, 1.0] }, // black, gone brown
        ],
        skins: [{}, { [C.skin]: [0.75, 0.92, 1.05] }, { [C.skin]: [1.2, 0.88, 0.75] }, { [C.skin]: [0.7, 0.62, 0.55] }],
      }, // (individual.js, wardrobe.js)
      late: {
        tailA: { f: 1.6, damp: 0.2, max: 0.7, turn: 0.16, push: 0.09 },
        tailB: { f: 1.8, damp: 0.2, max: 0.7, turn: 0.16, push: 0.09 },
        hatJ: { f: 3.2, damp: 0.3, max: 0.1, turn: 0.03, push: 0.03 },
      },
    },
  );
}
