// THE WARDEN-GRAFT, SCULPTED (2026-12-30; the design is of 2026-12-23 and did not change): the lighthouse. They grafted the keeper into his own tower, and the tower got up. The
// one that CHARGES: his light sweeps the yard until it has you, then it stops, and then he comes. Where a stone has fallen out you see what holds him up now. The keeper is
// still in there, behind the door, with both hands on the bars. The lamp room is the head: the shot that counts goes there.
import * as THREE from 'three';
import { makeCreature, humanoidPose, clamp01 } from './choir_kit.js';
import { cellsOf } from './choir_cells.js';
import { carve, egg, melt, rod, smooth } from './figurekit.js';
import { cloth, flesh, lerp, times, worn } from './flesh.js';

const S = Math.sin,
  K = Math.cos,
  PI = Math.PI,
  C = cellsOf('wardengraft'),
  V2 = (pts) => pts.map(([r, y]) => new THREE.Vector2(r, y));
const RUST = [1.9, 1.0, 0.55],
  fold = (x, y, z, k = 1) => (S(y * 30 * k + x * 17 + S(z * 19) * 1.6) * 0.5 + S(y * 15 * k - z * 23 + 1.3) * 0.5) * 0.011,
  dirt = (x, y, z) => 0.84 + 0.3 * (0.5 + 0.5 * S(x * 19 + S(y * 13) * 2 + z * 23)),
  /** rust runs down from wherever something is bolted on */
  rusty = (x, y, z) => lerp([1, 1, 1], RUST, 0.55 * smooth(0.3, 0.95, 0.5 + 0.5 * S(x * 21 + z * 27 + S(y * 6) * 1.5)) * (0.6 + 0.4 * S(y * 9 + x * 5)));

// ------------------------------------------------------------------------------------------------------------------------------------------- legs
const thigh = (x, y, z) => {
  const d = rod(x, y, z, [0, 0.02, 0], [0, -0.53, 0], 0.19, 0.145);
  return melt(d, egg(x, y, z, [0, -0.52, 0.03], [0.155, 0.1, 0.15]), 0.05) + fold(x, y, z);
};
/** a riveted boiler plate for a shin, buckled at the knee */
const shin = (x, y, z) => {
  let d = rod(x, y, z, [0, -0.04, 0], [0, -0.38, 0], 0.142, 0.13);
  for (const h of [-0.06, -0.33]) d = melt(d, Math.max(Math.hypot(x, z) - 0.168, Math.abs(y - h) - 0.03), 0.012);
  return d + 0.012 * smooth(0.12, 0, Math.abs(y + 0.17)) * S(Math.atan2(x, z) * 3 + 1);
};
/** the boot: a toecap like a bollard's foot, the sole a slab of the quay that came along */
const foot = (x, y, z) => {
  let d = egg(x, y, z, [0, 0.03, -0.01], [0.15, 0.13, 0.16]);
  d = melt(d, egg(x, y, z, [0, 0.0, 0.13], [0.165, 0.115, 0.2]), 0.07);
  d = melt(d, egg(x, y, z, [0, 0.0, 0.25], [0.155, 0.1, 0.11]), 0.03);
  const slab =
    Math.max(Math.abs(x) - 0.185 - 0.014 * S(z * 17), Math.abs(z - 0.07) - 0.25 - 0.014 * S(x * 21), y + 0.055, -0.13 - y) + 0.008 * S(x * 41) * S(z * 37);
  return melt(d, slab, 0.015);
};

// ------------------------------------------------------------------------------------------------------------------------------------------- the tower
const H0 = -0.12,
  TALL = 1.21,
  ROWS = 10,
  ROUND = 8,
  /** the stones that have fallen out: [course from the ground, which one round it (0 = the left edge of the door)] */
  GONE = [
    [2, 2],
    [3, 2],
    [3, 3],
    [6, 1],
    [7, 6],
    [6, 6],
    [2, 5],
    [8, 3],
    [5, 5],
  ];
