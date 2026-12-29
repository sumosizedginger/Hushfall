// THE FERRY TERMINAL'S SET PIECES (2026-12-29, level 6): the table buildWorks reads (quayworks.js WORKS) and what only this level has, put up by `ferryPieces`: the motor
// cars that never got aboard, the green line the sea leaves on every wall of the low quay, the ship herself over the roof of her car deck, the winch, the words over the
// doors. The first daylight of the game: the sun stands low in the east, behind the ship, and comes in flat over the water. In metres; a window's wall is in cells.
import * as THREE from 'three';
import { Kit, chance } from './props_quay.js';
import { wordBoard } from './works_market.js';
import { lettering } from './models_quay.js';
import { bas } from './models.js';
import { motorcar } from './motorcars.js';
import { valise } from './ferryrooms.js';
import { mergeStatic } from './merge.js';

const HALL = { w: 1.5, h: 2.3, sill: 4.1, bars: [3, 4], far: 24 },
  SHED = { w: 1.5, h: 1.9, sill: 3.7, bars: [3, 3], far: 16 },
  CABIN = { w: 1.5, h: 1.7, sill: 6.6, bars: [3, 3], far: 8 },
  SHIP = { w: 1.5, h: 1.7, sill: 3.9, bars: [2, 2], far: 12 };
