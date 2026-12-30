// THE THINGS OF THE SIGNAL HOUSE (2026-12-30, level 7), sculpted one by one: the dynamo, the iron beds, the lens cast for the lighthouse, the racks of relays, the fuse board, the
// knife switches, the aerial, the window with somebody in it. Each is drawn round its own foot; what moves or lights up is a piece of its own (signalview.js).
import * as THREE from 'three';
import { Kit, chance } from './props_quay.js';

const TAU = Math.PI * 2,
  T = (hex, k) => new THREE.Color(hex).multiplyScalar(k).toArray();
const IRON = 0x3c4350,
  BRASS = 0xc8963c,
  COPPER = 0xb8582c,
  GREEN = 0x3f6a5c,
  CREAM = 0xe6dcc0,
  GLASS = 0xa8e8d0,
  RED = 0xa8322a,
  DARK = 0x241c22,
  INK = 0x1a0f10;
/** the colours of the three fuses, by their key */
export const FUSE = Object.freeze({ brass: BRASS, iron: 0x9fb4d0, bell: 0x60f0d8 });
/** how high the dynamo's shaft lies, and metres from one socket of the board to the next */
export const SHAFT = 1.55,
  SOCKET = 1.3;
const up = (hex, h) => (_x, y) => T(hex, 0.62 + 0.6 * Math.max(0, Math.min(1, y / h)));
const lathe = (k, m, prof, c, at, rot, n = 20) =>
  k.add(
    m,
    new THREE.LatheGeometry(
      prof.map(([r, y]) => new THREE.Vector2(r, y)),
      n,
    ),
    c,
    at,
    rot,
  );
const ring = (k, r, t, c, at, rot = [0, 0, 0], n = 30, m = 'plain') => k.add(m, new THREE.TorusGeometry(r, t, 8, n), c, at, rot);
const cyl = (k, r, h, c, at, rot, n = 14, m = 'plain') => k.add(m, new THREE.CylinderGeometry(r, r, h, n), c, at, rot);

/** the dynamo: its shaft along x, the big wheel at +x. About 4 m long, 3 high */
export function dynamo(k) {
  const y = SHAFT;
  k.box('plain', 4.6, 0.28, 2.0, up(IRON, 0.3), [0, 0.14, 0]);
  for (const x of [-2, -1, 0, 1, 2]) for (const z of [-0.88, 0.88]) cyl(k, 0.06, 0.1, BRASS, [x, 0.32, z], undefined, 6);
  // the yoke: a thick ring standing across the shaft, ribbed
  for (const x of [-0.75, -0.45, -0.15]) ring(k, 1.12, 0.17, (_x, q) => T(GREEN, 0.8 + 0.3 * Math.max(0, q)), [x, y, 0], [0, Math.PI / 2, 0], 36);
  for (const x of [-0.98, 0.08]) ring(k, 1.14, 0.055, BRASS, [x, y, 0], [0, Math.PI / 2, 0], 36);
  for (const z of [-0.8, 0.8])
    k.tube(
      'plain',
      [
        [-0.45, 0.28, z * 1.15],
        [-0.45, 0.6, z * 1.1],
        [-0.45, 0.95, z * 1.25],
      ],
      0.17,
      GREEN,
      6,
      10,
    );
  // four field coils, wound
  for (let i = 0; i < 4; i++) {
    const a = (i * TAU) / 4 + 0.785,
      c = Math.cos(a),
      s = Math.sin(a);
    for (let j = 0; j < 7; j++)
      ring(k, 0.27 - 0.006 * j, 0.035, j % 2 ? COPPER : 0xd8783c, [-0.45, y + s * (0.93 - j * 0.055), c * (0.93 - j * 0.055)], [Math.PI * 1.5 - a, 0, 0], 18);
  }
  for (const s of [-1, 1]) {
    k.box('plain', 0.3, 0.12, 0.2, DARK, [-1.4, y, 0.36 * s]);
    k.tube(
      'plain',
      [
        [-1.4, y, 0.46 * s],
        [-1.5, y - 0.4, 0.7 * s],
        [-1.6, 0.3, 0.75 * s],
      ],
      0.035,
      COPPER,
      8,
      6,
    );
  }
  // the bearings, with their oil cups
  for (const x of [-1.95, 0.75]) {
    k.sheet(
      'plain',
      8,
      1,
      (u, v) => [x + (v - 0.5) * 0.3, u < 0.5 ? 0.28 + u * 2 * (y - 0.05) : 0.28 + (1 - u) * 2 * (y - 0.05), (u - 0.5) * (1.1 - 0.75 * Math.sin(u * Math.PI))],
      GREEN,
    );
    k.box('plain', 0.28, y - 0.2, 0.36, up(GREEN, 1.6), [x, 0.28 + (y - 0.2) / 2, 0]);
    k.box('plain', 0.3, 0.3, 0.8, GREEN, [x, 0.42, 0]);
    cyl(k, 0.24, 0.3, GREEN, [x, y, 0], [0, 0, Math.PI / 2], 18);
    cyl(k, 0.17, 0.33, BRASS, [x, y, 0], [0, 0, Math.PI / 2], 18);
    lathe(
      k,
      'plain',
      [
        [0, 0],
        [0.05, 0],
        [0.09, 0.08],
        [0.09, 0.2],
        [0, 0.22],
      ],
      BRASS,
      [x, y + 0.22, 0],
    );
  }
}

