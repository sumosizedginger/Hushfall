// THE SEXTON, SCULPTED (2026-12-30; the design is of 2026-12-23 and did not change): the gravedigger. He carries the next grave with him: bowed under a coffin slung slantwise
// across his back, a spade for a walking stick, a censer in the other hand. When he raises the dead the doors behind him fly open: he is suddenly twice as wide, there is light
// in the box, and somebody in it is reaching out. Kill him first: he looks like the reason. He was a priest; he still wears the stole, and he hasn't washed since.
import * as THREE from 'three';
import { makeCreature, humanoidPose, ease, clamp01 } from './choir_kit.js';
import { cellsOf } from './choir_cells.js';
import { ball, carve, egg, melt, rod, smooth } from './figurekit.js';
import { cloth, flesh, lerp, times, worn } from './flesh.js';

const S = Math.sin,
  K = Math.cos,
  PI = Math.PI,
  C = cellsOf('sexton');
const CLAY = [0.62, 0.42, 0.26],
  fold = (x, y, z, k = 1) => (S(y * 34 * k + x * 19 + S(z * 21) * 1.6) * 0.5 + S(y * 17 * k - z * 26 + 1.3) * 0.5) * 0.007,
  dirt = (x, y, z) => 0.86 + 0.28 * (0.5 + 0.5 * S(x * 23 + S(y * 17) * 2 + z * 29));

// ------------------------------------------------------------------------------------------------------------------------------------------- legs
const thigh = (x, y, z) => rod(x, y, z, [0, 0.02, 0], [0, -0.4, 0.004], 0.086, 0.07) + fold(x, y, z);
const shin = (x, y, z) => {
  const d = rod(x, y, z, [0, 0.0, 0.002], [0, -0.29, 0], 0.078, 0.056) + 0.006 * smooth(-0.16, -0.27, y) * S(y * 105 + z * 14);
  return melt(d, rod(x, y, z, [0, -0.1, 0], [0, -0.16, 0], 0.082, 0.08), 0.012); // bound with rags under the knee
};
/** a clog with a digger's iron under it, and half the churchyard */
const foot = (x, y, z) => {
  let d = egg(x, y, z, [0, 0.01, -0.01], [0.062, 0.065, 0.07]);
  d = melt(d, egg(x, y, z, [0, -0.012, 0.07], [0.068, 0.054, 0.125]), 0.04);
  d = melt(d, egg(x, y, z, [0, 0.0, 0.17], [0.052, 0.04, 0.055]), 0.03);
  const clod = egg(x, y, z, [0.012, -0.046, 0.05], [0.088, 0.03, 0.165]) + 0.01 * S(x * 70 + z * 41) * S(z * 63);
  return Math.max(melt(d, clod, 0.02), -0.062 - y);
};

// ------------------------------------------------------------------------------------------------------------------------------------------- the surplice
/** how far the cloth stands from the middle of him, at the height y over his hips (the upper half hangs on the spine, the lower on the hips) */
const bodice = (a, y) =>
  0.105 +
  0.125 * smooth(0.75, 0.56, y) -
  0.045 * smooth(0.42, 0.1, y) +
  0.012 * S(a * 7 + S(y * 9)) * smooth(0.66, 0.3, y) +
  0.004 * S(y * 60 + a * 2) * smooth(0.25, 0.05, y);
const upper = (u, v) => {
  const a = u * PI * 2,
    y = -0.06 + v * 0.82,
    r = bodice(a, y);
  return [S(a) * r, y, K(a) * r * 0.84];
};
const skirt = (u, v) => {
  const a = u * PI * 2,
    tear = 0.05 * S(a * 5.0 + 1) + 0.05 * S(a * 11 + 2) + 0.03 * S(a * 23),
    y0 = -0.36 + tear * 0.9,
    y = y0 + v * (0.29 - y0),
    low = smooth(0.1, -0.34, y),
    side = Math.abs(S(a)),
    r = 0.165 + 0.045 * side * smooth(0.2, 0.0, y) + 0.05 * low + (0.006 + 0.03 * low) * S(a * 8 + 0.8 * S(y * 9));
  return [S(a) * r, y, K(a) * r * 0.92];
};
/** a digger's short cape over it, black once */
const cape = (u, v) => {
  const a = u * PI * 2,
    d = 1 - v,
    side = Math.abs(S(a)) ** 1.5,
    r = 0.09 + (0.14 + 0.14 * side) * smooth(0, 0.55, d) + 0.035 * d * d * S(a * 7 + 1) - 0.02 * smooth(0.7, 1, d);
  return [S(a) * r, 0.765 - 0.075 * smooth(0, 0.5, d) - (0.2 + 0.05 * S(a * 6) + 0.03 * S(a * 13)) * d * d, K(a) * r * 0.9 - 0.01];
};
/** the stole: a band down each side of his chest, over the cape, to the knee */
const stole = (s) => (u, v) => {
  const y = 0.735 - 1.02 * (1 - v),
    x = s * (0.055 + 0.035 * smooth(0.7, 0.3, y)) + (u - 0.5) * 0.085 * (1 + 0.25 * smooth(-0.1, -0.28, y)),
    a = Math.asin(Math.max(-0.95, Math.min(0.95, x / 0.24))),
    out = y > 0.42 ? 0.2 * smooth(0.78, 0.6, y) + 0.085 + 0.035 * smooth(0.6, 0.5, y) : 0.235;
  return [x, y, K(a) * Math.max(out * 0.86, bodice(a, Math.max(y, 0.0)) * 0.84 + 0.02) + 0.01 * S(y * 11 + s)];
};

