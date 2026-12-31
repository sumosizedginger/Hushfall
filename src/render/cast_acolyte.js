// THE ACOLYTE, SCULPTED (2026-12-31; the design is of 2026-12-23 and did not change): the choirboy who grew, with an organ for a halo.
/**
 * He sang well, so they gave him pipes. Nine of them stand out of an iron collar behind his head like the rays round a saint; his mouth has been
 * opened for the note and has not closed since. Over two metres of surplice, a boy's knees and a boy's haircut.
 */
import * as THREE from 'three';
import { makeCreature, humanoidPose, blowPhases, ease, clamp01 } from './choir_kit.js';
import { cellsOf } from './choir_cells.js';
import { reachFor } from './grasp.js';
import { ball, carve, egg, melt, rod, smooth } from './figurekit.js';
import { cloth, flesh, lerp, times, worn } from './flesh.js';
import { both, face, fingerTips, flush, hand, shoe } from './anatomy.js';

const S = Math.sin,
  K = Math.cos,
  PI = Math.PI,
  C = cellsOf('acolyte'),
  V2 = (pts) => pts.map(([r, y]) => new THREE.Vector2(r, y)),
  mix = (a, b, k) => a + (b - a) * k;

const thigh = (x, y, z) => melt(rod(x, y, z, [0, 0, 0], [0, -0.52, 0], 0.062, 0.04), egg(x, y, z, [0, -0.17, 0.006], [0.062, 0.16, 0.062]), 0.03);
/** a boy's knee, a long way up, scabbed */
const shin = (x, y, z) => {
  let d = rod(x, y, z, [0, 0, 0], [0, -0.46, 0], 0.037, 0.026);
  d = melt(d, egg(x, y, z, [0, 0.0, 0.012], [0.054, 0.058, 0.052]), 0.02);
  d = melt(d, egg(x, y, z, [0, -0.13, -0.018], [0.042, 0.1, 0.04]), 0.03);
  return melt(d, rod(x, y, z, [0, -0.04, 0.03], [0, -0.42, 0.018], 0.01, 0.008), 0.02);
};
const sock = (x, y, z) => Math.max(Math.abs(rod(x, y, z, [0, -0.3, -0.004], [0, -0.48, 0], 0.052, 0.04) + 0.012 * S(y * 110)) - 0.012, y + 0.31, -0.5 - y);
const SHOE = shoe({ s: 0.92, up: 0.03 });
const bust = (x, y, z) => {
  const ax = Math.abs(x);
  let d = egg(x, y, z / 0.84, [0, 0.55, 0], [0.155, 0.46, 0.155]);
  d = melt(d, rod(ax, y, z, [0.03, 0.89, 0], [0.165, 0.855, 0], 0.07, 0.056), 0.06);
  return d + 0.005 * S(Math.atan2(x, z) * 9 + y * 3);
};
const throat = (x, y, z) => {
  const ax = Math.abs(x);
  let d = rod(x, y, z, [0, -0.06, 0], [0, 0.3, 0], 0.054, 0.045);
  d = melt(d, rod(ax, y, z, [0.02, -0.04, 0.04], [0.04, 0.27, 0.0], 0.013, 0.012), 0.016);
  return melt(d, egg(x, y, z, [0, 0.13, 0.046], [0.02, 0.03, 0.02]), 0.014);
};
const sleeve = (x, y, z) => rod(x, y, z, [0, 0.01, 0], [0, -0.42, 0], 0.056, 0.044) + 0.005 * S(y * 48 + 2 * S(x * 30));
const fore = (x, y, z) => {
  let d = rod(x, y, z, [0, 0.01, 0], [0, -0.45, 0], 0.034, 0.022);
  d = melt(d, egg(x, y, z, [0, -0.1, 0], [0.037, 0.1, 0.036]), 0.022);
  d = melt(d, ball(x, y, z, [0, 0.004, -0.014], 0.034), 0.014);
  return melt(d, rod(x, y, z, [0.015, -0.14, 0.02], [0.006, -0.44, 0.013], 0.007, 0.006), 0.012);
};
const PAW = { s: 1.02, curl: 0.16, bony: 0.8, fat: 1.12, spread: 0.06, long: 1.4 };
const FACE = face({ s: 0.95, brow: 0.8, nose: 0.8, cheek: 1.35, hollow: 1.9, mouth: 1.25, ears: 1.6, eye: [0.037, 0.012, 0.021], long: 1.12, jaw: true });
const boy = (x, y, z) => {
  let d = FACE.field(x, y, z);
  for (const s of [-1, 1]) d = melt(d, rod(x, y, z, [s * 0.016, 0.062, 0.082], [s * 0.056, 0.038, 0.062], 0.0075, 0.006), 0.009); // brows that ask
  return carve(d, egg(x, y, z, [0, -0.078, 0.07], [0.026, 0.038, 0.06]), 0.006);
};
/** the bowl haircut: somebody's mother, with a bowl */
const bowl = (x, y, z) => {
  const a = Math.atan2(x, z);
  let d = egg(x, y, z, [0, 0.045, -0.018], [0.096, 0.108, 0.111]) + 0.005 * S(a * 26 + S(y * 40)) * smooth(0.14, 0.05, y);
  d = Math.max(d, 0.012 - egg(x, y, z, [0, 0.0, 0.0], [0.081, 0.092, 0.097]));
  return Math.max(d, 0.048 - 0.012 * S(a * 13) - 0.03 * smooth(0.0, -0.09, z) - y);
};
const pale = (x, y, z, n, shut) => lerp([1.1, 1.07, 1.04], [0.66, 0.46, 0.52], 0.85 * smooth(0.15, 0.85, shut));
/** a skirt of the surplice: `y0` where it hangs from, `y1` its hem */
const hang = (y0, y1, r0, r1, folds, deep) => ({
  at: (u, v) => {
    const a = u * PI * 2,
      d = 1 - v,
      r = mix(r0, r1, d ** 0.9) + deep * S(a * folds + 1.3 * S(a * 2)) * d ** 0.8;
    return [S(a) * r, mix(y0, y1, d) + 0.045 * S(a * folds * 1.7) * d ** 6, K(a) * r * 0.84];
  },
  round: true,
  nu: folds * 4,
  thick: 0.014,
});
const HIGH = [0.72, 0.68, 0.84, 0.78, 0.92]; // (from the middle outward)