const POSTERS = [['orrin', 22], ['light', 24.6], ['home', 27.2], ['orrin', 44], ['home', 46.6], ['light', 49.2]]; // prettier-ignore
// cases that never got as far as a shelf: [x, y, z, how it lies, which]
const DROPPED = [
  [13, 2.5, 47.6, 0.4, 3], [14.1, 2.5, 48.6, 2.1, 9], [12.2, 2.5, 49.3, 1.2, 14], [21, 2.5, 46.8, 2.7, 22], [30.5, 2.5, 45, 0.2, 31],
  [41.6, 2.5, 46.9, 1.7, 5], [46.8, 2.5, 41.2, 0.8, 17], [51.2, 2.5, 47.8, 2.4, 28], [33.2, 2.5, 74.6, 1.1, 40], [34.4, 2.5, 83, 0.3, 44],
]; // prettier-ignore
export const FERRY = {
  windows: [
    ...[14, 28].map((z) => [[27, z], [-1, 0], 'east', HALL]), // the hall looks down on the quay, and the sun looks into the hall
    ...[31, 36, 39].map((x) => [[x, 35], [0, 1], 'quay', SHED]),
    ...[41, 47].map((x) => [[x, 7], [0, -1], 'dawn', CABIN]),
    ...[20, 26].map((z) => [[56, z], [1, 0], 'west', { w: 1.7, h: 2.3, sill: 3.2, bars: [2, 2], far: 12 }]),
    ...[17, 23, 29].map((z) => [[68, z], [-1, 0], 'east', SHIP]),
  ], // prettier-ignore
  sun: { color: [1, 0.74, 0.36], power: 9, sky: [0.62, 0.78, 0.6], glow: 2.2 },
  braces: [
    { at: [6, 70], to: [44, 70], n: [0, -1], step: 5 },
    { at: [28, 72], to: [98, 72], n: [0, 1], step: 5 },
    { at: [28, 86], to: [98, 86], n: [0, -1], step: 5 },
  ],
  roofs: [
    { box: [5.7, 17.7, 54.3, 70.3], y: 10, loft: true, rise: 5.4, axis: 'z', chimney: [14, 30], vane: true, over: 0.5 }, // the hall
    { box: [27.7, 70.35, 98.3, 86.3], y: 8, loft: true, rise: 3.6, axis: 'x', chimney: [40, 82], over: 0.5 }, // the shed
    { box: [79.7, 5.7, 98.3, 16], y: 9, loft: true, rise: 1.8, axis: 'x', over: 0.4 }, // the winch cabin
    { box: [101.7, 69.8, 108.3, 84.3], y: 5, rise: 1.1, axis: 'z', over: 0.3 }, // the lean-to over the drain, behind the quay wall
  ],
  dawn: { dir: [0.96, -0.24], wide: 1.1, high: 52 }, // (morning by the ship: orange low on the water behind her)
  lampPower: 1.7,
  // (only in the baked picture: the morning that falls through the glass along the roof of the hall)
  glows: [
    { at: [16, 7.4, 36], color: 0xb8d8d0, power: 130, reach: 26 },
    { at: [44, 7.4, 34], color: 0xffc888, power: 190, reach: 26 },
    { at: [30, 7.4, 56], color: 0xffd8a0, power: 150, reach: 28 },
  ],
  luggage: true, // the racks that go over are full of cases, not of ledgers
  heroes: [{ kind: 'clock', at: [37, 8.4, 26.1], r: 1.05, yaw: 0 }],
  pictures: [
    { kind: 'chart', at: [6, 4.4, 40], n: [1, 0], w: 6.6, lamp: 26 }, // where the line goes: read by everybody who waited
    // under the gallery, along the whole of the queue: what the line promised
    ...POSTERS.map(([kind, x]) => ({ kind, at: [x, 3.95, 26], n: [0, 1], w: 1.5, lamp: 26 })),
    ...[['light', 21], ['orrin', 24], ['home', 40]].map(([kind, x]) => ({ kind, at: [x, 4.5, 70], n: [0, -1], w: 1.6, lamp: 26 })), // prettier-ignore
    { kind: 'ghost', at: [28, 7.05, 79], n: [1, 0], w: 9, text: 'UNCLAIMED', lamp: 0, color: 0xe8dcc0, seed: 9 },
    { kind: 'storm', at: [6, 4.2, 58], n: [1, 0], w: 4.6, lamp: 26 },
    { kind: 'ghost', at: [56, 7.6, 36.2], n: [1, 0], w: 7.5, text: 'ORRIN', lamp: 0, color: 0xf0e2c4, seed: 3 }, // painted on the hall for whoever came in from the sea
  ],
  trim: {
    cornice: [[6, 18, 54, 70]],
    trusses: [
      ...[27.5, 39.5, 50.5, 61].map((z) => ({ a: [6, z], b: [54, z], y: 8.7, h: 1 })),
      ...[40, 54, 68, 82].map((x) => ({ a: [x, 72], b: [x, 86], y: 7, h: 0.7 })),
    ],
  },
  board: [53.985, 6, 35.4],
  bunting: [],
  life: {
    perches: [
      [62, 0.05, 46],
      [84, 0.05, 60],
      [96, 0.05, 30],
      [104.6, 0.5, 34],
      [118, 11.6, 44],
      [30, 15.5, 44],
    ],
    aloft: 10,
    over: [84, 46, 30],
    smoke: [
      [125, 19.4, 50, 0.9, 0x6a6a60],
      [14, 16.4, 30, 0.5, 0x8a8a80],
    ],
  },
  words: [
    { text: 'TICKETS', at: [37, 6.4, 26.1], n: [0, 1], px: 0.1 },
    { text: 'BOARDING', at: [53.86, 8.3, 45], n: [-1, 0], px: 0.13 },
    { text: 'LUGGAGE', at: [89, 7.15, 69.94], n: [0, -1], px: 0.1 },
    { text: 'WINCH', at: [89, 8.4, 16.1], n: [0, 1], px: 0.085 },
  ],
  shafts: false, // (a slab of lit air in every arch hid the sea behind it: springsea.js)
  // how the motor cars look (motorcars.js), in the order of the map's `motors`, which says where they stand; on the cells the map calls `solid`
  cars: [
    { paint: 0x8a3a30, sunk: true, tilt: [0.03, -0.05], load: true },
    { paint: 0x3f6a66, sunk: true, tilt: [-0.03, 0.04], flat: true },
    { paint: 0xb8923e, sunk: true, tilt: [0.02, 0.06], flat: true },
    { paint: 0x4a5478, sunk: true, tilt: [-0.02, -0.04], door: true },
    { paint: 0x9a4632, load: true },
    { paint: 0x4e6a52 },
  ],
  ship: { west: 112, x: [113, 137], z: [27, 67], deck: 2.5, roof: 8.5, gap: [44, 50] },
  winch: [93, 5.5, 7],
  wake: { winch: 'winch' }, // (shipwake.js)
  hill: { x: 28, y: 2.5, z: [73.6, 84.2], high: 3.1 },
  pillars: [35, 41, 47].flatMap((x) => [17, 28].map((z) => [x, z, 4])),
  even: [35, 41, 47].flatMap((x) => [17, 28].map((z) => [x, z, x, z])), // (as high as each other: a lantern stands on every one)
  dropped: DROPPED, // in the hall and on the way down to the boat
  dryStair: true, // no puddle hangs down a stair
};

