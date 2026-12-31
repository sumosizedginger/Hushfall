// THE VAEL, SCULPTED (2026-12-31; the design is of 2026-10-11 and did not change): the people nobody told the players about. Harmless.
/**
 * a tall, thin person of milk-glass: bird-hocked legs, a spindle of a torso, long arms, crystal grown from the shoulders and along the spine, a belt of
 * undyed cord, a narrow head with gold eyes, and a FAN-FRILL of ribs and amber membrane behind the head that stands open while it is calm and folds
 * shut when it is afraid (`p.afraid`): the widest thing about it is at head height, which no coat-wearer's outline has, and the fold is the fear tell.
 * Warm and pale where the hostile Vael are bronze and oxblood; gold eyes where theirs are teal. 2.1 m, no weapon, hands empty.
 */
import * as THREE from 'three';
import { makeCreature, ease, clamp01 } from './choir_kit.js';
import { cellsOf } from './choir_cells.js';
import { ball, carve, egg, melt, rod, smooth } from './figurekit.js';
import { cloth, flesh, lerp } from './flesh.js';
import { both, hand, soft, along } from './anatomy.js';

const S = Math.sin,
  K = Math.cos,
  PI = Math.PI,
  C = cellsOf('vaelfolk');

const thigh = (x, y, z) => melt(rod(x, y, z, [0, 0.01, 0], [0, -0.49, 0], 0.062, 0.036), egg(x, y, z, [0, -0.13, 0.008], [0.066, 0.16, 0.07]), 0.03);
/** the hock turned the bird's way, a spur on the back of it */
const shin = (x, y, z) => {
  let d = rod(x, y, z, [0, 0, 0], [0, -0.45, 0], 0.036, 0.022);
  d = melt(d, egg(x, y, z, [0, -0.005, 0.006], [0.043, 0.055, 0.046]), 0.02);
  d = melt(d, egg(x, y, z, [0, -0.11, 0.014], [0.038, 0.1, 0.038]), 0.025);
  return melt(d, rod(x, y, z, [0, 0.0, -0.03], [0, 0.05, -0.085], 0.018, 0.005), 0.015);
};
/** three long toes and a short one behind */
const foot = (x, y, z) => {
  let d = rod(x, y, z, [0, 0.06, 0], [0, 0.022, 0.03], 0.024, 0.026);
  for (const a of [-0.42, 0, 0.42])
    d = melt(d, rod(x, y, z, [S(a) * 0.03, 0.024, 0.03 + K(a) * 0.02], [S(a) * 0.22, 0.013, 0.03 + K(a) * 0.215], 0.0195, 0.011), 0.014);
  d = melt(d, rod(x, y, z, [0, 0.026, 0], [0, 0.014, -0.085], 0.019, 0.01), 0.014);
  return Math.max(d, -y);
};
/** the spindle of the torso: a deep narrow keel of a breast, hollow under it */
const trunk = (x, y, z) => {
  const ax = Math.abs(x);
  let d = egg(x, y, z, [0, 0.43, -0.005], [0.135, 0.2, 0.1]);
  d = melt(d, rod(x, y, z, [0, 0.0, 0], [0, 0.3, -0.01], 0.075, 0.075), 0.07);
  d = melt(d, egg(x, y, z, [0, -0.01, 0], [0.115, 0.08, 0.085]), 0.04);
  d = melt(d, rod(ax, y, z, [0.03, 0.6, 0], [0.18, 0.61, 0], 0.045, 0.047), 0.05);
  d = melt(d, rod(x, y, z, [0, 0.55, 0.075], [0, 0.34, 0.093], 0.016, 0.01), 0.04);
  d = melt(d, rod(ax, y, z, [0.02, 0.61, 0.065], [0.15, 0.635, 0.02], 0.014, 0.012), 0.02);
  d = melt(d, rod(x, y, z, [0, 0.62, 0], [0, 0.72, 0.02], 0.052, 0.04), 0.03);
  return d - 0.005 * Math.max(0, S((y + 0.4 * ax) * 120)) * smooth(0.03, 0.07, ax) * smooth(0.22, 0.3, y) * smooth(0.55, 0.48, y);
};
const upper = (x, y, z) => melt(rod(x, y, z, [0, 0.0, 0], [0, -0.44, 0], 0.043, 0.026), egg(x, y, z, [0, -0.02, 0], [0.05, 0.065, 0.05]), 0.025);
const fore = (x, y, z) => {
  let d = rod(x, y, z, [0, 0, 0], [0, -0.45, 0], 0.029, 0.018);
  d = melt(d, egg(x, y, z, [0, -0.1, 0.003], [0.034, 0.11, 0.032]), 0.02);
  return melt(d, ball(x, y, z, [0, 0.0, -0.008], 0.032), 0.012);
};
const PAW = { s: 1.02, n: 3, curl: 0.2, bony: 0.5, fat: 0.82, spread: 0.13, long: 1.75 };
const throat = (x, y, z) => rod(x, y, z, [0, -0.05, -0.005], [0, 0.22, 0.02], 0.043, 0.036) + 0.003 * S(y * 90);
/** a long narrow head: great eyes set low and wide, no nose to speak of, a mouth like a line drawn once */
const head = (x, y, z) => {
  const ax = Math.abs(x);
  let d = egg(x, y, z, [0, 0.165, -0.005], [0.083, 0.118, 0.098]);
  d = melt(d, egg(x, y, z, [0, 0.075, 0.028], [0.054, 0.085, 0.066]), 0.05);
  d = melt(d, rod(ax, y, z, [0.02, 0.2, 0.082], [0.075, 0.178, 0.045], 0.011, 0.008), 0.02); // the edge over the eye
  d = melt(d, rod(ax, y, z, [0.062, 0.105, 0.045], [0.02, 0.055, 0.075], 0.012, 0.01), 0.025);
  d = melt(d, rod(x, y, z, [0, 0.2, 0.09], [0, 0.085, 0.094], 0.008, 0.011), 0.025);
  d = carve(d, egg(ax, y, z, [0.046, 0.142, 0.087], [0.03, 0.021, 0.026]), 0.012);
  d = carve(d, rod(ax, y, z, [0.006, 0.086, 0.108], [0.009, 0.078, 0.107], 0.0035, 0.0035), 0.004);
  return d + 0.006 * smooth(0.006, 0.0, Math.abs(y - 0.04 - 1.6 * x * x)) * smooth(0.034, 0.024, ax) * smooth(0.02, 0.06, z);
};
/** glass with milk in it: rose where it is thin, blue in the hollows */
const milk = (x, y, z, n, shut) => lerp([1.32, 1.22, 1.14], [0.6, 0.66, 0.8], 0.85 * smooth(0.12, 0.85, shut));
/** the skin goes darker toward the hand and the foot */
const dusk = (from, to) => (x, y, z, n, shut) => milk(x, y, z, n, shut).map((v, i) => v * (1 - [0.42, 0.42, 0.46][i] * smooth(from, to, y)));
const FAN = 7;

