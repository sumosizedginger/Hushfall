// FISHMARKET ROWS' SET PIECES (2026-12-24, level 3): the table buildWorks reads (quayworks.js WORKS; the same fields as Marrow Quay's) and the pieces only this
// level has, put up by `marketPieces`: the five words over the five doors, the rail of the gutting deck, the frame of the sluice, the front of the auction hall, the
// chain of its shutter. What moves is marketview.js. In metres, but a window's wall and a counter's place, which are in cells.
import * as THREE from 'three';
import { Kit, chance } from './props_quay.js';
import { lettering } from './models_quay.js';
import { bas } from './models.js';
import { makeStreet } from './street.js';
import { guttingRoom, indoorRail } from './marketrooms.js';

/** the houses round the market (street.js). In cells of wall; a front whose block has a roof of its own already takes none */
const TOWN = [
  // the net bank: the west side of the rows, on both sides of the arch, and the two corners by the smokehouse
  { at: [11, 12, 11, 19], style: 'house', seed: 3, faces: ['e'] },
  { at: [10, 20, 10, 22], style: 'house', seed: 12, faces: ['e'] },
  { at: [10, 28, 10, 32], style: 'house', seed: 19, faces: ['e'] },
  { at: [11, 33, 12, 34], style: 'store', seed: 5, faces: ['e'] },
  // the brick house in the middle of it
  { at: [17, 29, 20, 32], style: 'house', seed: 29, roof: false, eave: 4.72 },
  // LANDED: what stands round the yard you fall into
  { at: [5, 20, 9, 20], style: 'house', seed: 37, faces: ['s'] },
  { at: [5, 30, 9, 30], style: 'store', seed: 41, faces: ['n'] },
  // behind the gutting deck: the warehouses the fish were for
  { at: [11, 6, 48, 6], style: 'store', seed: 47, faces: ['s'] },
  // the ice yard: the stallholder's house (his cupboard is behind the crack), the stores at its south end, the row between it and the quay
  { at: [38, 29, 42, 33], style: 'house', seed: 53, roof: false, eave: 4.72, bare: [[40, 28]] },
  { at: [46, 33, 49, 36], style: 'store', seed: 59, faces: ['w'] },
  { at: [33, 37, 41, 37], style: 'house', seed: 61, faces: ['n'] },
  { at: [26, 37, 29, 37], style: 'house', seed: 67, faces: ['n'] },
  // the quay: the same row from behind, and what closes it to the east
  { at: [33, 37, 41, 37], style: 'house', seed: 71, faces: ['s'], roof: false, eave: 4.6 },
  { at: [27, 37, 29, 37], style: 'house', seed: 73, faces: ['s'], roof: false, eave: 4.6 },
  { at: [47, 38, 47, 41], style: 'store', seed: 79, faces: ['w'] },
  { at: [33, 42, 37, 42], style: 'house', seed: 83, faces: ['n'], roof: false, eave: 4.6 }, // over the drain
]; // prettier-ignore