const BRICK = 0x8a5a48,
  IRON = 0x3a3c42,
  CREAM = 0xe8dcc0,
  RUST = 0x8a4a2c,
  tint = (hex, k = 1) => new THREE.Color(hex).multiplyScalar(k).toArray(),
  wood = (k) => () => [1.02 * k, 0.84 * k, 0.66 * k];

/** how high the sea has been: weed and slime on every wall that stands on ground it covers, ragged along its top */
function greenLine(k, map) {
  const S = map.cell,
    R = map.tide.rect,
    high = map.tide.levels[2][1],
    shut = new Set([...(map.windows ?? []).map((w) => w.at.join()), ...map.secrets.filter((s) => s.panel).map((s) => s.panel.join())]);
  for (let z = R[1]; z <= R[3]; z++)
    for (let x = R[0]; x <= R[2]; x++) {
      const y = map.floor(x, z);
      if (!['floor', 'outdoor'].includes(map.kind(x, z)) || map.sectorAt(x, z) >= 0 || y > high - 0.15) continue;
      for (const [a, b] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        // prettier-ignore
        if (map.kind(x + a, z + b) !== 'wall' || (shut.has(x + a + ',' + (z + b)) && y > 0.2)) continue;
        const top = (u) => {
          const w = (a ? z : x) + u;
          return Math.max(0.08, high - y - 0.12 + 0.13 * Math.sin(w * 2.7) + 0.09 * Math.sin(w * 7.1 + x) - 0.1);
        };
        const mx = (x + 0.5 + a * 0.4925) * S,
          mz = (z + 0.5 + b * 0.4925) * S;
        k.sheet(
          'plain',
          5,
          4,
          (u, v) => [mx + (b ? (u - 0.5) * (S - 0.012) : 0), y + 0.01 + v * top(u), mz + (a ? (u - 0.5) * (S - 0.012) : 0)],
          (u, v) => {
            const n = 0.72 + 0.5 * chance(Math.round(u * 5) + x * 5 + z, Math.round(v * 4) + z * 3);
            return (v > 0.9 ? [0.36, 0.38, 0.16] : v > 0.6 ? [0.17, 0.24, 0.1] : [0.09, 0.14, 0.1]).map((q) => q * n);
          },
        );
      }
    }
}

