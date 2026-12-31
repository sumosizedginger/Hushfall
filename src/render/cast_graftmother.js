// THE GRAFT-MOTHER, SCULPTED (2026-12-31; the design is of 2026-12-23): she plays from behind it.
/**
 * A cello the size of a boat, standing on its spike, and behind it, bowed over it with her cheek against its neck, the woman who plays it. Her mouth
 * is sewn shut; the strings speak for her. The bow is a saw. Down her back hang the brood, four full sacs with something asleep in each. She draws
 * the saw across the strings all the time; to strike she lifts it high over the scroll, the two sound holes flare, and it comes down across the floor.
 */
import { makeCreature, blowPhases, ease, clamp01 } from './choir_kit.js';
import { cellsOf } from './choir_cells.js';
import { ball, carve, egg, melt, rod, smooth } from './figurekit.js';
import { cloth, flesh, lerp, times } from './flesh.js';
import { along, blade, both, face, flush, paw, soft } from './anatomy.js';
import { board } from './boards.js';
import { hangTrue, reachFor } from './grasp.js';

const S = Math.sin,
  K = Math.cos,
  PI = Math.PI,
  mix = (a, b, k) => a + (b - a) * k,
  C = cellsOf('graftmother'),
  THIGH = 1.0,
  SHIN = 1.42;
/** half the belly of the fiddle, from the tail up: a hip, a waist with corners, a shoulder */
const HALF = [
  [0, 0],
  [0.3, 0.015],
  [0.55, 0.05],
  [0.76, 0.13],
  [0.92, 0.27],
  [1.01, 0.44],
  [1.02, 0.6],
  [0.97, 0.77],
  [0.9, 0.9],
  [0.72, 0.95],
  [0.58, 1.03],
  [0.5, 1.15],
  [0.49, 1.27],
  [0.55, 1.38],
  [0.7, 1.45],
  [0.76, 1.56],
  [0.8, 1.7],
  [0.77, 1.84],
  [0.67, 1.96],
  [0.5, 2.05],
  [0.2, 2.1],
];
const FIDDLE = [...HALF, ...HALF.slice(1).reverse().map(([x, y]) => [-x, y])]; // prettier-ignore
const grown = (k, dy = 0) => FIDDLE.map(([x, y]) => [x * k, (y - 1.05) * k + 1.05 + dy]);