/** what turns in it, about x: the armature, its copper bars, the commutator, the shaft, the wheel. The middle of the shaft is at 0 */
export function rotor(k) {
  const y = 0;
  cyl(k, 0.44, 1.1, (_x, _y, z) => T(0x8a4a30, 0.8 + z), [-0.45, y, 0], [0, 0, Math.PI / 2], 24);
  for (let i = 0; i < 22; i++)
    k.box(
      'plain',
      1.12,
      0.03,
      0.05,
      i % 2 ? COPPER : 0xe08a48,
      [-0.45, y + 0.445 * Math.cos((i * TAU) / 22), 0.445 * Math.sin((i * TAU) / 22)],
      [(i * TAU) / 22, 0, 0],
    );
  cyl(k, 0.24, 0.42, COPPER, [-1.4, y, 0], [0, 0, Math.PI / 2], 24);
  for (let i = 0; i < 16; i++)
    k.box('plain', 0.43, 0.012, 0.015, DARK, [-1.4, y + 0.243 * Math.cos((i * TAU) / 16), 0.243 * Math.sin((i * TAU) / 16)], [(i * TAU) / 16, 0, 0]);
  cyl(k, 0.1, 4.3, 0x9aa2ac, [0.1, y, 0], [0, 0, Math.PI / 2], 14);
  // the wheel: a heavy rim, six bent arms
  ring(k, 1.36, 0.13, (_x, q) => T(RED, 0.8 + 0.3 * Math.max(0, q)), [1.55, y, 0], [0, Math.PI / 2, 0], 44);
  ring(k, 1.36, 0.05, BRASS, [1.7, y, 0], [0, Math.PI / 2, 0], 44);
  cyl(k, 0.25, 0.42, RED, [1.55, y, 0], [0, 0, Math.PI / 2], 18);
  cyl(k, 0.14, 0.52, BRASS, [1.55, y, 0], [0, 0, Math.PI / 2], 14);
  for (let i = 0; i < 6; i++) {
    const a = (i * TAU) / 6 + 0.3,
      p = (r, d) => [1.55, y + r * Math.cos(a + d), r * Math.sin(a + d)];
    k.tube('plain', [p(0.2, 0), p(0.6, 0.16), p(1, 0.16), p(1.28, 0)], 0.075, RED, 8, 8);
  }
}

/** what its brushes throw when it works hard */
export function brushfire(k) {
  const y = SHAFT;
  for (const s of [-1, 1])
    for (let i = 0; i < 5; i++)
      k.tube(
        'glow',
        [
          [-1.4, y + 0.1, 0.27 * s],
          [-1.35 + 0.1 * chance(i, s), y + 0.3 + 0.1 * i, (0.3 + 0.12 * i) * s],
          [-1.5 + 0.3 * chance(i, 3), y + 0.4 + 0.14 * i, (0.5 + 0.1 * i) * s],
        ],
        0.012,
        0xc8f4ff,
        5,
        4,
      );
}

/** an iron bed, two metres along z, the head at -z. `made`: tucked in; else slept in */
export function bed(k, seed = 0, made = true) {
  const w = 0.46,
    c = [0x5a6a7e, 0x7a4a48, 0x4e6654][seed % 3];
  for (const [z, h] of [
    [-1, 1.12],
    [1, 0.8],
  ]) {
    k.tube(
      'plain',
      [
        [-w, 0, z],
        [-w, h - 0.18, z],
        [-w + 0.14, h - 0.02, z],
        [0, h + 0.05, z],
        [w - 0.14, h - 0.02, z],
        [w, h - 0.18, z],
        [w, 0, z],
      ],
      0.026,
      0x4a5260,
      22,
      8,
    );
    k.bar('plain', [-w, 0.42, z], [w, 0.42, z], 0.03, 0x4a5260);
    for (let i = 1; i < 6; i++) {
      const x = -w + (i * 2 * w) / 6;
      k.bar('plain', [x, 0.42, z], [x, h - 0.03 - 0.12 * Math.abs(x / w), z], 0.018, 0x4a5260);
    }
    for (const x of [-w, w]) k.ball('plain', 0.045, BRASS, [x, h - 0.12, z]);
  }
  for (const x of [-w, w]) k.bar('plain', [x, 0.36, -1], [x, 0.36, 1], 0.035, 0x4a5260);
  const soft = (u, v, h, wide) => {
    const a = Math.min(1, Math.min(u, 1 - u) * 7),
      b = Math.min(1, Math.min(v, 1 - v) * 9);
    return h * Math.sqrt(Math.max(0, 1 - (1 - a) ** 2)) * Math.sqrt(Math.max(0, 1 - (1 - b) ** 2));
  };
  k.sheet(
    'plain',
    16,
    18,
    (u, v) => [(u - 0.5) * 0.92, 0.36 + soft(u, v, 0.2), (v - 0.5) * 1.94],
    (u) => T(0xd8d0ba, 0.75 + 0.3 * Math.min(1, u * 3)),
  );
  k.sheet('plain', 16, 12, (u, v) => [(u - 0.5) * 0.62, 0.52 + soft(u, v, 0.15) - 0.03 * Math.sin(v * 3), -0.9 + v * 0.36], 0xf0e8d4);
  // the blanket, over both edges
  k.sheet(
    'plain',
    30,
    18,
    (u, v) => {
      const x = (u - 0.5) * 1.75,
        over = Math.max(0, Math.abs(x) - 0.47),
        r = made ? 0 : 0.06 * Math.sin(v * 9 + u * 7) + 0.05 * Math.sin(u * 15),
        z = made ? -0.42 + v * 1.4 : 0.02 + v * 0.95 + 0.18 * u;
      return [Math.sign(x) * Math.min(0.49 + 0.02 * Math.sin(v * 22 + u), Math.abs(x)), 0.585 - over * 1.05 + Math.max(0, r), z];
    },
    (u, v) => T(v < 0.12 ? 0xe8e0cc : c, 0.8 + 0.2 * Math.sin(v * 40 + u * 3) * 0.4 + (Math.abs(u - 0.5) > 0.29 ? -0.22 : 0)),
  );
  // a locker by the head of it, and what its owner kept there
  const Z = -0.86,
    X = seed % 2 ? 0.75 : -0.75;
  k.box('wood', 0.42, 0.5, 0.4, [0.5, 0.37, 0.26], [X, 0.29, Z]);
  k.box('wood', 0.48, 0.035, 0.46, [0.66, 0.5, 0.35], [X, 0.56, Z]);
  k.box('wood', 0.34, 0.38, 0.02, [0.62, 0.46, 0.32], [X, 0.28, Z + 0.205]);
  k.ball('plain', 0.022, BRASS, [X + 0.12, 0.3, Z + 0.225], undefined, 8);
  if (seed % 3 === 0) {
    k.box('plain', 0.17, 0.22, 0.02, 0x6a4a2c, [X - 0.06, 0.68, Z], [-0.2, 0.25, 0]);
    k.box('plain', 0.12, 0.165, 0.022, 0xd8c8a0, [X - 0.06, 0.68, Z + 0.003], [-0.2, 0.25, 0]);
    k.ball('plain', 0.03, DARK, [X - 0.055, 0.7, Z + 0.016], [1, 1.15, 0.2], 8);
    k.ball('plain', 0.05, DARK, [X - 0.055, 0.63, Z + 0.024], [1, 0.8, 0.15], 8);
  } else if (seed % 3 === 1) {
    lathe(k, 'plain', [[0.05, 0], [0.055, 0.02], [0.055, 0.16], [0.02, 0.2], [0.018, 0.27], [0, 0.27]], 0x2e4a3a, [X + 0.05, 0.575, Z - 0.04], undefined, 12); // prettier-ignore
    k.add('plain', new THREE.CylinderGeometry(0.035, 0.03, 0.08, 12), 0xb8c4c0, [X - 0.1, 0.615, Z + 0.06]);
  } else {
    for (let i = 0; i < 3; i++) k.box('plain', 0.24 - i * 0.03, 0.045, 0.17, [0x7a3a30, 0x3a4a62, 0x8a7a4a][i], [X, 0.6 + i * 0.046, Z], [0, 0.3 * i - 0.2, 0]);
    k.add('plain', new THREE.TorusGeometry(0.035, 0.005, 5, 12), BRASS, [X - 0.05, 0.722, Z], [Math.PI / 2, 0, 0]);
    k.add('plain', new THREE.TorusGeometry(0.035, 0.005, 5, 12), BRASS, [X + 0.035, 0.722, Z], [Math.PI / 2, 0, 0]);
  }
  // boots where somebody took them off: side by side, kicked apart, one gone over, or none
  const way = seed % 4;
  for (const s of way === 3 ? [] : [0, 1]) {
    const x = [0.1 + s * 0.2, -0.32 + s * 0.55, 0.62 + s * 0.12][way],
      z = [0, 0.05 - s * 0.16, -0.5 + s * 0.3][way],
      turn = [0.08 * (seed % 3) - 0.08, 0.9 - s * 1.5, 1.35 + s * 0.3][way],
      over = way === 1 && s,
      put = (a, y, c) => {
        const q = over ? [y, a + 0.07] : [a, y];
        return [x + q[0] * Math.cos(turn) + c * Math.sin(turn), q[1], 1.22 + z - q[0] * Math.sin(turn) + c * Math.cos(turn)];
      };
    k.sheet('plain', 10, 6, (u, v) => put(0.055 * Math.cos(u * TAU), 0.02 + v * 0.27, 0.06 * Math.sin(u * TAU)), 0x3a2a24);
    k.ball('plain', 0.07, 0x3a2a24, put(0, 0.05, 0.1), [0.85, 0.7, 1.5], undefined);
  }
}