export function vaelfolk(tex) {
  return makeCreature(
    tex,
    (R) => {
      /** a crystal: five sides, a waist, a point */
      const shard = (joint, r, h, cell, pos, rot) =>
        R.lathe(
          joint,
          [
            [r * 0.55, -h * 0.5],
            [r, -h * 0.22],
            [r * 0.9, h * 0.22],
            [0.001, h * 0.5],
          ].map(([q, y]) => new THREE.Vector2(q, y)),
          5,
          cell,
          { pos, rot },
        );
      R.joint('hips', null, [0, 0.96, 0]);
      for (const [n, s] of both('legA', 'legB')) {
        // long legs, the knee turned the bird's way
        R.joint(n, 'hips', [s * 0.12, 0, 0]);
        flesh(R, n, 'vael-thigh', {
          field: thigh,
          lo: [-0.09, -0.55, -0.09],
          hi: [0.09, 0.09, 0.1],
          grid: 0.027,
          most: 0.055,
          wears: C.skin,
          tone: dusk(-0.22, -0.5),
        });
        R.joint(n + 'M', n, [0, -0.5, 0]);
        flesh(R, n + 'M', 'vael-shin', {
          field: shin,
          lo: [-0.06, -0.48, -0.11],
          hi: [0.06, 0.08, 0.07],
          grid: 0.024,
          most: 0.042,
          wears: C.skinDk,
          tone: milk,
        });
        flesh(R, n + 'M', 'vael-foot', {
          field: foot,
          lo: [-0.13, -0.01, -0.12],
          hi: [0.13, 0.1, 0.28],
          grid: 0.024,
          most: 0.034,
          pos: [0, -0.5, 0],
          wears: C.skinDk,
          tone: milk,
        });
      }
      R.joint('spine', 'hips', [0, 0.04, 0]);
      flesh(R, 'spine', 'vael-trunk', {
        field: trunk,
        lo: [-0.26, -0.13, -0.14],
        hi: [0.26, 0.79, 0.14],
        grid: 0.024,
        most: 0.05,
        axis: [0, 0],
        wears: C.skin,
        tone: milk,
      });
      for (let i = 0; i < 7; i++)
        shard(
          'spine',
          0.034 - i * 0.002,
          0.2 + (i % 2) * 0.09,
          i % 2 ? C.crystalDk : C.crystal,
          [0, 0.07 + i * 0.088, -0.115 - 0.02 * S(i * 0.5)],
          [-0.85, i, 0],
        ); // the ridge down the back
      for (const s of [-1, 1])
        for (const [dx, h, lean, z] of [
          [0.2, 0.34, 0.5, -0.02],
          [0.27, 0.24, 0.9, 0.0],
          [0.14, 0.42, 0.2, -0.05],
          [0.235, 0.17, 0.75, 0.05],
          [0.17, 0.22, 0.25, 0.035],
        ])
          // prettier-ignore
          shard('spine', 0.036 + 0.02 * (h - 0.2), h, dx > 0.2 ? C.crystalDk : C.crystal, [s * dx, 0.64 + h * 0.4, z], [z * 5, dx * 20, -s * lean]);
      // the belt of cord: strands hanging to the knee, a bead at the end of each
      for (const q of [0, 1])
        R.tor('hips', 0.128, 0.014, 5, 20, C.cord, { pos: [0, 0.03 + q * 0.026, 0], rot: [PI / 2 + 0.06 - 0.1 * q, 0, 0], scale: [1, 0.76, 1] });
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * PI * 2 + 0.2,
          len = 0.34 + 0.1 * ((i * 5) % 3);
        R.joint('cord' + i, 'hips', [S(a) * 0.14, 0.02, K(a) * 0.105], [0, a, 0]);
        for (const q of [-1, 1])
          R.tube(
            'cord' + i,
            soft(
              [
                [q * 0.006, 0.02, 0],
                [q * 0.022, -len * 0.4, 0.015],
                [q * 0.012, -len * 0.86, 0.006],
              ],
              5,
            ),
            0.0105,
            5,
            C.cord,
          );
        R.sph('cord' + i, 0.024, 7, 5, i % 2 ? C.crystal : C.rib, { pos: [0, -len * 0.9, 0.006], scale: [1, 1.5, 1] });
      }
      for (const [n, s] of both('armA', 'armB')) {
        R.joint(n, 'spine', [s * 0.19, 0.62, 0]);
        R.joint(n + 'M', n, [0, -0.45, 0]);
        flesh(R, n, 'vael-upper', {
          field: upper,
          lo: [-0.07, -0.49, -0.07],
          hi: [0.07, 0.07, 0.07],
          grid: 0.031,
          most: 0.045,
          wears: C.skin,
          tone: dusk(-0.18, -0.44),
        });
        flesh(R, n + 'M', 'vael-fore', {
          field: fore,
          lo: [-0.05, -0.49, -0.05],
          hi: [0.05, 0.05, 0.05],
          grid: 0.032,
          most: 0.045,
          wears: C.skinDk,
          tone: milk,
        });
        flesh(R, n + 'M', 'vael-hand' + s, {
          field: hand({ ...PAW, thumb: -s }),
          lo: [-0.1, -0.36, -0.05],
          hi: [0.1, 0.05, 0.16],
          grid: 0.018,
          most: 0.032,
          pos: [0, -0.45, 0],
          wears: C.skinDk,
          tone: milk,
        });
        R.tor(n + 'M', 0.03, 0.009, 5, 10, C.cord, { pos: [0, -0.4, 0], rot: [PI / 2, 0, 0] });
      }
      R.joint('neck', 'spine', [0, 0.68, 0.02]);
      flesh(R, 'neck', 'vael-throat', {
        field: throat,
        lo: [-0.06, -0.09, -0.06],
        hi: [0.06, 0.27, 0.08],
        grid: 0.024,
        most: 0.042,
        wears: C.skin,
        tone: milk,
      });
      R.joint('head', 'neck', [0, 0.19, 0.03]);
      flesh(R, 'head', 'vael-head', { field: head, lo: [-0.11, -0.03, -0.12], hi: [0.11, 0.3, 0.14], grid: 0.0155, most: 0.028, wears: C.skin, tone: milk });
      for (const s of [-1, 1]) {
        R.sph('head', 0.027, 10, 7, C.eye, { pos: [s * 0.045, 0.142, 0.07], scale: [1.1, 0.8, 0.7] });
        R.sph('head', 0.0295, 10, 7, C.skin, { pos: [s * 0.0455, 0.1495, 0.069], scale: [1.1, 0.74, 0.7], rot: [-0.25, 0, -s * 0.16] }); // the lid, half down
        R.sph('head', 0.008, 6, 4, C.mouth, { pos: [s * 0.047, 0.137, 0.0885], scale: [0.7, 1.5, 0.6] }); // (a pupil like a goat's, set upright)
      }
      // the fan: membrane between seven ribs, its edge let in between them
      R.joint('frill', 'head', [0, 0.1, -0.07], [-0.16, 0, 0]);
      const ray = (u) => -1.45 + 2.9 * u;
      cloth(R, 'frill', 'vael-fan', {
        at: (u, v) => {
          const a = ray(u),
            m = Math.abs(S(u * (FAN - 1) * PI)),
            r = 0.05 + (0.315 - 0.045 * m) * v;
          return [S(a) * r, K(a) * r, 0.02 * v * v - 0.03 * m * v];
        },
        nu: 24,
        nv: 4,
        thick: 0.008,
        wears: C.frill,
        tone: (u, v) => lerp([0.8, 0.55, 0.5], [1.35, 1.25, 1.1], v * (0.6 + 0.4 * Math.abs(S(u * (FAN - 1) * PI)))),
      });
      for (let i = 0; i < FAN; i++) {
        const a = ray(i / (FAN - 1));
        R.tube(
          'frill',
          soft(
            [
              [S(a) * 0.04, K(a) * 0.04, 0.005],
              [S(a) * 0.2, K(a) * 0.2, 0.012],
              [S(a) * 0.4, K(a) * 0.4, 0.035],
            ],
            4,
          ),
          along([0.013, 0.011, 0.003], 4),
          5,
          C.rib,
        );
      }
    },
    (p, J, R) => {
      const t = p.t,
        w = p.walk,
        ph = p.phase,
        d = ease(clamp01(p.dead)),
        fear = p.afraid ? 1 : 0,
        run = clamp01((w - 0.35) / 0.55),
        swing = S(ph) * (0.35 + 0.5 * run) * w;
      J.legA.rotation.x = -0.28 + swing;
      J.legB.rotation.x = -0.28 - swing;
      J.legAM.rotation.x = 0.7 + Math.max(0, -K(ph)) * 0.7 * w; // (the foot that swings forward is the one that is lifted: gait.js)
      J.legBM.rotation.x = 0.7 + Math.max(0, K(ph)) * 0.7 * w;
      J.hips.position.y = 0.96 - 0.02 + Math.abs(S(ph)) * 0.04 * w - 0.6 * d;
      J.spine.rotation.x = 0.1 + 0.2 * run + S(t * 1.1) * 0.02;
      J.spine.rotation.y = -S(ph) * 0.1 * w;
      const calmA = -0.18,
        calmB = -0.95,
        flA = -S(ph) * 0.9 * w - 0.25,
        flB = -0.5 - Math.max(0, S(ph + 1)) * 0.5 * w; // calm: the hands folded over the belly; running: the arms pump
      J.armA.rotation.x = calmA + (flA - calmA) * run;
      J.armB.rotation.x = calmA + (-flA - 0.5 - calmA) * run;
      J.armA.rotation.z = -0.66 + 0.54 * run - S(t * 0.9) * 0.05 * (1 - run);
      // calm: the arms held out from the body, hands open (a person with nothing to hide); running: tucked in
      J.armB.rotation.z = 0.66 - 0.54 * run + S(t * 0.9 + 1.7) * 0.05 * (1 - run);
      J.armAM.rotation.x = calmB + (flB - calmB) * run;
      J.armBM.rotation.x = calmB + (flB - calmB) * run;
      J.neck.rotation.x = 0.05 + 0.15 * fear;
      J.head.rotation.x = 0.1 - 0.2 * fear + S(t * 0.8) * 0.03;
      J.head.rotation.z = S(t * 0.6) * 0.05;
      const open = (1 - 0.8 * fear) * (1 - 0.5 * d) + 0.025 * S(t * 2.2) * (1 - fear); // the fan stands open, breathing, and folds when it is afraid
      J.frill.scale.set(Math.max(0.1, open), 1 - 0.1 * fear, 1);
      J.frill.rotation.x = -0.16 - 0.45 * fear + 0.5 * d;
      for (let i = 0; J['cord' + i]; i++) J['cord' + i].rotation.x = S(t * 1.5 + i * 1.3) * 0.08 + 0.4 * w * S(ph + i);
      J.rig.rotation.x = -d * 1.45 + (p.dead > 0.85 ? S((p.dead - 0.85) * 40) * 0.02 : 0);
    },
    { sculpted: 'vaelfolk' },
  );
}
