// THE SIGNAL HOUSE'S SET PIECES (2026-12-30, level 7): the table buildWorks reads (quayworks.js WORKS) and what only this level has, put up by `signalPieces`: her lit window over
// the porch and the mast, the glass of her room, the fuse board, the dynamo in its water, the lens on its chains, the aerial. The picture is baked WITHOUT current: the moon, the
// lanterns, the pods and her two windows are all the light there is, until a fuse goes in (signalview.js). The sculptures: signalkit.js. In metres; a window's wall is in cells.
import * as THREE from 'three';
import { Kit, chance } from './props_quay.js';
import { wordBoard } from './works_market.js';
import { THROUGH, listeningPost, pane } from './listening.js';
import { holeAt, porchWindow } from './porchwindow.js';
import { aerial, board, bed, dynamo, insulators, knifeSwitch, lens, socket, yardWall } from './signalkit.js';

const NIGHT = { w: 1.3, h: 1.2, sill: 2.5, bars: [2, 2], far: 12 },
  LOFTY = { w: 1.6, h: 2.6, sill: 5.2, bars: [2, 4], far: 22 },
  INNER = { w: 1.5, h: 1.8, sill: 1.1, bars: [3, 3], far: 6, inner: true };
const IRON = 0x3c4350,
  BRASS = 0xc8963c,
  DARK = 0x241c22;

