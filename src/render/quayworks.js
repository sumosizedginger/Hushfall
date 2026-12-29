// SET PIECES (2026-12-23, the graphics proof): what stops a level reading as boxes. Windows the low sun comes in by, knee braces under the beams, roofs on
// the buildings (one of them broken), one thing in every room worth remembering, bunting in the wind. Drawn only: every piece hangs over head height,
// lies against a wall, or stands on a roof, so the simulation, its collisions, sight lines and shots never see any of it.
// One table a level (WORKS); a level without one is drawn as before. Units: cells for a window's wall, metres for the rest.
import * as THREE from 'three';
import { LIP, baysOf } from '../engine/panes.js';
import { drain } from './steps.js';
import { chance, Kit, quayGround, quayDock, quayStack } from './props_quay.js';
import { picture, pictureCells } from './pictures.js';
import { ticketStrip } from './tickets.js';
import { pierCells, trimSteps } from './trim.js';
import { CUSTOMS, customsPieces } from './works_customs.js';
import { FERRY, ferryPieces } from './works_ferry.js';
import { MARKET, marketPieces } from './works_market.js';
import { CHANDLERY, chandleryPieces } from './works_chandlery.js';
import { HILL, hillPieces } from './works_hill.js';
import { roofsOf, streetPlan } from './street.js';
import { CELLAR, cellarPieces } from './works_cellar.js';
import { RIPPLE_FRAG, RIPPLE_HEAD, SHIVER_FRAG, SHIVER_HEAD, SHIVER_VERT, shiverAt } from './bellring.js';

const DUSK = {
  quay: [0.3, -0.5, 0.8],
  ferry: [0.9, -0.46, 0.26],
  west: [0.9, -0.37, 0.24],
  yard: [0.88, -0.52, 0.2],
  dawn: [0.62, -0.42, -0.66],
  east: [-0.88, -0.44, 0.16],
};
export const WORKS = Object.freeze({
  C1E1M02: CUSTOMS, // (works_customs.js)
  C1E1M03: MARKET, // (works_market.js)
  C1E1M04: CHANDLERY, // (works_chandlery.js)
  C1E1M05: HILL, // (works_hill.js)
  C1E1M06: FERRY, // (works_ferry.js)
  C1E1S01: CELLAR, // (works_cellar.js)
  C1E1M01: {
    // [the wall's cell, the way into the room, which light]
    windows: [
      ...[5, 9, 10].map((x) => [[x, 19], [0, 1], 'quay']),
      ...[20, 22, 24, 26].map((x) => [[x, 2], [0, 1], 'quay']),
      ...[9, 11, 15, 19, 23, 25].map((z) => [[33, z], [1, 0], 'ferry']),
    ],
    sun: { color: [1, 0.5, 0.2], power: 8, sky: [0.75, 0.42, 0.5], glow: 2.6 },
    // [from, to] along a wall in metres, the way into the room, how high the ceiling is: a brace every `step` metres
    braces: [
      { at: [10, 40], to: [22, 40], n: [0, 1], step: 4 },
      { at: [10, 50], to: [22, 50], n: [0, -1], step: 4 },
      { at: [36, 6], to: [56, 6], n: [0, 1], step: 4 },
      { at: [36, 16], to: [56, 16], n: [0, -1], step: 4 },
      { at: [68, 28], to: [68, 42], n: [1, 0], step: 3.5 },
      { at: [92, 28], to: [92, 42], n: [-1, 0], step: 3.5 },
      { at: [68, 44], to: [68, 56], n: [1, 0], step: 4 },
      { at: [92, 44], to: [92, 56], n: [-1, 0], step: 4 },
    ],
    // x0, z0, x1, z1, the eaves' height, the rise, the ridge's axis; `open` = where the slates are gone
    roofs: [
      { box: [8, 38, 24, 52], y: 4, loft: true, rise: 3.4, axis: 'x', chimney: [21, 47], vane: true },
      { box: [34, 4, 58, 18], y: 4, loft: true, rise: 3, axis: 'x', chimney: [38, 8] },
      { box: [76, 2, 86, 13.9], y: 4, loft: true, rise: 2.4, axis: 'z' }, // the rope store and the bay in front of it
      // its two wings, the rooms each side of the rope store, the net loft
      { box: [85.7, 3.7, 90.3, 9.8], y: 3.95, loft: true, rise: 1.5, axis: 'z', over: 0.25 }, // the ticket drawer behind the rope store
      { box: [57.6, 5.7, 64.3, 16.3], y: 3.95, loft: true, rise: 2.2, axis: 'x', over: 0.35 },
      { box: [27.7, 5.7, 34.4, 16.3], y: 3.95, loft: true, rise: 2.2, axis: 'x', over: 0.35 },
      { box: [67.7, 7.7, 76.3, 15], y: 3.95, loft: true, rise: 1.9, axis: 'x', over: 0.3 },
      { box: [85.7, 9.7, 94.3, 15], y: 3.95, loft: true, rise: 1.6, axis: 'x', over: 0.3 },
      { box: [1.7, 39.7, 8.6, 50.3], y: 3.95, loft: true, rise: 2.2, axis: 'z', over: 0.35 },
      { box: [66, 14, 94, 58], y: 4, loft: true, rise: 4.6, axis: 'z', over: 0.18, chimney: [86, 50] },
    ],
    // the stone dock in the middle of the yard: every raised cell that is not cargo
    dock: [24, 13, 32, 16],
    // gulls and smoke (harbourlife.js): where they stand, how many are always up, the middle and reach of their rounds, the chimneys
    life: {
      perches: [
        [12, 7.45, 45],
        [15.5, 7.45, 45],
        [16.6, 7.45, 45],
        [43, 7.05, 11],
        [50, 7.05, 11],
        [51.2, 7.05, 11],
        [36.4, 0.04, 51.4],
        [46.7, 3.1, 50.6],
        [57.8, 0.04, 51.4],
        [30.9, 0.04, 23.4],
        [80, 8.65, 30],
        [80, 8.65, 48],
      ],
      aloft: 9,
      over: [44, 52, 30],
      smoke: [
        [21, 8.9, 47, 0.55, 0x8a7f8c],
        [38, 8.5, 8, 0.5, 0x8a7f8c],
        [2, 9, -62, 4.6, 0x4a3b52],
        [104, 10, -58, 5.6, 0x52405a],
      ],
    },
    // cargo to climb (the heights are the map's own)
    stack: [[30, 13], [30, 14], [31, 12], [32, 12], [31, 13], [32, 13], [31, 14], [32, 14]], // prettier-ignore
    heroes: [
      { kind: 'ship', at: [19, 2.56, 46.4], yaw: 0.7 },
      { kind: 'whale', at: [46.5, 3.3, 10.4], yaw: 0, len: 10.5 },
      { kind: 'clock', at: [82, 2.45, 41.99], yaw: Math.PI, r: 1.02 },
    ],
    // the rope store: coils on pegs, [the peg, the way off the wall, how long it hangs]
    ropes: [
      [[78, 2.05, 5.1], [1, 0], 0.62],
      [[78, 2.2, 6.1], [1, 0], 0.78],
      [[78, 1.95, 8.9], [1, 0], 0.55],
      [[84, 2.15, 5.3], [-1, 0], 0.8],
      [[84, 2.0, 8.5], [-1, 0], 0.6], // (not on the wall between them: it opens)
      [[84, 2.2, 9.4], [-1, 0], 0.72],
      [[79.1, 2.2, 4], [0, 1], 0.7],
      [[83.1, 2.1, 4], [0, 1], 0.62],
    ],
    // the strip of tickets from the box behind the rope store's back wall, under that wall, over the floor, to whoever just came in by the crack
    tickets: [
      {
        box: { at: [87.94, 1.32, 7], n: [-1, 0] },
        path: [
          [87.86, 1.3, 7],
          [87.84, 0.7, 7],
          [87.8, 0.12, 7],
          [87.3, 0.01, 7.02],
          [86.2, 0.01, 6.9],
          [84.6, 0.01, 7.06],
          [83.5, 0.01, 6.95],
          [82.5, 0.01, 7.25],
          [81.75, 0.01, 7.95],
          [81.5, 0.01, 8.8],
          [81.05, 0.01, 9.6],
          [80.8, 0.01, 10.5],
          [81.05, 0.01, 11.3],
        ],
      },
    ],
    // on the stones of the yard, in metres (props_quay.js quayGround)
    ground: {
      rails: [
        {
          gauge: 1.35,
          path: [
            [45, 18.2],
            [44.4, 21],
            [43, 25],
            [42.9, 30],
            [42.9, 40],
            [42.9, 51.6],
          ],
        },
      ],
      drains: [[30.9, 40, 65.6]],
      kerbs: [
        [30.28, 18.2, 30.28, 30],
        [30.28, 38, 30.28, 51.8],
        [30.6, 51.75, 46, 51.75],
        [54, 51.75, 65.8, 51.75],
      ],
      bays: [
        [34.4, 43.6, 40.6, 48.4, 5],
        [54.6, 40.4, 60.6, 45, 4],
      ],
      weeds: [
        [30.5, 18.4, 30.5, 51, 34],
        [31, 18.4, 64, 18.4, 30],
        [65.6, 19, 65.6, 50, 26],
        [48, 32.3, 60, 32.3, 12],
        [41.9, 20, 41.9, 50, 18],
      ],
      papers: [36, 18.6, 20, 15, 34],
      // they dropped what they held and walked to the bell: a line of it across the yard, toward the tower
      dropped: [
        ['fish', 33.6, 41.6, 0.7],
        ['boot', 35.4, 38.6, 2.2],
        ['hat', 37, 35.8, 0.4],
        ['lamp', 39.3, 33.4, 1.1],
        ['boot', 41.6, 29.6, 0.9],
        ['hat', 44.6, 24.2, 2],
        ['coil', 32.2, 28.4, 0],
        ['coil', 57.4, 49.6, 1.8],
        ['fish', 58.6, 44.4, 2.4],
        ['hat', 61.8, 36.2, 1],
      ],
    },
    // the terminal: the company's name over the chart of where it goes (a pod hangs before the middle of that wall), its posters by the door they all came in by
    pictures: [
      { kind: 'sign', at: [83, 3.13, 28.13], n: [0, 1], w: 5.6, lamp: 0 },
      { kind: 'light', at: [71, 1.5, 28], n: [0, 1], w: 1.1, lamp: 16 },
      { kind: 'orrin', at: [73, 1.5, 28], n: [0, 1], w: 1.1, lamp: 16 },
      { kind: 'home', at: [75, 1.5, 28], n: [0, 1], w: 1.1, lamp: 16 },
      { kind: 'chart', at: [83, 1.62, 28], n: [0, 1], w: 3.8, lamp: 24 },
      { kind: 'sailings', at: [76.4, 2.0, 42], n: [0, -1], w: 4.2, lamp: 22 },
      // on the crane gang's hut (quayhut.js), and everybody but Dunn can read it
      {
        kind: 'notice',
        at: [53, 1.6, 50],
        n: [0, -1],
        w: 1.9,
        lamp: 0,
        // (short lines, big letters: it is read from the other side of the yard)
        lines: [
          ['NO LOADS', 0.665],
          ['OVER HUT', 0.49],
          ['THIS MEANS', 0.3],
          ['YOU DUNN', 0.135, 0xa83226],
        ],
      },
      // the name of the place on its iron shed, either side of the door, to be read from a boat; nobody has painted it since
      { kind: 'ghost', at: [39.4, 1.95, 18], n: [0, 1], w: 8.4, text: 'MARROW', lamp: 0 },
      { kind: 'ghost', at: [51.0, 1.95, 18], n: [0, 1], w: 5.7, text: 'QUAY', lamp: 0, seed: 7 },
    ],
    trim: { piles: [[38, 58.5, 5], [41, 57.4, 4], [28.4, 60.5, 3], [22, 57, 4], [56, 58, 3]] }, // prettier-ignore
    bunting: [
      [
        [49, 3.32, 35],
        [37, 3.32, 21],
      ],
      [
        [37, 3.32, 21],
        [61, 3.32, 21],
      ],
      [
        [49, 3.32, 35],
        [37, 3.32, 49],
      ],
      [
        [49, 3.32, 35],
        [61, 3.32, 49],
      ],
    ],
  },
});
export const WINDOW = Object.freeze({ w: 1.36, sill: 1.12, top: 2.92, bars: [3, 4], bar: 0.05, frame: 0.1, proud: 0.07 });

