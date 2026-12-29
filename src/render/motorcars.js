// THE MOTOR CARS THAT NEVER GOT ABOARD (2026-12-29, level 6; the owner of the first ones: "your cars look like boxes"). Drawn as a coachbuilder drew them: one
// skin pulled over a row of ribs, wings that sweep from the lamp to the running board, glass with round corners let into the curve. Three kinds: a saloon, a
// baker's van, an open tourer. `sunk` is how the sea left one. The nose at +x, metres, its wheels on y = 0; nothing reaches out of 4 x 2 m.
import * as THREE from 'three';
import { chance } from './props_quay.js';

const TAU = Math.PI * 2,
  CHROME = 0xb8b4a4,
  RUBBER = 0x1b1a1c,
  GLASS = 0x243238,
  RUST = [0.4, 0.19, 0.09],
  SILT = [0.3, 0.29, 0.2];
const rgb = (hex) => new THREE.Color(hex).toArray(),
  mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t),
  pow = (v, p) => Math.sign(v) * Math.abs(v) ** p;

/** ribs [x, half width, foot, top] read at any x, smoothly */
function ribs(rows) {
  return (x) => {
    let i = 0;
    while (i < rows.length - 2 && x > rows[i + 1][0]) i++;
    const at = (n) => rows[Math.max(0, Math.min(rows.length - 1, n))],
      [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)],
      t = Math.max(0, Math.min(1, (x - b[0]) / (c[0] - b[0])));
    return [1, 2, 3].map((k) => {
      const m0 = ((c[k] - a[k]) / (c[0] - a[0] || 1)) * (c[0] - b[0]),
        m1 = ((d[k] - b[k]) / (d[0] - b[0] || 1)) * (c[0] - b[0]);
      return (2 * t ** 3 - 3 * t * t + 1) * b[k] + (t ** 3 - 2 * t * t + t) * m0 + (3 * t * t - 2 * t ** 3) * c[k] + (t ** 3 - t * t) * m1;
    });
  };
}
/** a skin over ribs: `p` = how square its section is (2 = round) */
class Skin {
  constructor(rows, p) {
    Object.assign(this, { at: ribs(rows), p, from: rows[0][0], to: rows.at(-1)[0] });
  }
  put(k, paint, nx = 26, nr = 24) {
    const f = (u, v) => {
      const x = this.from + (this.to - this.from) * v,
        [w, lo, hi] = this.at(x),
        a = -u * TAU;
      return [x, (lo + hi) / 2 + ((hi - lo) / 2) * pow(Math.sin(a), 2 / this.p), w * pow(Math.cos(a), 2 / this.p)];
    };
    k.sheet('plain', nr, nx, f, (u, v) => paint(...f(u, v)));
    for (const v of [0, 1])
      k.sheet(
        'plain',
        nr,
        1,
        (u, q) => f(u, v).map((c, i) => (i ? c * q + (1 - q) * (i === 1 ? f(0, v)[1] : 0) : c)),
        (u) => paint(...f(u, v)),
      );
  }
  /** how far out its side is at a place, or -1 where it is not */
  side(x, y) {
    if (x < this.from || x > this.to) return -1;
    const [w, lo, hi] = this.at(x),
      q = Math.abs((y - (lo + hi) / 2) / ((hi - lo) / 2));
    return q >= 1 ? -1 : w * (1 - q ** this.p) ** (1 / this.p);
  }
  /** its front (s = 1) or its back (s = -1) at a height, `z` off the middle */
  end(s, y, z, mid) {
    let [a, b] = [mid, s > 0 ? this.to : this.from];
    for (let i = 0; i < 18; i++) {
      const m = (a + b) / 2;
      if (this.side(m, y) >= Math.abs(z)) a = m;
      else b = m;
    }
    return a;
  }
}
/** a pane with round corners let into a surface `on(u, v)`, u and v from -1 to 1, and the bright strip round it */
function pane(k, on, color = GLASS, rim = CHROME) {
  const edge = (a) => [pow(Math.cos(a), 0.45), pow(Math.sin(a), 0.45)];
  k.sheet(
    'plain',
    24,
    3,
    (u, v) => on(...edge(u * TAU).map((c) => c * v)),
    (u, v) => mix(rgb(color), [0.42, 0.52, 0.5], 0.6 * Math.max(0, Math.sin(u * TAU)) * v),
  );
  const pts = Array.from({ length: 25 }, (_, i) => on(...edge((i / 24) * TAU)));
  k.tube('plain', pts, 0.013, rim, 40, 4);
}