export const SIGNAL = {
  windows: [
    // from room to room, open both ways once the glass is out
    ...[21, 25].map((z) => [[8, z], [1, 0], 'west', { ...INNER, inner: false }]),
    ...[12].map((x) => [[x, 16], [0, 1], 'quay', INNER]),
    ...[12, 25].map((x) => [[x, 30], [0, 1], 'quay', INNER]),
    [[29, 21], [1, 0], 'west', INNER],
    // and what the moon comes in by
    ...[7, 13].map((z) => [[2, z], [1, 0], 'west', NIGHT]),
    ...[12, 16, 22, 26].map((x) => [[x, 41], [0, -1], 'dawn', NIGHT]),
    ...[13, 20, 27, 33].map((z) => [[57, z], [-1, 0], 'east', LOFTY]),
    ...[12, 20, 27, 34].map((z) => [[43, z], [1, 0], 'west', LOFTY]),
  ], // prettier-ignore
  sun: { color: [0.44, 0.6, 1], power: 4.6, sky: [0.3, 0.4, 0.7], glow: 1.5 }, // the moon
  braces: [],
  roofs: [
    // behind the front with her window (its gable end is that front, and her room there is in between: porchwindow.js):
    // the hall; the cellar; the beds; her own; the passage; the bench; the loft, which stands over them all
    { box: [17.8, 33.8, 58.4, 60.4], y: 5.4, loft: true, rise: 3.6, axis: 'x', over: 0.05 },
    { box: [3.7, 9.7, 26.3, 33.8], y: 5.4, loft: true, rise: 2.4, axis: 'z', chimney: [9, 14], over: 0.3 },
    { box: [15.7, 60.4, 60.4, 82.3], y: 5.4, loft: true, rise: 3, axis: 'x', chimney: [50, 78], over: 0.3 },
    { box: [29.7, 11.7, 58.3, 33.8], y: 5.4, loft: true, rise: 2.4, axis: 'x', chimney: [40.6, 13.6], over: 0.3 },
    { box: [59.7, 35.7, 66.3, 41.9], y: 5.4, loft: true, rise: 1.2, axis: 'x', over: 0.2 },
    { box: [58.4, 41.9, 81.7, 52.3], y: 9.3, loft: true, rise: 1.6, axis: 'x', over: 0.1 },
    { box: [81.7, 13.7, 118.3, 74.3], y: 9.4, loft: true, rise: 4.6, axis: 'z', chimney: [112, 20], over: 0.4 },
  ],
  lampPower: 1.9,
  // (only in the baked picture)
  glows: [
    { at: [35, 2.1, 35.4], color: 0xffb648, power: 45, reach: 15 }, // her glass
    { at: [34.4, 2.34, 33.5], color: 0xffc070, power: 26, reach: 9 }, // the lamp over her desk, behind it
    { at: [13.6, 5.8, 47], color: 0xffb648, power: 90, reach: 16 }, // her window over the porch
    { at: [35, 2.4, 29.6], color: 0xffb648, power: 30, reach: 12 }, // her set, inside
    { at: [100, 4.4, 15.4], color: 0xffa040, power: 40, reach: 8 }, // the spare valves
    { at: [62, 2, 37], color: 0xffa040, power: 26, reach: 7 }, // her bench
    ...[[28, 52], [46, 42], [50, 54], [24, 38]].map(([x, z]) => ({ at: [x, 3.7, z], color: 0x6c88dc, power: 15, reach: 16 })), // prettier-ignore
    ...[[10, 14], [20, 26]].map(([x, z]) => ({ at: [x, 3.7, z], color: 0x5c9ac8, power: 15, reach: 15 })), // prettier-ignore
    ...[[24, 72], [38, 72], [52, 72]].map(([x, z]) => ({ at: [x, 3.7, z], color: 0x6c88dc, power: 15, reach: 15 })), // prettier-ignore
    { at: [72, 5, 46], color: 0x6c88dc, power: 22, reach: 16 },
    ...[[101, 26], [101, 42], [101, 62]].map(([x, z]) => ({ at: [x, 8, z], color: 0x6c88dc, power: 60, reach: 24 })), // prettier-ignore
  ],
  heroes: [],
  bunting: [],
  shafts: false,
  plain: true, // no stone laid under the lanterns: a carpet is a carpet and her floor is hers
  racks: true, // what goes over here by the row is racks of relays (signalkit.js)
  beds: [8, 31, 29, 40], // the tables in these cells are beds
  switches: { board: ['fuse-brass', 'fuse-iron', 'fuse-bell'], knife: ['breaker', 'lamps', 'send'], mid: 47 },
  pictures: [
    { kind: 'chart', at: [18, 2.5, 38], n: [1, 0], w: 2.6, lamp: 0 },
    { kind: 'light', at: [31, 2.4, 60], n: [0, -1], w: 1.3, lamp: 0 },
    { kind: 'home', at: [44, 2.4, 60], n: [0, -1], w: 1.3, lamp: 0 },
    { kind: 'orrin', at: [40, 2.4, 82], n: [0, -1], w: 1.3, lamp: 0 },
  ],
  trim: {
    cornice: [[18, 34, 58, 60], [16, 62, 60, 82]],
    trusses: [22, 32, 42, 52, 62, 70].map((z) => ({ a: [88, z], b: [114, z], y: 8.8, h: 0.9 })),
  }, // prettier-ignore
  words: [
    { text: 'SIGNALS', at: [15.86, 3.35, 47], n: [-1, 0], px: 0.07 },
    // over its three sockets, what each one wakes
    { text: 'HALL', at: [45.7, 3.02, 34.2], n: [0, 1], px: 0.03 },
    { text: 'BEDS', at: [47, 3.02, 34.2], n: [0, 1], px: 0.03 },
    { text: 'RADIO', at: [48.3, 3.02, 34.2], n: [0, 1], px: 0.03 },
    { text: 'DYNAMO', at: [21, 3.45, 34.12], n: [0, 1], px: 0.06 },
    { text: 'SEND', at: [39, 2.55, 31.9], n: [0, -1], px: 0.045 },
    { text: 'BEDS', at: [37, 3.45, 59.88], n: [0, -1], px: 0.06 },
    { text: 'AERIAL', at: [57.88, 3.45, 47], n: [-1, 0], px: 0.06 },
  ],
  // no pipe, shelf or notice of the level's own across her glass, the board, the big switches, the words over the doors, her ladder
  taken: [
    [15, 16],
    [16, 16],
    [17, 16],
    [18, 16],
    [19, 16],
    [21, 16],
    [22, 16],
    [23, 16],
    [24, 16],
    [25, 16],
    [4, 5],
    [5, 5],
    [43, 21],
    [43, 22],
    [43, 24],
    [20, 16],
    [15, 10],
    [15, 9],
    [8, 22],
    [8, 24],
  ],
  porch: {
    x: 16.04,
    z: 47,
    y: 3.9,
    from: 4,
    wall: 4.2,
    walls: [
      [42, 1],
      [52, -1],
    ],
  },
  herDoor: [20, 16],
  through: THROUGH, // the wall between the hall and her room is open to the eye
  dynamo: [16, 0, 21],
  lens: { at: [39, 1.88, 47], size: 0.75 },
  aerial: [101, 8.7, 47],
};

