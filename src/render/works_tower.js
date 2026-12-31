// THE BELL TOWER'S SET PIECES (2026-12-31, level 8): the table buildWorks reads (quayworks.js WORKS) and what only this level has, put up by `towerPieces`. One well, and four
// flights nobody can take for one another: the parish's candles; the ringers' room, where the ropes hang down with nobody on them; what the Vael have grown over; the timber of
// the bell frame. The great bell hangs in the roof, and he hangs in it where its clapper was. Through the slits one sees where one has been: the quay and its bell, the hill,
// the ferry terminal, one lit window. The six bells that were taken down for his stand in the yard. What lives is towerview.js; the stonework is towerkit.js. In metres.
import * as THREE from 'three';
import { Kit } from './props_quay.js';
import { deadTree } from './props_hill.js';
import { wordBoard } from './works_market.js';
import { stump } from './towerrooms.js';
import { arches, candles, clapper, frame, greatBell, growth, harbour, lancets, oldBell, pealBoard, rope, seal, shell, slit, tint, wheel } from './towerkit.js';

/** a slit in the outer wall: [its cell, the way in, the light it lets in, its sill above the sea] */
const SLITS = [
  ...[[30, 1.65], [26, 2.65], [18, 4.15]].map(([x, y]) => [[x, 33], [0, -1], 'dawn', y]),
  ...[[26, 4.65], [22, 5.15], [18, 6.15], [11, 7.15]].map(([z, y]) => [[14, z], [1, 0], 'west', y]),
  ...[[22, 7.65], [29, 9.15]].map(([x, y]) => [[x, 7], [0, 1], 'quay', y]),
  ...[[10, 10.15], [16, 11.15], [20, 12.15], [25, 13.15]].map(([z, y]) => [[40, z], [-1, 0], 'east', y]),
]; // prettier-ignore

/** where a board hangs on the west wall, how crooked, and what is on it */
/** @type {any[]} */
const PEALS = [
  [49, 0, 'SIX BELLS', '5040 CHANGES', 'THREE HOURS'],
  [41, -0.05, 'STORM OF 1871', 'NINE HOURS', 'NOBODY SAT'],
  [31.6, 0, 'THE LONG PEAL', 'SIX RANG', 'SIX WALKED HOME'],
  [27.4, 0.09, 'NEXT SUNDAY', 'AS EVER'],
];

export const TOWER = {
  windows: SLITS.map(([cell, n, light, sill]) => [cell, n, light, { w: 0.9, h: 2.3, sill, bars: [1, 1], far: 18, bare: true, soft: true, foot: Number(sill) - 1.6 }]),
  sun: { color: [0.46, 0.6, 1], power: 5.4, sky: [0.3, 0.4, 0.72], glow: 1.4 }, // the moon
  braces: [],
  hull: [14, 7, 40, 33],
  roofs: [], // (its lead is part of the shell: towerkit.js)
  pictures: [],
  heroes: [],
  bunting: [],
  shafts: false,
  plain: true,
  over: 'tower_stone_a', // the well's own wall goes on over its arches
  lampPower: 1.7,
  skyline: [],
  // (only in the baked picture)
  glows: [
    { at: [78.6, 1.1, 63], color: 0x8fdcff, power: 17, reach: 8 }, // the cold under Calder's door
    { at: [45.5, 6.5, 31.4], color: 0xffb050, power: 40, reach: 10 }, // the lamp on the stump
    { at: [84.5, 1.9, 62], color: 0x8fdcff, power: 40, reach: 9 }, // and in his cupboard
    { at: [55, 15.5, 41], color: 0x8fdcff, power: 210, reach: 26 }, // him
    { at: [55, 6, 41], color: 0x8fb4ff, power: 90, reach: 20 }, // what falls through the lancets on to the ringing floor
    { at: [55, 21, 41], color: 0x6f8cff, power: 90, reach: 16 },
    ...[[44, 30], [64, 30], [44, 52], [64, 52]].map(([x, z]) => ({ at: [x, 18, z], color: 0x6a86e0, power: 70, reach: 20 })), // the lancets
    ...[[60, 1.7], [50, 2.9], [42, 3.8], [34, 4.6]].map(([x, y]) => ({ at: [x, y, 65.2], color: 0xffa648, power: 60, reach: 11 })), // the candles
    ...[[46, 9.4], [58, 11], [68, 12]].map(([x, y]) => ({ at: [x, y, 17.4], color: 0x46e8c0, power: 34, reach: 12 })), // what grows on the north flight
    ...[[31, 9, 50], [31, 11, 34]].map((at) => ({ at, color: 0x6c88dc, power: 26, reach: 12 })),
    ...[[78, 14.5, 30], [78, 16, 50]].map((at) => ({ at, color: 0xd08848, power: 26, reach: 12 })),
  ],
  trim: {
    cornice: [[40, 26, 70, 56]],
    edges: [[40, 26, 70, 56], [38, 22, 72, 58]],
  }, // prettier-ignore
  words: [
    { text: 'NOBODY RINGS ALONE', at: [30.14, 8.95, 45], n: [1, 0], px: 0.055 },
    { text: 'ST ORRIN', at: [76, 3.35, 78.2], n: [0, 1], px: 0.06 },
  ],
  tower: { him: [55, 41], arch: 24 },
  rope: 'old-rope', // the switch that is a bell rope
  stump: [22, 15],
  bells: [[36.8, 82.6], [40, 82.6], [43.2, 82.6], [46.4, 82.6], [49.6, 82.6], [52.8, 82.6]], // the old ones, in the yard, on their sledge (the map keeps the place solid)
}; // prettier-ignore