// ------------------------------------------------------------------------------------------------------------------------------------------- arms
const sleeve = (x, y, z) => {
  const d = rod(x, y, z, [0, 0.0, 0], [0, -0.33, 0], 0.092, 0.086) + fold(x, y, z, 1.2);
  return (
    melt(d, Math.max(rod(x, y, z, [0, -0.28, -0.01], [0, -0.41, -0.02], 0.09, 0.112), -0.4 - y), 0.03) +
    0.007 * smooth(-0.2, -0.38, y) * S(Math.atan2(x, z) * 7)
  );
};
/** a bony arm and a fist closed on something that goes through it from front to back (`t` = how it lies in the fist) */
const fore = (x, y, z) => {
  let d = rod(x, y, z, [0, 0.02, 0], [0, -0.32, 0], 0.056, 0.034);
  d = melt(d, egg(x, y, z, [0, -0.1, -0.008], [0.052, 0.11, 0.05]), 0.04);
  d = melt(d, rod(x, y, z, [0.024, -0.12, 0.028], [0.014, -0.33, 0.026], 0.011, 0.01), 0.016); // a sinew
  d = melt(d, egg(x, y, z, [0, -0.385, 0.0], [0.044, 0.056, 0.05]), 0.03);
  for (let k = 0; k < 4; k++) {
    const q = -0.352 - k * 0.028,
      f = 0.03 - 0.006 * Math.abs(k - 1);
    d = melt(d, rod(x, y, z, [-0.036, q, 0.022], [-0.012, q - 0.004, f + 0.028], 0.0155, 0.0155), 0.008);
    d = melt(d, rod(x, y, z, [-0.012, q - 0.004, f + 0.028], [0.034, q - 0.002, f + 0.008], 0.015, 0.0125), 0.008);
  }
  return melt(d, rod(x, y, z, [0.036, -0.355, -0.002], [0.02, -0.372, 0.06], 0.018, 0.014), 0.012);
};
/** who is in the box: an arm that has had nothing to eat, and the hand it reaches with (out along +z) */
const reachOut = (x, y, z) => {
  let d = rod(x, y, z, [0, 0, 0], [0.11, 0.13, 0.23], 0.045, 0.036);
  d = melt(d, rod(x, y, z, [0.11, 0.13, 0.23], [0.19, 0.09, 0.48], 0.036, 0.024), 0.015);
  d = melt(d, ball(x, y, z, [0.11, 0.135, 0.23], 0.043), 0.02);
  d = melt(d, egg(x, y, z, [0.2, 0.088, 0.535], [0.05, 0.026, 0.058]), 0.025);
  for (let k = 0; k < 4; k++) {
    const q = (k - 1.5) * 0.5,
      a = [0.2 + 0.055 * S(q), 0.096, 0.57 + 0.02 * K(q)],
      b = [0.2 + 0.105 * S(q), 0.125, 0.65 + 0.03 * K(q)],
      c = [0.2 + 0.125 * S(q), 0.085, 0.73 + 0.02 * K(q)];
    d = melt(d, rod(x, y, z, a, b, 0.0145, 0.0135), 0.01);
    d = melt(d, rod(x, y, z, b, c, 0.0135, 0.006), 0.008);
  }
  return melt(d, rod(x, y, z, [0.165, 0.08, 0.51], [0.1, 0.06, 0.6], 0.016, 0.009), 0.012);
};