function wheel(k, x, z, flat) {
  const s = Math.sign(z),
    r = 0.265;
  k.add('plain', new THREE.TorusGeometry(r, 0.085, 9, 22), RUBBER, [x, 0.35 - flat, z], [0, 0, 0], [1, 1, 1.05]);
  k.add('plain', new THREE.CylinderGeometry(0.2, 0.2, 0.07, 18), 0x8a7a5a, [x, 0.35 - flat, z], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 8; i++)
    k.box(
      'plain',
      0.03,
      0.09,
      0.02,
      0x4a4032,
      [x + 0.13 * Math.cos((i * TAU) / 8), 0.35 - flat + 0.13 * Math.sin((i * TAU) / 8), z + s * 0.037],
      [0, 0, (i * TAU) / 8 + Math.PI / 2],
    );
  k.ball('plain', 0.085, CHROME, [x, 0.35 - flat, z + s * 0.035], [1, 1, 0.5], 12);
}
/** a wing: half a pipe drawn along a line over the wheel */
function wing(k, line, z, wide, paint) {
  const c = new THREE.CatmullRomCurve3(line.map(([x, y]) => new THREE.Vector3(x, y, 0))),
    f = (u, v) => {
      const p = c.getPointAt(v),
        t = c.getTangentAt(v),
        a = Math.PI * u,
        lift = 0.13 * Math.sin(a) ** 0.8 * Math.sin(Math.PI * Math.min(1, 0.1 + v * 0.95)) ** 0.4;
      return [p.x + t.y * lift, p.y - t.x * lift, z - Math.cos(a) * wide];
    };
  k.sheet('plain', 12, 26, f, (u, v) => paint(...f(u, v)));
}
const FRONT = [[1.72, 0.36], [1.7, 0.62], [1.5, 0.76], [1.2, 0.79], [0.88, 0.7], [0.58, 0.47], [0.34, 0.33]].reverse(), // prettier-ignore
  REAR = [[-0.58, 0.33], [-0.72, 0.52], [-0.92, 0.74], [-1.2, 0.81], [-1.5, 0.7], [-1.72, 0.48], [-1.8, 0.34]].reverse(); // prettier-ignore

const BODY = [
    [-1.84, 0.3, 0.46, 0.72],
    [-1.62, 0.55, 0.38, 0.98],
    [-1.15, 0.66, 0.33, 1.12],
    [-0.3, 0.7, 0.32, 1.13],
    [0.42, 0.62, 0.33, 1.13],
    [1, 0.44, 0.38, 1.12],
    [1.45, 0.33, 0.4, 1.07],
    [1.66, 0.27, 0.43, 1],
  ],
  CABIN = {
    saloon: [
      [-1.62, 0.36, 0.86, 1],
      [-1.42, 0.49, 0.9, 1.3],
      [-1.05, 0.56, 0.95, 1.6],
      [-0.5, 0.59, 0.95, 1.71],
      [0.05, 0.58, 0.95, 1.68],
      [0.32, 0.55, 0.95, 1.54],
      [0.6, 0.48, 0.95, 1.1],
    ],
    van: [
      [-1.84, 0.6, 0.62, 1.78],
      [-1.74, 0.69, 0.56, 1.88],
      [-0.9, 0.72, 0.55, 1.96],
      [-0.1, 0.69, 0.6, 1.93],
      [0.22, 0.6, 0.9, 1.72],
      [0.56, 0.5, 0.95, 1.12],
    ],
  };