const wide = (t) => 0.475 - 0.205 * t + 0.045 * smooth(0.12, 0, t) + 0.018 * S(t * PI) + 0.022 * smooth(0.93, 1, t);
/** which stone (u round him, v up) and how near its joint it is */
const stone = (u, v) => {
  const row = Math.min(ROWS - 1, Math.floor(v * ROWS + 1e-6)),
    q = u * ROUND + (row % 2) * 0.5,
    n = Math.floor(q + 1e-6) % ROUND;
  return { row, n, gone: GONE.some(([r, k]) => r === row && k === n), fu: q - Math.floor(q + 1e-6), fv: v * ROWS - row };
};
const wall = (far) => (u, v) => {
  const a = u * PI * 2,
    { row, n, gone, fu, fv } = stone(Math.min(u, 0.9999), Math.min(v, 0.9999)),
    joint = far ? 0 : Math.max(smooth(0.09, 0, Math.min(fu, 1 - fu)), smooth(0.17, 0, Math.min(fv, 1 - fv))),
    own = 0.011 * S(row * 5.1 + n * 9.7), // no two stand out the same
    r = wide(v) + (gone ? 0 : own) - 0.017 * joint;
  return [S(a) * r, H0 + v * TALL, K(a) * r * 0.92];
};

/** and what is behind the stones: him, all the way up */
const meat = (u, v) => {
  const a = u * PI * 2,
    y = H0 + 0.1 + v * (TALL - 0.16),
    r = wide(clamp01((y - H0) / TALL)) - 0.05 + 0.018 * S(a * 6 + 2 * S(y * 5)) + 0.01 * S(y * 31 + a * 3);
  return [S(a) * r, y, K(a) * r * 0.92];
};
/** something that came out of one hole and went into the next: from (a0, y0) to (a1, y1) on the wall */
const creeper = (a0, y0, a1, y1) =>
  Array.from({ length: 9 }, (_, i) => {
    const t = i / 8,
      a = a0 + (a1 - a0) * t + 0.12 * S(t * 9),
      y = y0 + (y1 - y0) * t + 0.02 * S(t * 13 + 1),
      r = wide(clamp01((y - H0) / TALL)) - 0.05 + 0.075 * smooth(0, 0.2, t) * smooth(1, 0.8, t);
    return [S(a) * r, y, K(a) * r * 0.92];
  });

// ------------------------------------------------------------------------------------------------------------------------------------------- the keeper
const EYE = [0.036, 0.03, 0.078];
/** a small, old, frightened face pushed between the bars */
const keeper = (x, y, z) => {
  const ax = Math.abs(x);
  let d = egg(x, y, z, [0, 0.03, 0], [0.083, 0.1, 0.085]);
  d = melt(d, egg(x, y, z, [0, -0.05, 0.03], [0.056, 0.075, 0.055]), 0.04);
  d = melt(d, rod(ax, y, z, [0.006, 0.056, 0.086], [0.06, 0.066, 0.056], 0.013, 0.011), 0.016); // brows that go up in the middle
  d = melt(d, rod(x, y, z, [0, 0.044, 0.08], [0, -0.004, 0.108], 0.012, 0.015), 0.014);
  d = melt(d, rod(ax, y, z, [0.06, 0.004, 0.045], [0.035, -0.012, 0.075], 0.013, 0.012), 0.016);
  d = carve(d, egg(ax, y, z, [EYE[0], EYE[1], EYE[2] + 0.022], [0.022, 0.018, 0.026]), 0.012);
  d = carve(d, egg(x, y, z, [0, -0.06, 0.09], [0.024, 0.03, 0.04]), 0.01); // calling for somebody
  return melt(d, egg(x, y, z, [0, -0.115, 0.05], [0.045, 0.05, 0.035]) + 0.005 * S(x * 150), 0.02);
};
const BARS = [-0.078, 0.078];
/** four fingers and a thumb round a bar */
const clutch = (x, y, z) => {
  let d = 9;
  for (let k = 0; k < 4; k++) {
    const q = 0.036 - k * 0.024;
    d = Math.min(
      d,
      melt(
        rod(x, y, z, [-0.03, q + 0.004, -0.012], [-0.012, q, 0.022], 0.0125, 0.012),
        rod(x, y, z, [-0.012, q, 0.022], [0.024, q - 0.002, 0.012], 0.012, 0.0095),
        0.006,
      ),
    );
  }
  return melt(d, egg(x, y, z, [-0.036, 0, -0.03], [0.018, 0.052, 0.03]), 0.012);
};