/** the front of the house over the porch: weathered boards, slates down the gable, her window, the mast with its stays */
function front(k, P) {
  k.place([P.x, 0, P.z], [0, -Math.PI / 2, 0]);
  const over = (u) => P.y + 5.4 - Math.abs(u) * 0.52;
  for (let i = 0; i < 26; i++) {
    const u = (i - 12.5) * 0.52,
      h = over(u);
    // (where her window is, a board stops at the sill and goes on over the arch)
    const paint = [0.5 + 0.12 * chance(i), 0.5 + 0.1 * chance(i, 2), 0.56],
      gap = holeAt(u);
    for (const [a, b] of gap ? [[P.y, P.y + gap[0]], [P.y + gap[1], h]] : [[P.y, h]]) k.box('wood', 0.5, b - a, 0.14, paint, [u, (a + b) / 2, -0.1]); // prettier-ignore
  }
  for (const s of [-1, 1])
    for (let i = 0; i < 12; i++) {
      const c = new THREE.Color(0x3e4460).multiplyScalar(0.8 + 0.35 * chance(i, s + 2)).toArray();
      k.box('plain', 0.66, 0.09, 0.7, c, [s * (0.3 + i * 0.6), over(0.3 + i * 0.6) + 0.22, 0.16], [0, 0, -s * 0.48]);
    }
  k.place();
  for (const [z, n] of P.walls) yardWall(k, P.from, P.x, z, n, P.wall);
  k.place([P.x - 0.1, P.y, P.z], [0, -Math.PI / 2, 0]);
  porchWindow(k);
  // the mast: three legs, laced; five wires away over the roofs
  k.place([P.x + 3, P.y + 3.5, P.z - 1.2]);
  const H = 15,
    leg = (t, i) => {
      const r = 0.95 * (1 - t * 0.85),
        a = (i * Math.PI * 2) / 3;
      return [r * Math.cos(a), t * H, r * Math.sin(a)];
    };
  for (let i = 0; i < 3; i++) {
    k.bar('plain', leg(0, i), leg(1, i), 0.1, 0x565a70);
    for (let r = 0; r < 14; r++) k.bar('plain', leg(r / 14, i), leg((r + 1) / 14, i + 1), 0.045, 0x4a4e62);
  }
  k.ball('glow', 0.2, 0xff4030, [0, H + 0.2, 0]);
  for (let i = 0; i < 5; i++) {
    const far = [
      [0, H - 0.6 - i * 0.8, 0],
      [-10, H - 4.2 - i * 0.7, 3 - i * 2.2],
      [-26, H - 6 - i * 0.5, 9 - i * 4.5],
    ];
    k.tube('plain', far, 0.03, 0x20202c, 16, 4);
    insulators(k, 4, [-2.4, H - 1.4 - i * 0.78, 0.5 - i * 0.4]);
  }
  k.place();
}