/** her side to the quay: plates in long strakes, lapped and riveted, red under the water, black over it, a cream band; portholes that have wept rust for a hundred years */
function side(k, Q) {
  const [z0, z1] = [Q.z[0] - 1, Q.z[1] + 1],
    holes = [
      [Q.gap[0], Q.gap[1], Q.deck - 0.1, Q.roof],
      ...FERRY.windows
        .filter((w) => w[0][0] === 56)
        .map(([[, z], , , o]) => [z * 2 + 1 - o.w / 2 - 0.12, z * 2 + 1 + o.w / 2 + 0.12, o.sill - 0.12, o.sill + o.h + 0.12]),
    ],
    rows = [-1.2, -0.35, 0.15, 1.05, 1.95, 2.85, 3.75, 4.65, 5.7, 6.6, 7.5, 8.05, Q.roof + 0.75],
    at = (y, lap) => Q.west - 0.055 - 0.022 * lap - (y > Q.roof - 0.5 ? 0.1 : 0),
    paint = (y, z, row) => {
      const c = y < 0.15 ? 0x7a2e22 : y < 7.5 ? 0x232c33 : y < 8.05 ? 0xb4502e : CREAM,
        n = chance(Math.round(z * 1.7), row * 5),
        streak = Math.max(0, chance(Math.round(z * 2.4), 91) - 0.62) * 1.7 * Math.max(0, Math.sin((y - 0.3) * 0.42));
      return tint(c, 0.82 + 0.3 * n).map((v, i) => v + ([0.36, 0.16, 0.07][i] - v) * Math.min(0.85, streak + (y < 0.7 ? 0.3 * n : 0)));
    };
  rows.slice(0, -1).forEach((lo, r) => {
    const hi = rows[r + 1],
      cuts = [z0, z1, ...holes.filter((h) => h[2] < hi && h[3] > lo).flatMap(([a, b]) => [a, b])].sort((a, b) => a - b);
    for (let i = 0; i + 1 < cuts.length; i += 2) {
      const [a, b] = [cuts[i], cuts[i + 1]],
        n = Math.max(1, Math.round((b - a) / 0.42));
      k.sheet(
        'plain',
        n,
        4,
        (u, v) => [at(lo + (hi - lo) * v, r % 2), lo + (hi - lo) * v, a + (b - a) * u],
        (u, v) => paint(lo + (hi - lo) * v, a + (b - a) * u, r),
      );
      if (hi < 8) for (let z = a + 0.3; z < b - 0.1; z += 0.6) k.ball('plain', 0.028, () => tint(0x3a444a), [at(hi, 1) - 0.008, hi - 0.06, z], [0.5, 1, 1], 5); // the rivets
    }
    // (a window's own rows: the plates over and under it)
    for (const [a, b, y0, y1] of holes.slice(1))
      for (const [p, q] of [
        [lo, Math.min(hi, y0)],
        [Math.max(lo, y1), hi],
      ])
        if (y0 < hi && y1 > lo && q - p > 0.02)
          k.sheet(
            'plain',
            4,
            2,
            (u, v) => [at(p, r % 2), p + (q - p) * v, a + (b - a) * u],
            (u, v) => paint(p + (q - p) * v, a + (b - a) * u, r),
          );
  });
  // two rubbing timbers the length of her, and the portholes between
  for (const y of [2.9, 6.55])
    for (const [a, b] of [
      [z0, Q.gap[0]],
      [Q.gap[1], z1],
    ])
      k.box('wood', 0.14, 0.2, b - a, wood(0.55), [Q.west - 0.1, y, (a + b) / 2]);
  for (let z = z0 + 2.2; z < z1 - 1; z += 2.7) {
    if (z > Q.gap[0] - 1 && z < Q.gap[1] + 1) continue;
    const lit = chance(Math.round(z), 8) > 0.6,
      x = Q.west - 0.12;
    k.add('plain', new THREE.TorusGeometry(0.3, 0.055, 8, 22), 0xa8803c, [x, 7.05, z], [0, Math.PI / 2, 0]);
    k.add(lit ? 'glow' : 'plain', new THREE.CylinderGeometry(0.28, 0.28, 0.03, 20), lit ? 0xf0b860 : 0x182428, [x + 0.02, 7.05, z], [0, 0, Math.PI / 2]);
    for (const d of [-0.18, 0, 0.16])
      k.sheet(
        'plain',
        1,
        5,
        (u, v) => [Q.west - 0.084, 6.45 - v * (1.1 + 1.6 * chance(z, d)), z + d + (u - 0.5) * 0.09 * (1 - 0.8 * v)],
        (_u, v) => [0.42 - 0.2 * v, 0.19 - 0.06 * v, 0.08],
      );
  }
  // the mouth she takes her cars in by: a frame of heavy iron, painted to be seen, and the two chains her ramp came down on
  const [a, b] = Q.gap;
  for (const z of [a, b])
    for (let i = 0; i < 9; i++) k.box('plain', 0.26, 0.68, 0.34, i % 2 ? 0x2a2826 : 0xd0a040, [Q.west - 0.12, Q.deck + 0.32 + i * 0.68, z]);
  k.box('plain', 0.3, 0.42, b - a + 0.5, 0x3a4248, [Q.west - 0.13, Q.roof - 0.15, (a + b) / 2]);
}