// ------------------------------------------------------------------------------------------------------------------------------------------- shoulders and arms
/** the rocks it stood on */
const FACES = Array.from({ length: 15 }, (_, i) => {
  const h = 1 - (2 * i + 1) / 15,
    a = i * 2.4 + 0.9 * S(i * 7.7),
    r = Math.sqrt(1 - h * h);
  return [r * S(a), h, r * K(a), 0.8 + 0.2 * S(i * 12.9)];
});
const chunk = (x, y, z, c, r) => {
  let d = -9;
  for (const [a, b, e, k] of FACES) d = Math.max(d, a * ((x - c[0]) / r[0]) + b * ((y - c[1]) / r[1]) + e * ((z - c[2]) / r[2]) - k);
  return d * Math.min(...r);
};
const rock = (x, y, z) =>
  Math.min(
    chunk(x, y, z, [0, -0.02, 0], [0.31, 0.23, 0.3]),
    chunk(-z, y, x, [0.05, 0.19, 0.06], [0.16, 0.17, 0.15]), // the one that sits on top
    chunk(y, -x, z, [-0.05, -0.24, 0.12], [0.16, 0.14, 0.17]),
  );
const upper = (x, y, z) => {
  const d = rod(x, y, z, [0, 0.02, 0], [0, -0.48, 0], 0.155, 0.13);
  return melt(d, egg(x, y, z, [0.01, -0.2, 0.03], [0.165, 0.17, 0.155]), 0.06) + fold(x, y, z);
};
/** a forearm like a bollard and a fist to go with it, shut round something upright */
const fore = (x, y, z) => {
  let d = rod(x, y, z, [0, 0.02, 0], [0, -0.38, 0], 0.118, 0.12);
  d = melt(d, egg(x, y, z, [0, -0.14, 0], [0.145, 0.17, 0.14]), 0.05);
  d = melt(d, rod(x, y, z, [0.09, -0.06, 0.1], [-0.02, -0.4, 0.13], 0.015, 0.014), 0.025);
  return melt(d, egg(x, y, z, [0, -0.51, -0.015], [0.13, 0.11, 0.12]), 0.05);
};
/** four fingers shut round it, the thumb over them, every knuckle its own */
const fist = (x, y, z) => {
  let d = egg(x, y, z, [0, -0.51, -0.015], [0.155, 0.125, 0.14]);
  for (let k = 0; k < 4; k++) {
    const q = -0.42 - k * 0.062,
      f = 0.012 * (1 - Math.abs(k - 1.3));
    d = melt(d, rod(x, y, z, [-0.135, q, 0.06], [-0.06, q - 0.004, 0.17 + f], 0.032, 0.035), 0.007);
    d = melt(d, rod(x, y, z, [-0.06, q - 0.004, 0.165 + f], [0.085, q, 0.135 + f], 0.034, 0.027), 0.007);
  }
  return melt(d, rod(x, y, z, [0.135, -0.43, 0.02], [0.06, -0.45, 0.17], 0.045, 0.035), 0.014);
};
const SKIN = (x, y, z, n, shut) => lerp(times([1.02, 0.98, 0.95], dirt(x, y, z)), [0.8, 0.5, 0.5], 0.55 * shut);
/** kelp: a blade that turns as it hangs */
const weed = (i) => (u, v) => {
  const d = 1 - v,
    a = (u - 0.5) * 2,
    len = 0.36 + 0.13 * ((i * 5) % 3),
    w = 0.058 * Math.sqrt(Math.max(0, 1 - d * d)) * (0.5 + 0.5 * smooth(0, 0.25, d)) + 0.004,
    curl = 1.5 * S(d * 5 + i * 1.7);
  return [
    a * w * K(curl) + 0.05 * d * S(d * 6 + i * 2),
    -d * len,
    a * w * S(curl) + 0.05 * d * S(d * 7 + i) + 0.022 * Math.abs(a) * S(d * 26 + i + a * 2), // (it curls over, its edges ruffle)
  ];
};
const barnacles = (R, joint, list) => {
  for (const [x, y, z, r, rx, rz] of list) R.cyl(joint, r * 0.55, r, r * 0.9, 7, C.bone, { pos: [x, y, z], rot: [rx, 0, rz] });
};
/** a fluke of the anchor: a spade of iron, thick in the middle */
const fluke = (x, y, z) => {
  const w = 0.1 * smooth(0.2, -0.1, y);
  return Math.max(Math.abs(x) - 0.02 - w, Math.abs(z) - 0.036 * (1 - Math.abs(x) * 5), Math.abs(y) - 0.17);
};

