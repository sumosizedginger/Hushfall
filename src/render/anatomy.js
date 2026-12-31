// WHAT MOST OF THEM HAVE (2026-12-31): a hand, a foot, a face, written once as distances (figurekit.js) and bent to each creature by numbers. Everything in metres; a hand hangs
// down -y from its wrist with the palm to +z, a foot stands under its ankle with the toes to +z, a face looks at +z.
import { ball, carve, egg, melt, rod, smooth } from './figurekit.js';

const S = Math.sin,
  K = Math.cos;

const fingers = ({ s = 1, curl = 0.35, spread = 0.12, n = 4, long = 1 } = {}) =>
  Array.from({ length: n }, (_, k) => {
    const q = k - (n - 1) / 2,
      l = 0.046 * long * (1 - 0.07 * q * q * (4 / n)),
      x = q * 0.0235 * (4 / n) ** 0.6,
      c1 = curl * 0.9,
      c2 = c1 + curl * 1.35,
      out = (a) => q * spread * a,
      A = [x, -0.088, 0.002],
      B = [x + out(l), A[1] - K(c1) * l, A[2] + S(c1) * l],
      D = [B[0] + out(l * 0.9), B[1] - K(c2) * l * 0.95, B[2] + S(c2) * l * 0.95];
    return [A, B, D].map((p) => p.map((v) => v * s));
  });
/** where the nails go: [[place, direction], ...] of the finger ends */
export const fingerTips = (o) =>
  fingers(o).map(([, B, D]) => {
    const d = D.map((v, i) => v - B[i]),
      l = Math.hypot(...d);
    return [D, d.map((v) => v / l)];
  });
