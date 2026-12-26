// THE DROWNED CHANDLERY'S SET PIECES (2026-12-24, level 4): the table buildWorks reads (quayworks.js WORKS) and what only this level has, put up by `chandleryPieces`:
// the brick vaults over the drowned cellar, the arches of the stair, the dome of the cistern with the hole in its top and the shaft over it, the stock of a man who sold
// light, and what the water had covered. What moves is chandleryview.js, the water blackwater.js. In metres, but a window's wall, which is in cells.
import * as THREE from 'three';
import { Kit, chance } from './props_quay.js';
import { lam } from './models.js';
import { candleWheel, dips, flame, IRON, wax, wood } from './props_chandlery.js';

const SHOP = { w: 1.5, h: 2.7, sill: 1.1, bars: [3, 5], far: 16 };
/** the middle of the cistern, the radius of the hole in its dome, the foot and the rise of the dome, how far out it goes */
export const DOME = Object.freeze({ x: 125, z: 41, eye: 4.6, y: 8.3, rise: 6.1, r: 16.4 });
const domeY = (r) => DOME.y + DOME.rise * Math.sqrt(Math.max(0, 1 - (r / DOME.r) ** 2));

export const CHANDLERY = {
  roofs: [], // it is all under the town: nobody ever stands outside it and looks at a roof (roofs.test.js looks up from every cell instead)
  lampPower: 2.2, // (how strong its lamps are, against those of other levels: nothing else lights a cellar)
  // the candles on the water, for the baked light (tools/bake-light.mjs): the vaults are lit from below
  glows: [
    ...[55, 65, 75, 85, 96].flatMap((x) => [31, 41, 51].map((z) => ({ at: [x, 5, z], color: 0xffa850, power: 17 }))),
    { at: [13, 8.9, 22.6], color: 0xffa850, power: 34 }, // in the wax cupboard: what shows in the gap of its doors
    { at: [150.4, 2.2, 46.6], color: 0xffa040, power: 90 }, // behind the hatch that pours: it burns through the water
    ...[118, 131].flatMap((x) => [34, 48].map((z) => ({ at: [x, 5.2, z], color: 0xffa850, power: 15 }))),
  ],
  under: { eye: [125, 41, 4.6] }, // (the one hole to the sky: the eye of the dome, x, z, half its width)
  windows: [16, 19, 22, 25].map((z) => [[2, z], [1, 0], 'west', SHOP]),
  sun: { color: [0.5, 0.66, 1], power: 3, sky: [0.3, 0.4, 0.66], glow: 1.4 },
  braces: [],
  heroes: [],
  bunting: [],
  pictures: [{ kind: 'chart', at: [74, 5.6, 8], n: [0, 1], w: 3.6, lamp: 0 }],
  // the plug and what belongs to it (plugview.js): where the hole is and how wide, the bottom, the jib its chain runs over, how high the stone hangs, the candles
  // that float ([x0, z0, x1, z1, how many]), the arms of the root
  plug: {
    at: [125, 41],
    r: 1.5,
    floor: 0,
    foot: [117.2, 9.55, 53.3],
    end: [120.7, 9.6, 47.9],
    hang: 7.9,
    pump: true,
    drift: [
      [50, 24, 74, 58, 52],
      [74, 24, 102, 58, 46],
      [110, 26, 140, 56, 30],
    ],
    // (it stands clear of the gallery, in the water: where you can walk nothing of it hangs lower than three metres over your head)
    root: [
      {
        // prettier-ignore
        pts: [
          [128.6, -0.4, 34.6], [127.4, 0.6, 33.4], [127, 3.6, 33], [126.8, 7.2, 33], [126.6, 10.2, 33],
          [126.2, 12.4, 33.4], [125.8, 13.9, 34.6], [125.5, 15.2, 36.1], [125.2, 17.2, 37], [125.1, 20, 38.6],
        ],
        r0: 0.6,
        r1: 0.2,
        wind: 0.34,
      },
      {
        // prettier-ignore
        pts: [
          [124.4, -0.4, 34], [126, 0.7, 33.3], [126.9, 3.4, 33], [126.8, 7.2, 32.9], [126.3, 10.1, 32.9],
          [125, 12.4, 33.4], [123.4, 13.8, 34.7], [122.4, 15, 36.9], [122, 17.4, 37.8],
        ],
        r0: 0.48,
        r1: 0.14,
        wind: 0.34,
      },
      {
        // prettier-ignore
        pts: [
          [127, -0.4, 36], [126.8, 1, 33.8], [127, 3.8, 33.1], [126.9, 7.4, 33], [127, 10.2, 32.9],
          [128.2, 12.4, 33.4], [129.4, 13.7, 34.8], [129.4, 15, 38.2], [129.6, 16.8, 39.4],
        ],
        r0: 0.42,
        r1: 0.12,
        wind: 0.34,
      },
      {
        // prettier-ignore
        pts: [
          [126.9, 8.4, 33], [124, 10.4, 30.4], [119.6, 11, 29.4],
          [116.2, 10.4, 31.6], [113.6, 9, 35.2],
        ],
        r0: 0.26,
        r1: 0.06,
        wind: 0.12,
      },
      {
        // prettier-ignore
        pts: [
          [126.9, 8.6, 33], [129.4, 10.2, 30.6], [133.4, 10.9, 30.2],
          [136.6, 10.2, 33.2], [138.4, 8.9, 35.4],
        ],
        r0: 0.26,
        r1: 0.06,
        wind: 0.12,
      },
    ],
  },
};