/** her back: long, bare, bowed over the wood; haunches, a waist like a wrist, blades of shoulders */
const back = (x, y, z) => {
  const ax = Math.abs(x);
  let d = egg(x, y, z, [0, 0.06, -0.12], [0.6, 0.42, 0.46]);
  d = melt(d, rod(x, y, z, [0, 0.1, -0.14], [0, 0.62, -0.36], 0.38, 0.29), 0.18);
  d = melt(d, rod(x, y, z, [0, 0.62, -0.36], [0, 1.2, -0.38], 0.29, 0.42), 0.16);
  d = melt(d, egg(x, y, z, [0, 1.3, -0.33], [0.54, 0.46, 0.4]), 0.12);
  d = melt(d, rod(ax, y, z, [0.1, 1.66, -0.16], [0.6, 1.64, -0.02], 0.24, 0.23), 0.14);
  d = melt(d, rod(x, y, z, [0, 1.6, -0.2], [-0.1, 1.95, 0.05], 0.25, 0.16), 0.1);
  d = melt(d, egg(ax, y, z, [0.29, 1.42, -0.66], [0.17, 0.3, 0.09]), 0.06); // shoulder blades
  const spineZ = -0.55 - 0.23 * S(PI * Math.min(1, Math.max(0, (y - 0.2) / 1.5))),
    rib = Math.max(0, S((y + ax * 0.35) * 40)) * smooth(0.1, 0.2, ax) * smooth(0.72, 0.85, y) * smooth(1.6, 1.4, y) * smooth(1.2, 0.5, ax);
  return d - 0.034 * rib - 0.03 * smooth(0.1, 0.02, ax) * smooth(spineZ + 0.2, spineZ, z);
};
const thigh = (x, y, z) => {
  let d = rod(x, y, z, [0, 0.05, 0], [0, -THIGH, 0], 0.25, 0.135);
  d = melt(d, egg(x, y, z, [0, -0.34, 0.07], [0.22, 0.4, 0.18]), 0.08);
  d = melt(d, ball(x, y, z, [0, -THIGH, 0.03], 0.165), 0.05);
  return melt(d, rod(x, y, z, [0.1, -0.4, 0.1], [0.05, -0.92, 0.1], 0.04, 0.03), 0.05);
};
const shin = (x, y, z) => {
  let d = rod(x, y, z, [0, 0.02, 0], [0, -SHIN, 0], 0.13, 0.075);
  d = melt(d, egg(x, y, z, [0, -0.36, -0.07], [0.125, 0.34, 0.12]), 0.06);
  d = melt(d, rod(x, y, z, [0, -0.08, 0.1], [0, -1.25, 0.05], 0.035, 0.025), 0.05);
  return melt(d, rod(x, y, z, [0, -0.7, -0.1], [0, -1.38, -0.075], 0.03, 0.024), 0.04);
};
const upper = (x, y, z) => {
  let d = rod(x, y, z, [0, 0.04, 0], [0, -1.06, 0], 0.175, 0.1);
  d = melt(d, egg(x, y, z, [0, 0.0, 0], [0.23, 0.22, 0.22]), 0.06);
  return melt(d, egg(x, y, z, [0, -0.42, 0.05], [0.155, 0.32, 0.14]), 0.06);
};
const fore = (x, y, z) => {
  let d = rod(x, y, z, [0, 0, 0], [0, -1.08, 0], 0.11, 0.068);
  d = melt(d, egg(x, y, z, [0, -0.28, 0], [0.14, 0.28, 0.125]), 0.05);
  d = melt(d, ball(x, y, z, [0, 0, -0.04], 0.115), 0.03);
  for (const s of [-1, 1]) d = melt(d, rod(x, y, z, [s * 0.05, -0.45, 0.05], [s * 0.035, -1.05, 0.045], 0.026, 0.02), 0.03);
  return d;
};
/** the left hand, on the neck of it: four long fingers that hook over the board, the thumb behind */
const stopping = (x, y, z) => {
  let d = egg(x, y, z, [0, -1.13, 0], [0.12, 0.15, 0.065]);
  for (const f of [-1.5, -0.5, 0.5, 1.5]) {
    const m = [f * 0.085, -1.4 + 0.02 * Math.abs(f), 0.055];
    d = melt(d, rod(x, y, z, [f * 0.055, -1.2, 0], m, 0.041, 0.034), 0.025);
    d = melt(d, ball(x, y, z, m, 0.042), 0.01);
    d = melt(d, rod(x, y, z, m, [f * 0.1, -1.57, -0.07], 0.033, 0.014), 0.01);
  }
  return melt(d, rod(x, y, z, [0.09, -1.1, 0.0], [0.19, -1.27, -0.09], 0.042, 0.02), 0.03);
};
/** the right hand, shut round the back of the saw */
const fist = (x, y, z) => {
  let d = egg(x, y, z, [0, 0.13, -0.05], [0.12, 0.12, 0.07]);
  for (let i = 0; i < 4; i++) {
    const u = (i - 1.5) * 0.062;
    d = melt(d, rod(x, y, z, [u, 0.23, -0.03], [u, 0.215, 0.07], 0.034, 0.034), 0.014);
    d = melt(d, rod(x, y, z, [u, 0.215, 0.075], [u, 0.115, 0.065], 0.034, 0.028), 0.01);
  }
  return melt(d, rod(x, y, z, [0.1, 0.06, -0.03], [0.05, 0.08, 0.075], 0.036, 0.026), 0.02);
};
const FACE = face({ s: 2.0, long: 1.16, wide: 0.9, brow: 0.7, nose: 0.85, cheek: 1.15, hollow: 1.25, mouth: 0, ears: 0, eye: [0.038, 0.004, 0.02] });
/** sewn shut: the lips drawn into a line, a pucker at every stitch */
const head = (x, y, z) => {
  const d = FACE.field(x, y, z);
  if (z < 0) return d;
  const seam = smooth(0.026, 0, Math.abs(y + 0.15)) * smooth(0.12, 0.09, Math.abs(x)) * smooth(0.05, 0.1, z);
  return d + 0.02 * seam - 0.01 * smooth(0.05, 0.03, Math.abs(y + 0.15)) * smooth(0.1, 0.07, Math.abs(x)) * smooth(0.08, 0.12, z);
};
const throat = (x, y, z) => {
  let d = rod(x, y, z, [0.06, -0.16, -0.08], [-0.16, 0.24, 0.12], 0.17, 0.105);
  d = melt(d, rod(x, y, z, [-0.16, 0.24, 0.12], [-0.34, 0.5, 0.26], 0.105, 0.09), 0.06);
  for (const s of [-1, 1]) d = melt(d, rod(x, y, z, [s * 0.09, -0.08, 0.08], [s * 0.05 - 0.3, 0.42, 0.29], 0.032, 0.024), 0.03);
  return d;
};
/** a sac: full, veined, drawn up to the cord it hangs by, and a small back curled in it */
const sac = (r, seed) => (x, y, z) => {
  let d = egg(x, y, z, [0, -r * 0.75, -r * 0.35], [r * 0.86, r * 1.22, r * 0.86]);
  d = melt(d, rod(x, y, z, [0, r * 0.35, 0.08], [0, -0.1, -r * 0.2], r * 0.2, r * 0.42), r * 0.25);
  d = melt(d, rod(x, y, z, [r * 0.3, -r * 0.2, -r * 0.95], [-r * 0.2, -r * 1.4, -r * 1.05], r * 0.17, r * 0.2), r * 0.2);
  const a = Math.atan2(x, z);
  return d - 0.012 * Math.max(0, S(a * 5 + 3 * S(y * 9 + seed)) - 0.55) * 2;
};
const hide = (x, y, z, n, shut) => lerp([1.14, 1.08, 1.04], [0.42, 0.28, 0.36], 0.9 * smooth(0.1, 0.8, shut));
/** varnish: bright in the middle of the belly, worn through to the wood where two hundred years of hands have been */
const varnish = (x, y, z, n, shut) => times([1.1, 1.05, 1], 1 - 0.5 * shut);

