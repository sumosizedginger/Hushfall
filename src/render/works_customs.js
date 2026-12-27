// CUSTOMS HALL'S SET PIECES (2026-12-23): the table buildWorks reads (quayworks.js WORKS; the same fields as Marrow Quay's) and the pieces only this level
// has, put up by `customsPieces`. In metres, but a window's wall and a counter's place, which are in cells.
import { customsFront, floorNumbers, grille, roofBells, slipTubes } from './props_customs.js';
import { chance } from './props_quay.js';

// (`front`: the building's own front stands before them, and has the same window in it: how far behind the pane, how big, how high)
const TALL = { w: 1.5, h: 3.1, sill: 4.95, bars: [3, 6], far: 30, front: { deep: 2.12, w: 1.4, h: 2.9, up: 0.05 } };
export const CUSTOMS = {
  windows: [
    // the Long Room's west wall, over the roofs of the vestibule: the last sun lies across the floor to the rostrum
    ...[31, 33, 35, 37, 39, 41, 45, 47].map((z) => [[22, z], [1, 0], 'west', TALL]),
    // the bond store's bay, the registry's reading nooks
    // (the one between them has no glass, and the wall under it is not what it was: deadletters.js exciseQuay)
    ...[30, 32].map((z) => [[2, z], [1, 0], 'yard']),
    ...[11, 12, 13, 17, 18, 19, 23, 24, 25].map((z) => [[22, z], [1, 0], 'yard']),
  ],
  sun: { color: [1, 0.55, 0.24], power: 8.5, sky: [0.62, 0.5, 0.62], glow: 2.4 },
  braces: [
    { at: [10, 56], to: [26, 56], n: [0, 1], step: 4 },
    { at: [10, 72], to: [26, 72], n: [0, -1], step: 4 },
    { at: [48, 56], to: [64, 56], n: [0, -1], step: 4 },
    { at: [76, 56], to: [92, 56], n: [0, -1], step: 4 },
  ],
  roofs: [
    // the registry, Dispatch and the gate behind it: seen from the line (freight.js)
    { box: [45.6, 9.6, 97.7, 57.9], y: 8.7, loft: true, low: 7.15, walls: 'nwe', rise: 4.4, axis: 'x', chimney: [84, 24] },
    { box: [97.6, 23.6, 120.4, 46.4], y: 8.4, loft: true, low: 7.9, walls: 'nwes', rise: 3.8, axis: 'x' },
    { box: [120.3, 29, 126.4, 42.4], y: 7.5, rise: 1.6, axis: 'z', walls: 'nes' },
    { box: [97.6, 46.5, 102.4, 60.4], y: 7.5, rise: 1.4, axis: 'z', walls: 'es' },
    { box: [3.9, 53, 32, 75.9], y: 5.35, rise: 3.6, axis: 'x', chimney: [27, 60] },
    { box: [32.4, 64, 43.9, 94.6], y: 4.6, rise: 2.6, axis: 'z' },
    { box: [44.2, 57.6, 102.4, 98.8], y: 14.7, walls: 'nes', rise: 5.8, axis: 'x', chimney: [60, 66] },
    // the seized goods, the servants' passage
    { box: [100.1, 62.1, 108.4, 70.4], y: 4.3, rise: 2, axis: 'z', over: 0.05, walls: 'es' },
    { box: [39.6, 93.9, 44.1, 102.4], y: 4.25, rise: 1.2, axis: 'z', over: 0.2 },
    { box: [44, 98.1, 50.2, 102.4], y: 4.25, rise: 1.2, axis: 'x', over: 0.2 },
    // the room behind the seven forms; the dead letters
    { box: [105.6, 46.7, 112.4, 52.5], y: 5.25, rise: 1.2, axis: 'x', over: 0.2, walls: 'sew' },
    { box: [69.4, 98.6, 76.6, 104.5], y: 4.25, rise: 1.4, axis: 'x', over: 0.2, walls: 'sew' },
  ],
  front: {
    x: 44,
    open: [63, 67, 71, 75, 79, 83, 91, 95], // the ones of the lower row that are the hall's own (at 87 there is a door): holes, glazed by quayworks.js
    z0: 58,
    z1: 98.4,
    y0: 4.24, // (over the ceilings of the low rooms behind it: from 3.4 its piers stood out of the walls of the vestibule)
    y1: 14.6,
    windows: [63, 67, 71, 75, 79, 83, 87, 91, 95],
    rows: [
      [5.1, 2.9],
      [10.9, 2.5],
    ],
    name: 'CUSTOMS HOUSE',
    nameY: 9.55,
    clock: 17.1,
    ridge: [51, 20, 78.2],
  },
  life: {
    perches: [
      [12, 9.05, 63.7],
      [14.2, 9.05, 63.7],
      [22, 9.05, 63.7],
      [43.8, 14.9, 66],
      [43.8, 14.9, 84],
      [43.8, 14.9, 86.5],
      [5, 1.04, 78.4],
      [22, 1.04, 77.2],
      [4.6, 0.04, 93],
      [17.4, 2.06, 86.6],
    ],
    aloft: 8,
    over: [4, 84, 28],
    smoke: [
      [27, 10.6, 60, 0.6, 0x8a7f8c],
      [60, 22, 66, 0.8, 0x7a7080],
      [96, 12, -40, 5, 0x4a3b52],
    ],
  },
  stack: [
    [8, 42], [8, 43], [9, 43], [8, 44], [9, 44], [8, 45], // the yard's cargo
    [46, 41], [47, 41], [47, 40], [47, 39], [47, 38], [48, 38], [49, 38], [48, 39], [49, 39], [48, 40], [49, 40], // the seized goods
  ], // prettier-ignore
  dock: [3, 38, 13, 40],
  heroes: [{ kind: 'clock', at: [71, 5.35, 97.92], yaw: Math.PI, r: 1.35 }],
  ground: {
    rails: [{ gauge: 1.35, path: [[24, 79], [23.4, 82], [22, 86], [21.5, 92], [21.5, 97.8]] }], // prettier-ignore
    drains: [[20.6, 78, 97]],
    kerbs: [[4.24, 80.2, 4.24, 95.8]],
    bays: [[24.4, 89, 30, 95.4, 4]],
    weeds: [
      [4.6, 80.4, 4.6, 95, 16],
      [30.6, 80, 30.6, 96, 22],
      [8, 97.4, 14, 97.4, 8],
    ],
    papers: [40, 17, 87, 11, 8],
    dropped: [
      ['hat', 9.2, 84.4, 0.6],
      ['boot', 11.4, 86.8, 1.9],
      ['lamp', 12.6, 83.2, 0.4],
      ['hat', 25.4, 86.4, 2.2],
      ['coil', 5.6, 90.4, 0.3],
      ['boot', 28.4, 85.6, 0.9],
      ['fish', 6.4, 82, 2.6],
    ],
  },
  bunting: [],
  trim: {
    lost: [
      { at: [34, 69], n: [1, 0] },
      { at: [34, 72.2], n: [1, 0] },
      { at: [34, 75.4], n: [1, 0] },
      { at: [44, 69], n: [-1, 0] },
      { at: [44, 72.2], n: [-1, 0] },
      { at: [44, 75.4], n: [-1, 0] },
      { at: [37.4, 66], n: [0, 1] },
      { at: [40.6, 66], n: [0, 1] },
    ],
    // the rest of what they were wearing, over your head, with a way between down to the sign
    coats: [35.2, 36.4, 41.6, 42.8].map((x) => ({ from: [x, 75.3], to: [x, 67.2], y: 3.75 })),
    piers: [
      { from: [44, 59], to: [44, 98], n: [1, 0], step: 4, first: 2, top: 9 },
      { from: [46, 98], to: [94, 98], n: [0, -1], step: 5, first: 0.9, top: 9 },
    ],
    // upstairs: the reading room and the Collectors' office, in oak
    oak: [
      { from: [66, 16], to: [66, 56], n: [-1, 0], step: 4, first: 2, top: 7.2 },
      { from: [46, 56], to: [66, 56], n: [0, -1], step: 4, first: 2, top: 7.2 },
      { from: [76, 28], to: [76, 56], n: [1, 0], step: 4, first: 1, top: 7.2 },
      { from: [94, 24], to: [94, 56], n: [-1, 0], step: 4, first: 1, top: 7.2 },
      { from: [76, 56], to: [94, 56], n: [0, -1], step: 4, first: 1, top: 7.2 },
    ],
    cornice: [[44, 58, 98, 98], [46, 24, 66, 56, 'oak'], [76, 24, 94, 56, 'oak'], [98, 24, 120, 46]], // prettier-ignore
    trusses: [
      // Dispatch: the two rails its pods came in along
      { a: [98, 31], b: [120, 31], y: 7.7, h: 0.5 },
      { a: [98, 39], b: [120, 39], y: 7.7, h: 0.5 },
      { a: [46, 73], b: [96, 73], y: 8.95 },
      { a: [46, 89], b: [96, 89], y: 8.95 },
      { a: [55, 58], b: [55, 98], y: 8.8, h: 0.7 },
      { a: [87, 58], b: [87, 98], y: 8.8, h: 0.7 },
    ],
    edges: [
      [44, 56, 104, 98],
      [44, 14, 98, 56],
      [96, 24, 120, 46],
      [62, 75, 78, 86, true],
    ],
    rails: [
      // down either stair of Dispatch
      ...[[46, -1], [24, 1]].flatMap(([z, s]) => [
        [[98.2, 4.1, z], [101.4, 4.1, z], [0, s]],
        // (the steel door is in the south wall, halfway down, and its board beside it: no rail across them)
        ...(z === 46
          ? [[[101.4, 4.1, z], [107.9, 2.475, z], [0, s]]]
          : [[[101.4, 4.1, z], [113, 1.2, z], [0, s]]]),
      ]),
    ].map(([a, b, n]) => [a, b].map((p) => [p[0], p[1], p[2] + n[1] * 0.12]).concat([n])), // prettier-ignore
  },
  pictures: [
    // the vestibule, either side of the door into the hall: every line on the chart ends at this quay; what the harbour told its children
    { kind: 'chart', at: [44, 2.1, 82], n: [-1, 0], w: 3.7, lamp: 24 },
    { kind: 'home', at: [44, 1.95, 90], n: [-1, 0], w: 1.4, lamp: 18 },
    { kind: 'light', at: [44, 1.95, 92.4], n: [-1, 0], w: 1.4, lamp: 18 },
    // Dispatch: what the harbour promised, down its north stair, and the line's own name over the way out; the room of what nobody came back for
    { kind: 'orrin', at: [102.6, 4.95, 24], n: [0, 1], w: 1.15, lamp: 15 },
    { kind: 'home', at: [107, 3.85, 24], n: [0, 1], w: 1.15, lamp: 15 },
    { kind: 'sign', at: [120, 4.7, 35], n: [-1, 0], w: 5.2, lamp: 20, text: 'THE EVENING LINE' },
    { kind: 'sign', at: [39, 3.1, 66], n: [0, 1], w: 5.2, lamp: 14, text: 'LOST PROPERTY' },
    // where two of the seven papers are; where the dead letters are, and what opens them
    { kind: 'sign', at: [68, 5.55, 41.4], n: [1, 0], w: 2.7, lamp: 14, text: 'READING ROOM' },
    { kind: 'sign', at: [74, 5.55, 37.6], n: [-1, 0], w: 2.4, lamp: 14, text: 'COLLECTORS' },
    { kind: 'sign', at: [73, 3.05, 98], n: [0, -1], w: 3.1, lamp: 18, text: 'DEAD LETTERS' },
    { kind: 'sign', at: [48, 5.5, 41], n: [1, 0], w: 1.9, lamp: 14, text: 'DEAD LETTERS' },
    // the reading room's far wall; and what is painted over the desks
    { kind: 'chart', at: [56.6, 6.1, 16], n: [0, 1], w: 7.4, lamp: 34 },
    { kind: 'sign', at: [56, 5.75, 56], n: [0, -1], w: 6.8, lamp: 18, text: 'ALL WILL BE COUNTED' },
    // the Collectors' office: the night the Merrow was lost; the reckoning; what is made here
    { kind: 'storm', at: [86, 5.5, 16], n: [0, 1], w: 4.7, lamp: 34 },
    { kind: 'tally', at: [76, 4.9, 49], n: [1, 0], w: 5.6, lamp: 30 },
    { kind: 'pattern', at: [85, 4.72, 56], n: [0, -1], w: 3.9, lamp: 30 },
    { kind: 'portrait', at: [94, 4.9, 31], n: [-1, 0], w: 1.25, lamp: 15, seed: 12, t: 0.9 },
    { kind: 'portrait', at: [94, 4.9, 39], n: [-1, 0], w: 1.25, lamp: 15, seed: 13, t: 1 },
    // the bond store, from the yard
    { kind: 'ghost', at: [11, 2.75, 76], n: [0, 1], w: 8.6, text: 'BONDED', lamp: 0, color: 0x7a3a30, seed: 3 },
    { kind: 'ghost', at: [23.4, 2.75, 76], n: [0, 1], w: 8.6, text: 'STORES', lamp: 0, color: 0x7a3a30, seed: 5 },
    // the south stair of Dispatch: the Collectors, going down. Each wore his bell a little lower
    ...[98.8, 100.1, 101.4, 103, 105, 107, 113.2].map((x, i) => ({
      kind: 'portrait',
      at: [x, [5, 5, 5, 4.5, 4, 3.5, 2.15][i], 46],
      n: [0, -1],
      w: 0.92,
      lamp: 13,
      seed: i + 1,
      t: [0, 0, 0.12, 0.35, 0.6, 0.85, 1][i],
    })),
  ],
  // the numbers people stood on, three rows of eight to the last one the notice speaks of; and one more, by the door, not dry yet
  numbers: { at: [49.2, 90.4], step: [1.75, 2.1], cols: 6, rows: 4, from: 189, fresh: [49.6, 87, 213] },
  positions: { z: 66, from: 61.2, step: 2.45, count: 9, lit: [2, 7] },
  // [x0, x1, z0, z1, how many along, across]
  bells: [54, 92, 70, 95, 9, 4],
  tubes: [
    [
      [65.4, 7.6, 60.24],
      [47, 7.6, 60.24],
    ],
    [
      [46.24, 7.6, 61],
      [46.24, 7.6, 84.7],
      [46.24, 2.5, 84.7],
    ],
    [
      [76.6, 7.6, 60.24],
      [81, 7.6, 60.24],
    ],
  ],
  // the wall cells the counting board and the boxes at the doors hang on: no shelf, no pipe there
  taken: [...Array.from({ length: 13 }, (_, i) => [29 + i, 29]), [22, 42], [16, 42], [9, 36], [34, 28], [37, 19], [48, 15],
    [23, 20], [23, 21], [33, 20], [37, 27], [35, 49], [36, 49], [37, 49], [53, 23], [54, 23], [55, 23]], // prettier-ignore
};