/** where the water in the cellar has been: a dark, uneven margin round it that dries outward, and a pale line of scum at its lip */
function shore(map) {
  const S = map.cell,
    [x0, z0, x1, z1] = map.wings.live.rect.map((v, i) => (v + (i > 1 ? 1 : 0)) * S),
    L = [x1 - x0, z1 - z0],
    round = 2 * (L[0] + L[1]),
    N = 220,
    P = [],
    C = [],
    I = [];
  const at = (s) => {
    let d = (s % 1) * round;
    for (const [x, z, dx, dz, l] of [[x0, z0, 1, 0, L[0]], [x1, z0, 0, 1, L[1]], [x1, z1, -1, 0, L[0]], [x0, z1, 0, -1, L[1]]]) {
      if (d <= l) return [x + dx * d, z + dz * d, dz, -dx];
      d -= l;
    }
    return [x0, z0, 0, -1];
  }; // prettier-ignore
  for (let i = 0; i <= N; i++) {
    const [x, z, nx, nz] = at(i / N),
      far = 0.55 + 0.5 * Math.sin(i * 0.37) * Math.sin(i * 0.11 + 2) + 0.35 * chance(i, 61);
    [
      [-0.25, 0.1, 0],
      [0.02, 0.04, 0.72],
      [0.35 * far, 0.014, 0.6],
      [far, 0.012, 0],
    ].forEach(([o, y, a]) => {
      P.push(x + nx * o, y, z + nz * o);
      C.push(0.035, 0.045, 0.05, a);
    });
    if (i < N) for (let q = 0; q < 3; q++) I.push(i * 4 + q, i * 4 + q + 4, i * 4 + q + 1, i * 4 + q + 1, i * 4 + q + 4, i * 4 + q + 5);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 4));
  g.setIndex(I);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  m.renderOrder = 2;
  m.userData.keep = true;
  return m;
}
/** the corner she lives in: a camp bed, a rug, a stove with its door ajar */
function corner(k) {
  k.place([33.1, 0, 18.2]);
  bed(k, 1, false);
  k.place([37.6, 0.012, 20.4], [0, 0.12, 0]);
  k.sheet('plain', 20, 12, (u, v) => [(u - 0.5) * 3.4, 0.012, (0.5 - v) * 2.3], (u, v) => {
    const e = Math.min(u, 1 - u, v, 1 - v),
      d = Math.abs((u * 5) % 1 - 0.5) + Math.abs((v * 3) % 1 - 0.5);
    return new THREE.Color(e < 0.07 ? 0xc8a860 : d < 0.34 ? 0xb8863a : 0x7a2e2e).toArray();
  }); // prettier-ignore
  k.place([40.6, 0, 14.7]);
  k.add('plain', new THREE.CylinderGeometry(0.34, 0.4, 1.0, 18), 0x2c2a30, [0, 0.68, 0]);
  for (const y of [0.2, 1.18]) k.add('plain', new THREE.CylinderGeometry(0.44, 0.44, 0.07, 18), IRON, [0, y, 0]);
  k.box('plain', 0.34, 0.3, 0.04, IRON, [0, 0.62, 0.38]);
  for (let i = 0; i < 4; i++) k.box('glow', 0.045, 0.2, 0.02, [1.3, 0.45, 0.1], [-0.11 + i * 0.075, 0.62, 0.405]);
  k.tube('plain', [[0, 1.2, 0], [0, 2.4, 0], [0, 3.1, -0.1], [0, 3.4, -0.7]], 0.11, 0x33323a, 12, 10); // prettier-ignore
  for (const a of [0.5, 2.6, 4.7]) k.bar('plain', [0.26 * Math.cos(a), 0.2, 0.26 * Math.sin(a)], [0.36 * Math.cos(a), 0, 0.36 * Math.sin(a)], 0.05, IRON);
  k.place();
}
/** the lead from the dynamo: over a beam, down into the water, where it lies with its end bare */
function cable(k) {
  k.tube(
    'plain',
    [
      [13, 0.4, 22],
      [10.4, 1.2, 22.4],
      [8.9, 3.9, 23.2],
      [8.6, 3.95, 23.6],
      [9.4, 2.2, 24.4],
      [9.8, 0.16, 25.2],
      [11.4, 0.1, 25.8],
    ],
    0.06,
    DARK,
    34,
    7,
  );
  k.box('wood', 0.22, 0.26, 7, [0.5, 0.36, 0.26], [8.8, 3.76, 23]);
  k.add('plain', new THREE.CylinderGeometry(0.045, 0.03, 0.22, 8), 0xd8783c, [11.5, 0.12, 25.84], [0, 0.3, Math.PI / 2]);
}
/** the valve store behind the loft's wall: shelves of spare valves, every one of them warm. And her workbench behind the crack in the passage: a long chain, half made */
function stores(k) {
  for (let j = 0; j < 4; j++) {
    k.box('wood', 5.7, 0.05, 0.24, [0.55, 0.4, 0.28], [101, 3.7 + j * 0.62, 14.11]);
    for (const x of [98.5, 100.2, 101.9, 103.6]) k.bar('plain', [x, 3.67 + j * 0.62, 14.2], [x, 3.4 + j * 0.62, 14.06], 0.035, IRON);
    for (let i = 0; i < 22; i++) {
      const c = chance(i, j * 5),
        p = [98.4 + i * 0.247, 3.73 + j * 0.62, 14.1];
      if (c < 0.12) continue;
      k.add('plain', new THREE.CylinderGeometry(0.06, 0.06, 0.06, 8), DARK, [p[0], p[1] + 0.03, p[2]]);
      const g = new THREE.LatheGeometry([[0.05, 0.05], [0.08, 0.16], [0.055, 0.3], [0.015, 0.36]].map((q) => new THREE.Vector2(...q)), 8); // prettier-ignore
      k.add('glow', g, (_x, y) => [1.25 - 4 * Math.abs(y - 0.16), 0.5 - 2.2 * Math.abs(y - 0.16), 0.08].map((v) => Math.max(0.04, v) * (0.6 + 0.5 * c)), p);
    }
  }
  k.place([63, 0, 36.32]);
  k.box('wood', 3.4, 0.09, 0.6, [0.7, 0.5, 0.34], [0, 0.92, 0]);
  for (const x of [-1.55, 1.55]) k.box('wood', 0.12, 0.9, 0.5, [0.5, 0.35, 0.24], [x, 0.45, 0]);
  for (let i = 0; i < 26; i++) {
    const at = [-1.2 + i * 0.09, 0.99 + 0.01 * (i % 2), 0.1 + 0.12 * Math.sin(i * 0.6)];
    k.add('plain', new THREE.TorusGeometry(0.06, 0.016, 6, 10), i % 5 ? 0x9aa2ac : BRASS, at, [Math.PI / 2, 0, i * 0.6], [1.3, 0.8, 1]);
  }
  k.box('plain', 0.5, 0.012, 0.34, 0xe8dcc0, [1.25, 0.97, 0.05], [0, 0.2, 0]);
  // her tools, each on its nail: the board behind them, handles of wood or red, steel in them, a saw, a coil
  k.box('wood', 1.75, 0.74, 0.05, [0.62, 0.45, 0.3], [-0.62, 1.55, -0.27]);
  for (let i = 0; i < 6; i++) {
    const x = -1.34 + i * 0.21,
      l = 0.16 + 0.1 * chance(i, 4);
    k.ball('plain', 0.018, IRON, [x, 1.82, -0.225], [1, 1, 1], 6);
    k.add('plain', new THREE.CylinderGeometry(0.03, 0.024, 0.16, 8), i % 2 ? RED : 0xb8843c, [x, 1.72, -0.2]);
    k.box('plain', 0.022, l, 0.022, 0x9aa2ac, [x, 1.64 - l / 2, -0.2]);
    if (i % 3 === 0) k.box('plain', 0.15, 0.06, 0.05, 0x8a929c, [x, 1.64 - l, -0.2]);
    else k.box('plain', 0.045, 0.03, 0.014, 0x9aa2ac, [x, 1.63 - l, -0.2]);
  }
  k.add('plain', new THREE.TorusGeometry(0.15, 0.03, 8, 20), 0xc87a3c, [0.05, 1.62, -0.2]);
  k.add('plain', new THREE.TorusGeometry(0.11, 0.025, 8, 18), 0xc87a3c, [0.05, 1.62, -0.17]);
  k.place();
}
const RED = 0xa8322a;