/**
 * the spare lens of the lighthouse on its chains: a beehive of glass, its foot at y = 0, 2.7 high; `h` more of chain. Round its waist eight bull's eyes, each a boss in five
 * rings that stand further out toward the middle; above and under them the prisms, tilted like the slats of a shutter, closing to a crown and to a skirt
 */
export function lens(k, h) {
  const glass = (t, hi = 0) => T(GLASS, 0.34 + 0.75 * t + hi),
    prism = (y, r, tilt, i) =>
      k.add(
        'plain',
        new THREE.CylinderGeometry(r - 0.075, r + 0.075, 0.115, 40, 1, true),
        (x, q, z) => glass(0.25 + 0.55 * Math.abs(Math.sin(Math.atan2(z, x) * 4 + i * 0.9)) + (q > 0 ? 0.22 : 0)),
        [0, y, 0],
        tilt < 0 ? [Math.PI, 0, 0] : [0, 0, 0],
      );
  for (let i = 0; i < 6; i++) prism(1.86 + i * 0.13, 1.12 - 0.012 * i - 0.022 * i * i, 1, i);
  for (let i = 0; i < 4; i++) prism(0.72 - i * 0.13, 1.12 - 0.02 * i - 0.022 * i * i, -1, i);
  k.add('plain', new THREE.CylinderGeometry(1.0, 1.0, 1.02, 32, 1, true), glass(0.08), [0, 1.29, 0]);
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) * TAU) / 8,
      at = (r) => [r * Math.cos(a), 1.29, r * Math.sin(a)],
      turn = [0, Math.PI / 2 - a, 0];
    for (let r = 0; r < 5; r++)
      k.add(
        'plain',
        new THREE.TorusGeometry(0.42 - r * 0.07, 0.036, 4, 22),
        (x, y) => glass(0.3 + 0.16 * r + 0.3 * Math.max(0, (x + y) * 2)),
        at(1.0 + r * 0.028),
        turn,
      );
    k.add('plain', new THREE.SphereGeometry(0.115, 14, 8), (x, y) => glass(1.1, x + y > 0.09 ? 0.9 : 0), at(1.11), turn, [1, 1, 0.55]);
    const b = (i * TAU) / 8,
      up = [[1.16, 0.75], [1.2, 1.29], [1.16, 1.83], [1.1, 2.1], [0.92, 2.36], [0.56, 2.6]].map(([r, y]) => [r * Math.cos(b), y, r * Math.sin(b)]); // prettier-ignore
    k.tube('plain', up, 0.034, BRASS, 14, 6);
    k.tube('plain', [[1.16, 0.76], [1.1, 0.5], [0.9, 0.26], [0.76, 0.1]].map(([r, y]) => [r * Math.cos(b), y, r * Math.sin(b)]), 0.034, BRASS, 8, 6); // prettier-ignore
  }
  for (const [y, r, t] of [
    [0.78, 1.16, 0.045],
    [1.8, 1.16, 0.045],
    [2.6, 0.58, 0.06],
    [0.06, 0.78, 0.075],
  ])
    ring(k, r, t, BRASS, [0, y, 0], [Math.PI / 2, 0, 0], 40);
  lathe(k, 'plain', [[0.6, 2.6], [0.5, 2.78], [0.24, 2.9], [0.12, 3.06], [0.16, 3.14], [0, 3.2]], BRASS, [0, 0, 0], undefined, 24); // prettier-ignore
  for (let i = 0; i < Math.ceil(h / 0.17); i++) ring(k, 0.075, 0.024, 0x565e6a, [0, 3.28 + i * 0.17, 0], [0, (i % 2) * 1.57, 0], 10);
}