/** the windows of a map as rectangles in the world: { p (middle of the glass), n, t, w, h, dir (the way the sun travels) } */
export function windowsOf(map) {
  const W = WORKS[map.id];
  if (!W) return [];
  const S = map.cell;
  // (`own` = a window that is not the quay's size: { w, h, sill, bars, far (how many metres in its light is worth following) })
  return W.windows.map(([[cx, cz], n, light, own]) => {
    const h = own?.h ?? WINDOW.top - WINDOW.sill,
      y = (own ? 0 : map.floor(cx + n[0], cz + n[1])) + (own?.sill ?? WINDOW.sill) + h / 2,
      d = DUSK[light],
      l = Math.hypot(...d);
    // (one that is open on both sides has its glass by the wall's outer face: engine/panes.js)
    const at = map.panes?.has(cz * map.w + cx) ? LIP / S - 0.5 : 0.5;
    return {
      cell: [cx, cz],
      p: [(cx + 0.5 + n[0] * at) * S, y, (cz + 0.5 + n[1] * at) * S],
      n: [n[0], 0, n[1]],
      t: [-n[1], 0, n[0]],
      w: own?.w ?? WINDOW.w,
      h,
      bars: own?.bars ?? WINDOW.bars,
      far: own?.far ?? 16,
      ...(own?.front ? { front: own.front } : {}), // the same window in the building's front, before this one
      ...(own?.foot ? { foot: own.foot } : {}), // the floor its shaft of light ends on, where that is not the ground
      dir: d.map((v) => v / l),
    };
  });
}
/** does the sun through window `w` reach the point p? 1, or 0 (outside the pane, or behind a glazing bar) */
export function throughWindow(w, p) {
  const dn = w.dir[0] * w.n[0] + w.dir[2] * w.n[2],
    s = ((p[0] - w.p[0]) * w.n[0] + (p[2] - w.p[2]) * w.n[2]) / dn;
  if (s < 0) return 0;
  const q = p.map((v, k) => v - w.dir[k] * s - w.p[k]),
    u = q[0] * w.t[0] + q[2] * w.t[2] + w.w / 2,
    v = q[1] + w.h / 2;
  if (u < 0 || v < 0 || u > w.w || v > w.h) return 0;
  const [a, b] = w.bars ?? WINDOW.bars,
    fu = (u / w.w) * a,
    fv = (v / w.h) * b,
    eu = (WINDOW.bar * a) / w.w,
    ev = (WINDOW.bar * b) / w.h;
  return Math.abs(fu - Math.round(fu)) < eu / 2 || Math.abs(fv - Math.round(fv)) < ev / 2 ? 0 : 1;
}