/**
 * vaults of brick over pillars: two tunnels that cross, over a whole hall. `xs`, `zs` = where it is masonry down to the springing: [[from, to], ...] (the rows of pillars);
 * between them it is an arch. As old builders did it, every crown as high as every other, so the creases fall on the squares' own diagonals
 */
function vaults(still, tex, { x, z, xs, zs, y, rise, n = 10 }) {
  const cuts = (a, b, solid) => {
      const out = [];
      let at = a;
      for (const [p, q] of [...solid, [b, b]]) {
        if (p > at + 0.01) for (let i = 0; i < n; i++) out.push([at + ((p - at) * (1 - Math.cos((i / n) * Math.PI))) / 2, Math.sin((i / n) * Math.PI)]);
        if (q > p) out.push([p, 0]);
        at = q;
      }
      out.push([b, 0]);
      return out;
    },
    X = cuts(x[0], x[1], xs),
    Z = cuts(z[0], z[1], zs),
    pos = [],
    uv = [],
    along = (list) => list.reduce((o, [p, h], i) => (o.push(i ? o[i - 1] + Math.hypot(p - list[i - 1][0], (h - list[i - 1][1]) * rise) : 0), o), []),
    LX = along(X),
    LZ = along(Z);
  const tri = (list) => {
    // whose tunnel is it: the bricks lie along it
    const c = list.map(([i, j]) => [X[i][0], y + rise * Math.max(X[i][1], Z[j][1]), Z[j][0]]),
      mi = list.reduce((s, [i]) => s + X[i][1], 0),
      mj = list.reduce((s, [, j]) => s + Z[j][1], 0);
    list.forEach(([i, j], k) => {
      pos.push(...c[k]);
      uv.push(...(mi > mj ? [Z[j][0] / 2, LX[i] / 2] : [X[i][0] / 2, LZ[j] / 2]));
    });
  };
  for (let i = 0; i + 1 < X.length; i++)
    for (let j = 0; j + 1 < Z.length; j++) {
      const up = X[i + 1][1] - X[i][1] > 0 === Z[j + 1][1] - Z[j][1] > 0,
        [a, b, c, d] = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]]; // prettier-ignore
      // (seen from below)
      if (up) (tri([a, b, c]), tri([a, c, d]));
      else (tri([a, b, d]), tri([b, c, d]));
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  still.add(new THREE.Mesh(g, lam({ map: tex, color: 0xb09c94 })));
}
const STONE = (k) => (x, y, z) => {
  const worn = 0.8 + 0.3 * chance(Math.round(x * 3), Math.round(y * 3 + z * 5));
  return new THREE.Color(0x8a8678).multiplyScalar(k * worn).toArray();
};
/** a band of dressed stone round the edge of an arch: from `a` to `b` (metres, level with each other), `rise` high, looking along `n`; `n` wedges of stone */
function arch(k, a, b, y, rise, wide = 0.42, deep = 0.2, stones = 13) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]),
    t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L],
    turn = Math.atan2(-t[1], t[0]),
    at = (i) => {
      const q = (i / stones) * Math.PI;
      return [(L / 2) * (1 - Math.cos(q)), rise * Math.sin(q)];
    };
  for (let i = 0; i < stones; i++) {
    const [s0, h0] = at(i),
      [s1, h1] = at(i + 1),
      s = (s0 + s1) / 2,
      long = Math.hypot(s1 - s0, h1 - h0) * 0.97;
    k.add(
      'plain',
      new THREE.BoxGeometry(long, deep, wide),
      STONE(0.85 + 0.25 * chance(i, Math.round(L))),
      [a[0] + t[0] * s, y + (h0 + h1) / 2 - deep * 0.32, a[1] + t[1] * s],
      [0, turn, Math.atan2(h1 - h0, s1 - s0), 'YXZ'].slice(0, 3),
    );
  }
}