const TIERS = 9,
  // what stands on each shelf of a rack: relays, valves, a row of dials, a field of plugs with their cords
  shelfOf = (seed, r) => (chance(seed, r * 3) < 0.42 ? 'relays' : ['valves', 'dials', 'plugs', 'valves', 'relays'][Math.floor(chance(seed + 4, r) * 5)]),
  valveAt = (seed, r, i) => shelfOf(seed, r) === 'valves' && chance(seed + r, i) > 0.2;
/** the light in a valve or behind a dial, one shape for all of them, 2 high and 2 wide: glass, with the fire low in it, and silver at its head. Its colours are in its corners */
export function filament() {
  const at = [
      [0.55, -1, [0.3, 0.1, 0.04]],
      [0.82, -0.72, [0.85, 0.3, 0.08]],
      [0.9, -0.35, [1.25, 0.66, 0.2]],
      [0.88, -0.05, [1.35, 1, 0.52]],
      [0.9, 0.2, [1.2, 0.62, 0.2]],
      [0.86, 0.5, [0.8, 0.34, 0.12]],
      [0.62, 0.78, [0.55, 0.5, 0.46]],
      [0, 0.9, [0.8, 0.8, 0.78]],
    ],
    g = new THREE.LatheGeometry(
      at.map(([r, y]) => new THREE.Vector2(r, y)),
      12,
    ),
    p = g.attributes.position,
    c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) c.set(at[i % at.length][2], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}