// ------------------------------------------------------------------------------------------------------------------------------------------- head
const EYE = [0.052, 0.112, 0.112];
/** long, hollow and hooked, with the skin hanging off the cheek bones */
const face = (x, y, z) => {
  const ax = Math.abs(x);
  let d = egg(x, y, z, [0, 0.14, -0.015], [0.112, 0.125, 0.132]);
  d = melt(d, egg(x, y, z, [0, 0.03, 0.045], [0.074, 0.12, 0.082]), 0.05);
  d = melt(d, rod(ax, y, z, [0.008, 0.148, 0.128], [0.084, 0.138, 0.084], 0.017, 0.014), 0.022); // the brow
  d = melt(d, rod(x, y, z, [0, 0.135, 0.118], [0.003, 0.072, 0.158], 0.019, 0.021), 0.022); // a hook of a nose
  d = melt(d, rod(x, y, z, [0.003, 0.072, 0.158], [0.003, 0.045, 0.158], 0.019, 0.014), 0.014);
  d = melt(d, rod(ax, y, z, [0.088, 0.07, 0.035], [0.05, 0.058, 0.1], 0.017, 0.016), 0.022); // cheek bones
  d = carve(d, egg(ax, y, z, [EYE[0], EYE[1], EYE[2] + 0.026], [0.03, 0.023, 0.034]), 0.016);
  d = carve(d, egg(ax, y, z, [0.074, 0.018, 0.085], [0.026, 0.046, 0.032]), 0.035);
  d = melt(d, rod(ax, y, z, [0.076, 0.045, 0.05], [0.07, -0.05, 0.03], 0.013, 0.011), 0.025);
  d = carve(d, egg(x, y, z, [0, -0.03, 0.11], [0.04, 0.024, 0.05]), 0.01);
  d = melt(d, egg(ax, y, z, [0.112, 0.095, -0.01], [0.013, 0.044, 0.026]), 0.012);
  return d;
};
/** a wet grey beard to the breastbone: it hangs on the jaw */
const beard = (x, y, z) => {
  const ax = Math.abs(x),
    a = Math.atan2(x, z + 0.02);
  let d = rod(ax, y, z, [0.07, 0.03, 0.0], [0.03, -0.055, 0.075], 0.024, 0.03);
  d = melt(d, rod(x, y, z, [0, -0.05, 0.07], [0.015, -0.31, 0.215], 0.058, 0.01), 0.04);
  d = melt(d, rod(ax, y, z, [0.035, -0.05, 0.066], [0.062, -0.23, 0.165], 0.034, 0.009), 0.02);
  return carve(d + 0.006 * S(a * 13 + S(y * 22) * 1.4), egg(x, y, z, [0, 0.0, 0.112], [0.036, 0.022, 0.05]), 0.01);
};
const GUM = [0.16, 0.03, 0.04],
  tan = (x, y, z, n, shut) => times([0.92, 0.88, 0.84], dirt(x * 2, y * 2, z * 2) * (1 - 0.25 * shut));
const mien = (x, y, z, n, shut) => {
  let c = tan(x, y, z, n, shut);
  if (z > 0.03) {
    c = lerp(c, [0.42, 0.32, 0.38], 0.9 * smooth(1.4, 0.7, Math.hypot((Math.abs(x) - EYE[0]) / 0.04, (y - EYE[1]) / 0.034)));
    c = lerp(c, [0.95, 0.66, 0.6], 0.6 * smooth(0.04, 0.012, Math.hypot(x, y - 0.062)));
    c = lerp(c, GUM, smooth(0.056, 0.042, Math.hypot(x, (y + 0.03) * 1.5, z - 0.108)) * smooth(0.0, -0.01, y));
  }
  return c;
};
/** a wide black hat gone soft: the brim has its own ideas */
const hat = (u, v) => {
  const a = u * PI * 2,
    P = [
      [0.285, 0],
      [0.21, 0.012],
      [0.125, 0.022],
      [0.122, 0.07],
      [0.108, 0.14],
      [0.092, 0.168],
      [0.001, 0.155],
    ],
    q = v * (P.length - 1),
    i = Math.min(P.length - 2, Math.floor(q)),
    f = q - i,
    r = P[i][0] + (P[i + 1][0] - P[i][0]) * f,
    y = P[i][1] + (P[i + 1][1] - P[i][1]) * f,
    out = smooth(0.12, 0.28, r);
  return [
    S(a) * r * (1 + 0.05 * out * S(a * 3)),
    y - out * (0.035 + 0.035 * S(a * 2 + 0.7) + 0.02 * S(a * 5)) - 0.02 * smooth(0.06, 0, r),
    K(a) * r * (0.96 + 0.04 * S(a * 2)),
  ];
};

// ------------------------------------------------------------------------------------------------------------------------------------------- the coffin
// its half, from the middle line outwards: narrow at the head, widest at the shoulder, narrow at the foot
const EDGE = [
    [0.17, 1.0],
    [0.29, 0.72],
    [0.17, 0.0],
  ],
  H = 1.36,
  halfAt = (y) => (y > 0.72 ? 0.17 + (0.12 * (1 - y)) / 0.28 : 0.17 + (0.12 * y) / 0.72);
