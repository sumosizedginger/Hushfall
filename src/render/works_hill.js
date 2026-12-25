// LAMPLIGHTER HILL'S SET PIECES (2026-12-25, level 5): the table buildWorks reads (quayworks.js WORKS) and what only this level has, put up by `hillPieces`: the lip along
// every edge, the faces of the cliffs, the fronts of the low houses, the crypts, the winch, the beacon and what choked it, the hill behind the hill, and the first red of
// the morning over the sea. What moves and burns is hillview.js. In metres.
import * as THREE from 'three';
import { Kit, chance } from './props_quay.js';
import { gallows, IRON, PALE, STONE, beaconHead, cliffs, crypt, edgesOf, hut, deadTree, thorn, winch, winchFrame } from './props_hill.js';

export const HILL = {
  pictures: [], // (nothing hangs on a hillside)
  far: 340, // how far the eye reaches: the town is on the other side of the harbour, and it has to answer from there
  skyline: [], // (its own: the town, the lighthouse, the ridge)
  // the winch house: three holes to look out of, and to be shot at through
  windows: [
    [42, 7, 1, 0],
    [42, 11, 1, 0],
    [44, 13, 0, -1],
  ].map(([x, z, a, b]) => [[x, z], [a, b], 'dawn', { w: 1.5, h: 1.8, sill: 16.9, bars: [3, 3], foot: 16 }]),
  sun: { color: [1, 0.45, 0.3], power: 4.4, sky: [0.5, 0.42, 0.7], glow: 1.6 },
  braces: [],
  heroes: [],
  bunting: [],
  lampPower: 2,
  // what stands higher than a step wears stone, not its own floor
  cliff: {
    tex: 'tower_stone_a',
    tint: 0x9a8aa6,
    from: 1.2,
    walls: { '#': 0xd2c6de, T: 0xdccfe0, B: 0xe6cfc4, P: 0xecdcd2 },
    fronts: {
      rects: [
        [41, 33, 44, 36],
        [37, 42, 39, 44],
        [47, 39, 50, 42],
      ],
      tex: 'wall_plaster_a',
      tint: 0xb8a49c,
    },
  },
  // the blocks of wall something stands on: their tops stay level (walltops.js)
  even: [[7, 46, 10, 49], [13, 39, 16, 41], [42, 6, 46, 13], [32, 24, 36, 26], [11, 14, 13, 15], [22, 15, 24, 16], [39, 61, 40, 62]], // prettier-ignore
  // the red over the sea: where it is, and how wide
  dawn: { dir: [1, 0.18], wide: 1.05, high: 62 },
  roofs: [
    { box: [13.7, 91.7, 22.3, 100.3], y: 10, rise: 2.7, axis: 'x', chimney: [16, 96], over: 0.4, above: true },
    { box: [25.7, 77.7, 34.3, 84.3], y: 10, rise: 2.3, axis: 'x', chimney: [31, 81], over: 0.4, above: true },
    { box: [83.7, 11.7, 94.3, 28.3], y: 20, rise: 3.4, axis: 'z', chimney: [91, 16], over: 0.4, above: true }, // the engine house
    { box: [63.7, 47.7, 73.7, 53.8], y: 20, rise: 2, axis: 'x', over: 0.2, above: true }, // over the cage
    // the two rooms in the rock, the oil store and the locker: their roofs lie between the walls
    { box: [10.4, 62.2, 17.6, 69.8], y: 11.1, rise: 0.7, axis: 'z', over: 0 },
    { box: [82.4, 56.2, 89.8, 61.8], y: 22.1, rise: 0.7, axis: 'z', over: 0 },
    { box: [85.7, 97.7, 88.3, 100.3], y: 26.1, rise: 0.9, axis: 'x', over: 0.5, above: true }, // over the gate in the wall of the upper street
  ],
  life: {
    perches: [
      [18, 12.8, 96],
      [30, 12.4, 81],
      [89, 23.6, 20],
    ],
    aloft: 6,
    over: [56, 90, 40],
    smoke: [
      [91, 24.4, 16, 1.4, 0x3a3444],
      [16.95, 3.6, 117.4, 0.5, 0x6a6070],
    ],
  },
  ground: {
    rails: [{ gauge: 1.2, path: [[60, 55], [60, 113], [59, 121], [55, 128]] }], // prettier-ignore
    drains: [
      [40, 24.6, 70],
      [80, 74, 96],
    ],
    kerbs: [],
    bays: [],
    weeds: [
      [12, 74, 34, 74, 22],
      [46, 70, 46, 108, 26],
      [12, 18, 34, 18, 20],
    ],
    papers: [30, 120, 26, 8, 12],
    dropped: [
      ['hat', 34.6, 120.4, 0.4],
      ['boot', 26.2, 103.4, 2.2],
      ['lamp', 40.4, 97, 0.5],
      ['coil', 58.2, 104.2, 0.2],
      ['hat', 24.6, 60.2, 1.1],
      ['boot', 20.4, 36.4, 0.3],
      ['lamp', 78.4, 63, 1.9],
      ['hat', 90, 86.6, 2.1],
    ],
  },
  hut: [18, 0, 115.22, 0],
  crypts: [
    [25, 30, 6, 4, 12, 4],
    [47, 32, 6, 4, 12, 4],
  ],
  wheel: { at: [69, 23.6, 51], r: 1.7, foot: 20 },
  winch: [90.9, 16, 20], // the drum its rope is wound on, in the house
  gallows: { x: [77.8, 79.6, 87], z: 87, roof: 24.5, foot: 22, top: 29.1 }, // the oil hoist over the upper street
  beacon: { at: [80, 38.6, 124], foot: 30 },
  // it came up out of the harbour, and went for the light (hillview.js: it dies when the light comes back)
  choke: [
    {
      pts: [
        [74, -1, 133],
        [71.2, 5, 129.6],
        [70.9, 12, 126],
        [71.1, 19, 127.8],
        [71.2, 25, 125.4],
        [74, 27.2, 124.6],
        [77.2, 28.8, 126.8],
        [80.2, 31, 126.8],
        [82.8, 33, 124],
        [80.8, 35.4, 121.6],
        [78, 37.2, 123.4],
        [79.4, 39.8, 125.4],
        [81.4, 41, 124],
      ],
      r0: 1.25,
      r1: 0.2,
    },
    {
      pts: [
        [71, -1, 120],
        [71.2, 4, 121.6],
        [70.9, 10, 118.8],
        [71.2, 17, 121],
        [71.1, 24, 122.4],
        [73.6, 27, 123],
        [77.2, 29, 121.2],
        [80.8, 31.4, 121.2],
        [82.4, 34.2, 123.4],
        [81.4, 37, 126],
      ],
      r0: 0.95,
      r1: 0.16,
    },
    {
      pts: [
        [71, 8, 126.6],
        [70.8, 13, 129.8],
        [71, 18, 130.6],
        [71.4, 24, 129],
        [73, 26.7, 128],
      ],
      r0: 0.5,
      r1: 0.14,
    },
    {
      pts: [
        [71, 6, 121.6],
        [70.9, 11, 115.4],
        [71.1, 17, 113.6],
        [71.4, 23.4, 114.6],
      ],
      r0: 0.42,
      r1: 0.1,
    },
  ],
};