const CELLAR = {
  x: [50, 102],
  z: [24, 52],
  xs: [[56, 60], [68, 72], [82, 86], [94, 98]], // prettier-ignore
  zs: [[30, 34], [48, 52]], // prettier-ignore
  y: 6.3,
  rise: 3.05,
};
const gaps = ([a, b], solid) => [[a, a], ...solid].map(([, q], i, l) => [q, l[i + 1]?.[0] ?? b]).filter(([p, q]) => q - p > 0.5);

function cellar(still, k, tex) {
  const C = CELLAR;
  vaults(still, tex.brick, C);
  // the arches' own stones, both ways
  for (const [p, q] of C.xs) for (const [a, b] of gaps(C.z, C.zs)) for (const x of [p + 0.16, q - 0.16]) arch(k, [x, a], [x, b], C.y, C.rise); // prettier-ignore
  for (const [p, q] of C.zs) for (const [a, b] of gaps(C.x, C.xs)) for (const z of [p + 0.16, q - 0.16]) arch(k, [a, z], [b, z], C.y, C.rise); // prettier-ignore
  // over the arches of the south side, where the aisle has a roof of boards: the wall they carry
  const M = lam({ map: tex.brick, color: 0xb09c94 });
  const wall = [],
    uv = [],
    top = 9.5;
  for (const [a, b] of gaps(C.x, C.xs))
    for (let i = 0; i < 12; i++) {
      const at = (j) => [a + ((b - a) * (1 - Math.cos((j / 12) * Math.PI))) / 2, C.y + C.rise * Math.sin((j / 12) * Math.PI)],
        [p, q] = [at(i), at(i + 1)];
      for (const [x, y] of [p, [q[0], top], [p[0], top], p, q, [q[0], top]]) {
        wall.push(x, y, 52);
        uv.push(x / 2, y / 2);
      }
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(wall, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  still.add(new THREE.Mesh(g, M));
  for (const [x0, x1] of C.xs)
    for (const [z0, z1] of C.zs) {
      const x = (x0 + x1) / 2,
        z = (z0 + z1) / 2;
      // the cap they spring from; and what the water has done to the bricks
      k.box('plain', 4.36, 0.34, 4.36, STONE(1), [x, C.y - 0.17, z]);
      k.box('plain', 4.2, 0.2, 4.2, STONE(0.8), [x, C.y - 0.44, z]);
      for (const [w, d] of [[4.04, 4.04]]) k.box('plain', w, 0.5, d, (px, py) => (py > 0 ? [0.16, 0.2, 0.16] : [0.07, 0.11, 0.09]), [x, 3.24, z]); // prettier-ignore
      k.box('plain', 4.06, 0.035, 4.06, 0xb8b49c, [x, 3.47, z]); // (the salt, where it stood longest)
    }
  // iron, from pillar to pillar
  for (const [z0, z1] of C.zs) for (const [a, b] of gaps(C.x, C.xs)) k.bar('plain', [a, C.y + 0.15, (z0 + z1) / 2], [b, C.y + 0.15, (z0 + z1) / 2], 0.07, IRON); // prettier-ignore
  for (const [x0, x1] of C.xs) k.bar('plain', [(x0 + x1) / 2, C.y + 0.15, 34], [(x0 + x1) / 2, C.y + 0.15, 48], 0.07, IRON);
  // where a rod goes into the stone there is a plate over it, with four bolts
  for (const [x0, x1] of C.xs)
    for (const [z0, z1] of C.zs) {
      const z = (z0 + z1) / 2,
        x = (x0 + x1) / 2;
      for (const s of [-1, 1]) {
        k.box('plain', 0.07, 0.62, 0.62, 0x4a4038, [x + s * 2.2, C.y + 0.15, z]);
        if (z1 < 50 || s < 0) k.box('plain', 0.62, 0.62, 0.07, 0x4a4038, [x, C.y + 0.15, z + (z1 < 50 ? s : -1) * 2.2]);
      }
    }
  // the face of the loft over the water: a beam along its edge, the ends of its joists, posts down into the water, and the line where it stood
  const face = 58;
  k.box('wood', 44, 0.34, 0.2, wood(0.72), [78, 5.86, face - 0.1]);
  for (let x = 57; x <= 99; x += 2) k.box('wood', 0.22, 0.24, 0.2, wood(0.5), [x, 5.56, face - 0.11]);
  for (let x = 58; x <= 86; x += 4) k.box('wood', 0.34, 2.9, 0.2, wood(0.6 + 0.12 * chance(x, 2)), [x, 4.3, face - 0.1]);
  k.box('plain', 32, 0.6, 0.05, (px, py) => (py > 0.1 ? [0.15, 0.19, 0.14] : [0.06, 0.1, 0.08]), [72, 3.3, face - 0.03]);
  k.box('plain', 32, 0.04, 0.07, 0xb8b49c, [72, 3.62, face - 0.035]);
}

/** the stair: a vault that goes down with it, in four steps, each on a rib of stone */
function stair(still, k, tex) {
  const M = lam({ map: tex.brick, color: 0xb09c94, side: THREE.DoubleSide });
  const tunnel = (x0, x1, z0, z1, y, rise) => {
    const pos = [],
      uv = [],
      N = 12;
    for (let i = 0; i < N; i++) {
      const at = (j) => [z0 + ((z1 - z0) * (1 - Math.cos((j / N) * Math.PI))) / 2, y + rise * Math.sin((j / N) * Math.PI)],
        [p, q] = [at(i), at(i + 1)],
        V = [[x0, ...p], [x1, ...p], [x1, ...q], [x0, ...p], [x1, ...q], [x0, ...q]]; // prettier-ignore
      for (const [x, z, h] of V) {
        pos.push(x, h, z);
        uv.push(x / 2, (z + h) / 2.6);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    still.add(new THREE.Mesh(g, M));
  };
  for (const [i, y] of [9.95, 8.95, 7.95, 6.95, 6.35].entries()) {
    const x0 = 30 + i * 4;
    tunnel(x0, x0 + 4, 38, 46, y, 1.85);
    arch(k, [x0 + 0.26, 38], [x0 + 0.26, 46], y - 0.06, 1.85, 0.5, 0.3, 11);
    for (const z of [38.1, 45.9]) k.box('plain', 0.46, 0.3, 0.26, STONE(0.95), [x0 + 0.24, y - 0.2, z]);
    if (i < 4) {
      // the piece of wall between this one and the next, over the lower arch
      const p = new THREE.Shape();
      p.moveTo(-4, y - 1);
      for (let j = 0; j <= 14; j++) p.lineTo(-4 * Math.cos((j / 14) * Math.PI), y - 1 + 1.85 * Math.sin((j / 14) * Math.PI));
      p.lineTo(4, y + 1.9);
      p.lineTo(-4, y + 1.9);
      const g = new THREE.ShapeGeometry(p),
        u = g.attributes.uv,
        a = g.attributes.position;
      for (let j = 0; j < u.count; j++) u.setXY(j, a.getX(j) / 2, a.getY(j) / 2);
      const m = new THREE.Mesh(g, M);
      m.position.set(x0 + 3.96, 0, 42); // (a hand's breadth before the step of the ceiling, which has the same face)
      m.rotation.y = -Math.PI / 2;
      still.add(m);
    }
  }
  tunnel(102, 109.99, 38, 44, 7.4, 1.95); // and the passage to the cold light (to the end of its walls: past them is the gallery)
  for (const x of [102.24, 106, 109.76]) arch(k, [x, 38], [x, 44], 7.34, 1.95, 0.46, 0.26, 9);
}

/** the dome: bricks in rings, twelve ribs of stone up to the ring of the hole, the shaft over it with the night in its slits */
function cistern(still, k, tex, map) {
  const D = DOME,
    pos = [],
    uv = [],
    idx = [],
    NA = 48,
    NR = 9;
  for (let j = 0; j <= NR; j++)
    for (let i = 0; i <= NA; i++) {
      const q = j / NR,
        r = D.eye + (D.r - D.eye) * (1 - (1 - q) ** 1.6),
        a = (i / NA) * Math.PI * 2;
      pos.push(D.x + Math.sin(a) * r, domeY(r), D.z + Math.cos(a) * r);
      uv.push((i / NA) * 40, q * 7);
      const v = j * (NA + 1) + i;
      if (i < NA && j < NR) idx.push(v, v + NA + 2, v + 1, v, v + NA + 1, v + NA + 2);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  still.add(new THREE.Mesh(g, lam({ map: tex.brick, color: 0x8898a4, side: THREE.DoubleSide })));
  for (let i = 0; i < 12; i++) {
    const a = ((i + 0.5) / 12) * Math.PI * 2,
      at = (r) => [D.x + Math.sin(a) * r, domeY(r) - 0.12, D.z + Math.cos(a) * r];
    for (let j = 0; j < 7; j++) k.bar('plain', at(D.eye + 0.2 + j * 1.62), at(D.eye + 0.2 + (j + 1) * 1.62), 0.46, STONE(0.8 + 0.1 * (j % 2)), 0.3);
  }
  const ring = (r, tube, y, c, flat = 1) => k.add('plain', new THREE.TorusGeometry(r, tube, 6, 40), c, [D.x, y, D.z], [Math.PI / 2, 0, 0], [1, 1, flat]);
  ring(D.eye + 0.08, 0.34, domeY(D.eye) - 0.02, STONE(1.15));
  ring(D.eye + 0.02, 0.1, domeY(D.eye) - 0.4, 0x9a6a2a);
  drum(still, k, tex);
  coping(k, map);
  // the shaft: stone, ten slits, the sky behind them
  const top = 23,
    foot = domeY(D.eye) - 0.1;
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2,
      p = [D.x + Math.sin(a) * 5.05, 0, D.z + Math.cos(a) * 5.05],
      w = 1.62;
    if (i % 2) k.add('plain', new THREE.BoxGeometry(w, top - foot, 0.5), STONE(0.75), [p[0], (top + foot) / 2, p[2]], [0, a, 0]);
    else {
      k.add('plain', new THREE.BoxGeometry(w, 2.2, 0.5), STONE(0.7), [p[0], foot + 1.1, p[2]], [0, a, 0]);
      k.add('plain', new THREE.BoxGeometry(w, 2.4, 0.5), STONE(0.7), [p[0], top - 1.2, p[2]], [0, a, 0]);
    }
  }
  ring(5, 0.3, foot + 2.2, STONE(0.9));
  k.bar('wood', [D.x - 5, 20, D.z], [D.x + 5, 20, D.z], 0.6, wood(0.5), 0.7); // what the bell hangs from
}

/**
 * the wall is built of squares and the dome is round: a drum of brick stands between them, on a ledge of stone well over every head, and the ribs come down on it.
 * Over the gate, the marks of the high waters
 */
function drum(still, k, tex) {
  const D = DOME,
    R = 13.8,
    foot = 9.5,
    top = domeY(R) + 0.1,
    M = lam({ map: tex.brick, color: 0x98a0a4, side: THREE.DoubleSide }),
    bricks = (g, u, v) => {
      const q = g.attributes.uv;
      for (let i = 0; i < q.count; i++) q.setXY(i, q.getX(i) * u, q.getY(i) * v);
      return g;
    };
  const wall = new THREE.Mesh(bricks(new THREE.CylinderGeometry(R, R, top - foot, 60, 1, true), 43, (top - foot) / 2), M);
  wall.position.set(D.x, (foot + top) / 2, D.z);
  still.add(wall);
  const N = 60;
  for (let i = 0; i < N; i++) {
    const a = ((i + 0.5) / N) * Math.PI * 2,
      at = (r, y) => [D.x + Math.sin(a) * r, y, D.z + Math.cos(a) * r];
    // (as wide as the ring is at its outer edge, every other one a hair lower: no dark wedge between two, and no two faces in one plane)
    k.box('plain', 1.7, 0.3, 2.5, STONE(0.86 + 0.2 * chance(i, 3)), at(R + 0.95, foot - 0.012 * (i % 2)), [0, a, 0]);
    k.box('plain', 1.5, 0.16, 0.5, STONE(0.7), at(R - 0.02, top - 0.12), [0, a, 0]);
    if (i % 5 === 2) k.box('plain', 0.62, 1.1, 0.5, STONE(1.05), at(R - 0.05, foot + 0.6), [0, a, 0]); // (a rib stands on it)
  }
  // over the gate: a wall of its own, an arch in it, and a board with the marks of the high waters
  const x = 137.96,
    over = new THREE.Mesh(bricks(new THREE.PlaneGeometry(10, 6.4), 5, 3.2), M);
  over.position.set(x, 8.2, D.z);
  over.rotation.y = -Math.PI / 2;
  still.add(over);
  arch(k, [x - 0.06, 36.3], [x - 0.06, 45.7], 5.1, 2.3, 0.3, 0.42, 15);
  k.box('plain', 0.24, 0.42, 10, STONE(1.05), [x - 0.08, 5.2, D.z]);
  k.box('wood', 0.08, 3.1, 0.62, wood(1.1), [x - 0.1, 9, D.z]);
  for (let i = 0; i < 12; i++) k.box('plain', 0.03, 0.035, i % 3 ? 0.2 : 0.42, 0x1c1612, [x - 0.16, 7.7 + i * 0.24, D.z - (i % 3 ? 0.2 : 0.09)]);
  k.box('plain', 0.03, 0.09, 0.56, 0xb02a1c, [x - 0.17, 10.2, D.z]);
}
/** a stone along every edge of the pool that is walked on: worn, no two alike */
function coping(k, map) {
  const S = map.cell;
  for (let z = 12; z <= 28; z++)
    for (let x = 54; x <= 70; x++) {
      if (map.kind(x, z) === 'wall') continue;
      const y = map.floor(x, z);
      if (y < 0.6) continue;
      for (const [dx, dz] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        // prettier-ignore
        if (map.kind(x + dx, z + dz) === 'wall' || map.floor(x + dx, z + dz) > y - 0.4) continue;
        const gallery = y > 5;
        k.box('plain', dx ? 0.42 : S * 0.985, gallery ? 0.24 : 0.14, dx ? S * 0.985 : 0.42, STONE((gallery ? 1.15 : 0.95) + 0.2 * chance(x + dx, z * 3 + dz)), [
          (x + 0.5 + dx * 0.5) * S - dx * 0.05,
          y - (gallery ? 0.08 : 0.03),
          (z + 0.5 + dz * 0.5) * S - dz * 0.05,
        ]);
      }
    }
}

/** what the water had covered: slime to the line it stood at, and on every step a pair of shoes, set down side by side, their toes to the water */
function drowned(still, k, map, tex) {
  const S = map.cell,
    C = [62, 20],
    HIGH = map.tide.levels[0][1],
    seen = [],
    weed = [],
    uv = [];
  for (let z = 11; z <= 29; z++)
    for (let x = 53; x <= 72; x++) {
      if (map.kind(x, z) !== 'wall' && map.kind(x, z) !== 'secret') {
        const f = map.floor(x, z);
        for (const [dx, dz] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          // prettier-ignore
          const w = map.kind(x + dx, z + dz) === 'wall' ? 9 : map.floor(x + dx, z + dz);
          if (w <= f + 0.05 || f >= HIGH) continue;
          const y1 = Math.min(HIGH, w),
            at = [(x + 0.5 + dx * 0.496) * S, (f + y1) / 2, (z + 0.5 + dz * 0.496) * S],
            [tx, tz] = [-dz * (S / 2), dx * (S / 2)];
          const corner = (s, y) => (weed.push(at[0] + tx * s, y, at[2] + tz * s), uv.push((x + z + s / 2) % 97, y / 2));
          (corner(1, f), corner(-1, f), corner(-1, y1), corner(1, f), corner(-1, y1), corner(1, y1));
          if (w > HIGH) k.box('plain', dx ? 0.05 : S, 0.05, dx ? S : 0.05, 0xa8a894, [at[0], HIGH + 0.05, at[2]]);
        }
        const r = Math.hypot(x - C[0], z - C[1]);
        if (r > 4.4 && r <= 5.7 && x - C[0] < 5.2 && f < 5) seen.push([x, z, f]);
      }
    }
  // what stood in the water is green, and still the same wall
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(weed, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  still.add(new THREE.Mesh(g, lam({ map: tex.brick, color: 0x3e6048, side: THREE.DoubleSide })));
  const LEATHER = [0x3a2418, 0x2a2224, 0x4a3420, 0x5a2a22];
  for (const [i, [x, z, f]] of seen.entries()) {
    const n = 1 + (chance(i, 4) > 0.45) + (chance(i, 5) > 0.75);
    for (let j = 0; j < n; j++) {
      const px = (x + 0.28 + 0.24 * j + 0.1 * chance(i, j)) * S,
        pz = (z + 0.3 + 0.4 * chance(i, j + 7)) * S,
        a = Math.atan2(DOME.x - px, DOME.z - pz) + 0.16 * (chance(i, j + 9) - 0.5),
        c = LEATHER[Math.floor(chance(i, j + 11) * 4)],
        size = 0.92 + 0.14 * chance(i, j + 13);
      for (const s of [-1, 1]) {
        k.place([px + Math.cos(a) * 0.1 * s, f, pz - Math.sin(a) * 0.1 * s], [0, a, 0], size);
        k.add('plain', new THREE.SphereGeometry(0.075, 7, 5), c, [0, 0.05, 0.09], [0, 0, 0], [0.85, 0.62, 1.5]);
        k.add('plain', new THREE.CylinderGeometry(0.052, 0.062, 0.13, 7, 1, true), c, [0, 0.1, -0.06]);
        k.box('plain', 0.1, 0.022, 0.29, 0x16100c, [0, 0.012, 0.04]);
      }
    }
  }
  k.place();
}

/** a man sold light: racks of dips under the roof, a counter with its scales, the wheel; on the loft the hoist's drum, on the desk one green lamp */
function stock(still, k, tex, map) {
  // under the shop's roof (over every head): four frames of candles, hung to dry. Each is one thing on its ropes, and comes down when it is shot (falls.js)
  for (const [i, { id, at }] of map.bones.filter((q) => q.look === 'rack').entries()) {
    const [x, y, z] = at,
      up = (px) => (px > 8 && px < 24 && z > 30 && z < 42 ? 16.6 : 14), // (the lantern bay lifts the roof over the middle of the room)
      r = new Kit({ crate_wood_a: tex.crate });
    r.breaks = { kind: id };
    for (const s of [-1, 1]) {
      r.bar('wood', [x + s * 1.9, y, z - 0.8], [x + s * 1.9, y, z + 0.8], 0.07, wood(0.6));
      for (const q of [-0.7, 0.7]) r.bar('plain', [x + s * 1.9, y, z + q], [x + s * 1.9, up(x + s * 1.9), z + q], 0.025, 0x8a7448);
    }
    for (let j = 0; j < 5; j++) dips(r, [x, y + 0.03, z - 0.64 + j * 0.32], 3.9, 13, 0.62, i * 31 + j * 7);
    still.add(r.group());
  }
  // the big ones, for ships and churches. Somebody has stood them on the floor on both sides of the boards behind the counter, and lit them: that is where the cupboard is
  for (const [x, h] of [
    [11.5, 0.62],
    [11.2, 0.36],
    [14.5, 0.5],
    [14.85, 0.7],
    [14.72, 0.3],
  ]) {
    const z = 28.12;
    k.add('plain', new THREE.CylinderGeometry(0.075, 0.1, h, 8), wax(1.1), [x, 8 + h / 2, z]);
    flame(k, [x, 8.03 + h, z], 2.2);
  }
  still.add(candleWheel({ crate_wood_a: tex.crate }, 1.6, [21.4, 13.2 - 1.2, 41], 3.05));
  // the loft: the drum the goods came up on
  k.add('wood', new THREE.CylinderGeometry(0.3, 0.3, 2.2, 12), wood(0.7), [78, 8.95, 58.6], [0, 0, Math.PI / 2]);
  for (const s of [-1, 1]) k.add('wood', new THREE.CylinderGeometry(0.5, 0.5, 0.12, 14), wood(0.55), [78 + s * 1.15, 8.95, 58.6], [0, 0, Math.PI / 2]);
  for (let i = 0; i < 7; i++) k.add('plain', new THREE.TorusGeometry(0.33, 0.045, 5, 14), 0x9a8458, [77.4 + i * 0.2, 8.95, 58.6], [0, Math.PI / 2, 0]);
  // its rope, over the aisle and through the arch to the rail in the middle
  k.bar('plain', [78, 9.25, 58.6], [77.4, 9.2, 53.6], 0.04, 0x9a8458);
  k.bar('plain', [77.4, 9.2, 53.6], [77, 9.16, 41.1], 0.04, 0x9a8458);
}

/** the jib over the pool: a beam from the wall, its brace, two wheels at the end of it, and the board the red hook is pinned to */
function jib(k, map, Q) {
  const [fx, fy, fz] = Q.foot,
    [ex, ey, ez] = Q.end,
    on = (t, y) => [fx + (ex - fx) * t, y, fz + 0.7 + (ez - fz - 0.7) * t];
  k.bar('wood', on(-0.02, fy + 0.3), on(1.06, ey + 0.3), 0.3, wood(0.66), 0.34);
  k.bar('wood', on(0, fy - 1.7), on(0.52, ey + 0.16), 0.22, wood(0.55));
  k.box('wood', 0.5, 3.4, 0.24, wood(0.6), [fx, fy - 0.9, 53.88]);
  for (const s of [-1, 1])
    k.add('plain', new THREE.CylinderGeometry(0.28, 0.28, 0.07, 14), IRON, [ex + s * 0.12, ey + 0.06, ez], [Math.PI / 2, 0, Math.atan2(ex - fx, ez - fz)]);
  const [hx, hy] = map.tide.plug.hook;
  k.box('wood', 1.5, 1.7, 0.12, wood(0.42), [hx, hy, 53.93]);
  for (const [x, y] of [[-0.6, 0.7], [0.6, 0.7], [-0.6, -0.7], [0.6, -0.7]]) k.ball('plain', 0.05, IRON, [hx + x, hy + y, 53.86], [1, 1, 0.5], 6); // prettier-ignore
  // an arrow somebody painted, so that it could be found
  for (const s of [-1, 1]) k.bar('plain', [hx + s * 0.42, hy + 1.45, 53.93], [hx, hy + 1.05, 53.93], 0.05, 0xc83020, 0.14);
}

/** what only this level has, into `still` */
export function chandleryPieces(W, map, still, T) {
  const tex = { brick: T('brick_warm_a'), crate: T('crate_wood_a') },
    k = new Kit({ crate_wood_a: tex.crate });
  cellar(still, k, tex);
  stair(still, k, tex);
  cistern(still, k, tex, map);
  drowned(still, k, map, tex);
  stock(still, k, tex, map);
  jib(k, map, W.plug);
  still.add(k.group());
}