const lam = (o) => new THREE.MeshLambertMaterial(o);
/** a box whose paint keeps the walls' scale (one repeat every 2 m) */
function slab(w, h, d, mat, x, y, z, ry = 0) {
  const g = new THREE.BoxGeometry(w, h, d),
    uv = g.attributes.uv,
    n = g.attributes.normal;
  for (let i = 0; i < uv.count; i++) {
    const ax = Math.abs(n.getX(i)) > 0.5,
      ay = Math.abs(n.getY(i)) > 0.5;
    uv.setXY(i, (uv.getX(i) * (ax ? d : w)) / 2, (uv.getY(i) * (ay ? d : h)) / 2);
  }
  const m = new THREE.Mesh(g, mat);
  m.position.set(x, y, z);
  m.rotation.y = ry;
  return m;
}
const beam = (a, b, r, mat, sides = 4) => {
  const A = new THREE.Vector3(...a),
    B = new THREE.Vector3(...b),
    m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, A.distanceTo(B), sides), mat);
  m.position.copy(A).add(B).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize());
  return m;
};
const tri = (pts, mat, uv = null) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flat(), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute((uv ?? pts.map((p) => [(p[0] + p[2]) / 2, p[1] / 2])).flat(), 2));
  g.computeVertexNormals();
  return new THREE.Mesh(g, mat);
};

/** `low`: how high the walls under it reach. What is between them and the eaves is boarded up, and there is a loft floor: from up on the cargo you look at a building */
export function gable(R, M, low = R.y, loft = low, over = () => 0) {
  const [x0, z0, x1, z1] = R.box,
    g = new THREE.Group(),
    alongX = R.axis === 'x',
    len = alongX ? x1 - x0 : z1 - z0,
    half = (alongX ? z1 - z0 : x1 - x0) / 2,
    out = R.over ?? 0.55, // how far the eaves stand out from the wall
    P = (l, side, y) => (alongX ? [x0 + l, y, (z0 + z1) / 2 + side] : [(x0 + x1) / 2 + side, y, z0 + l]),
    slope = R.rise / half,
    eave = R.y - out * slope,
    span = half + out;
  // slates in courses: each a step proud of the one below, so the slope has lines of shadow and a ragged edge
  const rows = Math.max(5, Math.round(Math.hypot(half, R.rise) / 0.75));
  const strip = (l0, l1, side) => {
    for (let i = 0; i < rows; i++) {
      const a = i / rows,
        b = (i + 1.12) / rows,
        s0 = side * span * (1 - a),
        s1 = side * span * (1 - Math.min(1, b)),
        y0 = eave + (R.y + R.rise - eave) * a + 0.1,
        y1 = eave + (R.y + R.rise - eave) * Math.min(1, b) + 0.02,
        rag = (k) => (((Math.sin((i * 7.3 + k * 3.1 + l0) * 12.9898) * 43758.5453) % 1) + 1) % 1,
        e0 = l0 + (l0 > 0 ? rag(1) * 1.3 : -out),
        e1 = l1 - (l1 < len ? rag(2) * 1.3 : -out);
      let q = [P(e0, s0, y0), P(e1, s0, y0), P(e1, s1, y1), P(e0, s1, y1)],
        t = [
          [e0, a],
          [e1, a],
          [e1, b],
          [e0, b],
        ].map(([l, v]) => [l / 2, (v * Math.hypot(half, R.rise)) / 2]);
      const flip = side > 0 !== alongX;
      if (flip) {
        q = q.reverse();
        t = t.reverse();
      }
      g.add(tri([q[0], q[1], q[2], q[0], q[2], q[3]], M.slate, [t[0], t[1], t[2], t[0], t[2], t[3]]));
      const lip = [P(e0, s0, y0), P(e1, s0, y0), P(e1, s0, y0 - 0.12), P(e0, s0, y0 - 0.12)];
      if (!flip) lip.reverse();
      g.add(tri([lip[0], lip[1], lip[2], lip[0], lip[2], lip[3]], M.dark));
    }
  };
  const parts = R.open
    ? [
        [0, R.open[0] - (alongX ? x0 : z0)],
        [R.open[1] - (alongX ? x0 : z0), len],
      ]
    : [[0, len]];
  for (const [a, b] of parts) for (const s of [1, -1]) strip(a, b, s);
  const V = (l0, l1, side, foot = low - 0.06) => [P(l0, side, foot), P(l1, side, foot), P(l1, side, R.y + 0.06), P(l0, side, R.y + 0.06)],
    quad = (q, turn, mat) => {
      if (turn) q.reverse();
      g.add(tri([q[0], q[1], q[2], q[0], q[2], q[3]], mat));
    };
  // the underside of the slates and the board along each verge: from below, the eaves are a thing and not a line in the sky
  for (const [a, b] of parts)
    for (const s of [1, -1]) {
      const l0 = a > 0 ? a : -out,
        l1 = b < len ? b : len + out,
        [y0, y1] = [eave - 0.02, R.y + R.rise - 0.02];
      quad([P(l0, s * span, y0), P(l1, s * span, y0), P(l1, 0, y1), P(l0, 0, y1)], s > 0 === alongX, M.timber);
      // (`above` = a roof you look down on: the far verge stands a hand over the slates, and shows its back)
      const verge = (l, turn) => quad([P(l, s * span, y0), P(l, 0, y1), P(l, 0, y1 + 0.16), P(l, s * span, y0 + 0.16)], turn, M.dark);
      if (a <= 0) for (const k of R.above ? [1, 0] : [1]) verge(l0, (s > 0 === alongX) === !!k);
      if (b >= len) for (const k of R.above ? [1, 0] : [1]) verge(l1, (s > 0 !== alongX) === !!k);
    }
  // (two fingers proud of the bricks: on the very same plane the two fought for every pixel, a strip of noise along the whole terminal)
  // (and where there is a way through under it, the boards begin over the way: the owner, F9, 2026-12-29: "I just walked through a wall...")
  const through = (l, side) => Math.min(...[-0.5, 0.5].map((d) => over(...P(l, side + Math.sign(side) * d, 0).filter((_, i) => i !== 1)) || 0));
  if (low < R.y - 0.05)
    for (const s of [1, -1]) {
      const cells = Math.ceil(len / 2),
        foots = Array.from({ length: cells }, (_, i) => through(Math.min(len - 0.1, ((i + 0.5) * len) / cells), s * half));
      if (!foots.some((f) => f > low + 0.5)) {
        // (a hand or two of board over a door is its lintel: levels 3 and 5)
        quad(V(0, len, s * (half + 0.025)), s > 0 !== alongX, M.timber);
        continue;
      }
      // cut at the lines of the cells, not of the roof
      const start = alongX ? x0 : z0;
      for (let l = 0; l < len - 0.01;) {
        const e = Math.min(len, (Math.floor((start + l) / 2 + 1e-6) + 1) * 2 - start),
          foot = Math.max(low - 0.06, through((l + e) / 2, s * half));
        if (foot < R.y - 0.05) quad(V(l, e, s * (half + 0.025), foot), s > 0 !== alongX, M.timber);
        l = e;
      }
    }
  if (loft < R.y - 0.05)
    for (const [a, b] of parts)
      for (const turn of R.above ? [alongX, !alongX] : [alongX]) quad([P(a, -half, loft), P(b, -half, loft), P(b, half, loft), P(a, half, loft)], turn, M.dark);
  if (R.open && loft < R.y - 0.05)
    // where the slates are gone the loft's boards are half gone too
    for (let l = R.open[0] - (alongX ? x0 : z0), i = 0; l < R.open[1] - (alongX ? x0 : z0); l += 0.42, i++) {
      const from = -half + (chance(i, 3) < 0.3 ? half * (0.5 + chance(i, 5)) : 0),
        to = half - (chance(i, 7) < 0.3 ? half * (0.5 + chance(i, 11)) : 0);
      if (chance(i, 13) < 0.16) continue;
      quad([P(l, from, loft + 0.02), P(l + 0.36, from, loft + 0.02), P(l + 0.36, to, loft + 0.02), P(l, to, loft + 0.02)], alongX, M.timber);
    }
  // the outside of the walls under it, for whoever sees the building from the water (a way out by air, engine/freight.js). Cell by cell: where there
  // is a way through (`over(x, z)` says how high it is, 0 in a wall) the bricks begin above it
  for (const s of R.walls ?? '') {
    const ns = s === 'n' || s === 's',
      at = { n: z0, s: z1, w: x0, e: x1 }[s],
      [from, to] = ns ? [x0, x1] : [z0, z1];
    for (let u = from; u < to - 0.01;) {
      const v = Math.min(to, (Math.floor(u / 2 + 1e-6) + 1) * 2),
        m = (u + v) / 2,
        foot = Math.max(-1.6, ...[-0.5, 0.5].map((d) => (ns ? over(m, at + d) : over(at + d, m)) || -1.6)),
        top = R.y + 0.05;
      if (foot < top - 0.05)
        quad(
          [[u, foot], [v, foot], [v, top], [u, top]].map(([l, y]) => (ns ? [l, y, at] : [at, y, l])), // prettier-ignore
          s === 'n' || s === 'e',
          M.brick,
        );
      u = v;
    }
  }
  // the gable walls
  for (const [l, f] of [
    [0.02, 1],
    [len - 0.02, -1],
  ]) {
    const q = [P(l, -half, R.y), P(l, half, R.y), P(l, 0, R.y + R.rise)];
    if (f > 0 !== alongX) q.reverse(); // (its drawn side outward)
    g.add(tri(q, M.brick));
    if (R.above) g.add(tri([...q].reverse(), M.brick)); // (a shed without walls: its gable is seen from inside too)
    // and boards from there down to the wall
    if (low < R.y - 0.05) quad([P(l, -half, low - 0.06), P(l, half, low - 0.06), P(l, half, R.y), P(l, -half, R.y)], f > 0 !== alongX, M.timber);
  }
  // the ridge, and the rafters where the slates are gone
  g.add(beam(P(-out, 0, R.y + R.rise + 0.08), P(len + out, 0, R.y + R.rise + 0.08), 0.12, M.dark));
  if (R.open) {
    const [a, b] = R.open.map((v) => v - (alongX ? x0 : z0));
    for (let l = a - 0.5, i = 0; l <= b + 0.5; l += 1.1, i++)
      for (const s of [1, -1]) {
        const snap = (i * 5 + (s > 0 ? 2 : 0)) % 7 < 2 ? 0.45 : 1; // a few are broken off short
        g.add(beam(P(l, s * span, eave), P(l, s * span * (1 - snap), eave + (R.y + R.rise - eave) * snap), 0.09, M.timber));
      }
  }
  if (R.chimney) {
    // it begins just under the slates: from the eaves it hung through the ceiling of whatever is raised below (a lantern bay)
    const [cx, cz] = R.chimney,
      h = R.y + R.rise + 1.3,
      off = Math.abs(alongX ? cz - (z0 + z1) / 2 : cx - (x0 + x1) / 2) + 0.56,
      foot = R.y + R.rise * (1 - off / half) - 0.12;
    g.add(slab(1.1, h - foot, 1.1, M.brick, cx, (h + foot) / 2, cz), slab(1.34, 0.22, 1.34, M.dark, cx, h, cz));
    for (const d of [-0.26, 0.26]) g.add(slab(0.28, 0.5, 0.28, M.brick, cx + d, h + 0.34, cz));
  }
  if (R.vane) {
    const [x, , z] = P(0.6, 0, 0),
      y = R.y + R.rise;
    g.add(beam([x, y, z], [x, y + 1.7, z], 0.035, M.dark), beam([x - 0.6, y + 1.3, z], [x + 0.6, y + 1.3, z], 0.03, M.dark));
    g.add(
      tri(
        [
          [x - 0.6, y + 1.05, z],
          [x - 0.6, y + 1.55, z],
          [x - 1.05, y + 1.3, z],
        ],
        M.dark,
      ),
    );
  }
  return g;
}