/** the board of sailings in the hall: every line of it says the same, and the last one was never changed */
function board(k, g, at) {
  const [x, y, z] = [0, 0, 0],
    turn = -Math.PI / 2;
  k.place(at, [0, turn, 0]);
  k.box('wood', 6.4, 2.7, 0.14, wood(0.42), [x, y, z + 0.07]);
  for (const s of [-1, 1]) {
    k.box('wood', 6.7, 0.16, 0.24, wood(0.85), [x, y + s * 1.4, z + 0.1]);
    k.box('wood', 0.16, 2.9, 0.24, wood(0.85), [x + s * 3.28, y, z + 0.1]);
  }
  const words = new THREE.Group();
  lettering(words, 'SAILINGS', bas({ color: 0xf0d8a0 }), 0.92, 0, 0.075);
  for (const [i, t] of ['THE ISLES', 'MERROW', 'HARBOUR', 'PETREL'].entries()) {
    const row = new THREE.Group();
    lettering(row, t, bas({ color: CREAM }), 0, 0, 0.042);
    row.position.set(1.7, 0.42 - i * 0.44, 0);
    const end = new THREE.Group();
    lettering(end, i < 3 ? 'HELD' : 'LAST', bas({ color: i < 3 ? 0xe07850 : 0x8ad0b0 }), 0, 0, 0.042);
    end.position.set(-2, 0.42 - i * 0.44, 0);
    words.add(row, end);
    k.box('plain', 5.9, 0.02, 0.02, 0x8a6a3a, [x, y + 0.24 - i * 0.44, z + 0.15]);
  }
  words.position.set(at[0] - 0.16, at[1], at[2]);
  words.rotation.y = turn + Math.PI;
  k.place();
  g.add(words);
}