/** `s` size (1 = a grown man's), `curl` 0 flat .. 1 a fist, `n` fingers, `long` how long they grew, `thumb` which side it is on (0 = none), `bony` 0..1 */
export function hand(o = {}) {
  const { s = 1, thumb = 1, bony = 0.4, fat = 1 } = o,
    F = fingers(o),
    r = s * fat * (o.n === 3 ? 1.25 : 1);
  return (x, y, z) => {
    let d = egg(x, y, z, [0, -0.045 * s, 0], [0.044 * s * fat, 0.056 * s, 0.02 * s * fat]);
    d = melt(d, rod(x, y, z, [0, 0.03 * s, 0], [0, -0.02 * s, 0], 0.024 * s * fat, 0.026 * s * fat), 0.022 * s);
    for (const [A, B, D] of F) {
      d = melt(d, rod(x, y, z, [A[0] * 0.5, -0.03 * s, -0.012 * s], [A[0], A[1], A[2] - 0.004 * s], 0.006 * r, 0.0115 * r), 0.012 * s); // its cord on the back of the hand
      d = melt(d, rod(x, y, z, A, B, 0.0122 * r, 0.0112 * r), 0.007 * s);
      d = melt(d, rod(x, y, z, B, D, 0.0112 * r, 0.0096 * r), 0.004 * s);
      if (bony) d = melt(d, ball(x, y, z, B, (0.0112 + 0.0025 * bony) * r), 0.005 * s); // the knuckle
    }
    if (thumb) {
      const t = Math.sign(thumb),
        a = [t * 0.034 * s, -0.026 * s, 0.006 * s],
        b = [t * 0.058 * s, -0.064 * s, 0.026 * s],
        c = [t * 0.05 * s, -0.098 * s, 0.044 * s];
      d = melt(d, rod(x, y, z, a, b, 0.017 * r, 0.0125 * r), 0.016 * s);
      d = melt(d, rod(x, y, z, b, c, 0.0125 * r, 0.0105 * r), 0.005 * s);
    }
    return d;
  };
}
/** a bare foot: ankle at the middle, the sole `0.07 s` under it, `0.2 s` of it in front */
export function foot({ s = 1, side = 1, toes = 4, fat = 1 } = {}) {
  return (x, y, z) => {
    let d = egg(x, y, z, [0, 0.0, -0.004 * s], [0.041 * s * fat, 0.055 * s, 0.046 * s]);
    d = melt(d, egg(x, y, z, [0, -0.04 * s, -0.038 * s], [0.036 * s * fat, 0.034 * s, 0.038 * s]), 0.03 * s); // the heel
    d = melt(d, rod(x, y, z, [0, -0.018 * s, 0.02 * s], [side * 0.004 * s, -0.048 * s, 0.12 * s], 0.036 * s * fat, 0.026 * s), 0.03 * s);
    d = melt(d, egg(x, y, z, [side * 0.004 * s, -0.052 * s, 0.115 * s], [0.052 * s * fat, 0.02 * s, 0.045 * s]), 0.026 * s);
    for (let k = 0; k < toes; k++) {
      const q = (k - (toes - 1) / 2) * 0.0245 * (4 / toes) * fat,
        big = side * q < 0 ? 1.18 : 0.96;
      d = melt(
        d,
        rod(x, y, z, [q * s, -0.05 * s, 0.14 * s], [q * 1.12 * s, -0.058 * s, (0.178 + 0.012 * big) * s], 0.0135 * big * s, 0.0115 * big * s),
        0.008 * s,
      );
    }
    return Math.max(d, -0.07 * s - y);
  };
}
/** a shoe or boot of leather with a sole, for the same ankle; `up` how high its shaft goes */
export function shoe({ s = 1, up = 0.1, toe = 1, wide = 1 } = {}) {
  return (x, y, z) => {
    let d = egg(x, y, z, [0, -0.012 * s, 0.0], [0.052 * s * wide, 0.06 * s, 0.062 * s]);
    d = melt(d, egg(x, y, z, [0, -0.028 * s, 0.12 * s], [0.056 * s * wide, 0.04 * s * toe, 0.082 * s]), 0.05 * s);
    d = melt(
      d,
      rod(x, y, z, [0, 0, -0.004 * s], [0, up * s, -0.004 * s], 0.05 * s * wide, 0.053 * s * wide) + 0.004 * s * S(y * 90) * smooth(0, 0.04 * s, y),
      0.03 * s,
    );
    const sole = Math.max(egg(x, y, z, [0, -0.05 * s, 0.07 * s], [0.064 * s * wide, 0.05 * s, 0.142 * s]), y + 0.048 * s, -0.07 * s - y);
    return Math.min(Math.max(d, -0.052 * s - y), sole);
  };
}
/**
 * a face on a skull, middle at the bridge of the nose's height minus nothing: 1 = 0.27 m from crown to chin. `brow` `cheek` `nose` how far they stand out (1 = as people have
 * them), `eye` the hole [x, y, r], `hollow` how far the cheeks fell in, `mouth` how far it hangs open, `ears`. Gives { field, eye: [x, y, z] of the ball }
 */