/**
 * one car into the kit, standing at `at`: `kind` 'saloon' | 'van' | 'tourer', `paint` its colour, `sunk` the sea has been in it, `tilt` [pitch, roll], `flat` a
 * tyre that is down, `door` one door hangs open, `load` cases on its roof
 */
export function motorcar(k, { at, turn, kind = 'saloon', paint: hex, sunk = false, tilt = [0, 0], flat = false, door = false, load = false }, nth = 0) {
  const own = rgb(hex),
    skin =
      (c = 1) =>
      (x, y, z) => {
        const n = chance(Math.round(x * 9) + nth * 31, Math.round(y * 9) + Math.round(z * 5) * 7),
          base = own.map((v) => v * c * (0.74 + 0.36 * Math.min(1, y / 1.5)));
        if (!sunk) return base.map((v) => v * (0.94 + 0.08 * n));
        const mud = Math.max(0, Math.min(1, (0.72 + 0.12 * Math.sin(x * 4 + nth) - y) / 0.28));
        return mix(mix(base, RUST, n > 0.74 ? 0.75 : n > 0.55 ? 0.28 : 0.05), SILT, mud * 0.8);
      };
  k.place(at, [tilt[1], turn, tilt[0]]);
  const body = new Skin(BODY, 2.9),
    cabin = CABIN[kind] && new Skin(CABIN[kind], kind === 'van' ? 4.6 : 3);
  body.put(k, skin(), 34, 26);
  // the bonnet: its hinge, its louvres, the strip down each side
  k.bar('plain', [0.5, 1.137, 0], [1.6, 1.035, 0], 0.022, CHROME);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      const x = 0.66 + i * 0.095;
      k.box('plain', 0.028, 0.2, 0.025, 0x1c1c1e, [x, 0.82, s * (body.side(x, 0.82) + 0.002)], [0, 0, -0.16]);
    }
    const strip = Array.from({ length: 9 }, (_, i) => [-1.5 + i * 0.375, 1.0 - 0.012 * i, 0]).map(([x, y]) => [x, y, s * (body.side(x, y) + 0.012)]);
    k.tube('plain', strip, 0.014, CHROME, 18, 4);
  }
  if (cabin) {
    cabin.put(k, skin(kind === 'van' ? 1.1 : 0.94), 30, 26);
    const glass = (cx, cy, rx, ry) => {
      for (const s of [-1, 1])
        if (!(door && s > 0 && cx > -0.4))
          pane(k, (u, v) => [cx + u * rx, cy + v * ry, s * (Math.max(0, cabin.side(cx + u * rx, cy + v * ry)) + 0.008)], sunk ? 0x1e2a26 : GLASS);
    };
    if (kind === 'van') glass(0.02, 1.4, 0.2, 0.19);
    else (glass(-0.02, 1.36, 0.25, 0.165), glass(-0.62, 1.37, 0.27, 0.165), glass(-1.1, 1.32, 0.12, 0.11));
    for (const s of [-1, 1]) pane(k, (u, v) => {
      const y = 1.38 + v * 0.14,
        z = s * 0.215 + u * 0.185;
      return [cabin.end(1, y, z, -0.2) + 0.01, y, z];
    }, sunk ? 0x1e2a26 : GLASS); // prettier-ignore
    if (kind === 'van') for (const s of [-1, 1]) pane(k, (u, v) => [-1.862, 1.45 + v * 0.17, s * 0.28 + u * 0.19]);
    else pane(k, (u, v) => {
      const y = 1.32 + v * 0.09,
        z = u * 0.27;
      return [cabin.end(-1, y, z, -0.8) - 0.01, y, z];
    }); // prettier-ignore
    if (kind === 'van')
      for (const s of [-1, 1]) {
        // a painted board on each flank: whose bread it was
        k.sheet('plain', 8, 5, (u, v) => {
          const x = -1.58 + u * 1.2,
            y = 1.2 + v * 0.46;
          return [x, y, s * (cabin.side(x, y) + 0.01)];
        }, (_u, v) => mix(rgb(0xe0cfa0), RUST, sunk ? 0.32 * (1 - v) : 0)); // prettier-ignore
      }
  } else {
    // the tourer: two rows of leather, the frame of the windscreen, the hood folded back like a sleeping bat
    k.box('plain', 1.3, 0.02, 0.94, 0x17120f, [-0.45, 1.1, 0]);
    for (const x of [-0.12, -0.86]) {
      k.sheet('plain', 14, 10, (u, v) => {
        const a = -u * TAU;
        return [x - 0.12 * v + 0.1 * pow(Math.cos(a), 0.7), 1 + 0.42 * v, 0.49 * pow(Math.sin(a), 0.5) * (1 - 0.25 * v ** 5)];
      }, (u, v) => rgb(0x7a4028).map((c) => c * (0.7 + 0.4 * Math.abs(Math.sin(u * 28))) * (0.75 + 0.3 * v))); // prettier-ignore
      k.ball('plain', 0.1, 0x7a4028, [x - 0.12, 1.42, 0], [1, 0.45, 4.6], 12);
    }
    k.tube(
      'plain',
      [
        [0.42, 1.1, -0.52],
        [0.34, 1.5, -0.5],
        [0.33, 1.53, 0],
        [0.34, 1.5, 0.5],
        [0.42, 1.1, 0.52],
      ],
      0.022,
      CHROME,
      24,
      5,
    );
    k.sheet('plain', 6, 3, (u, v) => [0.41 - 0.08 * v, 1.12 + 0.37 * v, (u - 0.5) * 0.98], 0x3a5250);
    k.add('plain', new THREE.TorusGeometry(0.17, 0.016, 6, 22), 0x1a1614, [0.14, 1.24, -0.26], [0, Math.PI / 2, 0.5]);
    for (let i = 0; i < 4; i++)
      k.tube(
        'plain',
        [
          [-1.24 - i * 0.07, 1.05, -0.6],
          [-1.36 - i * 0.07, 1.27 - i * 0.035, -0.4],
          [-1.38 - i * 0.07, 1.29 - i * 0.035, 0],
          [-1.36 - i * 0.07, 1.27 - i * 0.035, 0.4],
          [-1.24 - i * 0.07, 1.05, 0.6],
        ],
        0.075,
        () => rgb(0x4a463a).map((c) => c * (0.8 + 0.1 * i)),
        18,
        7,
      );
  }
  // the nose: a tall shield of bars in a bright shell, and the thing on the cap
  const shield = (u, v) => [1.7 - 0.05 * v - 0.05 * u * u, 0.72 + v * 0.31, u * (0.235 + 0.035 * v)];
  pane(k, shield, 0x101214);
  k.tube(
    'plain',
    Array.from({ length: 25 }, (_, i) => shield(pow(Math.cos((i / 24) * TAU), 0.55), pow(Math.sin((i / 24) * TAU), 0.55))),
    0.032,
    CHROME,
    36,
    6,
  );
  for (let i = -4; i <= 4; i++)
    k.bar(
      'plain',
      shield(i / 5, -0.86).map((c, q) => c + (q ? 0 : 0.012)),
      shield(i / 5, 0.86).map((c, q) => c + (q ? 0 : 0.012)),
      0.014,
      CHROME,
    );
  k.ball('plain', 0.05, CHROME, [1.6, 1.1, 0], [1.9, 0.8, 0.5], 10);
  for (const s of [-1, 1]) {
    wing(k, FRONT, s * 0.66, 0.185, skin(0.82));
    wing(k, REAR, s * 0.69, 0.175, skin(0.82));
    k.box('plain', 0.96, 0.045, 0.26, 0x1c1a1a, [-0.12, 0.315, s * 0.75]); // the running board, ribbed
    for (let i = 0; i < 4; i++) k.box('plain', 0.94, 0.012, 0.02, CHROME, [-0.12, 0.343, s * (0.67 + i * 0.05)]);
    wheel(k, 1.18, s * 0.68, flat && s > 0 ? 0.07 : 0);
    wheel(k, -1.2, s * 0.71, 0);
    // lamps like drops of water, on a stalk between wing and nose
    k.sheet('plain', 14, 10, (u, v) => {
      const a = -u * TAU,
        r = 0.135 * Math.sqrt(Math.sin(Math.PI * (0.02 + v * 0.55)));
      return [1.2 + 0.36 * v, 0.96 + r * Math.sin(a), s * 0.45 + r * Math.cos(a)];
    }, (_u, v) => rgb(CHROME).map((c) => c * (0.6 + 0.4 * v))); // prettier-ignore
    if (!(sunk && s > 0 && nth % 2)) k.ball('plain', 0.13, 0xe8dcae, [1.55, 0.96, s * 0.45], [0.32, 1, 1], 14);
    else k.ball('plain', 0.12, 0x100e0e, [1.545, 0.96, s * 0.45], [0.2, 1, 1], 12); // (put out)
    k.bar('plain', [1.36, 0.7, s * 0.47], [1.36, 0.86, s * 0.45], 0.045, CHROME);
    k.box('plain', 0.12, 0.025, 0.02, CHROME, [-0.22, 0.98, s * (body.side(-0.22, 0.98) + 0.03)]); // a door handle
    k.ball('plain', 0.055, 0x8a2018, [-1.73, 0.72, s * 0.6], [0.8, 1, 1], 8);
  }
  // doors: cut lines down the side; one may hang open
  for (const s of [-1, 1])
    for (const x of kind === 'saloon' ? [0.3, -0.3, -0.92] : [0.3, -0.34])
      k.tube(
        'plain',
        [0.42, 0.6, 0.8, 0.98, 1.1].map((y) => [x + 0.04 * (1 - y), y, s * (body.side(x, y) + 0.003)]),
        0.008,
        0x141214,
        8,
        3,
      );
  if (door) {
    const [c, sn] = [Math.cos(1.1), Math.sin(1.1)],
      leaf = (d, y, off = 0) => [0.3 - d * c + off * sn, y, 0.7 + d * sn + off * c];
    k.sheet(
      'plain',
      6,
      8,
      (u, v) => leaf(u * 0.58, 0.42 + 0.72 * v, 0.05 * Math.sin(Math.PI * v)),
      (u, v) => skin()(u, 0.42 + 0.72 * v, 1),
    );
    for (const y of [0.56, 0.98]) k.bar('plain', leaf(0.04, y), [0.33, y, body.side(0.33, y) - 0.03], 0.035, 0x2a2a2c); // its hinges
    k.tube(
      'plain',
      [
        [0.02, 1.14],
        [0.06, 1.5],
        [0.3, 1.56],
        [0.54, 1.5],
        [0.57, 1.14],
      ].map(([d, y]) => leaf(d, y)),
      0.022,
      CHROME,
      20,
      5,
    );
    k.sheet('plain', 5, 6, (u, v) => [0.28 - 0.56 * u, 0.42 + 0.7 * v, body.side(0.28 - 0.56 * u, 0.42 + 0.7 * v) + 0.006], 0x120f0f); // the dark of the cabin
  }
  for (const [x, h] of [
    [1.86, 1],
    [-1.94, -1],
  ]) {
    // prettier-ignore
    const bow = [[0.16, -0.82], [0.02, -0.55], [0, 0], [0.02, 0.55], [0.16, 0.82]]; // prettier-ignore
    for (const y of [0.47, 0.545]) k.tube('plain', bow.map(([d, z]) => [x - d * h, y, z]), 0.03, CHROME, 22, 6); // prettier-ignore
    for (const s of [-1, 1]) k.bar('plain', [x - 0.3 * h, 0.5, s * 0.36], [x - 0.02 * h, 0.5, s * 0.36], 0.05, 0x2a2a2c);
  }
  if (kind !== 'van') {
    k.add('plain', new THREE.TorusGeometry(0.25, 0.075, 8, 20), RUBBER, [-1.82, 0.86, 0], [0, Math.PI / 2 - 0.0, 0.0]);
    k.add('plain', new THREE.CylinderGeometry(0.2, 0.2, 0.05, 16), skin(0.9), [-1.84, 0.86, 0], [0, 0, Math.PI / 2]);
  }
  if (load && cabin) {
    const roof = kind === 'van' ? 1.95 : 1.72;
    for (const s of [-0.36, 0.36]) k.bar('plain', [-1, roof - 0.02, s], [0, roof, s], 0.03, CHROME);
    for (const [x, z, w, h, d, c, r] of [
      [-0.72, -0.1, 0.62, 0.22, 0.8, 0x6e4228, 0.06],
      [-0.18, 0.08, 0.36, 0.17, 0.62, 0x3e4a44, -0.1],
      [-0.66, 0.04, 0.46, 0.18, 0.6, 0x8a6a3e, -0.12],
    ].map((q, i) => (i < 2 ? q : [...q]))) {
      // prettier-ignore
      const y = roof + 0.02 + (c === 0x8a6a3e ? 0.23 : 0) + h / 2;
      k.box('plain', w, h, d, c, [x, y, z], [0, r, 0]);
      for (const q of [-0.3, 0.3]) k.box('plain', 0.035, h + 0.012, d + 0.012, 0x241812, [x + q * w, y, z], [0, r, 0]);
    }
    k.tube(
      'plain',
      [
        [-0.7, roof - 0.12, -0.6],
        [-0.68, roof + 0.3, -0.4],
        [-0.66, roof + 0.46, 0],
        [-0.68, roof + 0.3, 0.42],
        [-0.7, roof - 0.12, 0.6],
      ],
      0.016,
      0xb09a68,
      24,
      4,
    );
  }
  if (sunk) {
    // weed over it as the last tide laid it, shells along the sill
    for (let i = 0; i < 22; i++) {
      const x = -1.4 + 2.7 * chance(nth * 7 + i, 3),
        s = i % 2 ? 1 : -1,
        S = cabin && x > cabin.from + 0.2 && x < 0.3 ? cabin : body,
        [w, lo, hi] = S.at(x),
        long = 0.25 + 0.5 * chance(i, nth + 9),
        fall = [0, 0.3, 0.6, 1].map((t) => {
          const y = hi - 0.02 - t * Math.min(long, (hi - lo) * 0.8);
          return [x + 0.05 * Math.sin(t * 5 + i), y + 0.02, s * (t ? Math.max(0.1, S.side(x, y)) + 0.02 : w * 0.35)];
        });
      k.tube('plain', fall, (t) => 0.034 * (1 - 0.8 * t) * (1 + 0.3 * Math.sin(t * 21)), [0x4e5a26, 0x2f4526, 0x6a6430][i % 3], 9, 4);
    }
    for (let i = 0; i < 26; i++)
      k.ball(
        'plain',
        0.028 + 0.02 * chance(i, 4),
        0xb8b49c,
        [-1.5 + 3 * chance(i, nth), 0.36 + 0.12 * chance(i, 6), (i % 2 ? 1 : -1) * (0.71 + 0.12 * chance(i, 8))],
        [1, 0.7, 1],
        5,
      );
  }
  k.place();
}