/** the ship over her car deck: the hull down to the water, a white house on it, the bridge, one tall funnel, boats that were never lowered */
function ship(k, g, Q) {
  const [x0, x1] = Q.x,
    [z0, z1] = Q.z,
    hull = (_x, y) => (y < 0.1 ? tint(RUST, 0.8) : y < 0.45 ? tint(CREAM, 0.7) : tint(0x26343c, 1.1));
  side(k, Q);
  // the bow: it runs out past the wall to the north and comes to an edge
  for (const s of [-1, 1])
    k.sheet(
      'plain',
      10,
      8,
      (u, v) => {
        const wide = ((x1 - x0) / 2 + 1) * (1 - u ** 1.8);
        return [(x0 + x1) / 2 + s * wide * (0.72 + 0.28 * v), -1.2 + v * (Q.roof - 0.4 + 1.2 + 1.4 * u * u), z0 - 1 - 15 * u - 2 * v * u];
      },
      (_u, v) => (v > 0.96 ? tint(CREAM) : hull(0, -1.2 + v * 9.4)),
    );
  const house = (a, b, c, d, lo, hi, win) => {
    k.box('plain', b - a, hi - lo, d - c, (_x, y) => tint(CREAM, 0.86 + 0.05 * y), [(a + b) / 2, (lo + hi) / 2, (c + d) / 2]);
    k.box('plain', b - a + 0.7, 0.14, d - c + 0.7, tint(0x9a6a42, 0.8), [(a + b) / 2, hi + 0.07, (c + d) / 2]);
    for (let z = c + 1.2; z < d - 0.8; z += 1.9)
      for (const [x, s] of [
        [a, -1],
        [b, 1],
      ])
        k.box(win && chance(Math.round(z), 3) > 0.7 ? 'glow' : 'plain', 0.06, 0.8, 1.1, win && chance(Math.round(z), 3) > 0.7 ? 0xe8b060 : 0x24343a, [
          x + s * 0.02,
          (lo + hi) / 2 + 0.25,
          z,
        ]);
    for (let x = a + 1.2; x < b - 0.8; x += 1.9)
      for (const [z, s] of [
        [c, -1],
        [d, 1],
      ])
        k.box('plain', 1.1, 0.8, 0.06, 0x24343a, [x, (lo + hi) / 2 + 0.25, z + s * 0.02]);
  };
  house(x0 + 1.6, x1 - 1.6, z0 + 3, z1 - 3, Q.roof + 0.5, Q.roof + 3.3, true);
  house(x0 + 4, x1 - 4, z0 + 4, z0 + 12, Q.roof + 3.4, Q.roof + 6, false); // the bridge
  // the upper deck under both, from her side to her far side and from the bow to the stern: from the crane one looks down on it
  k.box('plain', x1 - Q.west + 0.2, 0.1, z1 - z0 + 0.6, (x) => tint(0x9a7a58, 0.62 + 0.16 * (Math.abs(x * 3 - Math.round(x * 3)) < 0.1 ? 0 : 1)), [
    (x1 + Q.west) / 2,
    Q.roof + 0.09,
    (z0 + z1) / 2,
  ]);
  // rails round the edge of the roof
  for (const x of [x0 - 0.6, x1 + 0.6]) {
    for (const y of [0.95, 1.35]) k.bar('plain', [x, Q.roof + y, z0 - 0.5], [x, Q.roof + y, z1 + 0.5], 0.05, CREAM);
    for (let z = z0; z <= z1; z += 2.5) k.bar('plain', [x, Q.roof - 0.1, z], [x, Q.roof + 1.4, z], 0.05, CREAM);
  }
  // the funnel, raked back; the band of the line on it
  const at = [(x0 + x1) / 2, Q.roof + 3.3, 50];
  k.place(at, [0.1, 0, 0]);
  const F = (r, h, y, c) =>
    k.add('plain', new THREE.CylinderGeometry(r, r, h, 20), (_x, _y, q) => tint(c, 0.9 + 0.12 * Math.sin(q * 3)), [0, y, 0], [0, 0, 0], [0.8, 1, 1.15]);
  F(2.3, 5.4, 2.7, 0xb4502e);
  F(2.33, 1.3, 6, CREAM);
  F(2.3, 2, 7.6, 0x26242a);
  F(2.45, 0.18, 8.6, IRON);
  k.place();
  for (const [x, z] of [
    [x0 + 5, 44],
    [x1 - 5, 44],
    [x0 + 5, 57],
    [x1 - 5, 57],
  ]) {
    // prettier-ignore
    k.bar('plain', [x, Q.roof + 3.3, z], [x, Q.roof + 4.9, z], 0.42, CREAM);
    k.ball('plain', 0.5, RUST, [x, Q.roof + 5.1, z - 0.15], [1, 1, 1.1], 10);
  }
  // the mast, and its stays
  const m = [(x0 + x1) / 2, z0 + 3];
  k.bar('plain', [m[0], Q.roof + 0.4, m[1]], [m[0], Q.roof + 12, m[1] + 0.6], 0.2, tint(0xa87a48, 0.8));
  for (const s of [-1, 1]) k.bar('plain', [m[0] + s * 10, Q.roof + 1.4, m[1] + 4], [m[0], Q.roof + 11.4, m[1] + 0.6], 0.035, IRON);
  // three boats on their davits, on the side of the quay: swung out, and nobody in them
  for (const z of [34, 41.5, 59]) {
    k.place([x0 - 0.1, Q.roof + 2.1, z], [0.03 * (z % 5) - 0.06, 0, 0]);
    k.sheet('plain', 12, 8, (u, v) => {
      const a = Math.PI * v,
        w = 0.8 * Math.sin(Math.PI * (0.06 + u * 0.88)) ** 0.6;
      return [Math.cos(a) * w, 0.35 - Math.sin(a) * 0.8 * Math.min(1, w + 0.25), (u - 0.5) * 5];
    }, (_u, v) => (Math.abs(v - 0.5) > 0.42 ? tint(0xb4502e, 0.9) : tint(CREAM, 0.95))); // prettier-ignore
    k.sheet(
      'cloth',
      4,
      1,
      (u, v) => [(v - 0.5) * 1.3, 0.4, (u - 0.5) * 4.6],
      () => [0.7, 0.72, 0.6],
    );
    for (const s of [-1.8, 1.8])
      k.tube(
        'plain',
        [
          [1.5, -1.6, s],
          [1.4, 1.1, s],
          [0.5, 1.7, s],
          [0, 1.2, s],
          [0, 0.4, s],
        ],
        0.06,
        CREAM,
        10,
        6,
      );
    k.place();
  }
  const name = new THREE.Group();
  lettering(name, 'ORRIN LINE', bas({ color: 0xf0e2bc }), 0, 0, 0.17);
  name.position.set(Q.west - 0.1, 5.7, 63);
  name.rotation.y = Math.PI / 2;
  g.add(name);
}