/** a model of a three-masted ship, 2.6 m long, hung from the beams on two cords: carved strakes, gun ports, a gilded stern, tea-brown sails */
function ship() {
  const k = new Kit(),
    w = (t) => 0.27 * Math.min(1, 0.62 + t * 1.6) * (1 - Math.max(0, (t - 0.55) / 0.45) ** 2.4) ** 0.8,
    rail = (t) => 0.13 + 0.62 * (t - 0.45) ** 2 + (t < 0.24 ? 0.09 : 0) + (t > 0.86 ? 0.04 : 0),
    side = (t, a) => {
      const q = Math.abs(a * 2 - 1);
      return [(t - 0.5) * 2.1 + 0.08 * t * q, rail(t) - (rail(t) + 0.27) * (1 - q ** 2.6), Math.sign(a * 2 - 1) * w(t) * q ** 0.5];
    };
  k.sheet('plain', 40, 24, side, (t, a) => {
    const row = Math.round(Math.abs(a * 2 - 1) * 12), // strakes run with the rail, 12 at the top
      port = row === 10 && Math.round(t * 40) % 4 === 1 && t > 0.12 && t < 0.88;
    return new THREE.Color(port ? 0x100c0a : row < 6 ? 0x7a3a2a : row === 11 || row === 9 ? 0xc8923a : 0x5a3a26)
      .multiplyScalar(row % 2 ? 0.88 : 1.05)
      .toArray();
  });
  k.sheet('plain', 14, 4, (t, v) => [(t - 0.5) * 2.08, rail(t) - 0.05, (v * 2 - 1) * w(t) * 0.95], 0xa87a48);
  k.sheet('plain', 6, 1, (u, v) => (v ? side(0, 0.1 + u * 0.8) : [-1.05, rail(0) - 0.08, 0]), 0xb8863a);
  k.bar('plain', [0.95, 0.2, 0], [1.55, 0.44, 0], 0.03, 0x6a4a2a);
  for (const [x, h, n] of [
    [-0.62, 0.72, 2],
    [0.02, 0.84, 3],
    [0.6, 0.74, 3],
  ]) {
    k.tube(
      'plain',
      [
        [x, -0.05, 0],
        [x, h / 2, 0],
        [x, 0.06 + h, 0],
      ],
      (t) => 0.02 - 0.011 * t,
      0x6a4a2a,
      3,
      6,
    );
    for (const s of [-1, 1])
      for (const d of [-0.1, 0, 0.1]) k.bar('plain', [x + d, rail(0.5 + x / 2.1), s * w(0.5 + x / 2.1)], [x, h * 0.72, 0], 0.006, 0x1a1612);
    for (let i = 0; i < n; i++) {
      const y = 0.2 + (i * (h - 0.16)) / n,
        H = ((h - 0.16) / n) * 0.9,
        W = 0.36 - i * 0.085;
      k.place([x, 0, 0], [0, 0.7, 0]); // the yards are braced round, so the sails show from the side
      k.bar('plain', [0, y + H, -W], [0, y + H, W], 0.014, 0x3a2a1a);
      k.sheet(
        'plain',
        6,
        5,
        (u, v) => [0.02 + 0.13 * Math.sin(Math.PI * v) * (1 - (u * 2 - 1) ** 2 * 0.5), y + H * (1 - v), (u * 2 - 1) * W * (0.92 + 0.12 * v)],
        (u, v) => new THREE.Color(0xd8b888).multiplyScalar(0.8 + 0.3 * Math.sin(Math.PI * v)).toArray(),
      );
      k.place();
    }
  }
  for (const y of [0.75, 0.5])
    k.sheet('plain', 3, 3, (u, v) => [0.66 + (0.85 - y * 0.2) * u, y + (0.4 - y) * u - (1 - u) * v * 0.32 + u * v * 0.02, 0.02 * Math.sin(u * 3)], 0xc8a878);
  return k.group();
}
/** the bones of a whale, hung from the roof: `len` metres, its head at -x: spools with their blades, ribs like the frames of a boat, the long skull */
function whale(len) {
  const k = new Kit(),
    y = (u) => 0.16 * Math.sin(u * 5) - 0.1 * u,
    old = (c) => () => new THREE.Color(0xe0d2ae).multiplyScalar(c).toArray(),
    n = Math.round(len * 2.1),
    x0 = -len / 2;
  for (let i = 0; i < n; i++) {
    const u = i / n,
      s = 0.2 * (1 - 0.68 * u),
      x = x0 + 2.1 + u * (len - 2.1),
      c = 0.82 + 0.25 * chance(i, 2);
    k.add('plain', new THREE.CylinderGeometry(s, s, 0.05, 9), old(c), [x - s * 0.7, y(u), 0], [0, 0, Math.PI / 2]);
    k.add('plain', new THREE.CylinderGeometry(s * 0.72, s * 0.72, s * 1.4, 8), old(c * 0.7), [x, y(u), 0], [0, 0, Math.PI / 2]);
    k.add('plain', new THREE.CylinderGeometry(s, s, 0.05, 9), old(c), [x + s * 0.7, y(u), 0], [0, 0, Math.PI / 2]);
    k.box('plain', s * 0.7, s * 1.9, 0.035, old(c), [x + s * 0.35, y(u) + s * 1.55, 0], [0, 0, -0.3]);
    if (u < 0.86)
      for (const q of [-1, 1]) k.box('plain', s * 0.7, 0.03, s * 1.9, old(c * 0.9), [x + s * 0.2, y(u) - s * 0.1, q * s * 1.6], [q * 0.16, q * 0.25, 0]);
  }
  for (let i = 0; i < 11; i++)
    for (const s of [1, -1]) {
      const u = i / 11,
        x = x0 + 2.25 + i * 0.44,
        w = 1.2 * Math.sin(Math.PI * (0.27 + u * 0.66));
      k.tube(
        'plain',
        [
          [x, y(u * 0.45) + 0.03, s * 0.12],
          [x + 0.08, -0.02, s * w * 0.62],
          [x + 0.24, -0.4, s * w],
          [x + 0.44, -0.86, s * w * 0.74],
        ],
        (t) => 0.066 - 0.036 * t,
        old(0.8 + 0.25 * chance(i, s)),
        9,
        6,
      );
    }
  // the iron rod its back is threaded on, as a museum hangs one
  k.tube('plain', Array.from({ length: 12 }, (_, i) => [x0 + 1.9 + (i / 11) * (len - 2.1), y(i / 11), 0]), () => 0.022, 0x2a2622, 22, 5); // prettier-ignore
  // the skull: a broad brow narrowing to a long beak, hollow at the eye; the two bows of the jaw
  k.sheet(
    'plain',
    16,
    14,
    (u, v) => {
      const a = u * Math.PI * 2,
        w = 0.1 + 0.52 * Math.sin(Math.PI * Math.min(1, 0.03 + v * 0.62)) ** 1.6 * (v > 0.8 ? 1 - (v - 0.8) * 2.2 : 1),
        h = 0.09 + 0.3 * Math.max(0, v - 0.45) ** 0.8 * (v > 0.85 ? 1 - (v - 0.85) * 3 : 1);
      return [x0 - 0.35 + v * 2.4, -0.02 + 0.22 * Math.sin(v * 2.6) + Math.cos(a) * h - 0.12, Math.sin(a) * w];
    },
    (u, v) => old(v > 0.68 && v < 0.82 && Math.abs(Math.sin(u * Math.PI * 2)) > 0.85 ? 0.18 : 0.75 + 0.35 * chance(Math.round(u * 16), Math.round(v * 14)))(),
  );
  for (const s of [1, -1])
    k.tube(
      'plain',
      [
        [x0 + 2.0, -0.2, s * 0.62],
        [x0 + 1, -0.62, s * 0.76],
        [x0 + 0.1, -0.62, s * 0.42],
        [x0 - 0.4, -0.5, s * 0.06],
      ],
      (t) => 0.1 - 0.05 * t,
      old(0.95),
      12,
      7,
    );
  return k.group();
}
/** the ferry's clock: stopped at the minute the bell first rang */
function clock(M, r) {
  const g = new THREE.Group(),
    face = new THREE.Mesh(new THREE.CircleGeometry(r * 0.9, 32), M.face),
    rim = new THREE.Mesh(new THREE.TorusGeometry(r * 0.95, 0.09, 8, 32), M.hull);
  face.position.z = 0.09;
  rim.position.z = 0.09;
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.14, 32).rotateX(Math.PI / 2), M.dark), face, rim);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6,
      t = new THREE.Mesh(new THREE.BoxGeometry(i % 3 ? 0.035 : 0.07, i % 3 ? 0.11 : 0.19, 0.02), M.dark);
    t.position.set(Math.sin(a) * r * 0.74, Math.cos(a) * r * 0.74, 0.11);
    t.rotation.z = -a;
    g.add(t);
  }
  for (const [a, l, w] of [
    [2.05, 0.46, 0.075],
    [-0.52, 0.68, 0.05],
  ]) {
    const h = new THREE.Mesh(new THREE.BoxGeometry(w, r * l, 0.02), M.dark);
    h.position.set((Math.sin(a) * r * l) / 2, (Math.cos(a) * r * l) / 2, 0.13);
    h.rotation.z = -a;
    g.add(h);
  }
  return g;
}