export function acolyte(tex) {
  return makeCreature(
    tex,
    (R) => {
      R.joint('hips', null, [0, 1.04, 0]);
      for (const [n, s] of both('legA', 'legB')) {
        R.joint(n, 'hips', [s * 0.11, 0, 0]);
        R.joint(n + 'M', n, [0, -0.52, 0]);
        flesh(R, n, 'acol-thigh', { field: thigh, lo: [-0.09, -0.59, -0.09], hi: [0.09, 0.09, 0.1], grid: 0.044, wears: C.skin, tone: pale });
        flesh(R, n + 'M', 'acol-shin', {
          field: shin,
          lo: [-0.07, -0.5, -0.08],
          hi: [0.07, 0.08, 0.08],
          grid: 0.036,
          most: 0.045,
          wears: C.skin,
          tone: (x, y, z, n, shut) =>
            lerp(pale(x, y, z, n, shut), [0.95, 0.42, 0.4], 0.7 * smooth(0.04, 0.01, Math.hypot(x + 0.01, y - 0.0)) * smooth(0.02, 0.05, z)),
        });
        flesh(R, n + 'M', 'acol-sock', {
          field: sock,
          lo: [-0.08, -0.53, -0.08],
          hi: [0.08, -0.27, 0.08],
          grid: 0.036,
          most: 0.044,
          wears: C.robeDk,
          tone: () => [1.25, 1.2, 1.2],
        }); // his school socks, fallen down
        flesh(R, n + 'M', 'acol-shoe', {
          field: SHOE,
          lo: [-0.08, -0.08, -0.09],
          hi: [0.08, 0.09, 0.23],
          grid: 0.03,
          most: 0.044,
          pos: [0, -0.465, 0],
          wears: C.iron,
          tone: () => [0.85, 0.8, 0.8],
        });
      }
      R.joint('spine', 'hips', [0, 0.05, 0]);
      // one long white surplice, narrow at the shoulder and wide at the floor, the red cassock under it
      flesh(R, 'spine', 'acol-bust', {
        field: bust,
        lo: [-0.26, 0.05, -0.17],
        hi: [0.26, 1.04, 0.17],
        grid: 0.066,
        most: 0.07,
        axis: [0, 0],
        wears: C.robe,
        tone: (x, y) => times([1.04, 1.03, 1], 0.8 + 0.22 * smooth(0.2, 0.9, y)),
      });
      cloth(R, 'spine', 'acol-surplice', {
        ...hang(0.5, -0.5, 0.155, 0.31, 9, 0.034),
        nv: 8,
        wears: C.robe,
        tone: (u, v) => lerp(times([1.06, 1.05, 1.02], 0.76 + 0.24 * S(u * 2 * PI * 9 + 1.3 * S(u * 4 * PI))), [0.66, 0.58, 0.5], 0.7 * smooth(0.2, 0, v)),
      });
      cloth(R, 'spine', 'acol-cassock', {
        ...hang(-0.36, -0.79, 0.26, 0.33, 10, 0.026),
        nv: 3,
        wears: C.robeDk,
        tone: (u, v) => times([1.15, 1.05, 1.05], 0.62 + 0.3 * v + 0.2 * S(u * 2 * PI * 10)),
      });
      // a border of lace on the hem, and a stole all the way down
      for (const s of [-1, 1])
        cloth(R, 'spine', 'acol-stole' + s, {
          at: (u, v) => {
            const d = 1 - v;
            return [s * (0.05 + 0.055 * d) + (u - 0.5) * 0.072, 0.93 - 1.22 * d, 0.1 + 0.175 * d ** 0.75 + 0.008 * S(d * 17 + s)];
          },
          nu: 1,
          nv: 9,
          thick: 0.013,
          wears: C.trim,
          tone: (u, v) => times([1.2, 1.12, 1.05], 0.72 + 0.35 * v),
        });
      // THE HALO: nine pipes, one collar, the longest over his head
      R.joint('halo', 'spine', [0, 0.95, -0.12]);
      R.tor('spine', 0.215, 0.036, 7, 20, C.iron, { pos: [0, 0.99, -0.1] });
      for (let i = 0; i < 10; i++) R.sph('spine', 0.017, 5, 4, C.bronzeDk, { pos: [S(i * 0.628) * 0.215, 0.99 + K(i * 0.628) * 0.215, -0.062] });
      for (const s of [-1, 1]) R.tube('spine', [[s * 0.19, 0.93, -0.09],
            [s * 0.2, 0.9, 0.04],
            [s * 0.13, 0.78, 0.125],
            [s * 0.06, 0.68, 0.14],
          ], [0.02, 0.02, 0.02, 0.02], 6, C.iron); // prettier-ignore
      for (let i = 0; i < 9; i++) {
        const k = i - 4,
          m = Math.abs(k),
          h = HIGH[m],
          n = 'pipe' + i;
        R.joint(n, 'halo', [S(k * 0.43) * 0.2, 0.04 + K(k * 0.43) * 0.2, 0], [0, 0, -k * 0.43]);
        // an organ pipe: the foot, the mouth with its lips, the body, a tuning slot
        R.prim(
          n,
          worn(
            V2([
              [0.02, 0],
              [0.047, 0.15],
              [0.05, 0.17],
              [0.05, 0.19],
              [0.052, 0.25],
              [0.068, h * 0.7],
              [0.078, h - 0.02],
              [0.084, h - 0.015],
              [0.084, h],
              [0.07, h],
            ]),
            14,
          ),
          m % 2 ? C.bronzeDk : C.bronze,
        );
        for (const q of R.light ? [0.8, 0.9] : m % 2 ? [0.76, 0.8, 0.9, 0.94] : [0.55, 0.76, 0.8, 0.9, 0.94])
          R.tor(n, 0.052 + 0.029 * q, 0.009, 4, 14, C.trim, { pos: [0, h * q, 0], rot: [PI / 2, 0, 0] });
        flesh(R, n, 'acol-lip', {
          field: (x, y, z) => {
            let d = Math.max(rod(x, y, z, [0, 0.15, 0], [0, 0.32, 0], 0.052, 0.058), 0.03 - z);
            d = carve(d, egg(x, y, z, [0, 0.205, 0.07], [0.034, 0.026 + 0.2 * Math.abs(x), 0.035]), 0.004);
            return melt(d, rod(Math.abs(x), y, z, [0.041, 0.17, 0.04], [0.041, 0.26, 0.043], 0.008, 0.007), 0.006);
          },
          lo: [-0.07, 0.08, 0.02],
          hi: [0.07, 0.39, 0.08],
          grid: 0.03,
          most: 0.05,
          wears: m % 2 ? C.bronzeDk : C.bronze,
          tone: (x, y, z) => lerp([1.1, 1.1, 1.1], [0.12, 0.1, 0.1], smooth(0.034, 0.02, Math.hypot(x * 0.8, (y - 0.205) * 1.2)) * smooth(0.06, 0.045, z)),
        });
        R.sph(n, 0.074, 9, 6, 'glow', { pos: [0, h + 0.0, 0], name: 'pm' + i });
      }
      // the head: small, a ruff like a plate, the mouth wide open for good
      R.joint('neck', 'spine', [0, 0.96, 0.02]);
      flesh(R, 'neck', 'acol-neck', { field: throat, lo: [-0.09, -0.12, -0.08], hi: [0.09, 0.36, 0.09], grid: 0.045, most: 0.05, wears: C.skin, tone: pale });
      R.joint('head', 'neck', [0, 0.27, 0]);
      R.J.head.scale.setScalar(1.36);
      cloth(R, 'neck', 'acol-ruff', {
        at: (u, v) => {
          const a = u * PI * 2,
            r = 0.055 + 0.25 * v;
          return [S(a) * r, 0.235 - 0.05 * v + 0.026 * S(a * 13) * v, K(a) * r];
        },
        round: true,
        nu: 52,
        nv: 1,
        thick: 0.02,
        wears: C.robe,
        tone: (u, v) => times([1.2, 1.18, 1.14], 0.62 + 0.45 * v),
      });
      flesh(R, 'head', 'acol-face', {
        field: boy,
        lo: FACE.lo,
        hi: FACE.hi,
        grid: 0.0185,
        most: 0.028,
        pos: [0, 0.112, 0],
        wears: C.skin,
        tone: (x, y, z, n, shut) => pale(x, y, z, n, shut).map((v, i) => v * flush(FACE)(x, y, z)[i]),
      });
      flesh(R, 'head', 'acol-bowl', {
        field: bowl,
        lo: [-0.12, -0.02, -0.15],
        hi: [0.12, 0.18, 0.12],
        grid: 0.028,
        most: 0.034,
        pos: [0, 0.112, 0],
        wears: C.iron,
        tone: () => [1.15, 1.02, 0.95],
      });
      for (const s of [-1, 1]) R.sph('head', 0.0185, 8, 6, 'glow', { pos: [s * FACE.eye[0], 0.112 + FACE.eye[1], FACE.eye[2] + 0.003] });
      R.joint('jaw', 'head', [0, 0.05, 0.03]);
      R.sph('jaw', 0.031, 9, 7, C.mouth, { pos: [0, -0.022, 0.03], scale: [0.8, 1.15, 0.9] });
      for (const [n, s] of both('armA', 'armB')) {
        R.joint(n, 'spine', [s * 0.17, 0.86, 0.0]);
        R.joint(n + 'M', n, [0, -0.42, 0]);
        flesh(R, n, 'acol-sleeve', { field: sleeve, lo: [-0.09, -0.49, -0.09], hi: [0.09, 0.09, 0.09], grid: 0.04, most: 0.058, wears: C.robe });
        cloth(R, n, 'acol-cuff', {
          at: (u, v) => {
            const a = u * PI * 2,
              d = 1 - v,
              r = 0.062 + 0.12 * d + 0.017 * S(a * 6) * d;
            return [S(a) * r, -0.12 - 0.31 * d - 0.13 * d * d * smooth(0.5, -1, K(a)), K(a) * r];
          },
          round: true,
          nu: 20,
          nv: 5,
          thick: 0.012,
          wears: C.robe,
          tone: (u, v, inside) => (inside ? [2.0, 1.0, 1.0] : times([1.06, 1.05, 1.02], 0.74 + 0.3 * v)),
        });
        flesh(R, n + 'M', 'acol-fore', { field: fore, lo: [-0.06, -0.5, -0.07], hi: [0.06, 0.06, 0.06], grid: 0.028, most: 0.044, wears: C.skin, tone: pale });
        const o = { ...PAW, thumb: -s };
        flesh(R, n + 'M', 'acol-hand' + s, {
          field: hand(o),
          lo: [-0.1, -0.34, -0.06],
          hi: [0.1, 0.06, 0.17],
          grid: 0.0165,
          most: 0.033,
          pos: [0, -0.45, 0],
          wears: C.skin,
          tone: pale,
        });
        if (!R.light)
          for (const [[x, y, z], [, dy, dz]] of fingerTips(o))
            R.cone(n + 'M', 0.0075, 0.04, 4, C.bone, { pos: [x, y - 0.45 + dy * 0.016, z + dz * 0.016], rot: [Math.atan2(dz, dy), 0, 0] });
      }
      R.J.ringEchoes = R.echo(R.J.pm4, 1, 0.6);
    },
    (p, J, R) => {
      const t = p.t,
        h = humanoidPose(p, J, { stoop: 0.03, headX: -0.1, jawOpen: 0, hipY: 1.04, leg: 1.04, bob: 0.03 }),
        b = blowPhases(p),
        up = p.attack > 0 ? h.raise * (1 - h.rec) : 0,
        slam = h.slam * (1 - h.rec),
        d = h.d,
        on = d > 0.1 ? 0 : 1;
      J.legA.rotation.z = -0.06;
      J.legB.rotation.z = 0.06;
      J.legA.rotation.x -= 0.08 * (1 - p.walk); // knock-kneed: he grew too fast
      J.legB.rotation.x -= 0.02 * (1 - p.walk);
      J.legAM.rotation.x += 0.1 * (1 - p.walk);
      J.legAM.rotation.z = 0.05;
      J.legBM.rotation.z = -0.05;
      J.spine.rotation.x += -0.16 * b.coil + 0.12 * slam - 0.2 * h.slam * (1 - h.rec);
      // he sways with the hymn; the head goes back for the note
      J.neck.rotation.set(0.05 - 0.1 * up, 0, 0.1 * S(t * 0.9));
      J.head.rotation.x = -0.12 + 0.05 * S(t * 1.8) - 0.55 * up;
      J.jaw.rotation.x = 0;
      const sing = 0.8 + 0.25 * S(t * 3.1) * S(t * 1.3) + 0.5 * up;
      J.jaw.scale.set(1, on ? sing : 0.6, 1);
      J.halo.rotation.set(-0.1 - 0.12 * up + 0.25 * slam, 0, 0.03 * S(t * 0.9));
      if (d === 0) {
        // the hands together under his chin; they open for the note, and for a blow they come down as one
        const y = mix(mix(0.62 + 0.015 * S(t * 1.8), 1.0, up), 0.45, slam),
          z = mix(mix(0.4, 0.25, up), 0.75, slam),
          x = mix(0.035 + 0.62 * up, 0.05, slam);
        reachFor(J, 'armA', J.spine, [-x, y, z], { a: 0.42, b: 0.52, twist: -0.75 });
        reachFor(J, 'armB', J.spine, [x, y, z], { a: 0.42, b: 0.52, twist: 0.75 });
      } else {
        J.armA.rotation.set(-0.2 * d, 0, -0.9 * d);
        J.armB.rotation.set(-0.4 * d, 0, 0.7 * d);
      }
      for (let i = 0; i < 9; i++) {
        const m = 4 - Math.abs(i - 4),
          note = 0.42 + 0.3 * Math.max(0, S(t * 2.4 - i * 1.1)), // one soft voice after another
          lit = ease(clamp01(h.raise * 3 - m * 0.4)) * (1 - h.rec); // the tell: from the two lowest up to the crown
        J['pm' + i].scale.setScalar(on ? note + (0.75 + 0.15 * S(t * 34 + i)) * (p.attack > 0 ? lit : 0) : 0.001);
        J['pipe' + i].scale.y = 1 + 0.012 * S(t * 2.4 - i * 1.1) + 0.06 * (p.attack > 0 ? lit : 0);
      }
      R.ring(J.ringEchoes, up * 0.8);
    },
    { sculpted: 'acolyte', maxLift: 3 },
  );
}
