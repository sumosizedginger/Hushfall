// THE WEEPING MOTHER, SCULPTED (2026-12-31; the design is of 2026-12-23 and did not change): a woman over three metres tall under a veil that others carry.
/**
 * Seven small ones hold up the hem of her veil and walk her about. Her face looks out of a parting high up in it and it does not stop crying. She
 * weeps to call more of them; and when she lifts her arms, the floor in front of her is where nobody should be. Dead, nobody holds the veil any more.
 */
import * as THREE from 'three';
import { makeCreature, blowPhases, ease, clamp01 } from './choir_kit.js';
import { cellsOf } from './choir_cells.js';
import { reachFor } from './grasp.js';
import { ball, carve, egg, melt, rod, smooth } from './figurekit.js';
import { cloth, flesh, lerp, times } from './flesh.js';
import { both, face, fingerTips, flush, hand } from './anatomy.js';

const S = Math.sin,
  K = Math.cos,
  PI = Math.PI,
  C = cellsOf('weeping'),
  N = 7,
  HAND = 1.36, // where the small hands hold the hem
  RIM = 1.5,
  mix = (a, b, k) => a + (b - a) * k;

// ------------------------------------------------------------------------------------------------------------------------------------- the veil
const PR = [
  [0.02, 3.3],
  [0.12, 3.29],
  [0.19, 3.22],
  [0.27, 3.06],
  [0.32, 2.8],
  [0.38, 2.5],
  [0.45, 2.24],
  [0.55, 2.02],
  [0.7, 1.8],
  [0.9, 1.63],
  [1.15, 1.5],
  [RIM, HAND],
  [RIM + 0.05, HAND - 0.13],
];
const along = (k) => {
  const t = clamp01(k) * (PR.length - 1),
    i = Math.min(PR.length - 2, Math.floor(t));
  return [mix(PR[i][0], PR[i + 1][0], t - i), mix(PR[i][1], PR[i + 1][1], t - i)];
};
/** its hem is up where a hand holds it and hangs in a swag between two hands; from each hand the folds run up like the ribs of a tent */
const veil = (u, v) => {
  const a = u * PI * 2 + PI / N,
    k = 1 - v ** 2.7,
    [r0, y0] = along(k),
    swag = 0.5 - 0.5 * K(u * N * PI * 2),
    out = clamp01((k - 0.45) / 0.55),
    pull = Math.exp(-((Math.min((u * N) % 1, 1 - ((u * N) % 1)) * 7) ** 2)),
    fold = 1 + 0.05 * S(a * 14 + 1.5 * S(k * 6)) * k * (1 - 0.8 * out) + 0.02 * S(a * 28) * out,
    part = smooth(0.42, 0.2, Math.abs(Math.atan2(S(a), K(a)))) * smooth(0.03, 0.1, k) * smooth(0.36, 0.26, k); // drawn back from the face
  let r = r0 * fold * (1 - 0.13 * swag * out) + 0.035 * pull * out * (1 - out);
  r *= 1 - 0.34 * part;
  const y = y0 - 0.4 * swag * out * out + 0.05 * pull * out - 0.05 * Math.abs(S(a * 19)) * smooth(0.93, 1, k);
  return [S(a) * r, y, K(a) * r * (1 - 0.06 * (1 - out))];
};
const lit = (u, v, inside) => {
  const a = u * PI * 2 + PI / N,
    k = 1 - v ** 2.7;
  if (inside) return [1.5, 0.9, 1.0];
  const w = 0.5 + 0.5 * S(a * 14 + 1.5 * S(k * 6));
  return lerp(times(lerp([1.45, 1.4, 1.35], [0.95, 0.92, 0.98], smooth(0.1, 0.8, k)), 0.55 + 0.6 * w), [0.72, 0.6, 0.62], 0.7 * smooth(0.9, 1, k));
};