/** a coil of rope over a peg, `L` metres long, facing +z: its turns slip past each other, one of them hitched round the middle */
function coil(L, seed) {
  const k = new Kit(),
    hemp = [0xb89a62, 0xa0844e, 0x8f7a52][seed % 3];
  k.bar('plain', [0, 0, -0.02], [0, 0.05, 0.2], 0.045, 0x3a2a20);
  for (let i = 0; i < 5; i++) {
    const w = 0.13 + 0.05 * chance(seed, i),
      l = L * (0.88 + 0.22 * chance(i, seed)),
      z = 0.05 + i * 0.027,
      pts = Array.from({ length: 13 }, (_, q) => {
        const a = (q / 12) * Math.PI * 2;
        return [Math.sin(a) * w * (1 - 0.35 * Math.cos(a)) * 0.95 + 0.02 * (chance(i, q % 12) - 0.5), 0.03 - (l / 2) * (1 - Math.cos(a)), z];
      });
    k.tube('plain', pts, 0.021, (t) => new THREE.Color(hemp).multiplyScalar(0.8 + 0.45 * (Math.round(t * 34) % 2) - 0.08 * i).toArray(), 34, 5);
  }
  for (let i = 0; i < 3; i++)
    k.add('plain', new THREE.TorusGeometry(0.085, 0.022, 5, 10), hemp, [0, -L * 0.36 - i * 0.04, 0.105], [Math.PI / 2, 0.1 * (i - 1), 0], [1.25, 0.9, 1]);
  return k.group();
}
/** a knee brace: a curved timber from the wall at head height up to the beam */
function brace(M, x, z, n, top) {
  const s = new THREE.Shape(),
    R = 1.05;
  s.moveTo(0, -R);
  s.quadraticCurveTo(0.06, -0.06, R, 0);
  s.lineTo(R, 0.16);
  s.lineTo(0, 0.16);
  const hole = new THREE.Path();
  hole.moveTo(0.09, -R * 0.52);
  hole.quadraticCurveTo(0.14, -0.1, R * 0.5, -0.03);
  hole.lineTo(0.09, -0.03);
  s.holes.push(hole);
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: false, curveSegments: 7 }).translate(0, 0, -0.1), M.timber);
  m.position.set(x, top - 0.16, z);
  m.rotation.y = Math.atan2(-n[1], n[0]);
  return m;
}