const HALL = { w: 1.4, h: 2.3, sill: 1.55, bars: [2, 4], far: 26 };
export const MARKET = {
  town: TOWN,
  // what stands higher than a step is built of something: the deck and the ice house of stone, the two boxes in the hall of boards
  cliff: {
    tex: 'tower_stone_a',
    tint: 0xb0aabc,
    from: 1.2,
    walls: {},
    fronts: { rects: [[64, 15, 66, 18], [64, 30, 66, 33]], tex: 'wall_timber_a', tint: 0xd8b48c }, // prettier-ignore
  },
  even: TOWN.map((r) => r.at),
  windows: [
    // the hall's front, over the step: lamplight from in there, moonlight from out here
    ...[17, 20, 28, 31].map((z) => [[50, z], [1, 0], 'west', HALL]),
    // the smokehouse, from the rows
    ...[14, 17, 20].map((x) => [[x, 37], [0, 1], 'quay']),
  ],
  sun: { color: [0.5, 0.66, 1], power: 3.4, sky: [0.3, 0.4, 0.66], glow: 1.5 },
  braces: [
    { at: [24, 76], to: [52, 76], n: [0, 1], step: 4 },
    { at: [24, 90], to: [52, 90], n: [0, -1], step: 4 },
  ],
  roofs: [
    { box: [21.7, 73.7, 54.3, 92.3], y: 5.2, loft: true, low: 4.4, rise: 4.2, axis: 'x', chimney: [30, 83], over: 0.4 },
    { box: [75.7, 57.7, 86.3, 68.3], y: 4.9, loft: true, rise: 2.6, axis: 'z', chimney: [84, 63], over: 0.4 }, // the stallholder's cupboard
    { box: [33.7, 57.7, 42.3, 66.3], y: 4.9, low: 4.55, loft: 4.55, above: true, rise: 3, axis: 'x', chimney: [36, 62], over: 0.4 }, // the house on the net bank
    { box: [65.7, 83.7, 76.3, 92.3], y: 4.9, loft: true, rise: 2, axis: 'x', over: 0.3 }, // the drain
    { box: [13.7, 13.7, 22.3, 24.3], y: 6.9, loft: true, low: 6.4, rise: 2.2, axis: 'z', chimney: [16, 22], over: 0.3 }, // where the fish come from
    { box: [73.7, 7.7, 80.3, 14.3], y: 5.9, loft: true, low: 5.4, rise: 1.6, axis: 'x', over: 0.3 }, // the shop
    { box: [99.96, 27.7, 136.3, 70.3], y: 11.6, loft: true, low: 11.2, walls: 'nwes', rise: 8.4, axis: 'x', over: 0.4 },
  ],
  lampPower: 2.3,
  // (only in the baked picture: the embers under the racks of the smokehouse, and what the dial of the hall's own clock throws at the scales)
  glows: [
    ...[[42.9, 79], [42.9, 83], [42.9, 87], [37, 77], [37, 81], [37, 85], [31, 81], [31, 85], [31, 89]]
      .map(([x, z]) => ({ at: [x, 0.7, z], color: 0xff6a24, power: 60, reach: 9 })),
    { at: [18.6, 4.7, 18.2], color: 0xffa850, power: 170, reach: 13 }, // the room the fish come out of: it shines out over the boards
    { at: [76.6, 3.1, 11.4], color: 0xffb060, power: 60, reach: 7 }, // under the shutter
    { at: [122, 6.6, 48], color: 0xffd08a, power: 220, reach: 26 },
  ], // prettier-ignore
  heroes: [],
  bunting: [],
  life: {
    perches: [
      [28, 9.5, 83],
      [36, 9.5, 83],
      [47, 9.5, 83],
      [101.4, 20.2, 49],
      [35, 0.6, 77.6],
      [70, 0.6, 81.6],
      [88, 0.6, 81.6],
    ],
    aloft: 5,
    over: [60, 78, 34],
    smoke: [
      [30, 11.6, 83, 0.9, 0x6a6878],
      [30, 12.4, 83, 0.6, 0x7c7480],
      [112, 9, -40, 4.4, 0x2c3450],
    ],
  },
  ground: {
    rails: [{ gauge: 1.2, path: [[21, 53.4], [30, 53.6], [44, 54], [57, 54]] }], // prettier-ignore
    drains: [
      [24, 26.4, 58],
      [68, 45, 92],
      [68, 57, 92],
    ],
    kerbs: [
      [59.72, 25, 59.72, 74],
      [66.28, 25, 66.28, 74],
    ],
    bays: [],
    weeds: [
      [7, 43, 7, 58, 14],
      [23, 38, 23, 66, 18],
    ],
    papers: [100, 34, 26, 30, 26], // (buyers' slips on the floor of the hall)
    dropped: [
      ['fish', 25.4, 47.6, 0.4],
      ['boot', 28.6, 52.2, 2.2],
      ['fish', 35, 55.4, 1.9],
      ['hat', 38.4, 45.2, 0.7],
      ['fish', 56.2, 52, 2.7],
      ['coil', 55, 50.4, 0.2],
      ['fish', 69.4, 46.6, 1.2],
      ['lamp', 77.4, 54.6, 0.5],
      ['fish', 82, 47.4, 0.1],
      ['boot', 95, 49.8, 1.5],
      ['fish', 56.6, 80.6, 0.8],
      ['hat', 76, 78.4, 2.1],
    ],
  },
  pictures: [
    // on the hall's own walls, for the buyers: where it all comes from, and what was done on the last night
    { kind: 'chart', at: [118, 3.6, 30], n: [0, 1], w: 6.4, lamp: 26 },
    { kind: 'storm', at: [118, 3.7, 68], n: [0, -1], w: 4.7, lamp: 26 },
    // on the face of the ice house, over the whole yard: up there is what you want
    { kind: 'ghost', at: [107, 3.3, 24], n: [0, 1], w: 7.6, text: 'ICE', lamp: 0, color: 0xe4eef6, seed: 5 },
  ],
  trim: {
    cornice: [[102, 30, 134, 68]],
    trusses: [
      { a: [102, 39], b: [134, 39], y: 10.4, h: 0.8 },
      { a: [102, 59], b: [134, 59], y: 10.4, h: 0.8 },
      { a: [110, 30], b: [110, 68], y: 10.2, h: 0.7 },
    ],
  },
  // the five words, and which way each is read
  words: [
    { text: 'LANDED', at: [19.86, 5.1, 51], n: [-1, 0], px: 0.115 },
    { text: 'GUTTED', at: [26.3, 6.5, 24.3], n: [0, 1], px: 0.086 }, // (clear of the corner of the house beside it)
    { text: 'SMOKED', at: [45, 4.35, 73.8], n: [0, -1], px: 0.09 },
    { text: 'WEIGHED', at: [99.3, 4.55, 47], n: [-1, 0], px: 0.1 },
    { text: 'SOLD', at: [133.86, 4.7, 49], n: [-1, 0], px: 0.13 },
  ],
};