/** what only this level has, into `still` */
export function towerPieces(W, map, still, T) {
  const tex = { crate_wood_a: T('crate_wood_a'), pod_organic_a: T('pod_organic_a') },
    k = new Kit(tex),
    [hx, hz] = W.tower.him,
    fl = (x, z) => map.floor(Math.floor(x / 2), Math.floor(z / 2));
  k.mats.stone = () => new THREE.MeshLambertMaterial({ map: T('tower_stone_a'), vertexColors: true });
  for (const w of W.words) still.add(wordBoard(w, tex));
  for (const [cell, n, , sill] of /** @type {any[]} */ (SLITS)) slit(k, cell, n, sill, n[1] < 0);
  for (const x of [75.1, 76.9]) k.bar('plain', [x, 3.55, 78.2], [x, map.ceilingAt(38, 38), 78.2], 0.025, tint(0x363842)); // the irons of the name board
  arches(k, map);
  lancets(k);
  frame(k, hx, hz);
  greatBell(k, [hx, 19.1, hz]);
  seal(k, hx, hz);
  stump(k, [W.stump[0] * 2 + 1, map.floor(...W.stump), W.stump[1] * 2 + 1]);
  // SOUTH: candles, on ledges between the slits, every one of them for somebody
  for (const [i, [x, y]] of [[56, 2.0], [48, 3.1], [44, 3.6], [40, 4.1], [33, 4.8]].entries()) candles(k, [x, y, 65.98], [0, -1], i, 1.5); // prettier-ignore
  // WEST: eight ropes come down out of the roof, their woollen grips at a hand's height, and nobody is there
  for (let i = 0; i < 8; i++) {
    const z = 52.4 - i * 4.1,
      x = i % 2 ? 31.4 : 34.9;
    rope(k, [x, fl(x, z), z], map.ceilingAt(Math.floor(x / 2), Math.floor(z / 2)), i, i === 5);
  }
  // (and what they were proud of, on boards)
  for (const [z, tip, ...lines] of PEALS) pealBoard(still, tex, [30, fl(30, z) + 2.15, z], lines, tip);
  // NORTH: it has the wall and is on its way across the vault
  growth(k, [[33, 15.98, 68, [0, 1]], [68, 15.98, 79, [0, 1]]], map); // prettier-ignore
  // EAST: the wheels the ropes went round
  for (const [z, y, r] of [[35.4, 14.9, 1.25], [44.6, 16, 1.4], [47.5, 16.1, 1.15]]) wheel(k, [79.86, y, z], [-1, 0], r); // prettier-ignore
  for (const z of [27, 33, 39, 47, 53]) {
    const y = fl(78, z),
      top = map.ceilingAt(39, Math.floor(z / 2));
    k.box('wood', 0.3, top - y + 0.3, 0.3, tint(0xb08a62, 0.8), [79.84, (y + top) / 2, z]);
    k.box('wood', 8, 0.34, 0.3, tint(0xb08a62, 0.7), [76, top - 0.18, z]);
    k.bar('wood', [79.7, top - 1.6, z], [78.4, top - 0.3, z], 0.18, tint(0xb08a62, 0.75));
  }
  // THE YARD: what hung up there before, set down in a row, neatly
  k.box('wood', 20.4, 0.24, 0.3, tint(0x9a7a58, 0.7), [44.8, 0.12, 82.1]);
  k.box('wood', 20.4, 0.24, 0.3, tint(0x9a7a58, 0.7), [44.8, 0.12, 83.1]);
  W.bells.forEach(([x, z], i) => oldBell(k, [x, 0.24, z], 1.32 - i * 0.09, i));
  deadTree(k, [33.6, 0, 107], 11, 5, [0.6, -0.4]);
  shell(k);
  harbour(k);
  still.add(k.group());
  // the ringers' own small bell, on a worn rope over the north flight (falls.js `bones`): one good shot and it comes down
  // over the west flight the tongue of the great bell, over the east the wheel its rope went round: taken down, and never let down
  const c = new Kit(tex);
  c.breaks = { kind: 'clapper' };
  clapper(c, [33, 7.25, 43], 10.1);
  still.add(c.group());
  const s = new Kit(tex);
  s.breaks = { kind: 'spokes' };
  wheel(s, [76.2, 15.6, 44], [0, 1], 1.3);
  for (const x of [-0.7, 0.7]) s.tube('plain', [[x, 1.1, 0.06], [x * 0.9, 1.35, 0.06], [x * 0.8, 1.7, 0.06]], 0.035, tint(0xc8a468, 0.9), 6, 6); // prettier-ignore
  still.add(s.group());
  const g = new Kit(tex);
  g.breaks = { kind: 'bell' };
  oldBell(g, [54, 10.35, 19], 1.3, 6);
  g.tube('plain', [[54, 11.6, 19], [54.03, 12.05, 19.02], [54, 12.6, 19]], 0.045, tint(0xc8a468, 0.9), 6, 6); // prettier-ignore
  still.add(g.group());
}