/** the drum of the stage's chain, in its frame, with the wheel two hands turn it by */
function winch(k, [x, y, z]) {
  for (const s of [-1, 1]) {
    k.bar('wood', [x + s * 0.72, y, z - 0.5], [x + s * 0.72, y + 1.25, z], 0.16, wood(0.6));
    k.bar('wood', [x + s * 0.72, y, z + 0.5], [x + s * 0.72, y + 1.25, z], 0.16, wood(0.6));
    k.add('plain', new THREE.CylinderGeometry(0.52, 0.52, 0.06, 16), IRON, [x + s * 0.56, y + 1, z], [0, 0, Math.PI / 2]);
  }
  k.add('wood', new THREE.CylinderGeometry(0.3, 0.3, 1.1, 12), wood(0.75), [x, y + 1, z], [0, 0, Math.PI / 2]);
  for (let i = 0; i < 7; i++)
    k.add('plain', new THREE.TorusGeometry(0.34, 0.05, 6, 14), i % 2 ? RUST : IRON, [x - 0.44 + i * 0.147, y + 1, z], [0, Math.PI / 2, 0]);
  k.add('plain', new THREE.TorusGeometry(0.46, 0.045, 6, 20), 0xa87a3a, [x - 0.86, y + 1, z], [0, Math.PI / 2, 0]);
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI) / 3;
    k.bar('plain', [x - 0.86, y + 1 - Math.sin(a) * 0.45, z - Math.cos(a) * 0.45], [x - 0.86, y + 1 + Math.sin(a) * 0.45, z + Math.cos(a) * 0.45], 0.04, IRON);
  }
}

/** the motor cars, each a body of its own that can go up (engine/motors.js, motorview.js): [{ i, group }], every group in its own space */
export function ferryMotors(W, map, T) {
  return map.motors.map(({ at, turn, kind }, i) => {
    const look = W.cars[i],
      tilt = look.tilt ?? [0, 0],
      k = new Kit({ crate_wood_a: T('crate_wood_a') });
    motorcar(k, { ...look, tilt: [0, 0], at: [0, 0, 0], turn: 0, kind }, i);
    const group = k.group();
    // the van's own name, on both its flanks
    if (kind === 'van')
      for (const s of [-1, 1]) {
        const b = new THREE.Group();
        lettering(b, 'BREAD', bas({ color: 0x7a3420 }), 0, 0, 0.034);
        b.position.set(-0.98, 1.44, s * 0.745);
        b.rotation.y = s > 0 ? Math.PI : 0;
        group.add(b);
      }
    group.traverse((o) => o.isMesh && ((o.userData.prop = 'motor:' + i), (o.userData.dressing = true)));
    mergeStatic(group, { cull: true });
    group.position.set(...at);
    group.rotation.set(tilt[1], turn, tilt[0]);
    return { i, group };
  });
}