export function wardengraft(tex) {
  return makeCreature(
    tex,
    (R) => {
      const far = R.light,
        paint = (g, c) => {
          const n = g.attributes.position.count;
          g.setAttribute(
            'color',
            new THREE.Float32BufferAttribute(
              Array.from({ length: n * 3 }, (_, i) => c[i % 3]),
              3,
            ),
          );
          return g;
        };
      R.joint('hips', null, [0, 1.06, 0]);
      for (const s of [-1, 1]) {
        const n = 'leg' + (s < 0 ? 'A' : 'B');
        R.joint(n, 'hips', [s * 0.26, 0, 0]);
        R.joint(n + 'M', n, [0, -0.53, 0]);
        R.joint(n + 'F', n + 'M', [0, -0.4, 0]);
        flesh(R, n, 'ward-thigh', {
          field: thigh,
          lo: [-0.24, -0.68, -0.24],
          hi: [0.24, 0.24, 0.24],
          grid: 0.092,
          most: 0.16,
          wears: C.leatherDk,
          tone: (x, y, z) => times([1.15, 1.1, 1.05], dirt(x, y, z)),
        });
        flesh(R, n + 'M', 'ward-shin', {
          field: shin,
          lo: [-0.2, -0.54, -0.2],
          hi: [0.2, 0.13, 0.2],
          grid: 0.08,
          most: 0.14,
          wears: C.ironDk,
          tone: (x, y, z) => times(rusty(x, y, z), 1.7),
        });
        if (!far)
          for (const y of [-0.06, -0.33])
            for (let i = 0; i < 7; i++) R.sph(n + 'M', 0.018, 4, 3, C.iron, { pos: [S(i * 0.898) * 0.17, y, K(i * 0.898) * 0.17] });
        flesh(R, n + 'F', 'ward-foot', {
          field: foot,
          lo: [-0.23, -0.15, -0.21],
          hi: [0.23, 0.18, 0.39],
          grid: 0.07,
          most: 0.13,
          wears: (x, y) => (y < -0.058 ? C.iron : C.ironDk),
          tone: (x, y, z) => (y < -0.058 ? times([1.5, 1.45, 1.35], dirt(x, y, z)) : times(rusty(x, y, z), 1.2)),
        });
      }
      R.joint('spine', 'hips', [0, 0.02, 0]);
      // THE TOWER: courses of stone, painted in bands once; where one has fallen out there is somebody in there
      cloth(R, 'spine', 'ward-tower', {
        at: wall(far),
        nu: 32,
        nv: far ? 19 : 30,
        lined: false,
        round: true,
        wears: (x, y, z) => {
          const q = stone((Math.atan2(x, z / 0.92) / (PI * 2) + 1) % 1, clamp01((y - H0) / TALL));
          return q.gone ? null : (q.row >> 1) % 2 ? C.red : C.drumskin;
        },
        tone: (u, v) => {
          const { row, n, gone, fu, fv } = stone(Math.min(u, 0.9999), Math.min(v, 0.9999)),
            joint = far ? 0 : Math.max(smooth(0.1, 0, Math.min(fu, 1 - fu)), smooth(0.2, 0, Math.min(fv, 1 - fv)));
          if (gone) return [0.3, 0.2, 0.2];
          const run = smooth(0.55, 1, 0.5 + 0.5 * S(u * 44 + S(v * 9))) * smooth(0.1, 0.8, v), // what the rain has carried down from the gallery
            own = 0.86 + 0.16 * S(row * 7.3 + n * 4.1);
          return lerp(times(lerp([1.3, 1.28, 1.25], [0.85, 0.6, 0.42], 0.5 * run), own * (0.72 + 0.28 * smooth(0, 0.35, v))), [0.2, 0.17, 0.16], 0.75 * joint);
        },
      });
      cloth(R, 'spine', 'ward-meat', {
        at: meat,
        nu: 24,
        nv: 7,
        lined: false,
        round: true,
        wears: C.flesh,
        tone: (u, v) => times([1.1, 0.75, 0.72], 0.62 + 0.4 * S(u * PI * 12 + 2 * S((H0 + 0.1 + v * (TALL - 0.16)) * 5))),
      });
      R.cyl('spine', 0.46, 0.4, 0.05, 20, C.ironDk, { pos: [0, H0 + 0.0, 0], scale: [1, 1, 0.92] });
      R.prim('spine', paint(new THREE.TorusGeometry(0.515, 0.045, far ? 4 : 5, far ? 14 : 24), [1.25, 1.0, 0.85]), C.iron, {
        pos: [0, H0 + 0.02, 0],
        rot: [PI / 2, 0, 0],
        scale: [1, 0.92, 1],
      });
      // what grows out of the holes and holds on to the next one
      for (const q of [
        [-0.75, 0.2, -1.05, 0.7],
        [0.95, 0.62, 0.45, 0.85],
        [2.6, 0.2, 3.6, 0.72],
        [3.4, 0.25, 2.5, 0.66],
      ])
        R.tube('spine', creeper(...q), [0.03, 0.028, 0.024, 0.022, 0.024, 0.02, 0.018, 0.016, 0.02], 6, C.flesh);
      // THE DOOR: an arch of plate with a barred window, and the keeper behind it
      {
        const arch = (w, h, r) => {
            const q = new THREE.Shape();
            q.moveTo(-w, 0);
            q.lineTo(w, 0);
            q.lineTo(w, h);
            q.absarc(0, h, w, 0, PI, false);
            return (r(q), q);
          },
          win = new THREE.Path();
        win.moveTo(-0.135, 0.3);
        win.lineTo(-0.135, 0.56);
        win.absarc(0, 0.56, 0.135, PI, 0, true);
        win.lineTo(0.135, 0.3);
        win.lineTo(-0.135, 0.3);
        const door = arch(0.215, 0.5, (q) => q.holes.push(win)),
          cut = (shape, depth, c, bevel) => {
            const g = new THREE.ExtrudeGeometry(shape, {
                depth,
                curveSegments: far ? 5 : 10,
                bevelEnabled: bevel && !far,
                bevelThickness: 0.01,
                bevelSize: 0.01,
                bevelSegments: 1,
              }),
              q = g.attributes.position;
            for (let i = 0; i < q.count; i++) g.attributes.uv.setXY(i, q.getX(i) / 0.8, q.getY(i) / 0.8);
            g.userData.repeats = true;
            return paint(g, c);
          };
        R.prim('spine', cut(door, 0.06, [1.2, 1.05, 0.98], true), C.iron, { pos: [0, -0.03, 0.4] });
        R.prim(
          'spine',
          cut(
            arch(0.15, 0.27, () => {}),
            0.01,
            [3.4, 2.5, 1.1], // (his lamp is still lit: across a yard you see the window, and a head in it)
            false,
          ),
          C.bone,
          { pos: [0, 0.24, 0.372] },
        );
        for (const [x, y] of [
          ...[0.03, 0.18, 0.33, 0.48].flatMap((h) => [
            [-0.18, h],
            [0.18, h],
          ]),
          [-0.13, 0.605],
          [0.13, 0.605],
          [0, 0.655],
        ])
          R.sph('spine', 0.018, 5, 3, C.bronze, { pos: [x, y - 0.03, 0.472] });
        for (const x of BARS) R.cyl('spine', 0.0115, 0.0115, 0.4 - Math.abs(x) * 0.7, 7, C.bronze, { pos: [x, 0.46 - Math.abs(x) * 0.35, 0.462] });
        for (const y of [0.09, 0.2]) R.box('spine', 0.34, 0.035, 0.02, C.bronzeDk, { pos: [0.02, y, 0.472] });
        flesh(R, 'spine', 'ward-keeper', {
          field: keeper,
          lo: [-0.11, -0.19, -0.11],
          hi: [0.11, 0.16, 0.14],
          grid: 0.027,
          most: 0.05,
          pos: [0, 0.465, 0.392],
          wears: C.skin,
          hidden: (x, y, z) => z < -0.01,
          tone: (x, y, z, n, shut) => {
            const e = Math.hypot((Math.abs(x) - EYE[0]) / 0.028, (y - EYE[1]) / 0.025);
            let c = lerp(SKIN(x, y, z, n, shut), [0.45, 0.34, 0.4], 0.8 * smooth(1.4, 0.7, e));
            c = lerp(c, [0.12, 0.03, 0.04], smooth(0.038, 0.026, Math.hypot(x, y + 0.06)) * smooth(0.05, 0.06, z));
            return lerp(c, [1.25, 1.25, 1.3], 0.8 * smooth(-0.088, -0.105, y));
          },
        });
        for (const s of [-1, 1]) {
          R.sph('spine', far ? 0.017 : 0.0135, 7, 5, 'glow', { pos: [s * EYE[0], 0.465 + EYE[1], 0.392 + EYE[2] + 0.003] });
          flesh(R, 'spine', 'ward-clutch' + s, {
            field: (x, y, z) => clutch(x * s, y, z),
            lo: [-0.065, -0.07, -0.07],
            hi: [0.065, 0.07, 0.045],
            grid: 0.0175,
            most: 0.038,
            pos: [s * 0.078, 0.33, 0.464],
            wears: C.skin,
            tone: SKIN,
          });
        }
      }
      // the shoulders: the rocks it stood on, and what lives on them
      for (const s of [-1, 1]) {
        flesh(R, 'spine', 'ward-rock' + s, {
          field: (x, y, z) => rock(x * s, y, z),
          lo: [-0.52, -0.42, -0.48],
          hi: [0.52, 0.5, 0.48],
          grid: 0.105,
          most: 0.17,
          pos: [s * 0.42, 0.88, -0.02],
          wears: C.ironDk,
          hard: true,
          dark: 0.3,
          tone: (x, y, z, n) => lerp(times([1.7, 1.75, 1.8], dirt(x, y, z)), [2.6, 2.7, 2.2], 0.4 * smooth(0.4, 0.95, n[1])), // (salt and droppings on top)
        });
        barnacles(
          R,
          'spine',
          far
            ? []
            : [
                [s * 0.66, 0.86, 0.16, 0.034, 0.9, -s * 0.7],
                [s * 0.6, 0.92, 0.22, 0.026, 1.1, -s * 0.3],
                [s * 0.7, 0.93, 0.07, 0.03, 0.3, -s * 1.0],
                [s * 0.5, 0.85, 0.26, 0.03, 1.4, 0],
                [s * 0.44, 0.95, 0.24, 0.022, 1.1, 0],
              ],
        );
        const w = s < 0 ? 'weedA' : 'weedB';
        R.joint(w, 'spine', [s * 0.44, 0.77, 0.1]);
        for (const i of far ? [0, 1, 3, 4] : [0, 1, 2, 3, 4])
          cloth(R, w, 'ward-weed' + i, {
            at: weed(i),
            nu: 2,
            nv: 9,
            thick: 0.006,
            wears: C.kelp,
            pos: [s * (0.02 + 0.2 * S(i * 0.8 - 0.8)), 0.02 * i - 0.04, 0.17 * K(i * 0.8 - 0.8) + 0.02],
            rot: [0, s * (i * 0.5 - 0.5), 0],
            tone: (u, v) => times([1, 1, 1], (0.75 + 0.5 * v) * (Math.abs(u - 0.5) < 0.1 ? 0.7 : 1.1)),
          });
      }
      // the gallery
      R.joint('neck', 'spine', [0, 1.09, 0]);
      R.prim(
        'neck',
        worn(
          V2([
            [0.27, -0.06],
            [0.3, -0.02],
            [0.37, 0.02],
            [0.385, 0.04],
            [0.385, 0.06],
            [0.02, 0.064],
          ]),
          far ? 12 : 24,
          { dent: 0.003, tone: (a) => times(rusty(S(a) * 0.4, 0, K(a) * 0.4), 1.15) },
        ),
        C.iron,
        {},
      );
      for (const y of far ? [0.2] : [0.13, 0.2]) R.tor('neck', 0.37, 0.0125, 4, far ? 12 : 22, C.bronze, { pos: [0, y, 0], rot: [PI / 2, 0.02, 0] });
      for (let i = 0; i < (far ? 5 : 10); i++) {
        const a = (i * PI * 2) / (far ? 5 : 10);
        R.cyl('neck', 0.009, 0.011, 0.15, 5, C.bronze, { pos: [S(a) * 0.37, 0.13, K(a) * 0.37], rot: [0.05 * S(i * 5), 0, 0.06 * K(i * 3)] });
      }
      // THE LAMP ROOM
      R.joint('head', 'neck', [0, 0.06, 0]);
      const LENS = [
        [0.001, 0.02],
        [0.09, 0.02],
        [0.12, 0.06],
        [0.108, 0.075],
        [0.142, 0.115],
        [0.13, 0.13],
        [0.16, 0.18],
        [0.16, 0.22],
        [0.13, 0.27],
        [0.142, 0.285],
        [0.108, 0.325],
        [0.12, 0.34],
        [0.09, 0.38],
        [0.001, 0.38],
      ];
      R.prim('head', new THREE.LatheGeometry(V2(LENS), far ? 8 : 12), 'glow', { name: 'lens' }); // a lens is steps of glass round a flame
      const n = far ? 5 : 8;
      for (let i = 0; i < n; i++)
        for (const d of far ? [0] : [-1, 1]) {
          const a = (i * PI * 2) / n,
            b = a + (d * PI) / n;
          R.tube(
            'head',
            [
              [S(a) * 0.235, 0.0, K(a) * 0.235],
              [S((a + b) / 2) * 0.235, 0.2, K((a + b) / 2) * 0.235],
              [S(b) * 0.235, 0.4, K(b) * 0.235],
            ],
            0.0115,
            4,
            C.ironDk,
          ); // the panes meet in diamonds
        }
      R.tor('head', 0.237, 0.016, 4, far ? 10 : 18, C.ironDk, { pos: [0, 0.02, 0], rot: [PI / 2, 0, 0] });
      const DOME = [
        [0.29, 0.372],
        [0.318, 0.38],
        [0.312, 0.4],
        [0.27, 0.43],
        [0.235, 0.485],
        [0.18, 0.545],
        [0.11, 0.59],
        [0.05, 0.61],
        [0.042, 0.63],
        [0.066, 0.655],
        [0.066, 0.68],
        [0.035, 0.705],
        [0.012, 0.715],
        [0.001, 0.72],
      ];
      R.prim(
        'head',
        worn(V2(DOME), far ? 12 : 24, {
          dent: 0.003,
          tone: (a, t) =>
            times(
              lerp([0.78, 0.74, 0.7], [0.36, 0.72, 0.52], 0.85 * smooth(0.3, 0.9, 0.5 + 0.5 * S(a * 6 + S(a * 13) * 1.3)) * smooth(1, 0.55, t)),
              0.82 + 0.22 * Math.abs(S(a * 4)),
            ),
        }),
        C.bronze,
        {},
      );
      if (!far)
        for (let i = 0; i < 8; i++) {
          const a = i * (PI / 4);
          R.tube(
            'head',
            [
              [0.312, 0.4],
              [0.272, 0.436],
              [0.182, 0.55],
              [0.055, 0.615],
            ].map(([r, y]) => [S(a) * r, y, K(a) * r]),
            0.009,
            4,
            C.bronzeDk,
          );
        }
      R.cyl('head', 0.29, 0.25, 0.03, 18, C.bronzeDk, { pos: [0, 0.375, 0] });
      // the beam: two cones out of the lamp
      R.joint('beam', 'head', [0, 0.2, 0]);
      for (const s of [1, -1]) {
        const m = R.prim('beam', new THREE.CylinderGeometry(0.42, 0.1, 2.6, 10, 1, true).translate(0, 1.4, 0).rotateX((s * PI) / 2), 'glow', {
          name: s > 0 ? 'beamF' : 'beamB',
        });
        m.material = R.echoMat;
      }
      // the arms: a fist like a bollard, and the anchor
      for (const s of [-1, 1]) {
        const n = 'arm' + (s < 0 ? 'A' : 'B');
        R.joint(n, 'spine', [s * 0.42, 0.85, 0]);
        R.joint(n + 'M', n, [0, -0.48, 0]);
        flesh(R, n, 'ward-upper', {
          field: upper,
          lo: [-0.21, -0.64, -0.21],
          hi: [0.21, 0.2, 0.22],
          grid: 0.09,
          most: 0.16,
          wears: C.leather,
          tone: (x, y, z) => times([0.95, 0.9, 0.86], dirt(x, y, z)),
        });
        flesh(R, n + 'M', 'ward-fore' + s, {
          field: (x, y, z) => fore(x * s, y, z),
          lo: [-0.21, -0.67, -0.2],
          hi: [0.21, 0.16, 0.24],
          grid: 0.085,
          most: 0.13,
          wears: C.skin,
          tone: SKIN,
        });
        flesh(R, n + 'M', 'ward-fist' + s, {
          field: (x, y, z) => fist(x * s, y, z),
          lo: [-0.21, -0.68, -0.2],
          hi: [0.21, -0.33, 0.26],
          grid: 0.04,
          most: 0.09,
          scale: 0.7,
          wears: C.skin,
          dark: 0.8,
          tone: (x, y, z, m, shut) => lerp(SKIN(x, y, z, m, shut), [0.85, 0.52, 0.5], 0.7 * smooth(0.12, 0.2, z)), // (raw knuckles)
        });
        for (const y of [-0.27, -0.335])
          R.prim(n + 'M', paint(new THREE.TorusGeometry(0.142, 0.026, 4, far ? 8 : 14), [1.35, 1.05, 0.85]), C.iron, {
            pos: [0, y, 0],
            rot: [PI / 2, 0, 0],
          });
      }
      R.joint('anchor', 'armBM', [0, -0.52, 0.05]);
      R.prim('anchor', paint(new THREE.CylinderGeometry(0.043, 0.062, 1.04, far ? 5 : 8), [1.35, 1.0, 0.8]), C.iron, { pos: [0, -0.32, 0] });
      R.tube(
        'anchor',
        [
          [0, 0.17, -0.34],
          [0, 0.185, -0.1],
          [0, 0.185, 0.1],
          [0, 0.17, 0.34],
        ],
        [0.03, 0.044, 0.044, 0.03],
        7,
        C.bronzeDk,
      ); // the stock
      for (const s of [-1, 1]) R.sph('anchor', 0.045, 7, 5, C.iron, { pos: [0, 0.17, s * 0.35] });
      R.tor('anchor', 0.085, 0.022, 6, 14, C.iron, { pos: [0, 0.28, 0] });
      R.tube(
        'anchor',
        [
          [-0.4, -0.5, 0],
          [-0.35, -0.69, 0],
          [-0.2, -0.82, 0],
          [0, -0.88, 0],
          [0.2, -0.82, 0],
          [0.35, -0.69, 0],
          [0.4, -0.5, 0],
        ],
        [0.02, 0.05, 0.066, 0.085, 0.066, 0.05, 0.02],
        8,
        C.iron,
      );
      for (const s of [-1, 1])
        flesh(R, 'anchor', 'ward-fluke', {
          field: fluke,
          lo: [-0.16, -0.19, -0.06],
          hi: [0.16, 0.19, 0.06],
          grid: 0.05,
          most: 0.09,
          pos: [s * 0.355, -0.56, 0],
          rot: [0, PI / 2, 0],
          wears: C.iron,
          tone: (x, y, z) => times(rusty(x, y, z), 1.2),
        });
      // its chain, twice round his arm
      if (!far)
        for (let i = 0; i < 9; i++) {
          const a = i * 1.15,
            y = -0.02 - i * 0.021;
          R.tor('armBM', 0.034, 0.0105, 3, 7, C.iron, { pos: [S(a) * 0.158, y, K(a) * 0.155], rot: [i % 2 ? 1.2 : 0.1, a, PI / 2], scale: [0.8, 1.35, 1] });
        }
      barnacles(
        R,
        'anchor',
        far
          ? []
          : [
              [0.05, -0.6, 0.03, 0.02, 1.2, -0.6],
              [0.2, -0.75, 0.05, 0.026, 1.4, 0],
              [-0.13, -0.78, 0.06, 0.02, 1.4, 0.2],
            ],
      );
    },
    (p, J, R) => {
      const t = p.t,
        h = humanoidPose(p, J, {
          stoop: 0.13,
          lean: -0.13,
          headX: 0,
          hipY: 1.06,
          leg: 1.02,
          bob: 0.07,
          stand: { fore: 0.2, aft: -0.15, shift: 0.03, twist: 0.1 },
        }),
        coming = p.attack > 0 && !p.dur ? clamp01(p.attack / 0.4) : 0, // the charge's windup holds the pose: the beam stops
        on = p.awake && !(p.dead > 0) ? 1 : 0;
      J.legA.rotation.z -= 0.2;
      J.legB.rotation.z += 0.2;
      J.spine.rotation.x += 0.3 * coming;
      J.armA.rotation.z = -0.03;
      J.armB.rotation.z = 0;
      J.armAM.rotation.x = -0.45;
      // the anchor hangs from the fist and drags; the blow swings it over
      const swing = p.dur ? h.raise * (1 - h.rec) : 0;
      J.anchor.rotation.set(0.35 - 0.9 * swing + 0.12 * S(p.phase - 0.5) * p.walk, 1.1 * (1 - swing), 0);
      // the light: it sweeps until it has you
      const look = Math.max(-1, Math.min(1, p.look ?? 0));
      J.head.rotation.set(0, 0, 0.02 * S(t * 2.3));
      J.beam.rotation.set(0.1 + 0.05 * coming, (coming > 0.05 ? look : t * 1.5) % (PI * 2), 0);
      J.beamF.scale.setScalar(on ? 0.7 + 0.75 * coming : 0.0001);
      J.beamB.scale.setScalar(on && coming < 0.05 ? 0.7 : 0.0001);
      R.echoMat.opacity = 0.08 + 0.15 * coming + 0.015 * S(t * 11);
      J.lens.scale.set(1 + 0.45 * coming, 1, 1 + 0.45 * coming);
    },
    {
      sculpted: 'wardengraft',
      late: Object.fromEntries(['weedA', 'weedB'].map((n, i) => [n, { f: 1.4 + 0.15 * i, damp: 0.18, max: 0.5, turn: 0.14, push: 0.08 }])), // (late.js)
    },
  );
}