/** one board of it: from x0 to x1 (0 = the middle line), cut to the outline, its edges broken with a plane, a hair out of true */
const board = (x0, x1, thick, seed, light = false) => {
  const top = Math.min(1, x1 <= 0.17 ? 1 : 1 - ((x1 - 0.17) / 0.12) * 0.28),
    low = x1 <= 0.17 ? 0 : ((x1 - 0.17) / 0.12) * 0.72,
    in0 = x0 <= 0.17 ? 1 : 1 - ((x0 - 0.17) / 0.12) * 0.28,
    bot0 = x0 <= 0.17 ? 0 : ((x0 - 0.17) / 0.12) * 0.72,
    g0 = 0.004,
    pts = [
      [x0 + g0, bot0],
      ...(x0 < 0.17 && x1 > 0.17 ? [[0.17, 0]] : []),
      [x1 - g0, low],
      [x1 - g0, top],
      ...(x0 < 0.17 && x1 > 0.17 ? [[0.17, 1]] : []),
      [x0 + g0, in0],
    ].map(([x, y]) => new THREE.Vector2(x, (y + 0.004 * S(seed * 7 + y * 3)) * H)),
    g = new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: thick, bevelEnabled: !light, bevelThickness: 0.006, bevelSize: 0.005, bevelSegments: 1 }),
    q = g.attributes.position,
    u = g.attributes.uv,
    col = [];
  for (let i = 0; i < u.count; i++) {
    u.setXY(i, clamp01(q.getY(i) / H), clamp01(0.5 + q.getX(i) / 0.62)); // (the grain runs along the board)
    const k = (0.72 + 0.2 * S(seed * 2.4)) * (0.82 + 0.25 * smooth(0, 0.5, q.getY(i) / H));
    col.push(k * 0.92, k * 0.84, k * 0.8);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
};
const mirror = (g) => {
  const q = g.attributes.position,
    n = g.attributes.normal,
    all = Object.values(g.attributes);
  for (let i = 0; i < q.count; i++) {
    q.setX(i, -q.getX(i));
    n.setX(i, -n.getX(i));
  }
  for (let i = 0; i < q.count; i += 3)
    for (const at of all)
      for (let k = 0; k < at.itemSize; k++) {
        const v = at.getComponent(i + 1, k);
        at.setComponent(i + 1, k, at.getComponent(i + 2, k));
        at.setComponent(i + 2, k, v);
      }
  return g;
};
const plain = (thick, grow) => {
  const right = EDGE.map(([x, y]) => [x * grow, ((y - 0.5) * grow + 0.5) * H]),
    pts = [...right, ...[...right].reverse().map(([x, y]) => [-x, y])].map(([x, y]) => new THREE.Vector2(x, y));
  return new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: thick, bevelEnabled: false });
};
/** the blade: dished, with a tread to put a boot on and a corner gone */
const blade = (u, v) => {
  const d = 1 - v,
    w = 0.088 * (1 - 0.95 * smooth(0.62, 1.04, d) ** 1.6) * (d < 0.04 ? 0.92 : 1),
    x = (u - 0.5) * 2;
  return [x * w, -0.5 - 0.32 * d + (x > 0.4 && d > 0.6 ? 0.012 : 0), 0.03 * x * x * (1 - 0.5 * d) - 0.022 * S(d * 2.6) + 0.01];
};