/** where the valves of rack `seed` stand, in its own space: [x, y, z] */
export function valvesOf(seed) {
  const out = [];
  for (let r = 0; r < TIERS; r++)
    for (let i = 0; i < 9; i++) if (valveAt(seed, r, i)) for (const f of [1, -1]) out.push([(-0.8 + i * 0.2) * f, 0.44 + r * 0.4, 0.15 * f]);
  return out;
}
/** and the middles of its dials */
export function dialsOf(seed) {
  const out = [];
  for (let r = 0; r < TIERS; r++)
    if (shelfOf(seed, r) === 'dials') for (let i = 0; i < 4; i++) for (const f of [1, -1]) out.push([(-0.69 + i * 0.46) * f, 0.45 + r * 0.4, 0.2515 * f]);
  return out;
}
/** a rack of relays, 2 m wide, 3.9 high, the same from both sides: what goes over here by the row */
export function rack(tex, seed = 0) {
  const k = new Kit(tex),
    H = 3.9;
  k.shade = (_x, y) => 0.62 + 0.38 * Math.min(1, y / 1.1);
  for (const x of [-0.96, 0.96]) k.box('plain', 0.08, H - 0.1, 0.52, up(IRON, 3), [x, (H - 0.1) / 2, 0]);
  k.box('plain', 1.84, H - 0.5, 0.03, 0x16151b, [0, H / 2, 0]);
  k.box('plain', 2, 0.09, 0.58, up(IRON, 0.1), [0, H - 0.1, 0]);
  for (const f of [1, -1]) k.box('plain', 0.5, 0.12, 0.02, BRASS, [0, H - 0.1, 0.295 * f]);
  for (let r = 0; r < TIERS; r++) {
    const y = 0.25 + r * 0.4,
      what = shelfOf(seed, r);
    k.box('plain', 1.86, 0.04, 0.5, IRON, [0, y, 0]);
    for (const f of [1, -1]) {
      if (what === 'dials' || what === 'plugs') k.box('plain', 1.84, 0.34, 0.04, what === 'dials' ? 0x2c4a44 : 0x4a2a20, [0, y + 0.2, 0.2 * f]);
      if (what === 'dials')
        for (let i = 0; i < 4; i++) {
          const x = (-0.69 + i * 0.46) * f,
            a = 0.9 - 1.8 * chance(seed + r, i);
          cyl(k, 0.135, 0.04, BRASS, [x, y + 0.2, 0.225 * f], [Math.PI / 2, 0, 0], 12);
          cyl(k, 0.112, 0.045, CREAM, [x, y + 0.2, 0.228 * f], [Math.PI / 2, 0, 0], 12);
          // (seven fine strokes in a fan over a needle on its pin: with three fat ones and a red hand it was a face, two eyes and a mouth)
          for (let n = 0; n < 7; n++) {
            const q = (n - 3) * 0.27,
              r0 = n % 3 ? 0.124 : 0.106;
            const m = (r0 + 0.14) / 2;
            // (flat: only its face is ever seen, and there are hundreds of them)
            k.add(
              'plain',
              new THREE.PlaneGeometry(n > 5 ? 0.016 : 0.009, 0.14 - r0),
              n > 5 ? RED : DARK,
              [x + m * Math.sin(q) * f, y + 0.125 + m * Math.cos(q), 0.257 * f],
              [0, f > 0 ? 0 : Math.PI, -q],
            );
          }
          k.bar('plain', [x - 0.02 * Math.sin(a), y + 0.105, 0.256 * f], [x + 0.115 * Math.sin(a), y + 0.125 + 0.115 * Math.cos(a), 0.256 * f], 0.0065, DARK);
          k.box('plain', 0.03, 0.03, 0.01, DARK, [x, y + 0.125, 0.256 * f], [0, 0, 0.78]);
        }
      for (let i = 0; i < 9; i++) {
        const x = (-0.8 + i * 0.2) * f,
          q = chance(seed + r, i);
        if (what === 'plugs') {
          for (const v of [0.12, 0.27]) k.box('plain', 0.05, 0.05, 0.02, BRASS, [x, y + v, 0.225 * f], [0, 0, 0.78]);
          if (q > 0.62 && i < 7) {
            const to = x + (0.2 + 0.4 * chance(i, seed)) * f;
            k.tube(
              'plain',
              [
                [x, y + 0.27, 0.22 * f],
                [x, y + 0.2, 0.3 * f],
                [(x + to) / 2, y - 0.1 - 0.1 * q, 0.32 * f],
                [to, y + 0.05, 0.3 * f],
                [to, y + 0.12, 0.22 * f],
              ],
              0.014,
              [RED, 0xb8923e, 0x4a6a8a][i % 3],
              8,
              4,
            );
          }
        } else if (valveAt(seed, r, i)) {
          k.box('plain', 0.1, 0.06, 0.1, 0x3a2018, [x, y + 0.05, 0.15 * f]);
          lathe(
            k,
            'plain',
            [
              [0.036, 0.05],
              [0.05, 0.1],
              [0.052, 0.2],
              [0.034, 0.25],
              [0.008, 0.29],
            ],
            (_x, v) => T(v > 0.225 ? 0xa8b2b6 : v < 0.07 ? 0x1c1e26 : 0x424c54, 1),
            [x, y + 0.03, 0.15 * f],
            undefined,
            7,
          );
        } else if (what === 'relays' && q > 0.08) {
          const tall = q > 0.8 ? 0.28 : 0.2;
          k.box('plain', 0.14, tall, 0.18, q > 0.55 ? 0x4a2620 : q > 0.3 ? 0x24262e : 0x3a4440, [x, y + 0.02 + tall / 2, 0.13 * f]);
          k.box('plain', 0.055, 0.055, 0.04, q > 0.3 ? COPPER : BRASS, [x, y + 0.14, 0.235 * f], [0, 0, Math.PI / 4]);
          if (q < 0.3) k.box('plain', 0.09, 0.035, 0.012, CREAM, [x, y + 0.055, 0.225 * f]);
        }
      }
    }
  }
  for (const f of [1, -1])
    for (let i = 0; i < 4; i++) {
      const x = (0.55 + 0.1 * i) * f * (seed % 2 ? 1 : -1);
      k.tube(
        'plain',
        [
          [x, 0.3 + 0.8 * chance(i, seed), 0.24 * f],
          [x + 0.09 * (chance(i, seed + 1) - 0.5), 1.35, 0.32 * f],
          [x + 0.05 - 0.17 * chance(i, seed + 2), 2.0, 0.36 * f],
          [x + 0.12 * (chance(i, seed + 3) - 0.4), 2.7, 0.32 * f],
          [x + 0.02, 3.25, 0.29 * f],
          [x, 3.75, 0.29 * f],
        ],
        0.017,
        [RED, DARK, 0x8a7a4a][i % 3],
        9,
        5,
      );
    }
  const g = k.group();
  g.traverse((o) => o.isMesh && (o.userData.solid = true));
  return g;
}

/** the fuse board: a slab of veined marble in a brass frame, its face to +z, three empty places `SOCKET` metres apart */
export function board(k) {
  k.box('plain', 4.5, 2.2, 0.1, 0x2c2a30, [0, 1.75, -0.02]);
  k.sheet(
    'plain',
    30,
    16,
    (u, v) => [(u - 0.5) * 4.3, 0.75 + v * 2, 0.05],
    (u, v) => T(0x3e504c, 0.86 + 0.16 * Math.sin(u * 19 + 6 * Math.sin(v * 7 + u * 5))),
  );
  for (const [x0, x1, y0, y1] of [
    [-2.22, 2.22, 0.7, 0.7],
    [-2.22, 2.22, 2.8, 2.8],
    [-2.22, -2.22, 0.7, 2.8],
    [2.22, 2.22, 0.7, 2.8],
  ])
    k.bar('plain', [x0, y0, 0.05], [x1, y1, 0.05], 0.09, BRASS);
  Object.values(FUSE).forEach((c, i) => {
    const x = (i - 1) * SOCKET;
    for (const y of [1.0, 1.72]) {
      cyl(k, 0.17, 0.16, CREAM, [x, y, 0.13], [Math.PI / 2, 0, 0], 20);
      // a plate with its screw, and two sprung jaws that lean outward at the lips (two upright bars were a pause button)
      k.box('plain', 0.2, 0.12, 0.03, 0x7a5c28, [x, y, 0.22]);
      k.ball('plain', 0.028, DARK, [x, y, 0.236], [1, 1, 0.5], 8);
      for (const s of [-1, 1]) {
        k.box('plain', 0.028, 0.15, 0.12, BRASS, [x + s * 0.112, y, 0.28]);
        k.box('plain', 0.028, 0.15, 0.07, BRASS, [x + s * 0.13, y, 0.36], [0, s * 0.6, 0]);
      }
    }
    ring(k, 0.13, 0.02, c, [x, 1.36, 0.08], undefined, 20);
    ring(k, 0.105, 0.025, BRASS, [x, 2.02, 0.07], undefined, 18);
    cyl(k, 0.21, 0.07, BRASS, [x, 2.42, 0.08], [Math.PI / 2, 0, 0], 24);
    cyl(k, 0.18, 0.075, CREAM, [x, 2.42, 0.085], [Math.PI / 2, 0, 0], 24);
  });
  for (const x of [-SOCKET, 0, SOCKET])
    k.tube(
      'plain',
      [
        [x, 2.8, 0],
        [x * 0.8, 3.2, -0.02],
        [x * 0.3, 4.1, -0.03],
      ],
      0.045,
      DARK,
      8,
      7,
    );
}
/** a fuse in its place, round the middle of the socket: a tube of porcelain, two caps, the light in its waist */
export function fuse(k, c) {
  cyl(k, 0.1, 0.62, 0xf0e4c4, [0, 0, 0.27]);
  for (const y of [-0.34, 0.34]) cyl(k, 0.115, 0.13, c, [0, y, 0.27]);
  cyl(k, 0.103, 0.1, c, [0, 0, 0.27], undefined, 14, 'glow');
}
const flat = (pts) => {
  const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  return new THREE.ShapeGeometry(s);
};
const smoothClosed = (pts, n = 80) =>
  new THREE.CatmullRomCurve3(
    pts.map(([x, y]) => new THREE.Vector3(x, y, 0)),
    true,
    'centripetal',
  )
    .getPoints(n)
    .map((p) => [p.x, p.y]);