/** glass put together from shards that cannot be told from a whole pane until it breaks: the loose ones, and those the putty keeps */
function shards(x0, y0, x1, y1, seed) {
  const j = (a, b, k) => a + (b - a) * (0.28 + 0.44 * chance(seed, k)),
    rim = [
      [x0, y0],
      [j(x0, x1, 1), y0],
      [x1, y0],
      [x1, j(y0, y1, 2)],
      [x1, y1],
      [j(x0, x1, 3), y1],
      [x0, y1],
      [x0, j(y0, y1, 4)],
    ],
    c = [j(x0, x1, 5), j(y0, y1, 6)],
    mid = rim.map((p, i) => p.map((v, k) => v + (c[k] - v) * (0.3 + 0.4 * chance(seed + i, 7 + k)))),
    loose = [],
    kept = [];
  rim.forEach((p, i) => {
    const q = (i + 1) % rim.length,
      stays = chance(seed * 3 + i, 9) < 0.55;
    loose.push(mid[i], mid[q], c);
    (stays ? kept : loose).push(p, rim[q], mid[i]); // a tooth
    loose.push(rim[q], mid[q], mid[i]);
  });
  return [loose, kept];
}
const flat = (pts, z, mat, color = [1, 1, 1]) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flatMap(([x, y]) => [x, y, z]), 3)); // prettier-ignore
  g.setAttribute('normal', new THREE.Float32BufferAttribute(pts.flatMap(() => [0, 0, 1]), 3)); // prettier-ignore
  g.setAttribute('color', new THREE.Float32BufferAttribute(pts.flatMap(() => color), 3)); // prettier-ignore
  return new THREE.Mesh(g, mat);
};
/** only what faces out of the wall: from behind, through the other face's broken window, a frame is not there. `sides`: and its edges, back to the wall */
function outward(m, sides = false) {
  const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry,
    n = g.attributes.normal,
    keep = [];
  for (let i = 0; i < n.count; i += 3) if (n.getZ(i) > (sides ? -0.5 : 0.5)) keep.push(i, i + 1, i + 2);
  const out = new THREE.BufferGeometry();
  for (const [k, a] of Object.entries(g.attributes))
    out.setAttribute(
      k,
      new THREE.Float32BufferAttribute(
        keep.flatMap((i) => Array.from({ length: a.itemSize }, (_, c) => a.getComponent(i, c))),
        a.itemSize,
      ),
    );
  const p = out.attributes.position;
  if (sides) for (let i = 0; i < p.count; i++) p.setZ(i, Math.max(0, p.getZ(i)));
  m.geometry = out;
  return m;
}
/** where along its wall a brace stands: moved to the edge of a cut-away window it would have hung in front of, or null when there is no room beside it */
function clearOfWindows(map, B, tx, tz, s, L) {
  for (const b of new Set([...baysOf(map).values()].flat())) {
    if (b.n[0] !== B.n[0] || b.n[1] !== B.n[1] || Math.abs((b.x - B.at[0]) * b.n[0] + (b.z - B.at[1]) * b.n[1] + b.deep) > 0.1) continue;
    const mid = (b.x - B.at[0]) * tx + (b.z - B.at[1]) * tz,
      same = b.t[0] * tx + b.t[1] * tz > 0,
      lo = mid - b.side[same ? 0 : 1] - 0.16,
      hi = mid + b.side[same ? 1 : 0] + 0.16;
    if (s <= lo || s >= hi) continue;
    const to = [lo, hi].filter((v) => v > 0.1 && v < L - 0.1).sort((p, q) => Math.abs(p - s) - Math.abs(q - s))[0];
    if (to == null || Math.abs(to - s) > 1.8) return null;
    s = to;
  }
  return s;
}
/** the panes of one window into `g`; behind them the wall is open (levelmesh.js cuts it), so a broken one shows what is really there */
function glaze(g, w, glass, nth, out) {
  const [nx, ny] = w.bars,
    set = { panes: [], bars: [], grid: w.bars, n: [w.n[0], w.n[2]], cell: w.cell };
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < ny; j++) {
      const [loose, kept] = shards((i / nx - 0.5) * w.w, (j / ny - 0.5) * w.h, ((i + 1) / nx - 0.5) * w.w, ((j + 1) / ny - 0.5) * w.h, nth * 13 + i * 5 + j),
        p = flat(loose, 0.045, glass);
      p.userData.shards = true;
      set.panes.push(p);
      g.add(p);
      if (kept.length) set.bars.push(flat(kept, 0.045, glass)); // (the splinters in the putty go with the bars)
    }
  out.push(set);
  return set;
}
const SWAY = `
  float wv = position.y * uWind;
  transformed.z += sin(uTime * 3.1 + instanceMatrix[3].x * 1.3 + instanceMatrix[3].z) * wv * 0.55;
  transformed.x += sin(uTime * 2.3 + instanceMatrix[3].z * 0.9) * wv * 0.25;`;

/**
 * build the set pieces of a map: { still (a group for the level's merge), live (a group that is not merged), windows, update(time, still), busy (the wall
 * cells that are taken) }, or null when the map has none
 */