const tint = (hex, k) => new THREE.Color(hex).multiplyScalar(k).toArray();
const WOOD = [0.62, 0.5, 0.42],
  wood = (k) => () => WOOD.map((v) => v * k);

/** a front for the low houses of the upper street: a frame of timber, a door or a pair of shutters to every cell, all of them shut */
function fronts(k, edges, rects) {
  const own = edges.filter((e) => rects.some(([x0, z0, x1, z1]) => e.cell[0] >= x0 && e.cell[0] <= x1 && e.cell[1] >= z0 && e.cell[1] <= z1));
  for (const e of own) {
    const id = e.cell[0] * 7 + e.cell[1] * 13,
      h = e.y - e.low;
    k.place([e.x, e.low, e.z], [0, Math.atan2(e.n[0], e.n[1]), 0]);
    k.box('wood', 2, 0.2, 0.12, wood(0.7), [0, h - 0.34, 0.06]);
    k.box('wood', 0.16, h - 0.4, 0.1, wood(0.6), [-0.96, (h - 0.4) / 2, 0.05]);
    if (chance(id, 1) < 0.34) {
      k.box('wood', 0.94, 1.95, 0.07, wood(0.42 + 0.2 * chance(id, 2)), [0.1, 0.98, 0.04]);
      k.ball('plain', 0.045, 0xb99a58, [0.44, 1, 0.1], [1, 1, 1], 6);
      k.box('plain', 1.2, 0.1, 0.1, STONE, [0.1, 0.05, 0.05]);
    } else {
      for (const s of [-1, 1]) {
        k.box('wood', 0.46, 0.96, 0.06, wood(0.5 + 0.2 * chance(id, 3)), [0.08 + s * 0.24, 1.36, 0.05]);
        for (const y of [1.08, 1.64]) k.box('wood', 0.44, 0.07, 0.03, wood(0.34), [0.08 + s * 0.24, y, 0.09]);
      }
      k.box('wood', 1.12, 0.08, 0.16, wood(0.75), [0.08, 0.84, 0.08]);
    }
  }
  k.place();
}