// --------------------------------------------------------------------------------------------------------------------------------- the children
const FACE_K = face({ s: 0.8, brow: 0.5, nose: 0.6, cheek: 0.8, hollow: 0.9, mouth: 0.15, ears: 0.9, eye: [0.036, -0.002, 0.021], long: 0.9 });
const kidHead = (x, y, z) => {
  let d = FACE_K.field(x, y, z);
  return melt(d, rod(x, y, z, [0, -0.07, -0.02], [0, -0.17, -0.025], 0.036, 0.042), 0.03);
};
const kidCap = (x, y, z) => {
  let d = egg(x, y, z, [0, 0.036, -0.014], [0.079, 0.088, 0.09]) + 0.003 * S(x * 140 + 3 * S(z * 30));
  d = Math.max(d, 0.01 - egg(x, y, z, [0, -0.022, 0.055], [0.066, 0.092, 0.075]));
  return Math.max(d, -0.05 + 0.35 * z - y);
};
/** a nightshirt, too big */
const shirt = (H) => ({
  at: (u, v) => {
    const a = u * PI * 2,
      d = 1 - v,
      r = 0.052 + 0.075 * Math.sqrt(Math.min(1, d * 3)) + 0.075 * d + 0.013 * S(a * 6 + H * 9) * d;
    return [S(a) * r, H - 0.24 - (H - 0.38) * d + 0.022 * S(a * 9) * d ** 4, K(a) * r * 0.86];
  },
  round: true,
  nu: 16,
  nv: 5,
  thick: 0.011,
});
const FOOTIE = (x, y, z) => {
  let d = rod(x, y, z, [0, 0.02, 0], [0, 0.2, 0], 0.024, 0.028);
  d = melt(d, rod(x, y, z, [0, 0.024, -0.012], [0, 0.017, 0.07], 0.026, 0.021), 0.02);
  return Math.max(d, -y);
};
const reachUp = (x, y, z) => {
  // one arm: from a shoulder straight up to the hem, the elbow a little out
  let d = rod(x, y, z, [0, 0, 0], [0.05, 0.25, 0.1], 0.029, 0.024);
  d = melt(d, rod(x, y, z, [0.05, 0.25, 0.1], [0.0, 0.5, 0.265], 0.025, 0.018), 0.012);
  d = melt(d, egg(x, y, z, [0.0, 0.525, 0.283], [0.034, 0.026, 0.026]), 0.016);
  for (const q of [-1, 0, 1]) d = melt(d, rod(x, y, z, [q * 0.017, 0.54, 0.288], [q * 0.019, 0.545, 0.325], 0.0105, 0.009), 0.006);
  return d;
};

// ----------------------------------------------------------------------------------------------------------------------------------- the mother
const FACE = face({ s: 1.42, brow: 0.7, nose: 1.15, cheek: 1.3, hollow: 1.7, mouth: 0.45, ears: 0, long: 1.24, wide: 0.92, eye: [0.036, 0.008, 0.021] });
const mater = (x, y, z) => {
  let d = FACE.field(x, y, z);
  for (const s of [-1, 1]) {
    d = melt(d, rod(x, y, z, [s * 0.016, 0.082, 0.123], [s * 0.078, 0.05, 0.088], 0.011, 0.008), 0.012); // brows drawn up in the middle, where grief puts them
    d = carve(d, rod(x, y, z, [s * 0.05, -0.02, 0.128], [s * 0.056, -0.125, 0.105], 0.009, 0.006), 0.009); // the tears have worn their own way
  }
  return d;
};
/** hair: wet, long, in ropes */
const hair = (x, y, z) => {
  const ax = Math.abs(x);
  let d = egg(x, y, z, [0, 0.07, -0.03], [0.142, 0.165, 0.16]);
  d = melt(d, rod(ax, y, z, [0.1, 0.12, 0.05], [0.15, -0.12, 0.05], 0.05, 0.046), 0.03);
  d = melt(d, rod(ax, y, z, [0.15, -0.12, 0.05], [0.135, -0.45, 0.09], 0.046, 0.026), 0.03);
  d = melt(d, rod(ax, y, z, [0.12, 0.05, -0.03], [0.18, -0.38, 0.02], 0.055, 0.026), 0.03);
  d += 0.008 * S(Math.atan2(x, z) * 17 + 2.5 * S(y * 9)) + 0.02 * smooth(0.014, 0, ax) * smooth(0.1, 0.16, y);
  return Math.max(d, 0.02 - egg(x, y, z, [0, -0.07, 0.11], [0.098, 0.2, 0.13])); // from which the face looks out
};
const neck = (x, y, z) => {
  const ax = Math.abs(x);
  let d = rod(x, y, z, [0, -0.18, -0.02], [0, 0.36, 0.09], 0.085, 0.058);
  d = melt(d, rod(ax, y, z, [0.03, -0.1, 0.07], [0.055, 0.3, 0.09], 0.016, 0.014), 0.018);
  d = melt(d, rod(ax, y, z, [0.03, -0.05, 0.07], [0.27, 0.0, 0.1], 0.042, 0.052), 0.05); // collar bones, like a yoke
  return melt(d, egg(x, y, z, [0, -0.2, 0], [0.25, 0.2, 0.17]), 0.08);
};
const upper = (x, y, z) => rod(x, y, z, [0, 0.02, 0], [0, -0.78, 0], 0.08, 0.05) + 0.009 * S(y * 26 + 2 * S(x * 21 + z * 12));
const fore = (x, y, z) => {
  let d = rod(x, y, z, [0, 0.01, 0], [0, -0.79, 0], 0.042, 0.028);
  d = melt(d, egg(x, y, z, [0, -0.17, 0], [0.054, 0.17, 0.05]), 0.035);
  d = melt(d, ball(x, y, z, [0, 0.005, -0.02], 0.05), 0.02);
  d = melt(d, rod(x, y, z, [0.024, -0.2, 0.03], [0.008, -0.78, 0.018], 0.01, 0.009), 0.018);
  return melt(d, rod(x, y, z, [-0.024, -0.24, 0.026], [-0.01, -0.78, 0.018], 0.009, 0.008), 0.018);
};
const PAW = { s: 1.5, curl: 0.3, bony: 0.9, fat: 1.02, spread: 0.1, long: 1.6 };
const pale = (x, y, z, n, shut) => lerp([1.14, 1.12, 1.1], [0.62, 0.48, 0.62], 0.85 * smooth(0.15, 0.85, shut));