export function graftmother(tex) {
  return makeCreature(
    tex,
    (R) => {
      const N = R.light ? 4 : 9;
      R.joint('body', null, [0, 0.82, 0.25]);
      // THE CELLO: a swelling belly and back, dark ribs drawn in between them, a lip round both
      const rings = R.light ? 2 : 4;
      R.prim('body', board(FIDDLE, 0.05, 0.15, rings), C.case, { pos: [0, 0, 0.25] });
      R.prim('body', board(grown(0.94), 0.44), C.caseDk, { pos: [0, 0, 0] });
      R.prim('body', board(FIDDLE, 0.05, 0.12, rings), C.case, { pos: [0, 0, -0.22] });
      for (const z of [0.27, -0.24]) {
        const lip = FIDDLE.filter((_, i) => !R.light || i % 2 === 0);
        R.tube('body', [...lip, lip[0]].map(([x, y]) => [x, y, z]), 0.032, 6, C.caseDk); // prettier-ignore
      }
      R.tube(
        'body',
        grown(0.9).map(([x, y]) => [x, y, 0.352 - 0.012]),
        0.0085,
        4,
        C.bronzeDk,
      ); // the inlay round the belly // prettier-ignore
      for (const s of [-1, 1]) {
        // the sound holes, cut like an f, dark, with a light in them
        const f = [
          [s * 0.31, 1.33, 0.415],
          [s * 0.4, 1.35, 0.395],
          [s * 0.42, 1.22, 0.4],
          [s * 0.4, 0.98, 0.42],
          [s * 0.41, 0.76, 0.42],
          [s * 0.46, 0.65, 0.4],
          [s * 0.55, 0.69, 0.385],
        ];
        R.tube('body', soft(f, N + 3), along([0.05, 0.03, 0.035, 0.05, 0.035, 0.03, 0.05], N + 3), 6, C.caseDk);
        for (const q of [f[0], f[6]]) R.sph('body', 0.056, 9, 6, C.leg, { pos: q });
        const lit = R.sph('body', 0.03, 8, 8, 'glow', { pos: [s * 0.405, 1.0, 0.45], rot: [0, 0, s * 0.03], name: s < 0 ? 'fA' : 'fB' });
        lit.geometry.scale(1, 8, 1); // (in the shape itself: the pose writes its scale)
      }
      // the bridge is a jawbone with its teeth up, the tailpiece bronze, and it stands on a spike
      R.tube(
        'body',
        soft(
          [
            [-0.32, 0.74, 0.4],
            [-0.25, 0.86, 0.46],
            [0, 0.93, 0.52],
            [0.25, 0.86, 0.46],
            [0.32, 0.74, 0.4],
          ],
          N,
        ),
        along([0.055, 0.045, 0.06, 0.045, 0.055], N),
        7,
        C.bone,
      );
      for (let i = 0; i < 7; i++)
        R.cone('body', 0.026, 0.12 - 0.008 * Math.abs(i - 3), 5, C.bone, { pos: [(i - 3) * 0.066, 0.985 - 0.012 * (i - 3) ** 2, 0.505] });
      R.prim(
        'body',
        board(
          [
            [-0.08, 0],
            [0.08, 0],
            [0.13, 0.25],
            [0.17, 0.52],
            [0.1, 0.58],
            [-0.1, 0.58],
            [-0.17, 0.52],
            [-0.13, 0.25],
          ],
          0.06,
          0.04,
          2,
        ),
        C.bronzeDk,
        { pos: [0, 0.1, 0.44], rot: [-0.06, 0, 0] },
      );
      R.lathe(
        'body',
        [
          [0.004, -0.77],
          [0.03, -0.6],
          [0.045, -0.3],
          [0.06, -0.16],
          [0.1, -0.14],
          [0.11, -0.08],
          [0.07, -0.04],
          [0.13, 0.0],
          [0.13, 0.06],
        ].map(([x, y]) => ({ x, y })),
        12,
        C.iron,
        { pos: [0, 0, 0.05] },
      );
      // its neck: a black board, a pegbox, and a scroll that somebody loved carving
      R.joint('neck', 'body', [0, 2.15, 0.08]);
      R.prim(
        'neck',
        board(
          [
            [-0.09, -0.81],
            [0.09, -0.81],
            [0.115, 0],
            [0.09, 0.81],
            [-0.09, 0.81],
            [-0.115, 0],
          ],
          0.06,
          0.03,
          2,
        ),
        C.leg,
        { pos: [0, 0.18, 0.24], rot: [-0.06, 0, 0] },
      );
      flesh(R, 'neck', 'gm-peg', {
        field: (x, y, z) => {
          let d = rod(x, y, z, [0, -0.1, 0.12], [0, 0.6, 0.1], 0.11, 0.1);
          d = melt(d, rod(x, y, z, [0, 0.6, 0.1], [0, 1.02, 0.04], 0.12, 0.09), 0.04);
          return carve(d, rod(x, y, z, [0, 0.68, 0.24], [0, 1.0, 0.18], 0.06, 0.05), 0.02);
        },
        lo: [-0.15, -0.23, -0.08],
        hi: [0.15, 1.14, 0.26],
        grid: 0.044,
        most: 0.07,
        wears: C.caseDk,
        tone: varnish,
      });
      for (const s of [-1, 1]) {
        const curl = Array.from({ length: R.light ? 9 : 19 }, (_, i, l = R.light ? 8 : 18) => {
          const a = -2.2 + (i / l) * 10.4,
            q = 0.235 * (1 - 0.8 * (i / l));
          return [s * (0.055 + 0.075 * (i / l)), 1.17 + S(a) * q, 0.06 + K(a) * q];
        });
        R.tube('neck', curl, along([0.075, 0.07, 0.055, 0.035], curl.length - 1), 7, C.case);
        R.sph('neck', 0.045, 8, 6, C.bronze, { pos: [s * 0.15, 1.17, 0.06] });
      }
      for (const [s, y] of [
        [-1, 0.7],
        [1, 0.8],
        [-1, 0.9],
        [1, 1.0],
      ])
        R.lathe(
          'neck',
          [
            [0.03, 0],
            [0.024, 0.18],
            [0.03, 0.2],
            [0.02, 0.22],
            [0.05, 0.25],
            [0.075, 0.3],
            [0.06, 0.36],
            [0.02, 0.38],
            [0.002, 0.39],
          ].map(([x, u]) => ({ x, y: u })),
          9,
          C.bronze,
          { pos: [s * 0.03, y, 0.1], rot: [0, 0, -s * 1.5], scale: [1, 1, 0.6] },
        );
      R.joint('strings', 'body', [0, 0.97, 0.5]);
      for (let i = 0; i < 4; i++) R.cyl('strings', 0.013, 0.013, 2.0, 5, C.bone, { pos: [(i - 1.5) * 0.07, 0.93, -0.06], rot: [-0.07, 0, (i - 1.5) * 0.018] });

      // HER
      R.joint('mum', 'body', [0, 0.3, -0.54]);
      flesh(R, 'mum', 'gm-back', {
        field: back,
        lo: [-0.9, -0.42, -0.98],
        hi: [0.9, 2.12, 0.42],
        grid: 0.072,
        most: 0.115,
        axis: [0, -0.25],
        wears: C.flesh,
        tone: hide,
      });
      for (let i = 0; i < 12; i++) {
        // the bones have come through all down her back
        const k = i / 11,
          y = 0.16 + 1.6 * k,
          z = -0.66 - 0.24 * S(PI * Math.min(1, k * 1.05)) + 0.12 * k,
          h = 0.2 + 0.18 * S(PI * k);
        R.tube('mum', [[0, y, z + 0.04], [0.0, y + 0.03 - 0.06 * k, z - h * 0.6], [0, y - 0.05 + 0.12 * k, z - h]], [0.062, 0.042, 0.006], 6, C.bone); // prettier-ignore
      }
      // her head, bent round the neck of it to look at you, her hair down one side
      R.joint('throat', 'mum', [-0.3, 1.8, 0.04]);
      flesh(R, 'throat', 'gm-throat', {
        field: throat,
        lo: [-0.48, -0.36, -0.28],
        hi: [0.26, 0.62, 0.38],
        grid: 0.044,
        most: 0.075,
        wears: C.flesh,
        tone: hide,
      });
      R.joint('head', 'throat', [-0.34, 0.48, 0.3]);
      flesh(R, 'head', 'gm-head', {
        field: head,
        lo: [-0.22, -0.34, -0.25],
        hi: [0.22, 0.32, 0.26],
        grid: 0.0265,
        most: 0.042,
        pos: [0, 0.11, 0],
        wears: C.bone,
        tone: (x, y, z, n, shut) =>
          lerp(
            hide(x, y, z, n, shut).map((v, i) => v * flush(FACE)(x, y, z)[i]),
            [0.35, 0.08, 0.08],
            0.75 * smooth(0.02, 0.004, Math.abs(y + 0.15)) * smooth(0.11, 0.08, Math.abs(x)) * smooth(0.06, 0.1, z),
          ),
      });
      for (const s of [-1, 1]) R.sph('head', 0.033, 9, 6, 'glow', { pos: [s * FACE.eye[0], 0.11 + FACE.eye[1], FACE.eye[2] - 0.004] });
      for (let i = 0; i < 6; i++)
        R.tube(
          'head',
          [
            [(i - 2.5) * 0.03, 0.0, 0.163 - 0.005 * (i - 2.5) ** 2],
            [(i - 2.5) * 0.031, -0.04, 0.188 - 0.005 * (i - 2.5) ** 2],
            [(i - 2.5) * 0.032, -0.08, 0.158 - 0.005 * (i - 2.5) ** 2],
          ],
          0.0085,
          4,
          C.iron,
        ); // sewn: the strings speak for her // prettier-ignore
      R.joint('hair', 'head', [-0.12, 0.12, -0.04]);
      flesh(R, 'head', 'gm-scalp', {
        field: (x, y, z) => egg(x, y, z, [0, 0.17, -0.045], [0.2, 0.2, 0.205]) - 0.007 * S(Math.atan2(x, z + 0.1) * 26 + y * 7),
        lo: [-0.23, -0.05, -0.28],
        hi: [0.23, 0.4, 0.19],
        grid: 0.038,
        most: 0.06,
        wears: C.leg,
        tone: varnish,
      });
      for (let i = 0; i < 11; i++) {
        const l = 0.75 + 0.5 * ((i * 5) % 7) * 0.14,
          a = -0.6 - i * 0.24;
        cloth(R, 'hair', 'gm-lock' + (i % 4), {
          ...blade({ len: l, w: 0.05, bend: 0.05, torn: 0.25, cup: 0.8, blunt: 0.35, seed: i % 4 }),
          pos: [0.09 + S(a) * 0.17, 0.12 - 0.01 * (i % 3), -0.02 + K(a) * 0.16],
          rot: [0.05, a, 0],
          wears: C.leg,
          tone: (u, v) => times([1.1, 1.05, 1.05], 0.6 + 0.5 * v),
        });
      }
      // her legs, a player's, wide apart, on hands that were feet
      for (const [n, s] of both('legA', 'legB')) {
        R.joint(n, 'mum', [s * 0.42, 0.04, 0.0]);
        R.joint(n + 'M', n, [0, -THIGH, 0]);
        flesh(R, n, 'gm-thigh', { field: thigh, lo: [-0.3, -THIGH - 0.2, -0.29], hi: [0.3, 0.33, 0.3], grid: 0.076, most: 0.105, wears: C.flesh, tone: hide });
        flesh(R, n + 'M', 'gm-shin', {
          field: shin,
          lo: [-0.17, -SHIN - 0.1, -0.23],
          hi: [0.17, 0.18, 0.18],
          grid: 0.062,
          most: 0.085,
          wears: C.flesh,
          tone: hide,
        });
        for (const y of [0.68, 0.76]) R.tor(n + 'M', 0.118, 0.026, 6, 16, C.bronze, { pos: [0, -SHIN * y, -0.015], rot: [PI / 2 + 0.1 * s, 0, 0] });
        R.joint(n + 'F', n + 'M', [0, -SHIN, 0]);
        flesh(R, n + 'F', 'gm-foot' + s, {
          field: paw({ s: 1.2, n: 4, spread: 0.24, long: 0.21, thumb: -s, claw: 0.9, arch: 0.8 }),
          lo: [-0.34, -0.07, -0.13],
          hi: [0.34, 0.26, 0.5],
          grid: 0.047,
          most: 0.055,
          pos: [0, -0.02, 0],
          wears: C.fleshDk,
          tone: hide,
        });
      }
      // her arms: the left hand on the neck, the right on the saw
      for (const [n, s] of both('armA', 'armB')) {
        R.joint(n, 'mum', [s * 0.68, 1.66, 0.04]);
        R.joint(n + 'M', n, [0, -1.06, 0]);
        flesh(R, n, 'gm-upper', { field: upper, lo: [-0.26, -1.2, -0.25], hi: [0.26, 0.25, 0.25], grid: 0.068, most: 0.095, wears: C.flesh, tone: hide });
        flesh(R, n + 'M', 'gm-fore', { field: fore, lo: [-0.17, -1.18, -0.18], hi: [0.17, 0.14, 0.15], grid: 0.05, most: 0.08, wears: C.flesh, tone: hide });
        for (const y of [-0.62, -0.7]) R.tor(n + 'M', 0.108, 0.024, 6, 16, C.bronze, { pos: [0, y, 0], rot: [PI / 2, 0.12 * s, 0] });
        if (s < 0)
          flesh(R, n + 'M', 'gm-hand', {
            field: stopping,
            lo: [-0.24, -1.64, -0.16],
            hi: [0.28, -0.95, 0.13],
            grid: 0.029,
            most: 0.048,
            wears: C.bone,
            tone: hide,
          });
      }
      R.joint('saw', 'armBM', [0, -1.18, 0.05]);
      flesh(R, 'saw', 'gm-fist', { field: fist, lo: [-0.17, -0.02, -0.15], hi: [0.17, 0.3, 0.13], grid: 0.033, most: 0.045, wears: C.bone, tone: hide });
      R.tube(
        'saw',
        soft(
          [
            [0.36, 0.13, 0],
            [0.1, 0.17, 0],
            [-0.7, 0.23, 0],
            [-1.5, 0.2, 0],
            [-1.8, 0.1, 0],
          ],
          N + 2,
        ),
        along([0.03, 0.036, 0.032, 0.03, 0.022], N + 2),
        7,
        C.bone,
      ); // the back of the bow // prettier-ignore
      const teeth = R.light ? 9 : 21,
        edge = Array.from({ length: teeth * 2 + 1 }, (_, i) => [0.28 - (i / (teeth * 2)) * 2.0, i % 2 ? -0.21 : -0.11]);
      R.prim('saw', board([[-1.72, 0.03], ...edge.reverse(), [0.28, 0.03]].reverse(), 0.018), C.iron); // the blade, filed by hand // prettier-ignore
      for (const [x, y] of [
        [0.3, 0.02],
        [-1.75, 0.0],
      ])
        R.lathe(
          'saw',
          [
            [0.02, -0.17],
            [0.045, -0.14],
            [0.035, -0.08],
            [0.045, 0.02],
            [0.035, 0.1],
            [0.05, 0.14],
            [0.03, 0.18],
            [0.004, 0.2],
          ].map(([u, v]) => ({ x: u, y: v })),
          9,
          C.bronze,
          { pos: [x, y, 0] },
        );
      // the brood, down her back
      for (const [i, [x, y, z, r]] of [
        [-0.42, 0.75, -0.72, 0.27],
        [0.44, 0.9, -0.7, 0.3],
        [0.3, 0.28, -0.68, 0.24],
        [-0.34, 1.3, -0.66, 0.22],
      ].entries()) {
        R.joint('sc' + i, 'mum', [x, y, z]);
        flesh(R, 'sc' + i, 'gm-sac' + i, {
          field: sac(r, i * 2.3),
          lo: [-r * 1.05, -r * 2.15, -r * 1.5],
          hi: [r * 1.05, r * 0.7, r * 0.85],
          grid: 0.046,
          most: 0.075,
          wears: i % 2 ? C.sac : C.sacDk,
          tone: (a, b, c, n, shut) => lerp([1.2, 1.1, 1.05], [0.4, 0.2, 0.25], 0.8 * smooth(0.1, 0.8, shut)),
        });
        R.sph('sc' + i, r * 0.17, 8, 6, 'glow', { pos: [r * 0.12, -r * 0.62, -r * 1.2], scale: [1, 1.2, 0.5] }); // it is awake
      }
      R.J.hornEchoes = [...R.echo(R.J.fA, 1, 0.3), ...R.echo(R.J.fB, 1, 0.3)];
    },
    (p, J, R) => {
      const t = p.t,
        w = p.walk,
        ph = p.phase,
        d = ease(clamp01(p.dead)),
        b = blowPhases(p),
        coil = b.coil,
        slam = b.slam * (1 - b.rec),
        play = (1 - b.w) * (1 - d),
        stroke = S(t * 1.5) * play,
        heave = Math.abs(S(ph)) * w;
      J.body.position.set(0.05 * S(ph) * w, 0.74 + 0.05 * heave + 0.05 * coil, 0.25 + 0.1 * slam - 0.08 * coil);
      J.body.rotation.set(-0.1 - 0.1 * coil + 0.16 * slam, 0.05 * S(ph) * w + 0.05 * stroke, -0.3 * (1 - d) + 0.06 * S(ph) * w + 0.015 * S(t * 0.9));
      J.neck.rotation.set(0, 0, 0);
      J.mum.rotation.set(0.05 + 0.025 * S(t * 1.1) - 0.06 * coil + 0.1 * slam, 0.05 * stroke, 0.03 * stroke);
      J.throat.rotation.set(0.04 * S(t * 0.8) - 0.12 * coil, 0, 0.05 * S(t * 0.7) + 0.05 * stroke);
      const L = p.awake ? Math.max(-0.6, Math.min(0.6, p.look ?? 0)) : 0;
      J.head.rotation.set(0.1 + 0.05 * S(t * 0.9) - 0.2 * coil, 0.18 + 0.5 * L, 0.34 + 0.08 * stroke); // her cheek to the wood, listening to it
      J.hair.rotation.set(0.1, 0, -0.3 + 0.05 * S(t * 1.2) - 0.08 * stroke);
      J.strings.rotation.z = 0.004 * S(t * 60) * play + 0.008 * S(t * 45) * coil;
      if (d === 0) {
        for (const [n, s, k] of /** @type {any[]} */ ([
          ['legA', -1, 0],
          ['legB', 1, PI],
        ])) {
          const lift = Math.max(0, K(ph + k)) * w;
          reachFor(J, n, { floor: true }, [s * 1.56, 0.08 + 0.22 * lift, 0.42 + 0.32 * S(ph + k) * w], { a: THIGH, b: SHIN, twist: s * 2.35 });
          hangTrue(J[n + 'F'], J.rig);
          J[n + 'F'].rotateY(s * 0.45);
        }
        reachFor(J, 'armA', J.body, [mix(-0.16, -0.5, slam), mix(2.5 + 0.22 * S(t * 0.75) * play + 0.2 * coil, 2.2, slam), 0.42], {
          a: 1.06,
          b: 1.2,
          twist: -1.0,
        });
        reachFor(
          J,
          'armB',
          J.body,
          [mix(mix(0.98 + 0.45 * stroke, 1.3, coil), 0.75, slam), mix(mix(1.18, 3.1, coil), 0.3, slam), mix(mix(0.62, 0.55, coil), 1.45, slam)],
          { a: 1.06, b: 1.18, twist: 1.0 },
        );
        hangTrue(J.saw, J.rig); // the blade stays level across the strings whatever the wrist does
        J.saw.rotateZ(-0.12 + 0.1 * S(t * 1.5 + 1) * play - 0.55 * coil + 0.1 * slam);
      } else {
        J.legA.rotation.set(-0.9 * d, 0, -0.9 * d);
        J.legB.rotation.set(-0.7 * d, 0, 0.8 * d);
        J.legAM.rotation.set(1.1 * d, 0, 0);
        J.legBM.rotation.set(1.3 * d, 0, 0);
        J.armA.rotation.set(-0.25 * d, 0, -1.7 * d);
        J.armB.rotation.set(-0.25 * d, 0, 1.5 * d);
        J.armAM.rotation.set(-0.15, 0, 0);
        J.armBM.rotation.set(-0.15, 0, 0);
        J.saw.rotation.set(0.6 * d, 0, 1.4 * d); // the saw lies where it fell, along her arm
      }
      const lit = d > 0.1 ? 0.001 : 0.6 + 0.25 * Math.abs(K(t * 1.5)) * play + 0.9 * (p.attack > 0 ? b.raise * (1 - b.rec) : 0);
      J.fA.scale.set(lit * 1.3, Math.min(1.1, 0.5 + lit * 0.5), 1);
      J.fB.scale.copy(J.fA.scale);
      for (let i = 0; i < 4; i++) J['sc' + i].rotation.set(0.05 * S(t * 1.1 + i), 0, 0.05 * S(t * 1.1 + i * 1.7) + 0.08 * S(ph + i) * w);
      R.ring(J.hornEchoes, d > 0 ? 0 : coil);
      J.rig.rotation.x = 1.35 * d; // the case goes down on its face, and she goes down with it
    },
    { sculpted: 'graftmother', maxLift: 5 },
  );
}