/** her window: `w` wide, its sill at 0, `h` high, seen from +z: lamplight, a table, a set with its valves, a kettle. Who sits there: herShape */
export function herWindow(k, { w = 3.4, h = 2.3, arch = 0.5, faces = 1 } = {}) {
  const top = (x) => h - arch + arch * Math.sqrt(Math.max(0, 1 - (x / (w / 2)) ** 2)),
    N = 28;
  k.sheet(
    'glow',
    N,
    10,
    (u, v) => {
      const x = (u - 0.5) * w;
      return [x, v * top(x), 0];
    },
    (u, v) => T(0xffb648, 0.55 + 0.9 * Math.exp(-(((u - 0.42) * 2.6) ** 2 + ((v - 0.62) * 2.2) ** 2))),
  );
  const ink = INK,
    at = (g, z = 0.03) => k.add('plain', g, ink, [0, 0, z], undefined, [faces, 1, 1]);
  // the table, the key, the set with its valves, a kettle with steam, a cup
  k.add('plain', new THREE.BoxGeometry(2.05, 0.09, 0.05), ink, [faces * 0.62, 0.42, 0.04]);
  k.add('plain', new THREE.BoxGeometry(0.2, 0.06, 0.05), ink, [faces * 0.72, 0.49, 0.045]);
  k.add('plain', new THREE.BoxGeometry(0.52, 0.72, 0.05), ink, [faces * 1.28, 0.82, 0.04]);
  for (const [x, y] of [
    [1.14, 1.0],
    [1.3, 1.0],
    [1.44, 1.0],
  ])
    k.ball('glow', 0.035, 0xffe8a0, [faces * x, y, 0.075], [1, 1.4, 0.4], 8);
  ring(k, 0.1, 0.012, 0xffd070, [faces * 1.28, 0.72, 0.075], undefined, 20, 'glow');
  at(
    flat(
      smoothClosed(
        [
          [-1.34, 0.42],
          [-1.36, 0.6],
          [-1.22, 0.74],
          [-1.06, 0.6],
          [-0.96, 0.7],
          [-0.99, 0.56],
          [-1.05, 0.42],
        ],
        40,
      ),
    ),
  );
  k.add('plain', new THREE.BoxGeometry(0.62, 0.05, 0.04), ink, [faces * -1.2, 0.41, 0.035]);
  k.add('plain', new THREE.BoxGeometry(0.06, 0.42, 0.04), ink, [faces * -1.2, 0.2, 0.035]);
  // frame and bars of iron, wire in the glass
  const rim = Array.from({ length: 25 }, (_, i) => {
    const x = (i / 24 - 0.5) * w;
    return [x, top(x), 0.08];
  });
  k.tube('plain', [[-w / 2, 0, 0.08], [-w / 2, 0.9, 0.08], ...rim, [w / 2, 0.9, 0.08], [w / 2, 0, 0.08]], 0.085, IRON, 60, 8);
  k.box('plain', w + 0.5, 0.14, 0.36, 0x6a6470, [0, -0.06, 0.12]);
  for (const x of [-w / 6, w / 6]) k.bar('plain', [x * 1.75, 0, 0.1], [x * 1.75, top(x * 1.75), 0.1], 0.05, IRON);
  k.bar('plain', [-w / 2, h - arch - 0.02, 0.1], [w / 2, h - arch - 0.02, 0.1], 0.05, IRON);
}

/** somebody at the key, with headphones on: a black shape against that light */
export function herShape(k, faces = 1) {
  const ink = INK,
    at = (g, z = 0.03) => k.add('plain', g, ink, [0, 0, z], undefined, [faces, 1, 1]);
  // the person: back, bun, headphones, brow, nose, chin, a hand on the key
  at(
    flat(
      smoothClosed([
        [-0.62, 0],
        [-0.6, 0.45],
        [-0.46, 0.86],
        [-0.28, 1.04],
        [-0.17, 1.12],
        [-0.19, 1.2],
        [-0.3, 1.24],
        [-0.38, 1.36],
        [-0.33, 1.5],
        [-0.2, 1.53],
        [-0.1, 1.6],
        [0.03, 1.62],
        [0.13, 1.55],
        [0.165, 1.44],
        [0.17, 1.38],
        [0.225, 1.29],
        [0.175, 1.265],
        [0.175, 1.21],
        [0.15, 1.15],
        [0.05, 1.11],
        [0.03, 1.03],
        [0.16, 0.93],
        [0.24, 0.7],
        [0.42, 0.54],
        [0.66, 0.6],
        [0.73, 0.55],
        [0.66, 0.5],
        [0.44, 0.43],
        [0.26, 0.4],
        [0.25, 0],
      ]),
    ),
  );
  ring(k, 0.2, 0.022, ink, [faces * -0.045, 1.42, 0.05], [0, Math.PI / 2.6, 0], 18);
  cyl(k, 0.085, 0.05, 0x54302a, [faces * -0.03, 1.37, 0.06], [Math.PI / 2, 0, 0], 16);
}