export function face({
  s = 1,
  brow = 1,
  cheek = 1,
  nose = 1,
  hollow = 1,
  mouth = 0.5,
  ears = 1,
  eye = [0.036, 0.008, 0.017],
  long = 1,
  wide = 1,
  jaw = true,
} = {}) {
  const [ex, ey, er] = eye;
  const field = (X, Y, Z) => {
    const [x, y, z] = [X / s, Y / s, Z / s],
      ax = Math.abs(x) / wide;
    let d = egg(ax, y, z, [0, 0.045, -0.016], [0.082, 0.095, 0.098]);
    d = melt(d, egg(ax, y, z, [0, -0.035 * long, 0.028], [0.06, 0.075 * long, 0.066]), 0.045);
    d = melt(d, rod(ax, y, z, [0.008, ey + 0.026, 0.083], [0.06, ey + 0.021, 0.056], 0.0125 * brow, 0.0115 * brow), 0.02);
    d = melt(d, rod(ax, y, z, [0.07, ey - 0.026, 0.02], [0.042, ey - 0.036, 0.068], 0.0135 * cheek, 0.0145 * cheek), 0.02);
    d = carve(d, egg(ax, y, z, [ex, ey, 0.098], [er * 1.25, er, 0.03]), 0.013); // the hollow of the eye
    if (nose) {
      d = melt(d, rod(x, y, z, [0, ey + 0.012, 0.084], [0, ey - 0.042, 0.088 + 0.021 * nose], 0.0085, 0.0125), 0.013);
      d = melt(d, ball(ax, y, z, [0.012, ey - 0.045, 0.096], 0.0085), 0.008);
    } else d = carve(d, egg(ax, y, z, [0.007, ey - 0.036, 0.1], [0.0055, 0.014, 0.02]), 0.005);
    if (hollow) d = carve(d, egg(ax, y, z, [0.061, -0.048 * long, 0.052], [0.021 * hollow, 0.032, 0.024]), 0.024);
    if (jaw) d = melt(d, egg(x, y, z, [0, -0.104 * long, 0.064], [0.024, 0.018, 0.018]), 0.016); // the chin
    const m = -0.066 * long;
    d = melt(d, rod(ax, y, z, [0, m + 0.013 + 0.012 * mouth, 0.09], [0.026, m + 0.008, 0.078], 0.0075, 0.005), 0.009); // lips
    if (jaw) d = melt(d, rod(ax, y, z, [0, m - 0.012 - 0.016 * mouth, 0.086], [0.024, m - 0.004, 0.077], 0.008, 0.005), 0.009);
    d = carve(d, egg(ax, y, z, [0, m, 0.092], [0.024, 0.004 + 0.018 * mouth, 0.034]), 0.005);
    if (ears) {
      d = melt(d, egg(ax, y, z, [0.083, ey - 0.012, -0.006], [0.009, 0.03, 0.018]), 0.009);
      d = carve(d, egg(ax, y, z, [0.093, ey - 0.01, 0.001], [0.007, 0.018, 0.009]), 0.005);
    }
    return d * s * Math.min(1, wide);
  };
  return {
    field,
    eye: [ex * wide * s, ey * s, (0.098 - er * 0.95) * s],
    r: er * s,
    mouth: [0, -0.066 * long * s, 0.075 * s],
    lo: [-0.11 * wide * s, -0.14 * long * s, -0.13 * s],
    hi: [0.11 * wide * s, 0.16 * s, 0.13 * s],
  };
}
/** the paint of such a face, in what the skin is multiplied by: dark round the eyes, red where it is thin, the hole of the mouth. `mid` = its `eye` and `mouth`, `r` = its `r` */
export const flush =
  ({ eye, mouth, r }, k = 1) =>
  (x, y, z) => {
    if (z < eye[2] * 0.6) return [1, 1, 1];
    const e = Math.hypot((Math.abs(x) - eye[0]) / (r * 2.1), (y - eye[1]) / (r * 1.8)),
      a = 0.8 * k * smooth(1.25, 0.6, e),
      b = 0.8 * smooth(1.1, 0.7, Math.hypot(x / (r * 1.7), (y - mouth[1]) / (r * 1.0)));
    return [1 - 0.35 * a - 0.62 * b, 1 - 0.55 * a - 0.9 * b, 1 - 0.45 * a - 0.85 * b];
  };
/** the two of a pair, the one on the left of the picture first: [[name, -1], [name, 1]] */
export const both = (a, b) =>
  /** @type {[string, number][]} */ ([
    [a, -1],
    [b, 1],
  ]);
/**
 * a feather, a leaf, a torn strip: hangs down -y from its root, faces +z, for `cloth`. `w` its half width, `bend` how far its end swings to +z, `torn` how ragged, `cup`
 * how hollow, `blunt` 0 a point .. 1 a square end
 */
export const blade = ({ len, w, bend = 0, torn = 0.12, cup = 0.15, blunt = 0.25, seed = 0 }) => ({
  at: (u, v) => {
    const d = 1 - v,
      q = (u - 0.5) * 2,
      k = Math.min(1, d * 7 + 0.25) * (blunt + (1 - blunt) * Math.sqrt(Math.max(0, 1 - d * d)));
    return [
      q * w * k * (1 + torn * S(d * 23 + seed * 3 + q)),
      -d * len * (1 - torn * 0.5 * Math.abs(S(u * 11 + seed)) * d),
      bend * d * d + cup * w * q * q * k,
    ];
  },
  nu: 4,
  nv: 7,
  thick: 0.007,
});
/** a bent line through `pts` with `n` pieces, soft at the corners, for R.tube: a vessel, a nerve, a rope that hangs. Take the radii the same way: `along(r, n)` */
export const soft = (pts, m = 8) => {
  const n = Math.max(2, m);
  const at = (i, k) => pts[Math.max(0, Math.min(pts.length - 1, i))][k];
  return Array.from({ length: n + 1 }, (_, j) => {
    const t = (j / n) * (pts.length - 1),
      i = Math.min(pts.length - 2, Math.floor(t)),
      f = t - i;
    return pts[0].map((_v, k) => {
      const [a, b, c, d] = [at(i - 1, k), at(i, k), at(i + 1, k), at(i + 2, k)];
      return 0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3);
    });
  });
};
export const along = (r, n = 8) =>
  soft(
    r.map((v) => [v]),
    n,
  ).map(([v]) => Math.max(0.002, v));

