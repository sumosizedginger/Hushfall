// THE SUB-CANTOR, SCULPTED (2026-12-31; the design is of 2026-12-23): the thing in the confessional.
/**
 * The conductor of one district was given a carved stall of his own. When the bells began he shut himself in it, and nobody thought to look for a long
 * time; by then his arms had grown. The stall has no feet: two arms as long as a cart come out between the doors, plant themselves, and haul it
 * along clear of the floor. High up in the dark there is a white face, and it is afraid of you. To attack it lets itself down, the doors fly open and one arm goes up.
 */
import * as THREE from 'three';
import { makeCreature, blowPhases, ease, clamp01 } from './choir_kit.js';
import { cellsOf } from './choir_cells.js';
import { ball, egg, melt, rod, smooth } from './figurekit.js';
import { cloth, flesh, lerp, times } from './flesh.js';
import { along, blade, both, face, flush, paw, soft } from './anatomy.js';
import { board } from './boards.js';
import { hangTrue, reachFor } from './grasp.js';

const S = Math.sin,
  K = Math.cos,
  PI = Math.PI,
  V2 = (pts) => pts.map(([r, y]) => new THREE.Vector2(r, y)),
  mix = (a, b, k) => a + (b - a) * k,
  C = cellsOf('subcantor'),
  LIFT = 0.6,
  UPPER = 1.12,
  LOWER = 1.72;
/** the pointed front of it, a carver's curve and not a ruler's */
const GABLE = [
  [-0.56, 0],
  [0.56, 0],
  [0.54, 0.16],
  [0.47, 0.34],
  [0.36, 0.52],
  [0.25, 0.73],
  [0.16, 0.96],
  [0.08, 1.2],
  [0, 1.4],
  [-0.08, 1.2],
  [-0.16, 0.96],
  [-0.25, 0.73],
  [-0.36, 0.52],
  [-0.47, 0.34],
  [-0.54, 0.16],
];
/** a pointed arch, `w` half wide, `h` high to the spring, for tracery */
const lancet = (w, h, n = 5) => {
  const side = Array.from({ length: n + 1 }, (_, i) => {
    const a = (i / n) * 1.05;
    return [w * (2 * K(a) - 1), h + 2 * w * S(a)];
  });
  return [[w, 0], ...side, ...side.slice(0, -1).reverse().map(([x, y]) => [-x, y]), [-w, 0]]; // prettier-ignore
};
const bulb = (y) => [[0.055, y - 0.07], [0.09, y - 0.05], [0.1, y], [0.09, y + 0.05], [0.055, y + 0.07]]; // prettier-ignore
const POST = V2([
  [0.085, 0.2],
  [0.095, 0.24],
  [0.07, 0.3],
  ...bulb(0.4),
  [0.062, 0.6],
  [0.056, 1.2],
  ...bulb(1.35),
  [0.056, 1.5],
  [0.05, 2.2],
  ...bulb(2.4),
  [0.06, 2.55],
]);
const FACE = face({ s: 1.35, long: 1.32, wide: 0.86, brow: 0.5, nose: 0.75, cheek: 1.0, hollow: 1.5, mouth: 1.5, ears: 0, eye: [0.038, 0.012, 0.027] });
/** afraid: the brows climb to the middle */
const head = (x, y, z) => melt(FACE.field(x, y, z), rod(Math.abs(x), y, z, [0.012, 0.095, 0.112], [0.08, 0.06, 0.075], 0.013, 0.009), 0.014);
const neck = (x, y, z) => {
  let d = rod(x, y, z, [0, -0.55, -0.05], [0, 0.24, 0.07], 0.13, 0.062);
  for (const s of [-1, 1]) d = melt(d, rod(x, y, z, [s * 0.05, -0.35, 0.05], [s * 0.045, 0.2, 0.08], 0.022, 0.016), 0.02);
  return d - 0.005 * Math.max(0, S(y * 60)) * smooth(0.03, 0.01, Math.abs(x)) * smooth(0.02, 0.07, z);
};
const upper = (x, y, z) => {
  let d = rod(x, y, z, [0, 0.1, 0], [0, -UPPER, 0], 0.115, 0.074);
  d = melt(d, egg(x, y, z, [0, -0.32, 0.03], [0.125, 0.3, 0.11]), 0.05);
  return melt(d, rod(x, y, z, [0.05, -0.5, 0.05], [0.03, -UPPER + 0.05, 0.03], 0.03, 0.022), 0.035);
};
/** too long, and it knows it: two bones, the cords between them, an elbow like a doorknob */
const fore = (x, y, z) => {
  let d = rod(x, y, z, [0, 0, 0], [0, -LOWER, 0], 0.075, 0.056);
  d = melt(d, egg(x, y, z, [0, -0.35, 0.0], [0.108, 0.34, 0.095]), 0.05);
  d = melt(d, ball(x, y, z, [0, 0.0, -0.03], 0.1), 0.03);
  d = melt(d, rod(x, y, z, [0.045, -0.5, 0.045], [0.03, -LOWER + 0.1, 0.035], 0.024, 0.018), 0.03);
  return melt(d, rod(x, y, z, [-0.04, -0.5, 0.05], [-0.028, -LOWER + 0.1, 0.035], 0.022, 0.016), 0.03);
};
const PAW = { s: 1.12, n: 4, spread: 0.3, long: 0.33, claw: 0.9 };
/** nobody has seen the sun on it for years: candle white, blue in the hollows, the knuckles raw */
const wax = (x, y, z, n, shut) => lerp([1.2, 1.12, 1.06], [0.42, 0.36, 0.48], 0.88 * smooth(0.1, 0.8, shut));
const oak =
  (k = 1) =>
  (x, y, z, n, shut) =>
    times([1.1, 1.06, 1.0], k * (1 - 0.6 * smooth(0.1, 0.8, shut)));