/** what only this level has, into `still` */
export function customsPieces(W, map, M, slab, still) {
  still.add(customsFront(W.front, M, slab));
  const { at, step, cols, rows, from, fresh } = W.numbers,
    list = [];
  for (let i = 0; i < cols * rows; i++) list.push([at[0] + Math.floor(i / rows) * step[0], at[1] + (i % rows) * step[1], from + i, false]);
  list.push([...fresh, true]);
  still.add(
    floorNumbers(
      list.filter(([x, z]) => map.kind(Math.floor(x / 2), Math.floor(z / 2)) === 'floor' && map.floor(Math.floor(x / 2), Math.floor(z / 2)) === 0),
      0,
    ),
  );
  const P = W.positions;
  for (let i = 0; i < P.count; i++) {
    const x = P.from + i * P.step,
      cell = [Math.floor(x / 2), Math.floor(P.z / 2)];
    if (map.floor(cell[0], cell[1]) > 0 || map.floor(cell[0], cell[1] - 1) < 2) continue; // (the stairs)
    const g = grille(i + 1, P.lit.includes(i));
    g.position.set(x, 0, P.z);
    still.add(g);
  }
  const [x0, x1, z0, z1, nx, nz] = W.bells,
    bells = [];
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++) {
      const x = x0 + ((i + 0.5 * (j % 2)) / nx) * (x1 - x0) + chance(i, j) - 0.5,
        z = z0 + (j / (nz - 1)) * (z1 - z0) + chance(j, i) - 0.5,
        s = 0.55 + 0.5 * chance(i * 3, j);
      if (Math.hypot(x - 85, z - 80) < 3 || (x > 70 && z < 73)) continue; // (the hoist; the board's own sight line)
      bells.push([x, 6.3 + 1.1 * chance(i, j * 5), z, s, map.ceilingAt(Math.floor(x / 2), Math.floor(z / 2)) + 0.1]);
    }
  still.add(roofBells(bells));
  still.add(slipTubes(W.tubes));
}