/** the aerial: a coil on an eight-sided frame, 3.6 m, hung by its top (y = 0 there); and its wire, which glows when the set is alive */
/** her on her feet, come to the glass, one palm flat on it; `k` stands at the sill, she faces whoever looks */
export function herStanding(k) {
  const at = (pts, z = 0.03, n = 90) => k.add('plain', flat(smoothClosed(pts, n)), INK, [0, 0, z]);
  // coat, shoulders, neck, face, the knot of hair on top
  at([
    [-0.5, 0],
    [-0.47, 0.42],
    [-0.52, 0.78],
    [-0.46, 0.98],
    [-0.3, 1.07],
    [-0.12, 1.12],
    [-0.1, 1.2],
    [-0.17, 1.3],
    [-0.19, 1.44],
    [-0.14, 1.56],
    [-0.07, 1.61],
    [-0.1, 1.68],
    [-0.06, 1.76],
    [0.03, 1.77],
    [0.09, 1.7],
    [0.07, 1.61],
    [0.14, 1.56],
    [0.19, 1.44],
    [0.17, 1.3],
    [0.1, 1.2],
    [0.12, 1.12],
    [0.3, 1.07],
    [0.46, 0.96],
    [0.5, 0.74],
    [0.45, 0.42],
    [0.48, 0],
  ]);
  // the arm that is up: elbow out, wrist, and the hand against the glass with its fingers spread
  at([[0.36, 1.0], [0.5, 0.98], [0.66, 0.8], [0.74, 0.82], [0.79, 1.12], [0.7, 1.13], [0.66, 0.98], [0.5, 0.8], [0.36, 0.72]], 0.045, 50); // prettier-ignore
  k.ball('plain', 0.075, INK, [0.745, 1.18, 0.055], [1, 1.15, 0.3], 12);
  for (const [a, l] of [
    [-0.62, 0.13],
    [-0.27, 0.19],
    [-0.02, 0.21],
    [0.22, 0.19],
    [0.75, 0.14],
  ])
    k.bar('plain', [0.745 + 0.05 * Math.sin(a), 1.2 + 0.05 * Math.cos(a), 0.06], [0.745 + l * Math.sin(a), 1.2 + l * Math.cos(a), 0.06], 0.036, INK);
  // the headphones, pushed back off one ear, and their wire
  k.add('plain', new THREE.TorusGeometry(0.2, 0.02, 6, 20, Math.PI), INK, [0, 1.44, 0.05]);
  k.ball('plain', 0.06, INK, [-0.205, 1.41, 0.05], [0.8, 1.2, 0.4], 10);
  k.ball('plain', 0.06, INK, [0.225, 1.33, 0.05], [0.8, 1.2, 0.4], 10);
  k.tube('plain', [[-0.21, 1.36, 0.06], [-0.3, 1.1, 0.06], [-0.6, 0.8, 0.06], [-1.0, 0.62, 0.06], [-1.25, 0.7, 0.06]], 0.012, INK, 14, 4); // prettier-ignore
}
/** a wall in the open gets its coping, a rain pipe and what is nailed to it: `from` .. `to` along x, its face looking along `n` (+1 or -1 in z), `h` high */
export function yardWall(k, from, to, z, n, h) {
  const L = to - from;
  for (let i = 0; i < L / 0.8; i++)
    k.box(
      'plain',
      0.78,
      0.13,
      0.62,
      T(0x6a6e7c, 0.85 + 0.3 * chance(i, z)),
      [from + 0.4 + i * 0.8, h + 0.05 + 0.012 * chance(i, 5), z - n * 0.16],
      [0, 0, 0.02 * (chance(i, 7) - 0.5)],
    );
  const x = to - 1.7,
    f = z + n * 0.13;
  k.tube('plain', [[x, h, f], [x, 0.5, f], [x + 0.02, 0.22, f + n * 0.05], [x + 0.05, 0.12, f + n * 0.24]], 0.075, 0x3e4a50, 12, 9); // prettier-ignore
  k.box('plain', 0.34, 0.26, 0.26, 0x46545a, [x, h - 0.16, f]);
  for (const y of [0.9, 2.1, 3.2]) k.box('plain', 0.24, 0.07, 0.12, IRON, [x, y, z + n * 0.08]);
  // the wires to the house run along it on porcelain
  for (let i = 0; i < 3; i++) {
    const q = from + 1 + i * 3.6;
    k.box('wood', 0.1, 0.5, 0.1, [0.5, 0.36, 0.26], [q, h - 0.62, z + n * 0.09]);
    for (const y of [0.45, 0.7])
      lathe(
        k,
        'plain',
        [
          [0, 0],
          [0.05, 0.01],
          [0.055, 0.06],
          [0.03, 0.08],
          [0.04, 0.12],
          [0, 0.14],
        ],
        CREAM,
        [q, h - y - 0.08, z + n * 0.18],
        undefined,
        10,
      );
  }
  for (const y of [0.45, 0.7])
    k.tube(
      'plain',
      Array.from({ length: 13 }, (_, i) => [from + 1 + i * 0.6, h - y - 0.02 - 0.1 * Math.sin(((i % 6) / 6) * Math.PI), z + n * 0.19]),
      0.014,
      DARK,
      36,
      4,
    );
}
export function aerial(k) {
  const P = (r, i) => [r * Math.sin(((i + 0.5) * TAU) / 8), -1.75 + r * Math.cos(((i + 0.5) * TAU) / 8)];
  for (let i = 0; i < 4; i++) {
    const a = P(1.78, i),
      b = P(1.78, i + 4);
    k.bar('wood', [a[0], a[1], 0], [b[0], b[1], 0], 0.12, [1.1, 0.8, 0.6]);
  }
  for (let i = 0; i < 8; i++)
    for (let t = 0; t < 9; t += 2) {
      const a = P(1.68 - t * 0.09, i);
      cyl(k, 0.035, 0.1, CREAM, [a[0], a[1], 0.06], [Math.PI / 2, 0, 0], 8);
    }
  k.ball('plain', 0.17, BRASS, [0, -1.75, 0.02], [1, 1, 0.8], 14);
}
export function aerialWire(k) {
  const P = (r, i) => [r * Math.sin(((i + 0.5) * TAU) / 8), -1.75 + r * Math.cos(((i + 0.5) * TAU) / 8)];
  for (let t = 0; t < 9; t++)
    for (let i = 0; i < 8; i++) {
      const a = P(1.68 - t * 0.09, i),
        b = P(1.68 - t * 0.09, i + 1);
      k.bar('glow', [a[0], a[1], 0.09], [b[0], b[1], 0.09], 0.028, 0xffffff);
    }
}