const IRON = 0x4a4e54,
  DARK = 0x2a2622,
  CREAM = 0xffe0a0;
const WOOD = [1.02, 0.84, 0.66],
  wood = (k) => () => WOOD.map((v) => v * k);
/** a board with a word on it, carved deep and gilded, hung so that it is read from the way `n`; a shot takes it down (decor.js) */
export function wordBoard({ text, at, n, px }, tex) {
  const g = new THREE.Group(),
    wide = text.length * px * 5.9 + px * 5,
    tall = px * 9,
    k = new Kit(tex);
  for (const s of [-1, 0, 1]) k.box('wood', wide, tall / 3 - 0.012, 0.09, wood(0.42 + 0.05 * s), [0, (s * tall) / 3, 0]);
  for (const s of [-1, 1]) {
    k.box('wood', wide + 0.12, 0.07, 0.14, wood(0.8), [0, s * (tall / 2 + 0.02), 0]);
    k.box('wood', 0.07, tall, 0.14, wood(0.8), [s * (wide / 2 + 0.03), 0, 0]);
    k.box('plain', 0.09, 0.09, 0.17, 0xc8923a, [s * (wide / 2 - 0.1), 0, 0]);
  }
  g.add(k.group());
  lettering(g, text, bas({ color: CREAM }), 0, -0.053, px);
  g.position.set(...at);
  g.rotation.y = Math.atan2(-n[0], -n[1]);
  g.userData.breaks = { kind: 'mural', n };
  return g;
}