// ---------------------------------------------------------------------------------------------------------------------------------- what they stand on
/** a drum of stone that has been knocked about: `r` wide, `h` high, two steps, chips out of its edges */
export const plinth = (r, h, seed = 1) => {
  const chips = Array.from({ length: 9 }, (_, i) => {
    const a = i * 0.698 + S(seed * 3.1 + i * 7.7) * 0.4;
    return [S(a) * r * 1.09, h * (0.75 + 0.35 * S(i * 5.3 + seed)), K(a) * r * 1.09, r * (0.11 + 0.07 * S(i * 3.7 + seed * 2))];
  });
  return (x, y, z) => {
    const q = Math.hypot(x, z),
      a = Math.atan2(x, z),
      w = 0.012 * S(a * 9 + seed) + 0.01 * S(a * 17 + y * 21);
    let d = Math.max(q - r * 1.08 - w, y - h * 0.5, -y);
    d = Math.min(d, Math.max(q - r * 0.94 - w, y - h + 0.012 * S(x * 13 + seed) * S(z * 11), -y));
    for (const [cx, cy, cz, cr] of chips) d = carve(d, ball(x, y, z, [cx, cy, cz], cr), 0.02);
    const crack = Math.abs(a - 0.9 - 0.25 * S(q * 9)) * q;
    return d + 0.03 * smooth(0.022, 0.0, crack) * smooth(r * 0.15, r * 0.4, q);
  };
};

/**
 * a great hand planted on the floor, its fingers forward (+z), the wrist at the middle: `s` its size, `n` fingers, `spread` between two of them, `long` the longest,
 * `thumb` which side (0: none), `claw` how sharp it ends, `arch` how high the knuckles stand
 */
export const paw = ({ s = 1, n = 4, spread = 0.36, long = 0.32, thumb = 1, claw = 1, arch = 1, fat = 1 } = {}) => {
  const way = (a, r, y) => [S(a) * r, y, K(a) * r + 0.02],
    list = Array.from({ length: n }, (_, i) => [(i - (n - 1) / 2) * spread, long * (1 - 0.13 * Math.abs(i - (n - 1) / 2 + 0.3 * thumb)), 1]);
  if (thumb) list.push([thumb * 1.25, long * 0.62, 1.12]);
  return (X, Y, Z) => {
    const [x, y, z] = [X / s, Y / s, Z / s];
    let d = rod(x, y, z, [0, 0.13, -0.03], [0, 0.03, 0.03], 0.058, 0.062);
    d = melt(d, egg(x, y, z, [0, 0.02, 0.085], [0.105, 0.045, 0.1]), 0.035);
    for (const [a, l, f] of list) {
      const q = 0.15,
        up = 0.085 * arch,
        w = f * fat;
      d = melt(d, rod(x, y, z, way(a, 0.05, 0.035), way(a, q, 0.05 * arch), 0.034 * w, 0.037 * w), 0.02);
      d = melt(d, ball(x, y, z, way(a, q, 0.055 * arch), 0.041 * w), 0.01);
      d = melt(d, rod(x, y, z, way(a, q, 0.052 * arch), way(a, q + l * 0.48, up), 0.032 * w, 0.028 * w), 0.01);
      d = melt(d, ball(x, y, z, way(a, q + l * 0.48, up), 0.0335 * w), 0.008);
      d = melt(d, rod(x, y, z, way(a, q + l * 0.48, up), way(a, q + l, -0.02), 0.0275 * w, (0.02 - 0.012 * claw) * w), 0.008);
    }
    return Math.max(d * s, -Y - 0.045 * s);
  };
};