export const buildWorks = (map, T, opts) => drain(worksSteps(map, T, opts));
/** the same, a slice at a time (steps.js) */
export function* worksSteps(map, T, { fade = true } = {}) {
  const W = WORKS[map.id];
  if (!W) return null;
  const still = new THREE.Group(),
    live = new THREE.Group(),
    windows = windowsOf(map),
    uniforms = { uTime: { value: 0 }, uWind: { value: 1 }, uBell: { value: new THREE.Vector4(0, 0, 0, 0) }, uBellK: { value: new THREE.Vector2(0, 0) } };
  const M = {
    slate: lam({ map: T('wall_corrugated_a'), color: 0x6a6488 }),
    brick: lam({ map: T('brick_warm_a'), color: 0xb8a8a0 }),
    timber: lam({ map: T('wall_timber_a'), color: 0x9a7a58 }),
    dark: lam({ color: 0x2a2630 }),
    hull: lam({ color: 0xb4623a, emissive: 0x24100a, side: THREE.DoubleSide }),
    sail: lam({ color: 0xf4e8cc, emissive: 0x2a2018, side: THREE.DoubleSide }),
    face: new THREE.MeshBasicMaterial({ color: 0xe8a860 }),
    glass: new THREE.MeshBasicMaterial({ color: new THREE.Color(...W.sun.color).multiplyScalar(1.5), vertexColors: true }),
    lamplit: new THREE.MeshBasicMaterial({ color: 0xe8a860, vertexColors: true }),
  };
  M.glass.userData.window = M.lamplit.userData.window = true;
  for (const m of [M.glass, M.lamplit]) {
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, uniforms);
      s.vertexShader = s.vertexShader
        .replace('#include <common>', `#include <common>\n${SHIVER_HEAD}`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>${SHIVER_VERT}`);
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', `#include <common>\n${SHIVER_HEAD}`)
        .replace('#include <color_fragment>', `#include <color_fragment>${SHIVER_FRAG}`);
    };
    m.customProgramCacheKey = () => 'shiver';
  }
  const loose = []; // where dust sits on the timbers, and falls when the bell shakes them
  const glazing = [];
  for (const [nth, w] of windows.entries()) {
    yield;
    const g = new THREE.Group(),
      F = WINDOW.frame,
      P = WINDOW.proud;
    g.position.set(...w.p);
    g.rotation.y = Math.atan2(w.n[0], w.n[2]);
    const inner = glaze(g, w, M.glass, nth, glazing);
    for (const s of [-1, 1])
      g.add(
        slab(F, w.h + F * 2, P * 2, M.timber, s * (w.w / 2 + F / 2), 0, 0),
        slab(w.w + F * 4, F * (s < 0 ? 1.4 : 1), P * (s < 0 ? 4 : 2.6), M.timber, 0, s * (w.h / 2 + F / 2), 0),
      );
    const [a, b] = w.bars;
    const barred = (to, set, w1 = w) => {
      for (let i = 1; i < a; i++) set.bars.push(outward(slab(WINDOW.bar, w1.h, 0.05, M.dark, (i / a - 0.5) * w1.w, 0, 0.045)));
      for (let i = 1; i < b; i++) set.bars.push(outward(slab(w1.w, WINDOW.bar, 0.05, M.dark, 0, (i / b - 0.5) * w1.h, 0.045)));
      to.add(...set.bars);
    };
    // from outside: the same window, lamplight behind it, in the wall's other face
    const S = map.cell;
    if (map.kind(w.cell[0] - w.n[0], w.cell[1] - w.n[2]) === 'outdoor') {
      const o = new THREE.Group();
      for (const c of g.children) if (c.material === M.timber) o.add(c.clone());
      // (where the wall between is not drawn, the edges of the outer frame hung in the air behind the inner one: the owner, 2026-12-26)
      const cut = !!map.panes?.has(w.cell[1] * map.w + w.cell[0]),
        deep = cut ? LIP : S;
      for (const c of o.children) outward(c, cut);
      for (const c of g.children) if (c.material === M.timber) outward(c, true);
      o.position.set(w.p[0] - w.n[0] * deep, w.p[1], w.p[2] - w.n[2] * deep);
      o.rotation.y = g.rotation.y + Math.PI;
      glaze(o, { ...w, n: w.n.map((v) => -v) }, M.lamplit, nth + 50, glazing).twin = inner;
      barred(o, glazing.at(-1));
      still.add(o);
    }
    if (w.front) {
      const o = new THREE.Group(),
        f = { ...w, ...w.front, n: w.n.map((v) => -v) };
      o.position.set(w.p[0] - w.n[0] * f.deep, w.p[1] + f.up, w.p[2] - w.n[2] * f.deep);
      o.rotation.y = g.rotation.y + Math.PI;
      glaze(o, f, M.lamplit, nth + 50, glazing).twin = inner;
      barred(o, glazing.at(-1), f);
      still.add(o);
    }
    barred(g, inner);
    still.add(g);
  }
  for (const B of W.braces) {
    yield;
    const dx = B.to[0] - B.at[0],
      dz = B.to[1] - B.at[1],
      L = Math.hypot(dx, dz),
      n = Math.max(1, Math.round(L / B.step));
    for (let i = 0; i <= n; i++) {
      const s = clearOfWindows(map, B, dx / L, dz / L, Math.min(L - 0.14, Math.max(0.14, (i * L) / n)), L);
      if (s == null) continue;
      const x = B.at[0] + (dx / L) * s,
        z = B.at[1] + (dz / L) * s,
        cx = Math.floor((x + B.n[0] * 0.5) / map.cell),
        cz = Math.floor((z + B.n[1] * 0.5) / map.cell);
      if (map.kind(cx, cz) !== 'floor' || map.kind(cx - B.n[0], cz - B.n[1]) !== 'wall') continue;
      still.add(brace(M, x, z, B.n, map.ceilingAt(cx, cz)));
      loose.push([x + B.n[0] * 0.8, map.ceilingAt(cx, cz) - 0.12, z + B.n[1] * 0.8]);
    }
  }
  const way = (x, z) => {
    const [cx, cz] = [Math.floor(x / map.cell), Math.floor(z / map.cell)];
    return map.kind(cx, cz) === 'wall' ? 0 : map.ceilingAt(cx, cz);
  };
  const fronts = W.town ? streetPlan(map, W.town) : []; // the houses along its lanes (street.js)
  for (const R of [...W.roofs, ...roofsOf(fronts)]) {
    yield;
    const [x0, z0, x1, z1] = R.box.map((v) => Math.floor(v / map.cell));
    const under = [];
    if (R.loft) for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) if (map.kind(x, z) === 'floor') under.push(map.ceilingAt(x, z));
    still.add(gable(R, M, R.low ?? Math.min(R.y, ...under), typeof R.loft === 'number' ? R.loft : Math.min(R.y, Math.max(0, ...under) || R.y), way));
  }
  yield;
  if (W.ground)
    still.add(
      quayGround({ crate_wood_a: T('crate_wood_a') }, W.ground, (x, z) => {
        const c = [Math.floor(x / map.cell), Math.floor(z / map.cell)];
        return map.kind(...c) === 'outdoor' ? map.floor(...c) : null;
      }),
    );
  const deep = (x, z) => (map.solid?.(x, z) || map.kind(x, z) === 'wall' ? null : map.floor(x, z));
  yield;
  if (W.dock) {
    const cells = [],
      [x0, z0, x1, z1] = W.dock,
      cargo = new Set((W.stack ?? []).map((c) => c.join()));
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) if (map.floor(x, z) > 0.1 && !cargo.has([x, z].join())) cells.push([x, z]);
    still.add(quayDock({}, cells, deep, map.cell));
  }
  yield;
  if (W.stack)
    still.add(
      quayStack({ crate_wood_a: T('crate_wood_a') }, W.stack, (x, z) => (map.solid?.(x, z) || map.kind(x, z) === 'wall' ? null : map.floor(x, z)), map.cell),
    );
  for (const H of W.heroes) {
    yield;
    const m = H.kind === 'ship' ? ship() : H.kind === 'whale' ? whale(H.len) : clock(M, H.r);
    m.position.set(...H.at);
    m.rotation.y = H.yaw;
    still.add(m);
    if (H.kind !== 'clock')
      for (const x of H.kind === 'ship' ? [-0.62, 0.62] : [-3.4, 0, 3.4]) {
        const c = new THREE.Vector3(x, 0.1, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), H.yaw).add(m.position);
        still.add(beam(c.toArray(), [c.x, map.ceilingAt(Math.floor(c.x / map.cell), Math.floor(c.z / map.cell)) + 0.9, c.z], 0.014, M.dark));
      }
  }
  yield;
  for (const P of W.pictures ?? []) {
    yield;
    still.add(picture(P));
  }
  if (W.trim) yield* trimSteps(W.trim, map, still, W.pictures);
  if (W === CUSTOMS) customsPieces(W, map, M, slab, still);
  if (W === MARKET) marketPieces(W, map, still, T, fronts);
  if (W === CHANDLERY) chandleryPieces(W, map, still, T);
  if (W === HILL) hillPieces(W, map, still, T, fronts);
  if (W === CELLAR) cellarPieces(W, map, still, T);
  if (W === FERRY) ferryPieces(W, map, still, T);
  yield;
  const ropes = [];
  for (const [i, [p, n, L]] of (W.ropes ?? []).entries()) {
    const o = coil(L, i);
    o.position.set(...p);
    o.rotation.y = Math.atan2(n[0], n[1]);
    ropes.push({ o, n });
    still.add(o);
  }
  for (const t of W.tickets ?? []) still.add(ticketStrip(t));
  // bunting: a cord that sags and small flags that blow in the wind
  const flags = [],
    waves = [];
  for (const [a, b] of W.bunting) {
    yield;
    const at = (u) => new THREE.Vector3(...a).lerp(new THREE.Vector3(...b), u).add(new THREE.Vector3(0, -Math.sin(Math.PI * u) * 0.3, 0)),
      n = Math.round(at(0).distanceTo(at(1)) / 0.62),
      wave = { at: [], first: flags.length, turn: Math.atan2(b[0] - a[0], b[2] - a[2]) + Math.PI / 2, mesh: null },
      breaks = { kind: 'bunting', n: null, wave }; // (a shot at a flag cuts its string: decor.js)
    waves.push(wave);
    for (let i = 0; i < n; i++) {
      const cord = beam(at(i / n).toArray(), at((i + 1) / n).toArray(), 0.014, M.dark, 3);
      cord.userData.breaks = breaks;
      still.add(cord);
      const c = at(i / n);
      if (!i || map.floor(Math.floor(c.x / map.cell), Math.floor(c.z / map.cell)) >= 0.3) continue;
      wave.at.push(c);
      flags.push([c, wave.turn, flags.length]);
    }
  }
  if (flags.length) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-0.19, 0, 0, 0, -0.46, 0, 0.19, 0, 0], 3));
    g.computeVertexNormals();
    const m = lam({ side: THREE.DoubleSide, emissive: 0x181018 });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, uniforms);
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uTime, uWind;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>${SWAY}`);
    };
    m.customProgramCacheKey = () => 'bunting';
    const I = new THREE.InstancedMesh(g, m, flags.length),
      o = new THREE.Object3D(),
      cs = [0xd84a34, 0xe8c050, 0x3a8a8a, 0xe8dcc0].map((c) => new THREE.Color(c));
    flags.forEach(([p, ry, i], k) => {
      o.position.copy(p);
      o.rotation.y = ry;
      o.updateMatrix();
      I.setMatrixAt(k, o.matrix);
      I.setColorAt(k, cs[i % 4]);
    });
    I.frustumCulled = false;
    I.userData.dressing = true;
    for (const q of waves) q.mesh = I;
    live.add(I);
  }
  // the lit air under every window, and the dust in it
  if (fade && windows.length) live.add(...air(windows, W.sun, uniforms));
  still.traverse((o) => (o.userData.dressing = true)); // nothing here is ground (floor truth)
  live.traverse((o) => (o.userData.dressing = true));
  return {
    still,
    live,
    windows,
    glazing,
    ropes,
    loose,
    /** the harbour's water: rings run out from the tower over it */
    sea(m) {
      m.onBeforeCompile = (s) => {
        Object.assign(s.uniforms, uniforms);
        s.vertexShader = s.vertexShader
          .replace('#include <common>', '#include <common>\nvarying vec2 vSea;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSea = (modelMatrix * vec4(transformed, 1.0)).xz;');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${RIPPLE_HEAD}`).replace('#include <map_fragment>', RIPPLE_FRAG);
      };
      m.customProgramCacheKey = () => 'sea';
    },
    /** the bell at `hung` rang `since` seconds ago, its light is `r` metres out */
    bell(hung, r, since, comfort) {
      uniforms.uBell.value.set(hung.x, hung.y, hung.z, r);
      uniforms.uBellK.value.set(...shiverAt(since, comfort));
    },
    sun: W.sun,
    busy: new Set([
      ...windows.map((w) => w.cell.join()),
      ...[...baysOf(map).keys()].map((c) => [c % map.w, Math.floor(c / map.w)].join()),
      ...(W.taken ?? []).map((c) => c.join()),
      ...(map.huts ?? []).flatMap(({ rect: [a, b, c, d] }) => [b, d].flatMap((z) => Array.from({ length: c - a + 1 }, (_, i) => a + i + ',' + z))),
      ...pictureCells(W.pictures, map.cell),
      ...pierCells(W.trim, W.pictures, map.cell),
      // and the wall behind the shelves of lost things: no other shelf inside them
      ...(W.trim?.lost ?? []).flatMap(({ at: [x, z], n }) =>
        [-1.3, 0, 1.3].map((s) => [x - n[0] - n[1] * s, z - n[1] + n[0] * s].map((v) => Math.floor(v / map.cell)).join()),
      ),
      // the wall behind a clock: no pipe or shelf across its face
      ...W.heroes
        .filter((H) => H.kind === 'clock')
        .flatMap((H) => [-1, 1].map((s) => [Math.floor((H.at[0] + s * H.r * 0.9) / map.cell), Math.floor((H.at[2] + 0.1) / map.cell)].join())),
    ]),
    update(time, calm = false) {
      uniforms.uTime.value = time;
      uniforms.uWind.value = calm ? 0.25 : 1;
    },
  };
}