/** the hill behind the hill: a ridge round the north and the west, dark against the sky */
function ridge(still) {
  const at = [],
    M = new THREE.MeshLambertMaterial({ color: 0x3a3350, flatShading: true });
  for (let i = 0; i <= 26; i++) {
    const t = i / 26,
      a = Math.PI * (0.98 + 0.86 * t), // from the south-west, by the north, to the north-east
      far = 104 + 16 * chance(i, 1),
      h = 24 + 26 * Math.sin(Math.PI * Math.min(1, t * 1.15)) + 9 * (chance(i, 2) - 0.5);
    at.push([54 + Math.cos(a) * far, 62 + Math.sin(a) * far, h]);
  }
  const pos = [];
  for (let i = 0; i + 1 < at.length; i++) {
    const [ax, az, ah] = at[i],
      [bx, bz, bh] = at[i + 1],
      foot = (x, z, k) => [54 + (x - 54) * k, 0, 62 + (z - 62) * k];
    const A = foot(ax, az, 0.8),
      B = foot(bx, bz, 0.8),
      m = [(ax + bx) / 2, Math.min(ah, bh) * 0.55, (az + bz) / 2].map((v, k) => (k === 1 ? v : (k ? 62 : 54) + (v - (k ? 62 : 54)) * 0.91));
    for (const t of [[A, B, m], [A, m, [ax, ah, az]], [B, [bx, bh, bz], m], [m, [bx, bh, bz], [ax, ah, az]]]) pos.push(...t.flat()); // prettier-ignore
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  M.side = THREE.DoubleSide;
  still.add(new THREE.Mesh(g, M));
}

/** the first light: a band of red low over the sea, all gone a third of the way up. It goes round with the eye, as the sky does (view.js) */
export function makeDawn(D) {
  const mid = Math.atan2(D.dir[0], -D.dir[1]),
    rows = [
      [-3, 0xff4a20, 0.55],
      [2, 0xff5228, 0.62],
      [9, 0xf03a44, 0.4],
      [20, 0xb02a5c, 0.22],
      [38, 0x58246a, 0.1],
      [D.high, 0, 0],
    ],
    n = 40,
    pos = [],
    col = [],
    idx = [];
  rows.forEach(([y, c, k], j) => {
    for (let i = 0; i <= n; i++) {
      const off = (i / n - 0.5) * 2 * Math.PI * 0.62,
        a = mid + off,
        w = Math.exp(-((off / D.wide) ** 2)) * Math.min(1, (1 - Math.abs(i / n - 0.5) * 2) * 5);
      pos.push(Math.sin(a) * 146, y, -Math.cos(a) * 146);
      col.push(...tint(c, k * w));
      if (i < n && j + 1 < rows.length) {
        const q = j * (n + 1) + i;
        idx.push(q, q + 1, q + n + 2, q, q + n + 2, q + n + 1);
      }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  const m = new THREE.Mesh(
    g,
    new THREE.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
      side: THREE.DoubleSide,
    }),
  );
  m.renderOrder = -0.5;
  m.frustumCulled = false;
  return m;
}

/** what only this level has, into `still` */
export function hillPieces(W, map, still, T) {
  const tex = { crate_wood_a: T('crate_wood_a'), pod_organic_a: T('pod_organic_a') },
    all = edgesOf(map, 1.2),
    { rects } = W.cliff.fronts,
    ours = (e) => rects.some(([x0, z0, x1, z1]) => e.cell[0] >= x0 && e.cell[0] <= x1 && e.cell[1] >= z0 && e.cell[1] <= z1),
    k = new Kit(tex);
  cliffs(k, all);
  fronts(k, all.filter(ours), rects);
  for (const [i, [x, z, w, d, y, h]] of W.crypts.entries()) crypt(k, x, z, w, d, y, h, i * 9);
  winchFrame(k, W.wheel.at, W.wheel.r, W.wheel.foot);
  winch(k, W.winch);
  gallows(k, W.gallows);
  beaconHead(k, W.beacon.at, W.beacon.foot);
  const [hx, hy, hz, turn] = W.hut;
  k.place([hx, hy, hz], [0, turn, 0]);
  hut(k, tex);
  k.place();
  // chimneys on the roofs you can stand on, and nothing straight that grows
  for (const [x, z] of [
    [83, 67],
    [95, 79],
  ])
    (k.box('plain', 0.7, 1.7, 0.7, tint(0x8a5a4c, 0.8), [x, 25.3, z]), k.box('plain', 0.86, 0.14, 0.86, PALE, [x, 26.2, z]));
  // two dead trees behind the churchyard wall, over it: the first thing you see against the red from the lane
  deadTree(k, [8.6, 12.5, 21], 17, 3, [0.8, 0.5]);
  deadTree(k, [33, 12.5, 14.4], 14, 8, [0.9, 0.3]);
  thorn(k, [105.6, 25.9, 119.4], 1.2, 5, -1);
  thorn(k, [9.4, 15.4, 24], 1.5, 11, 1);
  thorn(k, [9.2, 15.6, 40], 1.2, 17, 1);
  // a rail where the last stair hangs over nothing, half of it gone
  for (let i = 0; i < 6; i++) if (i !== 3) k.bar('plain', [73.9, 16.6 + i * 1.0, 50 + i * 4], [73.9, 17.7 + i * 1.0, 50 + i * 4], 0.06, IRON);
  still.add(k.group());
  ridge(still);
}