/** a socket of the board, a knife switch, or null: another level's (levelmesh.js) */
export function signalSwitch(W, sw) {
  const Q = W?.switches;
  if (!Q) return null;
  const i = Q.board.indexOf(sw.id);
  return i >= 0 ? socket(i, Q.mid - sw.px) : Q.knife.includes(sw.id) ? knifeSwitch() : null;
}
/** a bed or not: what stands for a table at this place (levelmesh.js) */
export function bedAt(W, map, p, nth, tex) {
  const [x, z] = [Math.floor(p.x / map.cell), Math.floor(p.z / map.cell)],
    r = W?.beds;
  if (!r || x < r[0] || z < r[1] || x > r[2] || z > r[3]) return null;
  const k = new Kit(tex);
  k.place([0, 0, 0], [0, z > (r[1] + r[3]) / 2 ? Math.PI : 0, 0]);
  bed(k, nth, nth % 5 !== 1);
  const g = k.group();
  g.userData.bed = true;
  return g;
}

/** what only this level has, into `still` */
export function signalPieces(W, map, still, T) {
  const tex = { crate_wood_a: T('crate_wood_a'), awning_stripe_a: T('awning_stripe_a') },
    k = new Kit(tex);
  for (const w of W.words) still.add(wordBoard(w, tex));
  front(k, W.porch);
  listeningPost(k);
  still.add(pane());
  k.place([W.switches.mid, 0, 34.1]);
  board(k);
  k.place();
  k.place(W.dynamo);
  dynamo(k);
  k.place();
  cable(k);
  stores(k);
  corner(k);
  // the arm the porch lamp hangs from
  k.bar('plain', [15.98, 4.1, 45], [14.9, 4.17, 45], 0.055, IRON);
  k.bar('plain', [15.98, 3.6, 45], [15.3, 4.13, 45], 0.04, IRON);
  k.box('plain', 0.06, 0.8, 0.16, IRON, [15.95, 3.86, 45]);
  // the ladder in the corner of her room, up through the ceiling
  for (const z of [20.6, 21.2]) k.bar('wood', [32.12, 0, z], [32.12, 4.3, z], 0.07, [0.7, 0.5, 0.34]);
  k.box('wood', 1.5, 0.12, 1.5, [0.5, 0.36, 0.24], [32.7, 4.16, 20.9]);
  k.box('plain', 1.24, 0.13, 1.24, 0x07070c, [32.7, 4.15, 20.9]);
  k.box('glow', 0.05, 0.02, 1.2, [1.5, 0.8, 0.3], [33.3, 4.08, 20.9]); // (a hatch, open on the dark, and lamplight on its edge)
  for (let i = 1; i < 11; i++) k.bar('wood', [32.12, i * 0.38, 20.6], [32.12, i * 0.38, 21.2], 0.05, [0.8, 0.58, 0.4]);
  // the loft: the aerial on its two chains, porcelain on every beam
  k.place(W.aerial);
  aerial(k);
  for (const x of [-0.5, 0.5]) k.bar('plain', [x, -0.1, 0], [x * 2.2, 0.4, 0], 0.03, IRON);
  k.place();
  for (const x of [92, 97, 105, 110]) for (const z of [32, 42, 52, 62]) insulators(k, 4, [x, 7.95, z]); // prettier-ignore
  for (const x of [92, 97, 105, 110])
    k.tube(
      'plain',
      [
        [x, 7.1, 32],
        [x, 6.9, 37],
        [x, 7.1, 42],
        [x, 6.9, 47],
        [x, 7.1, 52],
        [x, 6.9, 57],
        [x, 7.1, 62],
      ],
      0.028,
      0x9a5a34,
      24,
      4,
    );
  still.add(k.group());
  still.add(shore(map));
  // the lens: one thing on one chain (falls.js `bones`)
  const g = new Kit(tex);
  g.breaks = { kind: 'lens' };
  g.place(W.lens.at, [0, 0, 0], W.lens.size);
  lens(g, 1);
  still.add(g.group());
}