/** a soft round speck (a point is a hard square otherwise) */
function speck() {
  const n = 16,
    d = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i++) {
    const r = Math.hypot((i % n) - 7.5, Math.floor(i / n) - 7.5) / 7.5,
      k = Math.round(255 * Math.max(0, 1 - r) ** 1.4);
    d.set([k, k, k, k], i * 4);
  }
  const t = new THREE.DataTexture(d, n, n);
  t.needsUpdate = true;
  return t;
}
function air(windows, sun, uniforms) {
  const pos = [],
    col = [],
    idx = [],
    dust = [],
    c = sun.color;
  let s = 91;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (const w of windows) {
    const len = ((w.p[1] - (w.foot ?? 0) + w.h / 2) / -w.dir[1]) * 0.98,
      at = (u, v, d) => [0, 1, 2].map((k) => w.p[k] + w.t[k] * u * w.w + (k === 1 ? v * w.h : 0) + w.dir[k] * d);
    // thin sheets between the glazing bars, brightest at the glass, gone before the floor
    for (let i = 0; i < w.bars[0]; i++) {
      const u = (i + 0.5) / w.bars[0] - 0.5,
        b = pos.length / 3;
      pos.push(...at(u, -0.5, 0.03), ...at(u, 0.5, 0.03), ...at(u, 0.5, len), ...at(u, -0.5, len * 0.42));
      for (const k of [0.05, 0.05, 0, 0]) col.push(c[0] * k, c[1] * k, c[2] * k);
      idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
    for (let i = 0; i < 26; i++) {
      const d = rnd() * len * 0.8;
      dust.push(...at(rnd() - 0.5, rnd() - 0.5, d));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false };
  const sheet = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ ...add, vertexColors: true, side: THREE.DoubleSide }));
  sheet.renderOrder = 3;
  const dg = new THREE.BufferGeometry();
  dg.setAttribute('position', new THREE.Float32BufferAttribute(dust, 3));
  const pts = new THREE.Points(dg, new THREE.PointsMaterial({ ...add, color: new THREE.Color(...c).multiplyScalar(0.55), size: 0.05, map: speck() }));
  pts.material.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;')
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\ntransformed += 0.16 * vec3(sin(uTime * 0.31 + position.z * 9.0), sin(uTime * 0.23 + position.x * 7.0), cos(uTime * 0.27 + position.y * 8.0));',
      );
  };
  pts.material.customProgramCacheKey = () => 'dust';
  pts.renderOrder = 3;
  return [sheet, pts];
}