export function weeping(tex) {
  return makeCreature(
    tex,
    (R) => {
      R.joint('body', null, [0, 0, 0]);
      R.joint('veil', 'body', [0, 0, 0]);
      cloth(R, 'veil', 'weep-veil', { at: veil, round: true, nu: R.light ? 80 : 63, nv: 15, thick: 0.03, wears: C.robe, tone: lit });
      for (let i = 0; i < N; i++) {
        // the tears sewn along the hem: a drop of bronze hangs in each swag, on a thread
        const a = (i / N) * PI * 2 + (2 * PI) / N,
          at = [S(a) * RIM * 0.9, HAND - 0.5, K(a) * RIM * 0.9];
        R.lathe(
          'veil',
          [
            [0.002, -0.23],
            [0.036, -0.195],
            [0.047, -0.16],
            [0.036, -0.11],
            [0.012, -0.04],
            [0.006, 0.02],
          ].map(([r, y]) => new THREE.Vector2(r, y)),
          8,
          C.bronze,
          { pos: at },
        );
        for (const q of [-1, 1]) R.sph('veil', 0.026, 6, 5, C.bronze, { pos: [S(a + q * 0.16) * RIM * 0.92, HAND - 0.47, K(a + q * 0.16) * RIM * 0.92] });
      }
      // a crown of long pins holds it to her hair
      for (let i = 0; i < 7; i++) {
        const a = (i - 3) * 0.4,
          e = new THREE.Euler(-0.35, 0, -a * 0.8);
        R.cyl('veil', 0.007, 0.011, 0.36, 5, C.bronze, { pos: [S(a) * 0.21, 3.01 + 0.09 * K(a), -0.06 - 0.04 * Math.abs(i - 3)], rot: [e.x, e.y, e.z] });
        const tip = new THREE.Vector3(0, 0.19, 0).applyEuler(e);
        R.sph('veil', 0.024, 7, 5, i % 2 ? C.bone : C.bronze, {
          pos: [S(a) * 0.21 + tip.x, 3.01 + 0.09 * K(a) + tip.y, -0.06 - 0.04 * Math.abs(i - 3) + tip.z],
        });
      }
      // her body in the dark, a stair of old skirts
      R.joint('skirt', 'body', [0, 0, 0]);
      for (const [q, y0, y1, r0, r1] of [
        [0, 2.2, 1.2, 0.2, 0.36],
        [1, 1.35, 0.55, 0.28, 0.45],
        [2, 0.7, 0.0, 0.36, 0.56],
      ])
        // prettier-ignore
        cloth(R, 'skirt', 'weep-skirt' + q, {
          at: (u, v) => {
            const a = u * PI * 2,
              d = 1 - v,
              r = mix(r0, r1, d) + 0.022 * S(a * 6 + q * 2) * d;
            return [S(a) * r, mix(y0, y1, d) + 0.05 * Math.abs(S(a * 11 + q)) * d ** 3, K(a) * r * 0.9];
          },
          round: true,
          nu: 18,
          nv: 2,
          thick: 0.014,
          wears: C.robeDk,
          tone: (u, v) => times([1.25, 1.1, 1.2], 0.5 + 0.5 * v),
        });
      // THE CHILDREN
      for (let i = 0; i < N; i++) {
        const a = (i / N) * PI * 2 + PI / N,
          m = (i * 3) % 4,
          tall = 0.92 + 0.06 * m,
          k = 'kid' + i;
        R.joint(k, 'body', [S(a) * 1.16, 0, K(a) * 1.16], [0, a, 0]);
        cloth(R, k, 'weep-shirt' + m, {
          ...shirt(tall),
          wears: i % 2 ? C.sac : C.sacDk,
          tone: (u, v) => times(i % 2 ? [1.0, 0.98, 0.95] : [1.5, 1.4, 1.35], 0.6 + 0.35 * v + 0.12 * S(u * PI * 12 + tall * 9)),
        });
        for (const s of [-1, 1])
          flesh(R, k, 'weep-foot', {
            field: FOOTIE,
            lo: [-0.05, -0.01, -0.06],
            hi: [0.05, 0.24, 0.12],
            grid: 0.033,
            most: 0.045,
            pos: [s * 0.06, 0, 0.0],
            rot: [0, s * 0.15, 0],
            wears: C.skin,
            tone: () => [0.85, 0.75, 0.72],
          });
        flesh(R, k, 'weep-kid', {
          field: kidHead,
          lo: [-0.1, -0.22, -0.11],
          hi: [0.1, 0.14, 0.11],
          grid: 0.026,
          most: 0.042,
          pos: [0, tall - 0.12, 0.02],
          rot: [-0.12, 0, 0.1 * S(i * 2.3)],
          wears: C.skin,
          tone: (x, y, z, n, shut) => pale(x, y, z, n, shut).map((v, j) => v * flush(FACE_K)(x, y, z)[j]),
        });
        if (i % 3 !== 1)
          flesh(R, k, 'weep-cap', {
            field: kidCap,
            lo: [-0.1, -0.09, -0.12],
            hi: [0.1, 0.14, 0.1],
            grid: 0.032,
            most: 0.045,
            pos: [0, tall - 0.12, 0.02],
            rot: [-0.12, 0, 0.1 * S(i * 2.3)],
            wears: C.sacDk,
            tone: () => times([1, 0.9, 0.8], 0.6 + 0.35 * (i % 2)),
          });
        for (const s of [-1, 1]) {
          R.sph(k, 0.017, 6, 4, 'glow', { pos: [s * 0.029, tall - 0.118, 0.09] });
          // the arms go straight up, and the fingers close over the hem
          const [m1] = flesh(R, k, 'weep-reach', {
            field: reachUp,
            lo: [-0.06, -0.05, -0.05],
            hi: [0.1, 0.58, 0.35],
            grid: 0.027,
            most: 0.042,
            pos: [s * 0.1, tall - 0.3, 0],
            wears: C.skin,
            tone: pale,
          });
          m1.scale.set(s < 0 ? -1 : 1, (HAND - tall + 0.3) / 0.52, 1);
        }
      }
      // THE MOTHER: the face through a parting in the veil, and two arms that come out of it
      R.joint('torso', 'body', [0, 2.35, 0.1]);
      flesh(R, 'torso', 'weep-neck', {
        field: neck,
        lo: [-0.36, -0.44, -0.2],
        hi: [0.36, 0.46, 0.2],
        grid: 0.065,
        most: 0.075,
        wears: (x, y) => (y < -0.1 ? C.robeDk : C.skin),
        tone: (x, y, z, n, shut) => (y < -0.1 ? [1.2, 1.1, 1.2] : pale(x, y, z, n, shut)),
      });
      R.joint('head', 'torso', [0, 0.36, 0.16]);
      flesh(R, 'head', 'weep-face', {
        field: mater,
        lo: FACE.lo,
        hi: FACE.hi,
        grid: 0.026,
        most: 0.04,
        pos: [0, 0.16, 0],
        wears: C.skin,
        tone: (x, y, z, n, shut) => pale(x, y, z, n, shut).map((v, i) => v * flush(FACE, 1.2)(x, y, z)[i]),
      });
      // hair, parted in the middle, that comes down on both sides of it
      flesh(R, 'head', 'weep-hair', {
        field: hair,
        lo: [-0.24, -0.52, -0.2],
        hi: [0.24, 0.24, 0.19],
        grid: 0.043,
        most: 0.06,
        pos: [0, 0.16, 0],
        wears: C.iron,
        tone: (x, y, z) => times([0.8, 0.72, 0.82], 0.75 + 0.35 * S(x * 120 + 4 * S(y * 9)) * smooth(-0.6, 0.1, y)),
      });
      for (const s of [-1, 1]) {
        R.sph('head', 0.028, 9, 7, 'glow', { pos: [s * FACE.eye[0], 0.16 + FACE.eye[1], FACE.eye[2] + 0.004] });
        R.prim('head', new THREE.CylinderGeometry(0.0085, 0.0165, 0.4, 7).translate(0, -0.2, 0), 'glow', {
          pos: [s * 0.05, 0.155, 0.137],
          rot: [-0.09, 0, s * 0.03],
          name: s < 0 ? 'tearL' : 'tearR',
        });
      }
      for (const [n, s] of both('armA', 'armB')) {
        R.joint(n, 'torso', [s * 0.26, 0.02, 0.12]);
        R.joint(n + 'M', n, [0, -0.78, 0]);
        flesh(R, n, 'weep-upper', {
          field: upper,
          lo: [-0.12, -0.88, -0.12],
          hi: [0.12, 0.14, 0.12],
          grid: 0.07,
          most: 0.075,
          wears: C.robeDk,
          tone: () => [1.35, 1.2, 1.3],
        });
        cloth(R, n, 'weep-sleeve', {
          at: (u, v) => {
            const a = u * PI * 2,
              d = 1 - v,
              r = 0.066 + 0.1 * d + 0.017 * S(a * 6) * d;
            return [S(a) * r, -0.45 - 0.36 * d - 0.3 * d * d * smooth(0.6, -1, K(a)) - 0.03 * Math.abs(S(a * 8)) * d, K(a) * r];
          },
          round: true,
          nu: 16,
          nv: 3,
          thick: 0.014,
          wears: C.robe,
          tone: (u, v, inside) => (inside ? [1.4, 0.9, 1] : times([1.15, 1.1, 1.15], 0.6 + 0.45 * v)),
        });
        flesh(R, n + 'M', 'weep-fore', { field: fore, lo: [-0.09, -0.86, -0.09], hi: [0.09, 0.09, 0.09], grid: 0.038, most: 0.06, wears: C.skin, tone: pale });
        const o = { ...PAW, thumb: -s };
        flesh(R, n + 'M', 'weep-hand' + s, {
          field: hand(o),
          lo: [-0.16, -0.54, -0.08],
          hi: [0.16, 0.08, 0.3],
          grid: 0.0245,
          most: 0.046,
          pos: [0, -0.8, 0],
          wears: C.skin,
          tone: pale,
        });
        for (const [[x, y, z], [, dy, dz]] of fingerTips(o))
          R.cone(n + 'M', 0.0125, 0.13, 4, C.bone, { pos: [x, y - 0.8 + dy * 0.055, z + dz * 0.055], rot: [Math.atan2(dz, dy), 0, 0] });
      }
      R.J.hemGlow = R.prim('body', new THREE.CylinderGeometry(0.72, 0.72, 0.02, 14), 'glow', { pos: [0, 0.03, 0] }); // the dark under the veil, when it lights
      R.J.echoFace = R.echo(R.J.tearL, 1, 0.5).concat(R.echo(R.J.tearR, 1, 0.5));
    },
    (p, J, R) => {
      const t = p.t,
        w = p.walk,
        ph = p.phase,
        d = ease(clamp01(p.dead)),
        sw = p.swell ?? 0,
        we = p.weep ?? 0,
        b = blowPhases(p),
        coil = b.coil,
        slam = b.slam * (1 - b.rec),
        up = 0.12 * ease(clamp01(sw * 1.6));
      // the children carry her: each at its own step, and the veil rides on what they do
      for (let i = 0; i < N; i++) {
        const q = S(ph * 1.6 + i * 2.4);
        J['kid' + i].scale.y = 1 - 0.8 * d; // they let go, and the veil comes down over them
        J['kid' + i].position.y = up + 0.035 * Math.max(0, q) * w;
        J['kid' + i].rotation.x = (0.05 * S(t * 1.3 + i * 1.9) + 0.08 * q * w) * (1 - d);
        J['kid' + i].rotation.z = 0.04 * S(t * 1.1 + i);
      }
      J.veil.position.y = up + 0.012 * S(t * 1.2) + 0.02 * Math.abs(S(ph)) * w;
      J.veil.rotation.set(0.05 * slam - 0.04 * coil, 0, 0.02 * S(t * 0.8) + 0.02 * S(ph) * w);
      J.veil.scale.set(1 + 0.1 * d, 1 - 0.72 * d, 1 + 0.1 * d); // dead: nobody holds it any more, and it settles over all of them
      J.skirt.scale.y = 1 - 0.85 * d;
      J.torso.position.set(0, 2.35 - 1.85 * d, 0.1 + 0.12 * slam + 0.5 * d);
      J.torso.rotation.set(0.16 + 0.02 * S(t * 1.2) - 0.16 * coil + 0.42 * slam - 0.12 * we + 1.0 * d, 0, 0.03 * S(t * 0.6));
      J.head.rotation.set(0.24 + 0.04 * S(t * 0.8) - 0.6 * we - 0.2 * coil, 0.2 * S(t * 0.45), 0.14 * S(t * 0.5) + 0.12);
      // the hands: laid along the veil before her, one over the other; opened for the weeping; over her head for the blow
      const rest = (s) => [s * -0.05, 1.8 + 0.03 * S(t * 1.2 + s), 0.92],
        at = (s) => {
          let v = rest(s);
          const to = (q, k) => (v = v.map((x, i) => mix(x, q[i], k)));
          to([s * 0.95, 1.95, 0.85], Math.max(we, 0.7 * ease(clamp01(sw))));
          to([s * 0.5, 3.35, 0.45], coil);
          to([s * 0.34, 0.75, 1.55], slam);
          return v;
        };
      const out = mix(0.15, 0.9, Math.max(coil, slam, we, ease(clamp01(sw)))); // at rest the elbows stay under the veil
      if (d === 0) {
        reachFor(J, 'armA', J.body, at(-1), { a: 0.78, b: 0.95, twist: out });
        reachFor(J, 'armB', J.body, at(1), { a: 0.78, b: 0.95, twist: -out });
      } else {
        J.armA.rotation.set(mix(J.armA.rotation.x, -2.6, d), 0, -0.5 * d);
        J.armB.rotation.set(mix(J.armB.rotation.x, -2.75, d), 0, 0.7 * d);
        J.armAM.rotation.x = J.armBM.rotation.x = -0.25;
      }
      const run = d > 0.2 ? 0.01 : 1;
      J.tearL.scale.set(1 + 0.8 * we, (0.75 + 0.25 * S(t * 2.3) + 1.1 * we) * run, 1);
      J.tearR.scale.set(1 + 0.8 * we, (0.75 + 0.25 * S(t * 2.3 + 1.7) + 1.1 * we) * run, 1);
      J.hemGlow.scale.setScalar(d > 0 ? 0.001 : Math.max(0.001, ease(clamp01(sw)) * (0.9 + 0.1 * S(t * 22))));
      R.ring(J.echoFace, d > 0 ? 0 : we);
    },
    { sculpted: 'weeping', maxLift: 5 },
  );
}