/** the hill of cases at the end of the shed, against the wall at x, from z0 to z1: steep, thrown, the big ones at its foot; and a few that never got so far */
function luggageHill(k, W) {
  const { x, y, z: [z0, z1], high } = W.hill; // prettier-ignore
  for (let row = 0, up = 0; up < high; row++) {
    const lift = 0.52 - 0.02 * row,
      back = 1.62 * (1 - up / high) + 0.12,
      slack = 0.5 * (up / high) ** 2 * ((z1 - z0) / 2);
    for (let z = z0 + slack + 0.2 * chance(row, 3), n = 0; z < z1 - slack - 0.3; n++) {
      const s = row * 41 + n * 7,
        w = 0.75 + 0.7 * chance(s, 7) * (1 - 0.3 * (up / high));
      k.place(
        [x + back - 0.27 + 0.16 * (chance(s, 12) - 0.5), y + up - 0.02, z + w / 2],
        [0.16 * (chance(s, 13) - 0.5), Math.PI / 2 + 0.5 * (chance(s, 14) - 0.5), 0.16 * (chance(s, 15) - 0.5)],
      );
      valise(k, 0, 0, w, lift * (0.85 + 0.35 * chance(s, 8)), 0.5, 1, s);
      z += w * 0.92;
    }
    up += lift * 0.9;
  }
  for (const [px, py, pz, turn, s] of W.dropped) {
    k.place([px, py, pz], [-Math.PI / 2, 0, turn]);
    valise(k, 0, -0.2, 0.6 + 0.2 * chance(s, 1), 0.42, 0.22, 1, s);
  }
  k.place();
}

/** harbour lanterns on the heads of the six pillars, an iron cage each: the mark one steers by between the car and the stairs */
function pillarLamps(k, map, W) {
  for (const [cx, cz, y] of W.pillars) {
    const [x, z] = [(cx + 0.5) * map.cell, (cz + 0.5) * map.cell];
    // (its head is seen from the high wall: two courses of stone, and not a hole)
    k.box('plain', 2.34, 0.2, 2.34, (_x, h) => tint(0x8c8478, 0.72 + 0.8 * (h + 0.1)), [x, y - 0.06, z]);
    k.box('plain', 1.7, 0.14, 1.7, (_x, h) => tint(0x8c8478, 0.8 + 0.9 * (h + 0.07)), [x, y + 0.1, z]);
    k.box('plain', 0.5, 0.24, 0.5, IRON, [x, y + 0.2, z]);
    k.add('glow', new THREE.CylinderGeometry(0.15, 0.19, 0.42, 12), 0xffca70, [x, y + 0.36, z]);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4;
      k.bar('plain', [x + Math.cos(a) * 0.24, y + 0.1, z + Math.sin(a) * 0.24], [x + Math.cos(a) * 0.2, y + 0.62, z + Math.sin(a) * 0.2], 0.035, IRON);
    }
    k.add('plain', new THREE.ConeGeometry(0.34, 0.24, 12), 0x4a2c22, [x, y + 0.73, z]);
    k.ball('plain', 0.05, 0xa8803c, [x, y + 0.88, z], [1, 1, 1], 8);
  }
}

/** what only this level has, into `still` */
export function ferryPieces(W, map, still, T) {
  const tex = { crate_wood_a: T('crate_wood_a'), awning_stripe_a: T('awning_stripe_a') },
    k = new Kit(tex);
  for (const w of W.words) still.add(wordBoard(w, tex));
  if (map.tide) greenLine(k, map);
  ship(k, still, W.ship);
  winch(k, W.winch);
  luggageHill(k, W);
  // the heads of the two ways through the hall's east wall, and the irons the sign of the shed hangs on
  for (const [z, d, y] of [[45, 6, 10], [21, 6, 10]]) k.box('plain', 2.1, 0.12, d + 0.1, tint(BRICK, 0.8), [55, y, z]); // prettier-ignore
  for (const x of [87.2, 90.8]) k.bar('plain', [x, 7.3, 69.95], [x, 7.3, 70.6], 0.07, IRON);
  pillarLamps(k, map, W);
  board(k, still, W.board);
  still.add(k.group());
}