/** a string of porcelain bells, hung from y = 0 down */
export function insulators(k, n = 6, at = [0, 0, 0]) {
  for (let i = 0; i < n; i++)
    lathe(
      k,
      'plain',
      [
        [0.03, 0],
        [0.05, -0.05],
        [0.15, -0.1],
        [0.16, -0.13],
        [0.06, -0.12],
        [0.05, -0.2],
      ],
      (_x, y) => T(i % 2 ? 0xe8e4d8 : 0xc8d8d0, 0.8 - y),
      [at[0], at[1] - i * 0.2, at[2]],
      undefined,
      16,
    );
}

/** a knife switch as high as a man, on its slate: { group, lamp, lever, turn(used, dt), live }, as a wall switch is (levelmesh.js): the origin 1.35 m over the floor, +z into the
 * room. `live` = null, or whether it is in, when somebody else knows better than the switch itself (the breaker throws itself out: signalview.js) */
export function knifeSwitch() {
  const group = new THREE.Group(),
    k = new Kit({}),
    b = new Kit({}),
    y = -0.5;
  k.box('plain', 1.16, 1.76, 0.06, BRASS, [0, 0, 0.0]);
  k.box('plain', 1.06, 1.66, 0.12, 0x35323a, [0, 0, 0.02]);
  for (const x of [-0.25, 0.25])
    for (const q of [y, 0.4]) {
      cyl(k, 0.1, 0.12, CREAM, [x, q, 0.12], [Math.PI / 2, 0, 0], 14);
      for (const s of [-0.045, 0.045]) k.box('plain', 0.03, 0.14, 0.16, BRASS, [x + s, q, 0.22]);
    }
  for (const x of [-0.25, 0.25])
    k.tube(
      'plain',
      [
        [x, 0.5, 0.1],
        [x * 1.1, 0.8, 0.12],
        [x * 0.5, 1.3, 0.06],
        [x * 0.4, 2.2, 0.05],
        [x * 0.4, 4.6, 0.05],
      ],
      0.035,
      DARK,
      14,
      6,
    );
  for (const q of [1.45, 2.3, 3.2, 4.1]) k.box('plain', 0.34, 0.07, 0.09, BRASS, [0, q, 0.05]); // (clips: the wires go up the wall and through the roof)
  group.add(k.group());
  // the blades turn about their lower jaws: up into the others is in
  for (const x of [-0.25, 0.25]) b.box('plain', 0.05, 1.0, 0.12, COPPER, [x, 0.5, 0]);
  b.box('plain', 0.62, 0.09, 0.1, 0x3a2a24, [0, 1.0, 0]);
  cyl(b, 0.055, 0.34, RED, [0, 1.0, 0.2], [Math.PI / 2, 0, 0], 14);
  b.ball('plain', 0.085, RED, [0, 1.0, 0.4], [1, 1, 1], 12);
  const lever = b.group();
  lever.position.set(0, y, 0.22);
  group.add(lever);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 8), new THREE.MeshBasicMaterial({ color: 0xff4a3a }));
  lamp.position.set(0, 0.66, 0.1);
  group.add(lamp);
  let a = 1.05;
  const r = {
    group,
    lamp,
    lever,
    live: null,
    turn(used, dt) {
      const to = (r.live ?? used) ? 0 : 1.05;
      a += (to - a) * Math.min(1, dt * 14);
      lever.rotation.x = a;
    },
  };
  lever.rotation.x = a;
  return r;
}
/** one socket of the board, `i` = 0..2, for the switch that stands `off` metres to the left of its place: the fuse comes into it, its bulb lights, the needle over it swings */
export function socket(i, off) {
  const group = new THREE.Group(),
    at = new THREE.Group(),
    k = new Kit({}),
    n = new Kit({}),
    c = Object.values(FUSE)[i];
  at.position.set(off + (i - 1) * SOCKET, 0.01, -0.1);
  fuse(k, c);
  const f = k.group(),
    lamp = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 8), new THREE.MeshBasicMaterial({ color: 0xff4a3a }));
  lamp.position.set(0, 0.66, 0.12);
  n.bar('plain', [0, -0.03, 0], [0, 0.15, 0], 0.016, RED);
  const lever = n.group();
  lever.position.set(0, 1.02, 0.13);
  f.visible = false;
  at.add(f, lamp, lever);
  group.add(at);
  let s = 0;
  return {
    group,
    lamp,
    lever,
    turn(used, dt) {
      s = used ? Math.min(1, s + dt * 3) : 0;
      f.visible = used;
      f.position.z = 0.35 * (1 - Math.min(1, s * 2)) ** 2;
      lever.rotation.z = 0.9 - 1.6 * (1 - (1 - s) ** 3) + (used ? 0.05 * Math.sin(s * 40) * (1 - s) : 0);
    },
  };
}