export function subcantor(tex) {
  return makeCreature(
    tex,
    (R) => {
      const N = R.light ? 4 : 8;
      // THE STALL: narrow, black oak, all of it going up
      R.joint('box', null, [0, 0, 0]);
      R.joint('stall', 'box', [0, 0, 0]);
      R.J.stall.scale.set(0.76, 0.85, 0.9);
      const slab = (w, h, d, soften) => (x, y, z) => {
        const q = [Math.abs(x) - w / 2 + soften, Math.abs(y) - h / 2 + soften, Math.abs(z) - d / 2 + soften];
        return Math.hypot(...q.map((v) => Math.max(0, v))) + Math.min(0, Math.max(...q)) - soften + 0.006 * S(x * 31 + y * 7) * S(z * 27 + x * 5);
      };
      const plank = (key, joint, [w, h, d], pos, cell, o = {}) =>
        flesh(R, joint, 'sub-' + key, {
          field: slab(w, h, d, o.soften ?? 0.025),
          lo: [-w / 2 - 0.04, -h / 2 - 0.04, -d / 2 - 0.04],
          hi: [w / 2 + 0.04, h / 2 + 0.04, d / 2 + 0.04],
          grid: o.grid ?? 0.09,
          most: 0.2,
          axis: [0, 0],
          pos,
          wears: cell,
          tone: oak(o.k),
        });
      plank('plinth', 'stall', [1.16, 0.17, 0.94], [0, 0.1, 0], C.woodDk);
      R.box('stall', 1.06, 0.13, 0.86, C.bronzeDk, { pos: [0, 0.25, 0] });
      R.box('stall', 0.98, 2.1, 0.07, C.woodDk, { pos: [0, 1.35, -0.36] });
      R.box('stall', 0.86, 2.05, 0.03, C.mouth, { pos: [0, 1.35, -0.05] }); // the dark in it
      // the kneeling board: three arches cut in it, a sill worn down by knees
      R.box('stall', 0.9, 0.42, 0.08, C.wood, { pos: [0, 0.52, 0.34] });
      plank('sill', 'stall', [1.0, 0.07, 0.2], [0, 0.745, 0.38], C.wood, { soften: 0.03, grid: 0.05 });
      for (const x of [-0.28, 0, 0.28]) {
        R.prim('stall', board(lancet(0.085, 0.13), 0.02), C.mouth, { pos: [x, 0.36, 0.378] });
        R.tube('stall', lancet(0.1, 0.13, R.light ? 2 : 5).map(([u, v]) => [u + x, v + 0.36, 0.39]), 0.016, 5, C.wood); // prettier-ignore
      }
      for (const s of [-1, 1]) {
        R.box('stall', 0.08, 2.1, 0.72, C.wood, { pos: [s * 0.47, 1.35, -0.02] });
        // a lancet cut in each cheek, with a light in it, and linen folds carved under it
        R.prim('stall', board(lancet(0.09, 0.85), 0.02), C.mouth, { pos: [s * 0.512, 1.0, -0.1], rot: [0, PI / 2, 0] });
        R.box('stall', 0.02, 0.8, 0.05, 'glow', { pos: [s * 0.522, 1.45, -0.1] });
        R.tube('stall', lancet(0.11, 0.85, R.light ? 2 : 5).map(([u, v]) => [s * 0.525, v + 1.0, u - 0.1]), 0.019, 5, C.wood); // prettier-ignore
        for (let i = 0; i < 5; i++)
          R.tube(
            'stall',
            [
              [s * 0.52, 0.42, -0.3 + i * 0.13],
              [s * 0.525, 0.62, -0.3 + i * 0.13],
              [s * 0.515, 0.86, -0.3 + i * 0.13],
            ],
            [0.02, 0.034, 0.012],
            6,
            C.wood,
          );
        R.lathe('stall', POST, 18, C.wood, { pos: [s * 0.5, 0, 0.36] });
        for (const y of [0.4, 1.35, 2.4]) R.tor('stall', 0.094, 0.02, 6, 14, C.bronze, { pos: [s * 0.5, y, 0.36], rot: [PI / 2, 0, 0] });
        // pinnacles, with leaves up their edges
        R.lathe(
          'stall',
          V2([
            [0.1, 2.52],
            [0.105, 2.56],
            [0.075, 2.62],
            [0.055, 2.85],
            [0.03, 3.08],
            [0.045, 3.14],
            [0.05, 3.18],
            [0.03, 3.23],
            [0.002, 3.31],
          ]),
          8,
          C.bronzeDk,
          { pos: [s * 0.5, 0, 0.36] },
        );
        for (let i = 0; i < (R.light ? 0 : 6); i++)
          R.cone('stall', 0.02, 0.07, 4, C.bronzeDk, {
            pos: [s * 0.5 + S(i * 2.4) * (0.07 - i * 0.006), 2.7 + i * 0.065, 0.36 + K(i * 2.4) * (0.07 - i * 0.006)],
            rot: [K(i * 2.4) * 1.1, 0, -S(i * 2.4) * 1.1],
          });
        R.lathe(
          'stall',
          V2([
            [0.085, 2.38],
            [0.09, 2.44],
            [0.06, 2.52],
            [0.035, 2.78],
            [0.045, 2.83],
            [0.002, 2.95],
          ]),
          7,
          C.woodDk,
          { pos: [s * 0.48, 0, -0.33] },
        );
      }
      // the gable, a heavy moulding round its edge, flames of bronze up the slope of it
      R.prim('stall', board(GABLE, 0.1), C.wood, { pos: [0, 2.36, 0.36] });
      R.prim('stall', board(GABLE.map(([x, y]) => [x * 0.92, y * 0.94]), 0.66), C.woodDk, { pos: [0, 2.36, 0.0] }); // prettier-ignore
      for (const s of [-1, 1]) {
        const edge = GABLE.slice(1, 9).map(([x, y]) => [s * x, 2.36 + y, 0.4]);
        R.tube('stall', edge, 0.042, 7, C.wood);
        R.tube('stall', edge.map(([x, y, z]) => [x * 0.84, 2.36 + (y - 2.36) * 0.86 + 0.03, z + 0.015]), 0.018, 5, C.bronze); // prettier-ignore
        for (let i = 1; i < 7; i++) {
          const [x, y, z] = edge[i];
          R.tube(
            'stall',
            soft(
              [
                [x, y, z],
                [x + s * 0.09, y + 0.02, z + 0.01],
                [x + s * 0.11, y + 0.1, z + 0.03],
                [x + s * 0.06, y + 0.13, z + 0.04],
              ],
              N - 2,
            ),
            along([0.03, 0.032, 0.022, 0.006], N - 2),
            5,
            C.bronzeDk,
          );
        }
      }
      R.tor('stall', 0.2, 0.04, 7, 24, C.bronze, { pos: [0, 2.78, 0.42] });
      R.cyl('stall', 0.18, 0.18, 0.02, 20, C.mouth, { pos: [0, 2.78, 0.415], rot: [PI / 2, 0, 0] });
      for (let i = 0; i < 6; i++) R.tor('stall', 0.052, 0.012, 5, 10, C.bronze, { pos: [S((i * PI) / 3) * 0.115, 2.78 + K((i * PI) / 3) * 0.115, 0.435] });
      R.joint('rose', 'stall', [0, 2.78, 0.43]); // the rose window: six petals and a heart of light
      for (let i = 0; i < 6; i++) R.sph('rose', 0.036, 8, 5, 'glow', { pos: [S((i * PI) / 3) * 0.11, K((i * PI) / 3) * 0.11, 0], scale: [1, 1, 0.4] });
      R.sph('rose', 0.045, 8, 5, 'glow', { scale: [1, 1, 0.5] });
      R.lathe('stall', V2([[0.001, 0.27], [0.03, 0.2], [0.07, 0.12], [0.075, 0.09], [0.03, 0.03], [0.05, 0]]), 10, C.bronze, { pos: [0, 3.54, 0.3] }); // prettier-ignore
      // the doors, tall ones, never quite shut: tracery and a grille in each
      for (const [n, s] of both('doorA', 'doorB')) {
        R.joint(n, 'stall', [s * 0.45, 1.56, 0.37]);
        const x0 = -s * 0.215;
        R.box(n, 0.43, 1.6, 0.05, C.wood, { pos: [x0, 0, 0] });
        R.prim(n, board(lancet(0.14, 0.42), 0.02), C.mouth, { pos: [x0, 0.03, 0.026] });
        R.tube(n, lancet(0.158, 0.42, R.light ? 2 : 5).map(([u, v]) => [x0 + u, v + 0.03, 0.035]), 0.022, 5, C.wood); // prettier-ignore
        for (const x of [-0.09, -0.03, 0.03, 0.09])
          R.cyl(n, 0.009, 0.009, 0.62 - Math.abs(x) * 1.7, 5, C.bronze, { pos: [x0 + x, 0.33 - Math.abs(x) * 0.8, 0.045] });
        for (const y of [0.16, 0.34]) R.cyl(n, 0.009, 0.009, 0.28, 5, C.bronze, { pos: [x0, y, 0.05], rot: [0, 0, PI / 2] });
        for (let i = 0; i < 4; i++)
          R.tube(
            n,
            [
              [x0 - 0.12 + i * 0.08, -0.68, 0.03],
              [x0 - 0.12 + i * 0.08, -0.4, 0.034],
              [x0 - 0.12 + i * 0.08, -0.1, 0.028],
            ],
            [0.014, 0.034, 0.012],
            6,
            C.woodDk,
          );
        // strap hinges, and scratches where he has tried to keep them shut
        for (const y of [-0.74, 0.74])
          R.tube(
            n,
            soft(
              [
                [s * 0.0, y, 0.035],
                [x0, y, 0.04],
                [-s * 0.36, y + 0.0, 0.035],
                [-s * 0.4, y + 0.07, 0.035],
              ],
              N,
            ),
            along([0.036, 0.024, 0.018, 0.005], N),
            4,
            C.bronze,
          );
        R.tor(n, 0.045, 0.011, 5, 12, C.bronze, { pos: [-s * 0.39, -0.03, 0.05] });
      }
      // THE FACE, too high up for a man sitting: white, long, the eyes far too wide
      R.joint('neck', 'box', [0, 1.45, 0.08]);
      flesh(R, 'neck', 'sub-neck', { field: neck, lo: [-0.16, -0.7, -0.2], hi: [0.16, 0.32, 0.15], grid: 0.036, most: 0.06, wears: C.skin, tone: wax });
      R.joint('head', 'neck', [0, 0.22, 0.1]);
      flesh(R, 'head', 'sub-head', {
        field: head,
        lo: [-0.14, -0.27, -0.18],
        hi: [0.14, 0.22, 0.18],
        grid: 0.0195,
        most: 0.03,
        pos: [0, 0.13, 0],
        wears: C.bone,
        tone: (x, y, z, n, shut) => wax(x, y, z, n, shut).map((v, i) => v * flush(FACE)(x, y, z)[i]),
      });
      for (const s of [-1, 1]) {
        R.sph('head', 0.037, 10, 7, C.bone, { pos: [s * FACE.eye[0], 0.13 + FACE.eye[1], FACE.eye[2] - 0.014] });
        R.sph('head', 0.0165, 8, 6, 'glow', { pos: [s * FACE.eye[0] * 0.97, 0.13 + FACE.eye[1], FACE.eye[2] + 0.017] });
      }
      for (let i = 0; i < 9; i++)
        cloth(R, 'head', 'sub-hair' + (i % 3), {
          ...blade({ len: 0.4 + 0.12 * (i % 3), w: 0.022, bend: 0.03, torn: 0.25, blunt: 0.4, seed: i % 3 }),
          pos: [S(i * 0.5 - 2) * 0.09, 0.27 - 0.02 * Math.abs(i - 4), -0.02 - K(i * 0.5 - 2) * 0.07],
          rot: [0.1, i * 0.5 - 2 + PI, 0],
          wears: C.robeDk,
        });
      // a ruff of black cloth, what is left of the robe
      for (let i = 0; i < 9; i++)
        cloth(R, 'neck', 'sub-robe' + (i % 3), {
          ...blade({ len: 0.62, w: 0.13, bend: 0.1, torn: 0.16, cup: 0.6, blunt: 0.8, seed: i % 3 }),
          pos: [S(i * 0.7) * 0.1, -0.1, K(i * 0.7) * 0.09 - 0.02],
          rot: [0, i * 0.7, 0],
          wears: i % 2 ? C.robe : C.robeDk,
          tone: (u, v) => times([1, 1, 1], 0.5 + 0.6 * v),
        });
      // THE ARMS
      for (const [n, s] of both('armA', 'armB')) {
        R.joint(n, 'box', [s * 0.16, 1.06, 0.22]);
        R.joint(n + 'M', n, [0, -UPPER, 0]);
        flesh(R, n, 'sub-upper', {
          field: upper,
          lo: [-0.16, -UPPER - 0.08, -0.15],
          hi: [0.16, 0.22, 0.17],
          grid: 0.056,
          most: 0.09,
          wears: C.skin,
          tone: wax,
        });
        flesh(R, n + 'M', 'sub-fore', {
          field: fore,
          lo: [-0.14, -LOWER - 0.07, -0.15],
          hi: [0.14, 0.13, 0.13],
          grid: 0.088,
          most: 0.085,
          wears: C.skin,
          tone: wax,
        });
        for (let i = 0; i < 7; i++)
          cloth(R, n, 'sub-sleeve' + i, {
            ...blade({ len: 0.55 + 0.12 * (i % 3), w: 0.1, bend: -0.03, torn: 0.13, cup: 0.7, blunt: 0.8, seed: i }),
            pos: [S(i * 0.9) * 0.1, 0.09, K(i * 0.9) * 0.1],
            rot: [0, i * 0.9, 0],
            wears: i % 3 ? C.robe : C.robeDk,
            tone: (u, v) => times([1, 1, 1], 0.5 + 0.65 * v),
          });
        // what is left of a linen cuff
        for (let i = 0; i < 5; i++)
          cloth(R, n + 'M', 'sub-cuff' + (i % 2), {
            ...blade({ len: 0.2 + 0.05 * (i % 2), w: 0.055, bend: 0.05, torn: 0.2, cup: 1.2, blunt: 0.9, seed: i % 2 }),
            nu: 3,
            nv: 3,
            pos: [S(i * 1.257) * 0.062, -LOWER + 0.32, K(i * 1.257) * 0.062],
            rot: [0, i * 1.257, 0],
            wears: C.sash,
          });
        const h = 'hand' + (s < 0 ? 'A' : 'B');
        R.joint(h, n + 'M', [0, -LOWER, 0]);
        flesh(R, h, 'sub-hand' + s, {
          pos: [0, -0.036, 0],
          field: paw({ ...PAW, thumb: -s }),
          lo: [-0.42, -0.08, -0.12],
          hi: [0.42, 0.24, 0.62],
          grid: 0.042,
          most: 0.055,
          wears: C.bone,
          tone: wax,
        });
      }
    },
    (p, J) => {
      const t = p.t,
        w = p.walk,
        ph = p.phase,
        b = blowPhases(p),
        d = ease(clamp01(p.dead)),
        up = p.attack > 0 ? b.raise * (1 - b.rec) : 0,
        slam = b.slam * (1 - b.rec),
        haul = Math.max(0, S(ph * 2 - 0.6)) * w; // it comes in jerks: each pull tips it forward
      J.box.position.set(0, LIFT * (1 - up) * (1 - d) + 0.05 * haul, 0.06 * haul + 0.12 * slam); // to free a hand it has to let itself down
      J.box.rotation.set(0.05 + 0.07 * haul - 0.08 * up * (1 - slam) + 0.14 * slam, 0.05 * S(ph) * w, 0.05 * S(ph) * w + 0.012 * S(t * 0.8));
      // the doors tremble in his grip; they are thrown open for the blow
      J.doorA.rotation.y = -0.58 - 0.06 * S(t * 7) * (p.awake ? 1 : 0) - 1.5 * up - 0.5 * d;
      J.doorB.rotation.y = 0.8 + 0.05 * S(t * 6.1) * (p.awake ? 1 : 0) + 1.35 * up + 0.3 * d;
      const L = p.awake ? Math.max(-0.7, Math.min(0.7, p.look ?? 0)) : 0;
      J.neck.rotation.set(0.05 - 0.1 * up + 0.3 * slam, 0, 0.05 * S(t * 0.7));
      J.neck.position.z = 0.08 + 0.2 * up;
      J.head.rotation.set(0.1 + 0.03 * S(t * 7.3), 0.5 * L, 0.2 * S(t * 0.6) + 0.02 * S(t * 11));
      if (d === 0) {
        for (const [n, s, k] of /** @type {any[]} */ ([
          ['armA', -1, 0],
          ['armB', 1, PI],
        ])) {
          // each hand takes the floor well ahead, and the stall comes up to it
          const q = ph + k,
            lift = Math.max(0, K(q)) * w,
            blow = s > 0 ? up : 0,
            hit = s > 0 ? slam : 0,
            x = mix(mix(s * 0.66, 0.62, blow), 0.12, hit),
            y = mix(mix(0.07 + 0.3 * lift, 3.35 + 0.05 * S(t * 13), blow), 0.35, hit),
            z = mix(mix(0.36 + 0.3 * S(q) * w, 0.5, blow), 1.5, hit);
          reachFor(J, n, { floor: true }, [x, y, z], { a: UPPER, b: LOWER, twist: s * mix(2.25, 0.9, blow) });
          const h = J['hand' + (s < 0 ? 'A' : 'B')];
          hangTrue(h, J.rig); // flat to the floor whatever the arm does
          h.rotation.x += 0; // (euler refreshed)
          h.rotateX(-1.5 * blow * (1 - hit) + 0.25 * lift);
          h.rotateY(s * 0.25);
        }
      } else {
        for (const [n, s] of both('armA', 'armB')) {
          J[n].rotation.set(-0.5 * d, 0, s * 1.25 * d);
          J[n + 'M'].rotation.set(-0.25 * d, 0, s * 0.4 * d);
        }
        J.handA.rotation.set(-0.6, 0, 0);
        J.handB.rotation.set(-0.6, 0, 0);
      }
      J.rose.scale.setScalar(d > 0.1 ? 0.001 : 0.75 + 0.12 * S(t * 2.2) + 0.75 * up);
      J.rose.rotation.z = 0.2 * t;
      J.rig.rotation.x = -1.5 * d;
    },
    { sculpted: 'subcantor', maxLift: 5 },
  );
}