/** what only this level has, into `still` */
export function marketPieces(W, map, still, T, houses) {
  const tex = { crate_wood_a: T('crate_wood_a') },
    Q = map.market;
  if (!Q) return;
  still.add(makeStreet(houses, T));
  for (const w of W.words) still.add(wordBoard(w, tex));
  const k = new Kit(tex);
  // LANDED: the arch out of the yard
  for (const z of [46.06, 55.94]) k.box('wood', 0.34, 5.2, 0.34, wood(0.7), [20.1, 3.1, z]);
  k.box('wood', 0.4, 0.36, 10.4, wood(0.62), [20.1, 5.85, 51]);
  for (const s of [-1, 1]) k.bar('wood', [20.1, 4.6, 51 + s * 4.7], [20.1, 5.7, 51 + s * 3.5], 0.2, wood(0.55));
  // GUTTED: over the foot of the stair
  for (const x of [23.8, 28.2]) k.box('wood', 0.26, 6.9, 0.26, wood(0.62), [x, 3.9, 24.1]);
  k.box('wood', 5.2, 0.28, 0.34, wood(0.7), [26, 7.2, 24.1]);
  rail(k, Q.rail);
  for (const R of Q.rails ?? []) indoorRail(k, R, map.ceilingAt(Math.floor(R.x / map.cell), Math.floor((R.z[0] + R.z[1]) / 2 / map.cell)));
  if (Q.hole) guttingRoom(k, { ...Q.hole.room, hole: Q.hole });
  sluiceFrame(k, Q.sluice);
  booms(k, Q.nets);
  // the auctioneer's box and his clerk's, over against it: their sides were bare slabs four metres high
  for (const [z0, z1, end] of [[32, 38, 38], [60, 66, 60]]) panelled(k, [130, 134], [z0, z1], end); // prettier-ignore
  still.add(k.group());
  hallFront(Q.lot, still);
  // the chain of the shutter: along the front of the hall in plain sight, up over a wheel at the corner of the ice house, and to its winch on that roof
  const c = new Kit(tex),
    wheel = [100.6, 8.9, 23.2],
    drum = [107, 8.6, 8.55],
    runs = [[[99.3, 5.5, 47], wheel, 1.1, 40], [wheel, drum, 0.3, 24]]; // prettier-ignore
  for (const [a, b, sag, n] of runs) {
    const at = (v) => a.map((q, j) => q + (b[j] - q) * v - (j === 1 ? sag * Math.sin(Math.PI * v) : 0));
    for (let i = 0; i < n; i++) c.bar('plain', at(i / n), at((i + 1) / n), i % 2 ? 0.17 : 0.06, i % 2 ? 0x8a6238 : IRON, i % 2 ? 0.05 : 0.17);
  }
  c.add('plain', new THREE.TorusGeometry(0.42, 0.08, 6, 18), IRON, [wheel[0], wheel[1] - 0.3, wheel[2]], [0, Math.PI / 2 - 0.4, 0]);
  c.box('wood', 0.24, 3.4, 0.24, wood(0.62), [100.25, 7.2, 23.75]);
  c.bar('wood', [100.25, 8.8, 23.75], [wheel[0], wheel[1] + 0.2, wheel[2]], 0.16, wood(0.55));
  c.add('wood', new THREE.CylinderGeometry(0.44, 0.44, 1.5, 12), wood(0.7), drum, [0, 0, Math.PI / 2]);
  for (const s of [-1, 1]) {
    c.add('plain', new THREE.CylinderGeometry(0.62, 0.62, 0.08, 14), IRON, [drum[0] + s * 0.8, drum[1], drum[2]], [0, 0, Math.PI / 2]);
    c.bar('wood', [drum[0] + s * 1, drum[1], drum[2] + 0.05], [drum[0] + s * 1, drum[1] - 0.1, 8.02], 0.2, wood(0.5));
  }
  still.add(c.group());
}
/** joiner's work on two sides of a high box, the one to the hall (x0) and the one at `end`: nowhere more than a hand out from it. From the floor of the hall to its top */
function panelled(k, [x0, x1], [z0, z1], end) {
  const foot = 0.5,
    top = 4,
    out = Math.sign(end - (z0 + z1) / 2);
  const side = (long, n, put) => {
    const w = long / n,
      slab = (u, y, wide, high, thick, col) => put(u, y, wide, high, thick, col);
    slab(long / 2, foot + 0.17, long + 0.1, 0.34, 0.09, wood(0.5));
    slab(long / 2, top - 0.09, long + 0.12, 0.18, 0.12, wood(0.95));
    slab(long / 2, top - 0.24, long + 0.04, 0.05, 0.07, 0xc8923a);
    slab(long / 2, 1.62, long, 0.14, 0.07, wood(0.72));
    for (let i = 0; i <= n; i++) slab(Math.min(long - 0.1, Math.max(0.1, i * w)), (foot + top) / 2, 0.2, top - foot, 0.08, wood(0.78));
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) * w;
      slab(u, 1.2, w - 0.42, 0.5, 0.05, wood(0.62));
      slab(u, 2.72, w - 0.42, 1.7, 0.03, wood(0.58));
      slab(u, 2.72, w - 0.74, 1.38, 0.06, wood(0.86 + 0.08 * (i % 2)));
    }
  };
  side(z1 - z0, 3, (u, y, wide, high, thick, col) => k.box('wood', thick, high, wide, col, [x0 - thick / 2, y, z0 + u]));
  side(x1 - x0, 2, (u, y, wide, high, thick, col) => k.box('wood', wide, high, thick, col, [x0 + u, y, end + (out * thick) / 2]));
}
/** the rail over the deck, its arms, and the two hatches the fish come out of and go into */
function rail(k, R) {
  const y = R.y + 0.32;
  k.bar('plain', [R.x[0] - 0.4, y, R.z], [R.x[1] + 0.4, y, R.z], 0.12, IRON, 0.2);
  for (let x = R.x[0] + 3; x < R.x[1]; x += 7.2) {
    k.bar('wood', [x, y + 0.14, R.z + 0.2], [x, y + 0.5, 14], 0.18, wood(0.55));
    k.bar('wood', [x, y - 1.3, 14.05], [x, y + 0.2, R.z - 2.4], 0.13, wood(0.5));
  }
  for (const [x, s] of [
    [R.x[0] - 0.55, 1],
    [R.x[1] + 0.55, -1],
  ]) {
    // prettier-ignore
    k.box('plain', 0.06, 3.9, 1.9, 0x0c0a0c, [x, R.deck + 2.0, R.z]);
    for (const z of [-1, 1]) k.box('wood', 0.3, 4.1, 0.24, wood(0.7), [x + s * 0.06, R.deck + 2.05, R.z + z * 1.05]);
    k.box('wood', 0.34, 0.3, 2.6, wood(0.75), [x + s * 0.08, R.deck + 4.2, R.z]);
    for (let i = 0; i < 6; i++)
      k.box('plain', 0.03, 1.5 + 0.4 * chance(i, 3), 0.27, 0x2c2420, [x + s * 0.1, R.deck + 3.2, R.z - 0.78 + i * 0.31], [0.05 * (i % 3), 0, 0]);
  }
  // the gutter of the deck, where it all ran
  k.box('plain', R.x[1] - R.x[0], 0.016, 0.5, 0x4a1c1a, [(R.x[0] + R.x[1]) / 2, R.deck + 0.012, R.z + 0.1]);
}
/** the piers and the head of the sluice; its gate, its weight and its board are marketview.js's */
function sluiceFrame(k, S) {
  const [x0, x1] = S.x,
    z = S.z[0] - 0.1;
  for (const x of [x0 - 0.5, x1 + 0.5]) {
    // (let into the face of the deck: nobody can walk into a post that is not there for the feet)
    k.box('wood', 0.7, 6.4, 0.44, wood(0.75), [x, 3.2, z - 0.3]);
    for (const y of [2.3, 5]) k.box('plain', 0.78, 0.16, 0.476, IRON, [x, y, z - 0.3]);
  }
  k.box('wood', x1 - x0 + 2, 0.5, 0.6, wood(0.62), [(x0 + x1) / 2, 6.5, z]);
  for (const x of [x0 + 1.4, x1 - 1.4]) k.add('plain', new THREE.TorusGeometry(0.4, 0.06, 6, 18), IRON, [x, 6.5, z + 0.36]);
  // its wire: along the east bank from post to post, to the one at the crossing whose arm holds the weight over the water
  const post = [S.weight[0] + 1.1, S.weight[2]],
    via = [[x1 + 0.5, 6.3, z], [post[0], 6, 37], [post[0], 6.1, post[1]]]; // prettier-ignore
  for (let i = 0; i < 2; i++)
    for (let j = 0; j < 6; j++) {
      const at = (t) => via[i].map((v, a) => v + (via[i + 1][a] - v) * t - (a === 1 ? 0.45 * Math.sin(Math.PI * t) : 0));
      k.bar('plain', at(j / 6), at((j + 1) / 6), 0.05, DARK);
    }
  k.box('wood', 1.7, 0.18, 0.2, wood(0.6), [post[0] - 0.62, 6.42, post[1]]);
  k.bar('wood', [post[0], 5.4, post[1]], [post[0] - 0.9, 6.36, post[1]], 0.12, wood(0.5));
  k.add('plain', new THREE.TorusGeometry(0.2, 0.05, 6, 14), IRON, [S.weight[0], 6.34, S.weight[2]]);
  // what the last one left on the stones
  for (let i = 0; i < 8; i++)
    k.box('plain', 0.5 + chance(i, 1), 0.02, 0.12, 0x3c5a50, [x0 + 0.6 + 0.7 * i, 0.02, S.z[0] + 6 + 34 * chance(i, 2)], [0, chance(i, 3) * 2, 0]);
}
/** what the nets hang from, and the cleat each rope is made fast to */
function booms(k, nets) {
  for (const n of nets) {
    const [x, y, z] = n.at,
      w = n.half[0];
    k.bar('wood', [x - w - 0.2, y + 0.3, z], [x + w + 0.2, y + 0.3, z], 0.16, wood(0.75));
    const [rx, ry, rz] = n.rope;
    k.add('plain', new THREE.CylinderGeometry(0.2, 0.26, 0.5, 8), IRON, [rx, ry - 0.45, rz]);
    k.bar('plain', [rx - 0.26, ry - 0.14, rz], [rx + 0.26, ry - 0.14, rz], 0.09, IRON);
  }
}
/** the great front: a housing for the clock, columns, the pediment over the shutter; and in the hall what the twin hangs from */
function hallFront(Q, still) {
  const [x, y, z] = Q.dial,
    r = Q.r,
    k = new Kit(),
    stone = (c) => (px, py) => new THREE.Color(0x8c8494).multiplyScalar(c * (0.82 + 0.12 * Math.sin(py * 5))).toArray();
  k.add('plain', new THREE.CylinderGeometry(r * 1.2, r * 1.26, 0.7, 40), () => [0.42, 0.3, 0.15], [x - 0.15, y, z], [0, 0, Math.PI / 2]);
  k.add('plain', new THREE.TorusGeometry(r * 1.1, 0.24, 8, 44), 0xc8923a, [x - 0.52, y, z], [0, Math.PI / 2, 0]);
  for (let i = 0; i < 20; i++)
    k.ball('plain', 0.12, 0x9a6a2a, [x - 0.62, y + Math.cos((i / 20) * 6.2832) * r * 1.1, z + Math.sin((i / 20) * 6.2832) * r * 1.1], [1, 1, 1], 6);
  for (const s of [-1, 1]) {
    // a fish the size of a man each side of it, in bronze, nose down
    k.add('plain', new THREE.SphereGeometry(1, 14, 10), 0x6a4a24, [x - 0.4, y - 0.6, z + s * (r + 2.6)], [-s * 0.22, 0, 0], [0.32, 1.9, 0.78]);
    k.add('plain', new THREE.ConeGeometry(0.9, 1.3, 4), 0x7a5628, [x - 0.4, y + 1.72, z + s * (r + 2.08)], [Math.PI - s * 0.22, 0, 0], [0.24, 1, 1]);
    k.ball('plain', 0.14, 0xe8b050, [x - 0.7, y - 1.7, z + s * (r + 3.0)]);
  }
  // (flat against the wall as far up as a head goes: a body walks past them; then they come forward and carry something)
  for (const dz of [-18.2, -11, -6, 6, 11, 20.4]) {
    k.box('plain', 0.44, 3.4, 1.1, stone(1), [x + 0.28, 2.1, z + dz]);
    k.box('plain', 0.46, 0.7, 1.4, stone(0.8), [x + 0.29, 1.2, z + dz]);
    k.box('plain', 1.1, 0.4, 1.5, stone(1.2), [x - 0.3, 4, z + dz]);
    k.box('plain', 0.9, 7, 1.1, stone(1), [x - 0.3, 7.7, z + dz]);
    k.box('plain', 1.2, 0.5, 1.5, stone(1.2), [x - 0.35, 11.3, z + dz]);
  }
  // (the clock stands between them)
  k.box('plain', 1.0, 0.5, 13.6, stone(1.15), [x - 0.3, 11.75, z - 12.2]);
  k.box('plain', 1.0, 0.5, 16, stone(1.15), [x - 0.3, 11.75, z + 13.4]);
  // over the shutter: two brackets and a hood
  k.box('plain', 1.5, 0.22, 5.8, stone(1.2), [x - 0.7, 5.35, 47]);
  for (const s of [-1, 1]) {
    k.box('plain', 0.8, 0.9, 0.3, stone(0.95), [x - 0.4, 4.9, 47 + s * 2.65]);
    k.bar('plain', [x - 0.4, 5.3, 47 + s * 1.7], [x - 0.4, 4.98, 47 + s * 1.7], 0.06, IRON); // (what the word under it hangs from)
  }
  still.add(k.group());
  // the face itself gives light: the baked picture has it from here (tools/bake-light.mjs)
  const face = new THREE.Mesh(new THREE.CircleGeometry(r, 48), bas({ color: 0xffdc98 }));
  face.position.set(x - 0.53, y, z);
  face.rotation.y = -Math.PI / 2;
  still.add(face);
  const marks = new Kit();
  marks.place([x - 0.56, y, z], [0, -Math.PI / 2, 0]);
  dialMarks(marks, r);
  still.add(marks.group());
  // the block, and the slab on it where the lot lies
  const b = new Kit();
  b.box('plain', 3.7, 0.12, 3.7, 0x9aa0a4, [128, 1.56, 48]);
  for (const [dx, dz] of [[-1.7, -1.7], [1.7, -1.7], [-1.7, 1.7], [1.7, 1.7]]) b.box('plain', 0.14, 0.05, 0.14, 0xc8923a, [128 + dx, 1.64, 48 + dz]); // prettier-ignore
  still.add(b.group());
}
/** the ten strokes of a dial that falls, the red one at the top: sold. In the plane of `k`'s place, r metres */
export function dialMarks(k, r) {
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    k.box('plain', (i ? 0.08 : 0.18) * r, (i ? 0.2 : 0.32) * r, 0.03, i ? 0x3a2418 : 0xb02818, [Math.sin(a) * r * 0.84, Math.cos(a) * r * 0.84, 0], [0, 0, -a]);
  }
  for (let i = 0; i < 50; i++)
    if (i % 5) {
      const a = (i / 50) * Math.PI * 2;
      k.box('plain', 0.02 * r, 0.07 * r, 0.02, 0x6a4a34, [Math.sin(a) * r * 0.9, Math.cos(a) * r * 0.9, 0], [0, 0, -a]);
    }
}