export function sexton(tex) {
  return makeCreature(
    tex,
    (R) => {
      const skin = { wears: C.skin, patch: [0.72, 0.05, 0.86, 0.95] },
        rust = (g) => {
          const n = g.attributes.position.count;
          g.setAttribute(
            'color',
            new THREE.Float32BufferAttribute(
              Array.from({ length: n * 3 }, (_, i) => [0.95, 0.78, 0.68][i % 3]),
              3,
            ),
          );
          return g;
        };
      R.joint('hips', null, [0, 0.78, 0]);
      flesh(R, 'hips', 'sexton-seat', {
        field: (x, y, z) => egg(x, y, z, [0, 0.03, 0], [0.17, 0.12, 0.125]),
        lo: [-0.2, -0.12, -0.15],
        hi: [0.2, 0.18, 0.15],
        grid: 0.07,
        wears: C.trou,
      });
      for (const s of [-1, 1]) {
        const n = 'leg' + (s < 0 ? 'A' : 'B');
        const mud = (h) => (x, y, z) => lerp([1.05, 1, 1], times(CLAY, 3.4), 0.9 * smooth(h + 0.2, h - 0.02, y + 0.06 * S(x * 37 + z * 29)));
        R.joint(n, 'hips', [s * 0.12, 0, 0]);
        R.joint(n + 'M', n, [0, -0.4, 0]);
        R.joint(n + 'F', n + 'M', [0, -0.3, 0]);
        flesh(R, n, 'sexton-thigh', {
          field: thigh,
          lo: [-0.13, -0.5, -0.13],
          hi: [0.13, 0.14, 0.13],
          grid: 0.056,
          wears: C.trou,
          tone: (x, y, z) => times([1.05, 1, 1], dirt(x, y, z)),
        });
        flesh(R, n + 'M', 'sexton-shin', { field: shin, lo: [-0.11, -0.37, -0.11], hi: [0.11, 0.1, 0.11], grid: 0.043, wears: C.trou, tone: mud(-0.3) });
        flesh(R, n + 'F', 'sexton-foot', {
          field: foot,
          lo: [-0.11, -0.08, -0.14],
          hi: [0.12, 0.1, 0.26],
          grid: 0.04,
          wears: C.trou,
          tone: (x, y, z) => times(mud(0)(x, y - 0.02, z), 0.95),
        });
      }
      cloth(R, 'hips', 'sexton-skirt', {
        at: skirt,
        nu: 32,
        nv: 6,
        thick: 0.012,
        round: true,
        wears: C.robe,
        patch: [0.62, 0, 1, 0.9],
        tone: (u, v, inside, p) =>
          lerp(
            times([0.92, 0.9, 0.86], 0.78 + 0.26 * S(u * PI * 16 + 0.8 * S(p[1] * 9))),
            CLAY,
            0.92 * smooth(0.5, 0.05, v + 0.12 * S(u * 31) + 0.06 * S(u * 67)),
          ),
      }); // the surplice, torn off above the knee: he digs in it
      R.joint('spine', 'hips', [0, 0.16, -0.1]);
      cloth(R, 'spine', 'sexton-surplice', {
        at: upper,
        nu: 24,
        nv: 5,
        thick: 0.01,
        round: true,
        wears: C.robe,
        patch: [0.62, 0.05, 1, 1],
        tone: (u, v, inside, p) =>
          lerp(
            times([0.95, 0.92, 0.88], dirt(...p) * (0.86 + 0.16 * S(u * PI * 14))),
            CLAY,
            0.45 * smooth(0.3, 0, v) + 0.35 * smooth(0.75, 1, S(u * 19 + p[1] * 13)),
          ),
      });
      R.tor('spine', 0.183, 0.017, 5, 22, C.bone, { pos: [0, 0.12, 0], rot: [PI / 2, 0.06, 0], scale: [1, 0.82, 1] }); // a cord for a belt
      cloth(R, 'spine', 'sexton-cape', {
        at: cape,
        nu: 28,
        nv: 5,
        thick: 0.013,
        round: true,
        wears: C.trou,
        patch: [0.3, 0.05, 0.6, 1],
        tone: (u, v) => lerp([0.8, 0.8, 0.85], times(CLAY, 2.2), 0.5 * smooth(0.25, 0, v + 0.1 * S(u * 40))),
      });
      for (const s of [-1, 1])
        cloth(R, 'spine', 'sexton-stole' + s, {
          at: stole(s),
          nu: 3,
          nv: 10,
          thick: 0.008,
          wears: C.stole,
          tone: (u, v) => lerp([0.95, 0.9, 1], times(CLAY, 1.3), 0.6 * smooth(0.16, 0, v)),
        });
      for (const s of [-1, 1])
        R.tube(
          'spine',
          [
            [s * 0.2, 0.66, -0.17],
            [s * 0.18, 0.67, 0.02],
            [s * 0.17, 0.56, 0.17],
            [s * 0.185, 0.36, 0.175],
            [s * 0.21, 0.2, 0.05],
          ],
          0.02,
          6,
          C.bronzeDk,
        ); // the straps
      // THE COFFIN: boards, nails, two iron bands, and what is left of three candles
      R.joint('box', 'spine', [0.29, -0.0, -0.13]);
      const far = R.light;
      for (const [s, a, b, k] of far
        ? [
            [1, 0, 0.29, 1],
            [-1, 0, 0.29, 3],
          ]
        : [
            [1, 0, 0.13, 1],
            [1, 0.13, 0.29, 2],
            [-1, 0, 0.1, 3],
            [-1, 0.1, 0.29, 4],
          ]) {
        const g = board(a, b, 0.022, k, far);
        R.prim('box', s < 0 ? mirror(g) : g, C.bronzeDk, { pos: [0, 0, -0.17] });
      }
      R.prim('box', plain(0.02, 0.86), 'glow', { pos: [0, 0, -0.13], name: 'inside' });
      for (const s of [-1, 1]) {
        for (let i = 0; i < 2; i++) {
          const [x0, y0] = EDGE[i],
            [x1, y1] = EDGE[i + 1],
            len = Math.hypot(x1 - x0, (y1 - y0) * H);
          R.box('box', 0.03, len + 0.02, 0.2, C.bronzeDk, {
            pos: [(s * (x0 + x1)) / 2, ((y0 + y1) / 2) * H, -0.07],
            rot: [0, 0, s * Math.atan2(x1 - x0, (y0 - y1) * H)],
          });
        }
        for (const y of [0.3, 0.74])
          R.tube(
            'box',
            [
              [s * (halfAt(y) + 0.012), y * H - 0.09, -0.07],
              [s * (halfAt(y) + 0.065), y * H - 0.06, -0.07],
              [s * (halfAt(y) + 0.065), y * H + 0.06, -0.07],
              [s * (halfAt(y) + 0.012), y * H + 0.09, -0.07],
            ],
            0.013,
            5,
            C.bone,
          ); // rope to carry it by
        const n = s < 0 ? 'doorA' : 'doorB';
        R.joint(n, 'box', [s * 0.29, 0, 0.03]);
        for (const [a, b, k] of far
          ? [[0, 0.29, s < 0 ? 5 : 8]]
          : s < 0
            ? [
                [0, 0.12, 5],
                [0.12, 0.29, 6],
              ]
            : [
                [0, 0.09, 7],
                [0.09, 0.2, 8],
                [0.2, 0.29, 9],
              ]) {
          const g = board(a, b, 0.022, k, far);
          R.prim(n, s < 0 ? mirror(g) : g, C.bronze, { pos: [-s * 0.29, 0, 0] });
        }
        for (const y of [0.33, 1.0]) {
          R.prim(n, rust(new THREE.BoxGeometry(0.21, 0.04, 0.014)), C.iron, { pos: [-s * 0.115, y, 0.034], rot: [0, 0, s * 0.02] });
          for (const x of far ? [] : [0.03, 0.11, 0.19]) R.prim(n, rust(new THREE.SphereGeometry(0.0125, 5, 4)), C.iron, { pos: [-s * x, y, 0.042] });
        }
        // somebody is in there
        const w = s < 0 ? 'deadA' : 'deadB';
        R.joint(w, 'box', [s * 0.1, 0.86, -0.08]);
        flesh(R, w, 'sexton-dead' + s, {
          field: (x, y, z) => reachOut(x * s, y, z),
          lo: s < 0 ? [-0.36, -0.07, -0.06] : [-0.06, -0.07, -0.06],
          hi: s < 0 ? [0.06, 0.2, 0.8] : [0.36, 0.2, 0.8],
          grid: 0.034,
          most: 0.062,
          ...skin,
          tone: (x, y, z, m, shut) => lerp(tan(x, y, z, m, shut), [0.35, 0.3, 0.32], 0.7 * smooth(0.6, 0.72, z)),
        });
      }
      R.lump('box', 0.12, 1, 0.1, 9, C.mouth, { pos: [0, 1.0, -0.09], scale: [0.85, 1.25, 0.5] }); // its head and shoulders, black against the light
      R.lump('box', 0.21, 1, 0.1, 5, C.mouth, { pos: [0, 0.62, -0.1], scale: [1, 1.25, 0.3] });
      R.box('box', 0.36, 0.03, 0.2, C.bronzeDk, { pos: [0, H, -0.07] });
      for (const [x, z, h] of [
        [-0.09, -0.05, 0.1],
        [0.0, -0.1, 0.06],
        [0.075, -0.04, 0.118],
      ]) {
        R.cyl('box', 0.021, 0.031, h, 8, C.bone, { pos: [x, H + 0.01 + h / 2, z] });
        R.tube(
          'box',
          [
            [x + 0.02, H + h * 0.8, z + 0.02],
            [x + 0.026, H + 0.02, z + 0.034],
            [x + 0.03, H - 0.05, z + 0.075],
          ],
          [0.01, 0.012, 0.004],
          5,
          C.bone,
        ); // what ran down
      }
      // the seal over the crack is a tuning fork, not a cross
      R.tube(
        'box',
        [
          [-0.036, 0.14, 0.085],
          [-0.038, 0.01, 0.085],
          [-0.012, -0.035, 0.085],
          [0, -0.14, 0.085],
          [0.012, -0.035, 0.085],
          [0.038, 0.01, 0.085],
          [0.036, 0.14, 0.085],
        ],
        [0.013, 0.013, 0.015, 0.015, 0.015, 0.013, 0.013],
        6,
        C.bone,
        { name: 'cross' },
      );
      // the arms: one on the spade, one with the censer
      for (const s of [-1, 1]) {
        const n = 'arm' + (s < 0 ? 'A' : 'B');
        R.joint(n, 'spine', [s * 0.24, 0.6, 0.02]);
        R.joint(n + 'M', n, [0, -0.36, 0]);
        flesh(R, n, 'sexton-sleeve', {
          field: sleeve,
          lo: [-0.15, -0.44, -0.15],
          hi: [0.15, 0.12, 0.15],
          grid: 0.052,
          wears: C.robe,
          patch: [0.62, 0, 1, 1],
          tone: (x, y, z) => lerp(times([0.95, 0.92, 0.88], dirt(x, y, z)), CLAY, 0.75 * smooth(-0.3, -0.41, y + 0.03 * S(x * 40))),
        });
        flesh(R, n + 'M', 'sexton-fore' + s, {
          field: (x, y, z) => fore(x * s, y, z),
          lo: [-0.09, -0.48, -0.08],
          hi: [0.09, 0.09, 0.1],
          grid: 0.031,
          most: 0.056,
          ...skin,
          tone: (x, y, z, m, shut) => lerp(tan(x, y, z, m, shut), times(CLAY, 1.3), 0.6 * smooth(-0.34, -0.44, y)),
        });
      }
      R.joint('spade', 'armAM', [0, -0.4, 0.02]);
      R.tube(
        'spade',
        [
          [0, 0.68, 0],
          [0.004, 0.3, 0.004],
          [-0.004, -0.1, -0.003],
          [0, -0.52, 0],
        ],
        [0.022, 0.024, 0.024, 0.03],
        7,
        C.bone,
      );
      R.tube(
        'spade',
        [
          [-0.1, 0.7, 0],
          [0, 0.685, 0],
          [0.1, 0.7, 0],
        ],
        [0.02, 0.026, 0.02],
        6,
        C.bone,
      );
      cloth(R, 'spade', 'sexton-blade', {
        at: blade,
        nu: 8,
        nv: 9,
        thick: 0.014,
        wears: C.iron,
        tone: (u, v) => lerp([1.0, 0.98, 0.98], times(CLAY, 1.9), smooth(0.75, 0.3, v + 0.12 * S(u * 11))),
      });
      R.cyl('spade', 0.032, 0.04, 0.14, 8, C.iron, { pos: [0, -0.46, 0] });
      R.joint('chain', 'armBM', [0, -0.42, 0]);
      for (let i = 0; i < 6; i += far ? 2 : 1)
        R.tor('chain', 0.018, 0.0065, 4, 7, C.iron, { pos: [0, -0.02 - i * 0.032, 0], rot: [0, (i % 2) * (PI / 2), 0], scale: [0.75, 1.25, 1] });
      R.prim(
        'chain',
        worn(
          [
            [0.001, 0],
            [0.03, 0.002],
            [0.034, 0.014],
            [0.07, 0.034],
            [0.088, 0.068],
            [0.084, 0.09],
          ].map(([a, b]) => new THREE.Vector2(a, b)),
          R.round(16),
          { dent: 0.0015 },
        ),
        C.bronze,
        { pos: [0, -0.4, 0] },
      );
      R.prim(
        'chain',
        worn(
          [
            [0.086, 0],
            [0.082, 0.02],
            [0.05, 0.05],
            [0.022, 0.066],
            [0.016, 0.088],
            [0.001, 0.1],
          ].map(([a, b]) => new THREE.Vector2(a, b)),
          R.round(16),
          { dent: 0.0015 },
        ),
        C.bronze,
        { pos: [0, -0.285, 0] },
      );
      R.sph('chain', 0.07, 10, 6, 'glow', { pos: [0, -0.3, 0], scale: [1, 0.55, 1] }); // (it shows between the bowl and its lid)
      // the head: low, under the hat, a beard on it
      R.joint('neck', 'spine', [0, 0.68, 0.06]);
      flesh(R, 'neck', 'sexton-neck', {
        field: (x, y, z) =>
          melt(
            rod(x, y, z, [0, -0.05, -0.02], [0, 0.12, 0], 0.062, 0.05),
            Math.max(rod(x, y, z, [0, -0.04, -0.015], [0, 0.035, -0.005], 0.086, 0.08), y - 0.04),
            0.004,
          ),
        lo: [-0.11, -0.12, -0.12],
        hi: [0.11, 0.16, 0.1],
        grid: 0.042,
        wears: (x, y) => (y < 0.045 ? C.trou : C.skin),
        patch: [0.7, 0, 0.9, 1],
      });
      R.joint('head', 'neck', [0, 0.1, 0]);
      flesh(R, 'head', 'sexton-face', {
        field: face,
        lo: [-0.14, -0.1, -0.16],
        hi: [0.14, 0.28, 0.21],
        grid: 0.0225,
        wears: C.skin,
        patch: [0.72, 0.1, 0.84, 0.95],
        tone: mien,
        hidden: (x, y) => y > 0.2,
      });
      for (const s of [-1, 1]) R.sph('head', R.light ? 0.024 : 0.018, 8, 6, 'glow', { pos: [s * EYE[0], EYE[1], EYE[2] - 0.005] });
      R.joint('jaw', 'head', [0, -0.05, 0.03]);
      flesh(R, 'jaw', 'sexton-beard', {
        field: beard,
        lo: [-0.12, -0.36, -0.05],
        hi: [0.12, 0.08, 0.26],
        grid: 0.027,
        most: 0.043,
        wears: C.robeDk,
        patch: [0.02, 0.1, 0.18, 0.9],
        tone: (x, y, z) =>
          lerp(times([1.75, 1.95, 2.35], 0.7 + 0.45 * (0.5 + 0.5 * S(Math.atan2(x, z + 0.02) * 13 + S(y * 22) * 1.4))), CLAY, 0.6 * smooth(-0.22, -0.34, y)),
      });
      cloth(R, 'head', 'sexton-hat', {
        at: hat,
        nu: 24,
        nv: 12,
        thick: 0.01,
        round: true,
        pos: [0, 0.172, -0.005],
        rot: [-0.1, 0, 0.07],
        wears: C.trou,
        patch: [0.3, 0.05, 0.6, 1],
        tone: (u, v) => lerp([0.72, 0.7, 0.75], [1.5, 1.35, 1.2], 0.5 * smooth(0.1, 0, v)),
      });
      R.tor('head', 0.123, 0.012, 5, 18, C.stole, { pos: [0, 0.212, -0.002], rot: [PI / 2 - 0.1, 0.07, 0] });
    },
    (p, J) => {
      const t = p.t,
        h = humanoidPose(p, J, { stoop: 0.32, headX: -0.14, jawOpen: 0.25, hipY: 0.78, leg: 0.76, bob: 0.03 }),
        call = p.attack > 0 ? h.raise * (1 - h.slam) * (1 - h.rec) : 0;
      for (const n of ['legA', 'legB']) {
        J[n].rotation.x -= 0.1 * (1 - p.walk);
        J[n + 'M'].rotation.x += 0.1 * (1 - p.walk);
      }
      // the spade is his walking stick; for a blow he swings it
      const blow = p.dur ? clamp01(h.raise * (1 - h.rec)) : 0;
      J.armA.rotation.set(-0.5 - 1.7 * blow * (1 - h.slam) - 0.35 * blow * h.slam + 0.12 * S(p.phase) * p.walk, 0, -0.14);
      J.armAM.rotation.set(-0.62 + 0.3 * blow, 0, 0.2);
      J.spade.rotation.set(0.24 + 0.62 - 1.35 * blow, 0, 0.12);
      // the other lifts the censer as he calls
      J.armB.rotation.set(-0.45 - 1.5 * call, 0, 0.3 + 0.3 * call);
      J.armBM.rotation.set(-0.75 + 0.4 * call, 0, -0.1);
      J.chain.rotation.set(1.0 + 0.9 * call + S(t * 1.5) * 0.15, 0, S(t * 1.9) * 0.12 + 0.35 * call * S(t * 9));
      const lie = clamp01(p.dead * 3); // it slides square under him (or on top of him)
      J.box.position.x = 0.29 * (1 - lie);
      J.spade.rotation.x *= 1 - lie; // (flat along the arm: stuck in the floor it would prop him up)
      J.chain.rotation.x *= 1 - lie;
      for (const n of ['armA', 'armB']) {
        J[n].rotation.x *= 1 - 0.85 * lie; // (and lets go: he held them up like a statue)
        J[n + 'M'].rotation.x *= 1 - 0.8 * lie;
      }
      J.box.rotation.set(-0.24 + 0.02 * S(t * 1.1), 0, 0.57 * (1 - lie) + S(p.phase - 0.6) * 0.05 * p.walk);
      // THE TELL. The lid knocks from inside now and then: it is not empty
      const knock = p.awake ? Math.max(0, S(t * 1.7)) ** 24 * 0.12 * Math.abs(S(t * 31)) : 0,
        wide = ease(clamp01(call * 1.3)); // (dead: it stays shut)
      J.doorA.rotation.y = -(knock + 2.15 * wide);
      J.doorB.rotation.y = knock * 0.6 + 2.15 * wide;
      J.cross.position.y = 1.16 + 0.1 * wide;
      J.inside.scale.set(1, 1, 1);
      for (const s of [-1, 1]) {
        const n = 'dead' + (s < 0 ? 'A' : 'B');
        J[n].scale.setScalar(Math.max(0.0001, 1.25 * ease(clamp01(call * 1.6 - 0.4))));
        J[n].rotation.set(-0.35 + 0.25 * S(t * 5 + s), 0.25 * s, 0.3 * S(t * 4 + s * 2));
      }
    },
    {
      sculpted: 'sexton',
      varies: { wide: { spine: 0.05, head: 0.05 }, tilt: 0.1, lean: 0.03, stoop: 0.05 }, // (individual.js)
      late: { chain: { f: 1.3, damp: 0.14, max: 0.6, turn: 0.16, push: 0.1 }, box: { f: 2.4, damp: 0.35, max: 0.07, turn: 0.03, push: 0.02 } }, // (late.js)
    },
  );
}
