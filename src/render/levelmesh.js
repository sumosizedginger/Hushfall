// MapData -> Three.js scene content. Geometry comes from the grid (+ the optional terrain layers); props/lights/doors/scenery from the entity lists.
// Gate 2: per-cell floor heights with risers, per-cell ceilings, wall/floor skins, moving-floor sectors, wading/toxic overlays, switch panels,
// closets.
import * as THREE from 'three';
import { makeQuayTower } from './quaybell.js';
import { mergeStatic, mergeSteps } from './merge.js';
import { drain } from './steps.js';
import { footprint, standingShadows } from './shadows.js';
import { WALL_SKINS, FLOOR_SKINS, FX, SMASH, lookOf } from '../engine/defs.js';
/* * floors whose pattern is drawn this many times smaller than one tile a cell (the Customs Hall's checkerboard read as squares a metre wide) */
export const FLOOR_REPEAT = { floor_tile_a: 2 };
import { beltAtCell } from '../engine/belts.js';
import { wallRows, cornerAO, patchFactor } from './shading.js';
import { buildGrowth } from './growth.js';
import { patchSurface, wetColours } from './surface.js';
import { secretPanel } from './secretdoor.js';
import { crumbleWall } from './crumble.js';
import { lampDoor, lampRoom, strokeDoor, watchRoom } from './hillrooms.js';
import { HATCH, exciseQuay, frontOf, hookRoom, letterRoom, rollingGrille } from './deadletters.js';
import { shopRoom, shopShutter } from './marketrooms.js';
import { formPapers, steelDoor } from './formdoor.js';
import { ferryMotors } from './works_ferry.js';
import { winchWall } from './shipwake.js';
import { drainBars, drainRoom, luggageStack, ticketRoom, ticketWindow } from './ferryrooms.js';
import { pourHatch, pourRoom, waxDoors, waxRoom } from './cellarrooms.js';
import { thickTops } from './thickwalls.js';
import { makeDavit, makeHut } from './quayhut.js';
import { hutAt } from '../engine/huts.js';
import { armOf, hungOf } from '../engine/falls.js';
import { LIP, baysOf, gapAt } from '../engine/panes.js';
import { hangCounter } from './paxcounter.js';
import { hangTally } from './tally.js';
import { doorIron, quayPillar } from './trim.js';
import { customsCasks, customsDesk, customsShelf, customsStack, hallColumn, makeHoist } from './props_customs.js';
import { buildTrims } from './trims.js';
import { marketBoxes, marketIce, marketMast, marketRack } from './props_market.js';
import { shipPump, tallowVat } from './props_chandlery.js';
import { WORKS, worksSteps, windowsOf } from './quayworks.js';
import { DecorList } from './decor.js';
import { FIELD, readField, makeField, makeSwing, patchField } from './lightfield.js';
import { wallRaise } from './walltops.js';
import { floorCourses, COURSE } from './floorcourses.js';
import { mapPods, OUT, podFrom, podKey } from '../engine/pods.js';
import { LAW } from '../engine/podbell.js';
import { makeHatchPod, podCords, PodHalos, PodHeads, podLight } from './podmodels.js';
import { gateAt } from './passage.js';
import { CEIL, BAY, INLAY, inInlay, ceilingFamilies, buildCeilingStructure, lanternBays, bayPanes, PART_TINT } from './ceilings.js';
import { bakeMeshes } from './lampbake.js';
import { ACCENTS } from './accents.js';
import { buildShafts } from './shafts.js';
import { makeFerry, makeTown, makeLighthouse, makeSign } from './models_quay.js';
import {
  quayBarrel,
  quayBench,
  quayBoat,
  quayCaptive,
  quayCart,
  quayCoil,
  quayCrane,
  quayLoad,
  quayCrate,
  quayCrates,
  quayLampPost,
  quayLantern,
  quaySacks,
  quayStall,
} from './props_quay.js';
import { hillGrave } from './props_hill.js';
import { skylinePlan, makeSkylinePiece } from './skyline.js';
import { makeBeside } from './beside.js';
import {
  makeCrate,
  makeBarrel,
  makePod,
  makeLamp,
  makeLampPost,
  makePillar,
  makeDoorSlab,
  DOOR_THICK,
  makeExitGate,
  makeCrate2,
  makeBollard,
  makeStall,
  makeBoat,
  makeCrane,
  makeTower,
} from './models.js';
import { makeCart, makeSack, makeCradle, makeRope, makeTable, makeShelf, makeLantern, makeBellNode, makeSwitchPanel, makeFeedPipe } from './models_g2.js';
import { makePew, makeOrgan, makeVat, makeLoomString } from './models_e3d.js';
import { makeLighter } from './models_e4.js';
import {
  makeFork,
  makeGateArch,
  makeSpire,
  makeGrave,
  makeRib,
  makeCityFace,
  makeHangRock,
  makeHeartMass,
  makeHiveTower,
  makeGanglion,
  makeReactor,
  makeRails,
  makeCrystalTower,
  makeRootColumn,
  makeShaft,
} from './models_c2.js';

export const WATER_Y = -0.55; // the sea; walls and pier fascia run down to just below it
class Quads {
  constructor() {
    this.pos = [];
    this.nor = [];
    this.uv = [];
    this.col = [];
    this.top = []; // per vertex: a wall face's height above its own floor (the three courses of surface.js); 0 for everything else
    this.idx = [];
  }
  add(p, n, uvs, cols, top = 0) {
    const b = this.pos.length / 3;
    for (let i = 0; i < 4; i++) {
      this.pos.push(...p[i]);
      this.nor.push(...n);
      this.uv.push(...uvs[i]);
      this.col.push(...(cols ? cols[i] : [1, 1, 1]));
      this.top.push(top);
    }
    this.idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  get empty() {
    return this.pos.length === 0;
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('sTop', new THREE.Float32BufferAttribute(this.top, 1));
    g.setIndex(this.idx);
    return g;
  }
}
const DIRS = [
  [0, -1],
  [0, 1],
  [-1, 0],
  [1, 0],
];

/**
 * One vertical face of cell (cx,cz) toward neighbour (dx,dz), spanning y0..y1. UVs are in world units; the vertical coordinate counts up from `vBase`
 * (the floor the face rises from),
 * so a wall's texture starts at its own floor: a plaster wainscot sits at the bottom of a wall on a raised gallery too, and walls beside a panel line
 * up with it.
 */
function face(q, S, cx, cz, dx, dz, y0, y1, vBase = 0, band = 0) {
  const x = cx * S,
    z = cz * S,
    u = (px, pz) => (px + pz) / S;
  let p0, a;
  if (dz === -1) {
    p0 = [x + S, z];
    a = [-1, 0];
  } else if (dz === 1) {
    p0 = [x, z + S];
    a = [1, 0];
  } else if (dx === -1) {
    p0 = [x, z];
    a = [0, 1];
  } else {
    p0 = [x + S, z + S];
    a = [0, -1];
  }
  const p = [
    [p0[0], y0, p0[1]],
    [p0[0] + a[0] * S, y0, p0[1] + a[1] * S],
    [p0[0] + a[0] * S, y1, p0[1] + a[1] * S],
    [p0[0], y1, p0[1]],
  ];
  q.add(
    p,
    [dx, 0, dz],
    p.map((r) => [u(r[0], r[2]), (r[1] - vBase) / S]),
    null,
    band,
  );
}
/** a wall face with holes in it: faceShaded's rows, cut round each of `holes` ([from, to] along the face as one looks at it from (dx, dz), [low, high]) */
function faceOpen(q, S, cx, cz, dx, dz, y0, y1, vBase, sh, band, holes) {
  const a = dz ? [-dz * -1, 0] : [0, -dx], // along the wall, so that the face looks (dx, dz)
    mid = [(cx + 0.5 + dx / 2) * S, (cz + 0.5 + dz / 2) * S],
    rows = sh ? wallRows(y0, y1, sh.foot) : [[y0, 1], [y1, 1]], // prettier-ignore
    at = (y) => {
      const i = Math.max(1, rows.findIndex((r) => r[0] >= y)), // prettier-ignore
        [ya, ka] = rows[i - 1],
        [yb, kb] = rows[i];
      return ka + ((kb - ka) * (y - ya)) / (yb - ya || 1);
    },
    ys = [...rows.map((r) => r[0]), ...holes.flatMap((h) => [h[2], h[3]])].filter((y) => y >= y0 && y <= y1).sort((m, n) => m - n),
    quad = (s0, s1, ya, yb) => {
      const p = [
        [s0, ya],
        [s1, ya],
        [s1, yb],
        [s0, yb],
      ].map(([s, y]) => [mid[0] + a[0] * s, y, mid[1] + a[1] * s]);
      q.add(
        p,
        [dx, 0, dz],
        p.map((r) => [(r[0] + r[2]) / S, (r[1] - vBase) / S]),
        p.map((r) => {
          const v = sh ? at(r[1]) * patchFactor(r[0] + r[2], r[1], sh.patch, 5) : 1;
          return [v, v, v];
        }),
        band,
      );
    };
  for (let i = 0; i + 1 < ys.length; i++) {
    const [ya, yb] = [ys[i], ys[i + 1]];
    if (yb - ya < 1e-4) continue;
    let from = -S / 2;
    for (const [a0, a1, lo, hi] of holes) {
      if (ya < lo - 1e-6 || yb > hi + 1e-6) continue;
      if (a0 - from > 1e-4) quad(from, a0, ya, yb);
      from = Math.max(from, a1);
    }
    if (S / 2 - from > 1e-4) quad(from, S / 2, ya, yb);
  }
}
/** the holes that cut-away windows (panes.js) leave in the face (dx, dz) of a wall cell, from left to right; [] = none */
function holesIn(map, cx, cz, dx, dz) {
  const S = map.cell,
    a = dz ? [dz, 0] : [0, -dx],
    out = [];
  for (const b of baysOf(map).get(cz * map.w + cx) ?? []) {
    const inner = b.n[0] === dx && b.n[1] === dz;
    if (!inner && (b.n[0] !== -dx || b.n[1] !== -dz)) continue;
    const g = gapAt(b, inner ? S : 0),
      turn = a[0] * b.t[0] + a[1] * b.t[1], // (which way the face's own left is)
      off = (b.q.at[0] - cx) * S * a[0] + (b.q.at[1] - cz) * S * a[1],
      u = [g[0] * turn + off, g[1] * turn + off].sort((m, n) => m - n).map((v) => Math.min(S / 2, Math.max(-S / 2, v)));
    if (u[1] - u[0] > 1e-3) out.push([...u, g[2], g[3]]);
  }
  return out.sort((m, n) => m[0] - n[0]);
}
/** the doors one sees (a secret's `look`): the door, and what stands in the room behind it */
const ROOMS = {
  grille: [rollingGrille, letterRoom],
  forms: [steelDoor, hookRoom],
  shop: [shopShutter, shopRoom],
  wax: [waxDoors, waxRoom],
  pour: [pourHatch, pourRoom],
  lamplit: [lampDoor, lampRoom],
  strokes: [strokeDoor, watchRoom],
  ticket: [ticketWindow, ticketRoom],
  drain: [drainBars, drainRoom],
};
/** the wall round a door that anybody can see (deadletters.js): both its faces with the opening in them, and the opening's own sides and top */
function openWall(q, S, s, { w, h }, y0, y1, sh) {
  const [cx, cz] = s.panel,
    n = frontOf(s),
    t = [-n[1], n[0]],
    m = w / 2,
    at = (u, y, d) => [(cx + 0.5) * S + t[0] * u + n[0] * d, y0 + y, (cz + 0.5) * S + t[1] * u + n[1] * d],
    side = (p, look) =>
      q.add(p, look, p.map((r) => [(r[0] + r[2]) / S, Math.abs(look[1]) ? (r[2] - r[0]) / S : r[1] / S]), Array(4).fill([0.6, 0.6, 0.6])); // prettier-ignore
  for (const k of [1, -1]) faceOpen(q, S, cx, cz, n[0] * k, n[1] * k, y0, y1, y0, sh, y1 - y0, [[-m, m, y0, y0 + h]]);
  side([at(-m, 0, -S / 2), at(-m, 0, S / 2), at(-m, h, S / 2), at(-m, h, -S / 2)], [t[0], 0, t[1]]);
  side([at(m, 0, S / 2), at(m, 0, -S / 2), at(m, h, -S / 2), at(m, h, S / 2)], [-t[0], 0, -t[1]]);
  side([at(-m, h, -S / 2), at(-m, h, S / 2), at(m, h, S / 2), at(m, h, -S / 2)], [0, -1, 0]);
}
/** the masonry of a cut-away window: the hand-deep edge that holds the glass, and from there the four slopes into the room. What stops a shot there is what is drawn */
function embrasure(q, b) {
  const p = (u, y, d) => [b.x + b.t[0] * u + b.n[0] * d, y, b.z + b.t[1] * u + b.n[1] * d],
    side = (A, B, C, D, look, k) => {
      const e = [0, 1, 2].map((i) => B[i] - A[i]),
        f = [0, 1, 2].map((i) => D[i] - A[i]),
        c = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]],
        L = Math.hypot(...c),
        turned = c[0] * look[0] + c[1] * look[1] + c[2] * look[2] < 0,
        n = c.map((v) => (turned ? -v : v) / L),
        flat = Math.abs(n[1]) > 0.5,
        pts = turned ? [D, C, B, A] : [A, B, C, D];
      const uv = ([x, y, z]) => (flat ? [(x * b.t[0] + z * b.t[1]) / 2, (x * b.n[0] + z * b.n[1]) / 2] : [(x + z) / 2, y / 2]);
      q.add(pts, n, pts.map(uv), Array(4).fill([k, k, k])); // prettier-ignore
    },
    ring = (d0, d1, g, h, k) => {
      const t = [b.t[0], 0, b.t[1]];
      side(p(g[0], g[2], d0), p(h[0], h[2], d1), p(h[0], h[3], d1), p(g[0], g[3], d0), t, k);
      side(p(g[1], g[2], d0), p(h[1], h[2], d1), p(h[1], h[3], d1), p(g[1], g[3], d0), t.map((v) => -v), k); // prettier-ignore
      side(p(g[0], g[2], d0), p(h[0], h[2], d1), p(h[1], h[2], d1), p(g[1], g[2], d0), [0, 1, 0], k);
      side(p(g[0], g[3], d0), p(h[0], h[3], d1), p(h[1], h[3], d1), p(g[1], g[3], d0), [0, -1, 0], k);
    };
  ring(0, LIP, gapAt(b, 0), gapAt(b, 0), 0.62);
  if (b.q.bare) {
    // no frame stands there to hide the step between the hand's breadth and the slopes
    const [g, h] = [gapAt(b, 0), gapAt(b, LIP)],
      flat = (u0, u1, y0, y1) => side(p(u0, y0, LIP), p(u1, y0, LIP), p(u1, y1, LIP), p(u0, y1, LIP), [b.n[0], 0, b.n[1]], 0.8);
    flat(h[0], g[0], h[2], h[3]);
    flat(g[1], h[1], h[2], h[3]);
    flat(g[0], g[1], h[2], g[2]);
    flat(g[0], g[1], g[3], h[3]);
  }
  ring(LIP, b.deep, gapAt(b, LIP), gapAt(b, b.deep), 1);
}
/**
 * the four sides of the opening, a hand deep. A wall is a cell thick (2 m), and an opening cut through all of it was a tunnel: each face of the wall has its own
 * thin edge instead, and between them nothing is drawn, so the eye goes straight out
 */
const REVEAL = 0.24;
function reveal(q, S, w) {
  const deep = REVEAL;
  const at = (u, v, d) => [w.p[0] + w.t[0] * u - w.n[0] * d, w.p[1] + v, w.p[2] + w.t[2] * u - w.n[2] * d],
    [x, y] = [w.w / 2, w.h / 2],
    side = (u0, v0, u1, v1, n) => {
      const L = Math.hypot(u1 - u0, v1 - v0),
        p = [at(u0, v0, 0), at(u1, v1, 0), at(u1, v1, deep), at(u0, v0, deep)],
        e = [0, 1, 2].map((k) => p[1][k] - p[0][k]),
        f = [0, 1, 2].map((k) => p[2][k] - p[0][k]),
        c = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]],
        turned = c[0] * n[0] + c[1] * n[1] + c[2] * n[2] < 0,
        uv = [[0, 0], [0, L / S], [deep / S, L / S], [deep / S, 0]]; // prettier-ignore
      q.add(turned ? p.reverse() : p, n, turned ? uv.reverse() : uv, Array(4).fill([0.62, 0.62, 0.62]));
    },
    t = w.t;
  side(-x, -y, -x, y, t);
  side(x, -y, x, y, t.map((v) => -v)); // prettier-ignore
  side(-x, -y, x, -y, [0, 1, 0]);
  side(-x, y, x, y, [0, -1, 0]);
}
/**
 * a horizontal cell quad; `shade(X, Z, wx, wz)` (optional) gives the brightness at each corner (X, Z the lattice point, wx, wz its world position)
 */
const flatQuad = (q, S, cx, cz, y, up, shade) => {
  const x = cx * S,
    z = cz * S,
    p = up
      ? [
          [x, y, z],
          [x, y, z + S],
          [x + S, y, z + S],
          [x + S, y, z],
        ]
      : [
          [x, y, z],
          [x + S, y, z],
          [x + S, y, z + S],
          [x, y, z + S],
        ];
  q.add(
    p,
    [0, up ? 1 : -1, 0],
    p.map((r) => [r[0] / S, r[2] / S]),
    shade
      ? p.map((r) => {
          const k = shade(Math.round(r[0] / S), Math.round(r[2] / S), r[0], r[2]);
          return [k, k, k];
        })
      : null,
  );
};
/**
 * a wall face in rows with a baked brightness: a dark foot and head, large soft patches (shading.js); the geometry and the UVs are exactly face()'s,
 * only cut into strips
 */
function faceShaded(q, S, cx, cz, dx, dz, y0, y1, vBase, foot, patch, seed, band = 0) {
  const x = cx * S,
    z = cz * S,
    u = (px, pz) => (px + pz) / S;
  let p0, a;
  if (dz === -1) {
    p0 = [x + S, z];
    a = [-1, 0];
  } else if (dz === 1) {
    p0 = [x, z + S];
    a = [1, 0];
  } else if (dx === -1) {
    p0 = [x, z];
    a = [0, 1];
  } else {
    p0 = [x + S, z + S];
    a = [0, -1];
  }
  const p1 = [p0[0] + a[0] * S, p0[1] + a[1] * S],
    rows = wallRows(y0, y1, foot),
    k = (px, pz, y, r) => {
      const v = r * patchFactor(px + pz, y, patch, seed);
      return [v, v, v];
    };
  for (let i = 0; i + 1 < rows.length; i++) {
    const [ya, ka] = rows[i],
      [yb, kb] = rows[i + 1],
      p = [
        [p0[0], ya, p0[1]],
        [p1[0], ya, p1[1]],
        [p1[0], yb, p1[1]],
        [p0[0], yb, p0[1]],
      ];
    q.add(
      p,
      [dx, 0, dz],
      p.map((r) => [u(r[0], r[2]), (r[1] - vBase) / S]),
      [k(p0[0], p0[1], ya, ka), k(p1[0], p1[1], ya, ka), k(p1[0], p1[1], yb, kb), k(p0[0], p0[1], yb, kb)],
      band,
    );
  }
}

/** under a baked low sun the open ground is a warmer stone: its blue paint swallowed the light */
/** at which ends of a stack its row ends, in its own space (-x, +x), and the letter the row goes by */
function rowEnds(map, p) {
  const x = Math.round(Math.cos(p.yaw ?? 0)),
    z = -Math.round(Math.sin(p.yaw ?? 0)),
    on = (s) => map.props.some((q) => q.row === p.row && Math.abs(q.x - p.x - s * x * map.cell) < 0.1 && Math.abs(q.z - p.z - s * z * map.cell) < 0.1);
  return { end: [!on(-1), !on(1)], mark: p.row.slice(0, 1).toUpperCase() };
}
const YARD = new THREE.Color(1.62, 1.3, 1.0);
/** a prop as an upright drum, for the shadow a swinging lamp throws past it: radius, height */
const DRUM = {
  crate: [0.62, 1.1],
  crate2: [0.66, 2.1],
  barrel: [0.45, 1],
  pillar: [0.8, 9],
  stall: [1.1, 1],
  cart: [0.9, 0.9],
  pew: [0.8, 0.8],
  pod: [0.7, 1.4],
};
/** a sign in the open: how far along its own z the wall is that carries it (below 0: behind it; 0: it hangs from a ceiling) */
export function signArm(map, { x, z, yaw = 0 }) {
  const at = (d) => map.kind(Math.floor((x + Math.sin(yaw) * d) / map.cell), Math.floor((z + Math.cos(yaw) * d) / map.cell));
  if (at(0) !== 'outdoor') return 0;
  for (let d = 0.1; d <= 4; d += 0.1) for (const s of [1, -1]) if (['wall', 'door'].includes(at(s * d))) return s * +(d - 0.05).toFixed(2);
  return 0;
}

/** opts.lampBake false leaves the lamps out of the vertex colours (a test of the shading alone; a before / after picture) */
export const buildLevel = (map, tex, opts) => drain(levelSteps(map, tex, opts));
/** the same, a slice at a time (steps.js): the title and the ferry's ride build the level ahead while the picture goes on moving */
export function* levelSteps(map, tex, opts = {}) {
  const S = map.cell,
    H = map.ceiling, // (how high a wall in the open is; bells.js wallTops goes by the same)
    group = new THREE.Group(),
    look = lookOf(map.atmosphere),
    sh = look.shade,
    shaded = sh.foot > 0 || sh.ao > 0 || sh.patch > 0;
  const kindAt = (cx, cz) => map.kind(cx, cz),
    // the baked brightness of a floor / ceiling corner
    floorShade = (seed) => (X, Z, wx, wz) => cornerAO(kindAt, X, Z, sh.ao) * patchFactor(wx, wz, sh.patch, seed);
  const lights = [],
    doorViews = new Map(),
    sectorViews = [],
    switchViews = new Map(),
    exitViews = new Map();
  const T = (name) => tex[name] ?? tex.wall_bulkhead_a;
  // a hill's faces: { tex, tint, from (metres), fronts: { rects (cells), tex, tint } }
  const evenOf = WORKS[map.id]?.even,
    hillOf = WORKS[map.id]?.cliff,
    cliffOf = hillOf && { ...hillOf, front: (x, z) => hillOf.fronts.rects.some(([a, b, c, d]) => x >= a && x <= c && z >= b && z <= d) };
  const hasCeil = (k) => k === 'floor' || k === 'door' || k === 'secret';
  const fl = (cx, cz) => map.floor(cx, cz),
    ce = (cx, cz) => map.ceilingAt(cx, cz);
  const sectorOf = (cx, cz) => map.sectorAt(cx, cz);
  // (a puddle does not hang down a stair, where a level says so)
  const dryStep = (cx, cz) =>
    WORKS[map.id]?.dryStair && DIRS.some(([a, b]) => map.kind(cx + a, cz + b) !== 'wall' && Math.abs(Math.abs(fl(cx + a, cz + b) - fl(cx, cz)) - 0.5) < 0.05);
  const floorSkinAt = (cx, cz) => {
    const c = map.skin(cx, cz);
    if (FLOOR_SKINS[c]) return c;
    for (const [dx, dz] of DIRS) {
      const n = map.skin(cx + dx, cz + dz);
      if (FLOOR_SKINS[n]) return n;
    }
    return '.';
  };
  const wallSkinNear = (cx, cz) => {
    for (const [dx, dz] of [
      [-1, 0],
      [0, -1],
      [1, 0],
      [0, 1],
    ]) {
      const c = map.skin(cx + dx, cz + dz);
      if (WALL_SKINS[c]) return c;
    }
    return '#';
  };
  /** how high the solid block at a wall cell rises: to the ceiling of an interior neighbour, or floor + H beside open air */
  const wallTop = (cx, cz) => {
    const hut = hutAt(map, cx, cz);
    if (hut) return hut.eave; // (its roof is quayhut.js's)
    let t = -Infinity;
    for (const [dx, dz] of DIRS) {
      const nx = cx + dx,
        nz = cz + dz,
        k = map.kind(nx, nz);
      if (k === 'wall') continue;
      t = Math.max(t, hasCeil(k) ? ce(nx, nz) : fl(nx, nz) + H);
    }
    if (evenOf?.some(([a, b, c, d]) => cx >= a && cx <= c && cz >= b && cz <= d)) return t; // (something stands on it)
    return t === -Infinity ? t : t + wallRaise(map, cx, cz, hasCeil, fl); // an outdoor street wall steps against the sky (walltops.js)
  };

  const walls = new Map(),
    floors = new Map(),
    risers = new Map(),
    ceils = new Map(), // family -> the ceiling quads of that family (ceilings.js)
    ceilSteps = new Quads(),
    fascia = new Quads();
  const bucket = (m, key) => {
    let q = m.get(key);
    if (!q) m.set(key, (q = new Quads()));
    return q;
  };
  const fxQuads = { w: new Quads(), x: new Quads(), h: new Quads(), '>': new Quads(), '<': new Quads(), '^': new Quads(), v: new Quads() },
    wsize = 3000;
  // the ceiling family of every roofed cell (2026-11-18: one texture used to roof every map)
  const ceilFams = ceilingFamilies(map, (cx, cz) => hasCeil(map.kind(cx, cz)));
  // and the lantern bays: the middle of a large room lifted, with a band of light round the lift (ceilings.js)
  const bays = lanternBays(map, ceilFams, { ce, fl }),
    inBay = new Set();
  const inlayOf = new Map(); // cell -> the family of the bay whose floor inlay it is
  for (const b of bays)
    for (let z = b.z0; z < b.z1; z++)
      for (let x = b.x0; x < b.x1; x++) {
        inBay.add(x + ',' + z);
        if (inInlay(b, x, z)) inlayOf.set(x + ',' + z, b.family);
      }
  const inlays = new Map();
  /** how far the drawn roof is over the sim's ceiling at (x, z) in metres: a lamp that hangs in a lantern bay hangs from the bay's roof */
  const roofUp = (x, z) => (inBay.has(Math.floor(x / S) + ',' + Math.floor(z / S)) ? BAY.rise : 0),
    podViews = new Map(),
    podMats = {};
  const sporeBed = map.pulses.map(() => new Quads()),
    // a bed and a knee-high mist per spore region (the view swells them on the clock, breath.js) // the sea reaches past the fog: no black gap at the
    // horizon from a high vantage
    sporeMist = map.pulses.map(() => new Quads());
  const sectorQ = map.sectors.map(() => ({ top: new Map(), skirt: new Map() }));

  const thick = thickTops(map, wallTop);
  yield;
  const openings = new Map(windowsOf(map).map((w) => [w.cell.join(), w])); // the walls with a window in them
  for (let cz = 0; cz < map.h; cz++)
    for (let cx = 0; cx < map.w; cx++) {
      const k = map.kind(cx, cz),
        skin = map.skin(cx, cz);
      if (cx % 16 === 0) yield;
      if (k === 'water' || k === 'void') continue; // one big water plane below covers all water cells; open sky has no floor at all
      if (k === 'wall') {
        const top = wallTop(cx, cz);
        if (top === -Infinity) continue;
        for (const [dx, dz] of DIRS) {
          const nk = map.kind(cx + dx, cz + dz);
          if (nk === 'wall') {
            // a taller stretch of wall has an end, and is not a card that stands on the next one
            const next = thick(cx + dx, cz + dz); // (a block of rock that nothing is drawn for is as high as the low wall before it)
            // its foot stands in the lower one, so that there is no slit
            const q = bucket(walls, WALL_SKINS[skin] ? skin : '#'),
              win = openings.get(cx + ',' + cz);
            if (!(next > -Infinity && next < top - 0.05)) continue;
            if (win?.front && dx === -win.n[0] && dz === -win.n[2])
              faceOpen(q, S, cx, cz, dx, dz, next - 0.6, top, next, null, 0, [[-win.w / 2, win.w / 2, win.p[1] - win.h / 2, win.p[1] + win.h / 2]]);
            else face(q, S, cx, cz, dx, dz, next - 0.6, top, next, 0);
            continue;
          }
          const base = nk === 'water' ? WATER_Y : nk === 'void' ? -6 : fl(cx + dx, cz + dz) - 0.05;
          const wq = bucket(walls, WALL_SKINS[skin] ? skin : '#'),
            vb = nk === 'water' ? 0 : fl(cx + dx, cz + dz);
          // A8: the face's height above its own floor, for the wall's three courses (surface.js); a wall dropping into water or the void has no
          // floor to band from
          const band = nk === 'water' || nk === 'void' ? 0 : top - vb;
          const win = openings.get(cx + ',' + cz);
          const holes = map.panes ? holesIn(map, cx, cz, dx, dz) : [];
          if (holes.length) {
            faceOpen(wq, S, cx, cz, dx, dz, base, top, vb, shaded ? sh : null, band, holes);
            for (const b of baysOf(map).get(cz * map.w + cx)) if (b.cells[0] === cz * map.w + cx && b.n[0] === dx && b.n[1] === dz) embrasure(wq, b);
          } else if (win && !map.panes?.has(cz * map.w + cx) && Math.abs(dx * win.n[0] + dz * win.n[2]) === 1) {
            faceOpen(wq, S, cx, cz, dx, dz, base, top, vb, shaded ? sh : null, band, [[-win.w / 2, win.w / 2, win.p[1] - win.h / 2, win.p[1] + win.h / 2]]);
            // (the edge of the outer face hung in the air behind a broken one: the wall round it is only drawn from outside, where nobody can stand)
            if (dx === win.n[0] && dz === win.n[2]) reveal(wq, S, win);
            // the ground and the soffit go on under the wall: what is seen through the opening has no gap at its foot
            if (nk === 'outdoor')
              for (const u of [-2, -1, 0, 1, 2]) {
                const [gx, gz] = [cx + Math.abs(dz) * u, cz + Math.abs(dx) * u];
                if (map.kind(gx, gz) !== 'wall') continue;
                flatQuad(bucket(floors, floorSkinAt(cx + dx, cz + dz)), S, gx, gz, fl(cx + dx, cz + dz), true, shaded ? floorShade(3) : undefined);
                flatQuad(bucket(ceils, 'timber'), S, gx, gz, top, false, shaded ? floorShade(11) : undefined);
              }
          } else if (shaded) faceShaded(wq, S, cx, cz, dx, dz, base, top, vb, sh.foot, sh.patch, 5, band);
          else face(wq, S, cx, cz, dx, dz, base, top, vb, band);
        }
        continue;
      }
      const fs = floorSkinAt(cx, cz),
        si = sectorOf(cx, cz),
        y = si >= 0 ? 0 : fl(cx, cz);
      if (si >= 0) {
        // a moving floor: its own meshes, positioned by the view each frame
        flatQuad(bucket(sectorQ[si].top, fs), S, cx, cz, 0, true);
        const sd = map.sectors[si],
          depth = sd.high - sd.low + 0.6;
        for (const [dx, dz] of DIRS) face(bucket(sectorQ[si].skirt, fs), S, cx, cz, dx, dz, -depth, 0);
      } else
        flatQuad(
          bucket(inlayOf.has(cx + ',' + cz) ? inlays : floors, inlayOf.get(cx + ',' + cz) ?? fs + (dryStep(cx, cz) ? '/' : '')),
          S,
          cx,
          cz,
          y,
          true,
          shaded ? floorShade(3) : undefined,
        );
      if (hasCeil(k) && !hutAt(map, cx, cz)) {
        if (!inBay.has(cx + ',' + cz))
          flatQuad(bucket(ceils, ceilFams.get(cx + ',' + cz) ?? 'timber'), S, cx, cz, ce(cx, cz), false, shaded ? floorShade(11) : undefined);
        for (const [dx, dz] of DIRS) {
          const nk = map.kind(cx + dx, cz + dz);
          if (!hasCeil(nk) || ce(cx + dx, cz + dz) >= ce(cx, cz) - 1e-6) continue;
          // (boards, over a lower room; but `over`: the wall over an arch at the foot of a tower is the tower's own)
          const skin = nk !== 'secret' && ce(cx, cz) - ce(cx + dx, cz + dz) > 8 && WORKS[map.id]?.over;
          // (over a secret panel the wall goes on as it is: a strip of boards there was a signpost)
          if (nk === 'secret') {
            const [c, vb] = [wallSkinNear(cx + dx, cz + dz), fl(cx, cz)];
            face(bucket(walls, WALL_SKINS[c] ? c : '#'), S, cx + dx, cz + dz, -dx, -dz, ce(cx + dx, cz + dz), ce(cx, cz), vb, ce(cx, cz) - vb);
          } else face(skin ? bucket(walls, skin) : ceilSteps, S, cx + dx, cz + dz, -dx, -dz, ce(cx + dx, cz + dz), ce(cx, cz));
          // and its outside: over the roof of a porch one looked into the hall behind it
          if (thick.sky) face(bucket(walls, wallSkinNear(cx + dx, cz + dz)), S, cx, cz, dx, dz, ce(cx + dx, cz + dz), ce(cx, cz), ce(cx + dx, cz + dz), 0);
        }
      }
      // risers: where this cell stands above a walkable neighbour (stairs, terraces, ledges) and the drop to the water
      for (const [dx, dz] of DIRS) {
        const nx = cx + dx,
          nz = cz + dz,
          nk = map.kind(nx, nz);
        if (nk === 'water') {
          if (si < 0) face(fascia, S, cx, cz, dx, dz, WATER_Y, y);
          continue;
        }
        if (nk === 'void') {
          if (si < 0) face(fascia, S, cx, cz, dx, dz, y - 0.8, y);
          continue;
        } // the deck's edge is a plate 80 cm thick, and below it is the sky
        if (nk === 'wall' || si >= 0) continue;
        const nsi = sectorOf(nx, nz),
          lowN = nsi >= 0 ? map.sectors[nsi].low : fl(nx, nz);
        // (a hill's faces wear stone: `cliff` in its WORKS table; on its low houses, their own fronts)
        const own = cliffOf && y - lowN >= cliffOf.from;
        if (y > lowN + 1e-6) face(bucket(risers, own ? (cliffOf.front(cx, cz) ? 'cliff:1' : 'cliff:0') : fs), S, cx, cz, dx, dz, lowN, y);
      }
      const fx = map.fx(cx, cz);
      if (fx === 's') {
        const pi = map.pulses.indexOf(map.pulseAt(cx, cz));
        if (pi >= 0) {
          const x0 = cx * S,
            z0 = cz * S,
            bed = [
              [x0, y + 0.07, z0],
              [x0, y + 0.07, z0 + S],
              [x0 + S, y + 0.07, z0 + S],
              [x0 + S, y + 0.07, z0],
            ],
            mist = bed.map((r) => [r[0], y + 0.8, r[2]]);
          sporeBed[pi].add(
            bed,
            [0, 1, 0],
            bed.map((r) => [r[0] / 2, r[2] / 2]),
          );
          sporeMist[pi].add(
            mist,
            [0, 1, 0],
            mist.map((r) => [r[0] / 6, r[2] / 6]),
          );
        }
      }
      if (fx && fx in fxQuads && !(map.belts.length && FX[fx]?.flow && beltAtCell(map, cx, cz))) {
        const yy = y + 0.07,
          x0 = cx * S,
          z0 = cz * S,
          p = [
            [x0, yy, z0],
            [x0, yy, z0 + S],
            [x0 + S, yy, z0 + S],
            [x0 + S, yy, z0],
          ];
        fxQuads[fx].add(
          p,
          [0, 1, 0],
          p.map((r) => (fx === 'h' ? [r[0], r[2]] : [r[0] / wsize, r[2] / wsize])),
        );
      }
    }
  const repeated = new Map(),
    clones = []; // a floor whose pattern is too big for a room is drawn at FLOOR_REPEAT times (its clone is freed with the level)
  const skinTex = (c) => {
    const f = FLOOR_SKINS[c],
      name = f?.tex ?? 'floor_planks_a',
      k = FLOOR_REPEAT[name];
    let t = T(name);
    if (k) {
      if (!repeated.has(name)) {
        const t2 = t.clone();
        t2.needsUpdate = true;
        t2.repeat.set(k, k);
        clones.push(t2);
        repeated.set(name, t2);
      }
      t = repeated.get(name);
    }
    return [t, f?.tint ?? 0xffffff];
  };
  // the set pieces of a level that has them (quayworks.js), and its light worked out ahead of time (lightfield.js)
  yield;
  const works = opts.works === false ? null : yield* worksSteps(map, T);
  yield;
  const baked = works && opts.field !== false ? readField(tex['light_' + map.id], map) : null,
    swings = [],
    decor = map.smash ? new DecorList() : null, // what can be broken that the simulation does not know of (decor.js)
    sinkers = [], // the boats that can go down (sinking.js)
    loads = [], // what hangs from a crane and can be shot down (fallsview.js)
    crumbles = [], // the walls that come down (crumble.js)
    hatches = [], // what stands round the doors one sees (deadletters.js)
    glows = []; // the light round the secret doors: it flares as the bell's ring goes by (bellring.js)
  let motors = []; // the cars that can go up (motorview.js)
  const lit = []; // the still surfaces of the level, for the lamp bake at the end (lampbake.js)
  const papers = map.forms ? formPapers(map, tex) : null; // the seven papers of the steel door (formdoor.js)
  const mk = (q, m, color = 0xffffff, emissive = 0x000000, parent = group, surf = 'wall', wet = null) => {
    if (q.empty) return null;
    const mesh = new THREE.Mesh(q.geometry(), patchSurface(new THREE.MeshLambertMaterial({ map: m, color, emissive, vertexColors: true }), surf, S, { wet }));
    if (surf === 'floor') mesh.material.userData.dry = !wet; // (the pictures of tools/dev/rast-scene.mjs ask)
    parent.add(mesh);
    if (parent === group) lit.push({ geometry: mesh.geometry, surf }); // a moving floor is not baked: it is not where it was built
    return mesh;
  }; // look polish 2: every level surface varies in world space (surface.js)
  yield;
  for (const [c, q] of walls) {
    yield;
    mk(q, T(WALL_SKINS[c]), ...(hillOf?.walls[c] ? [hillOf.walls[c]] : []));
  }
  const wetSky = wetColours(map.atmosphere?.sky ?? 'dusk'); // what a puddle holds
  yield;
  for (const [key, q] of floors) {
    const c = key[0];
    yield;
    const [t, tint] = skinTex(c);
    const outdoor = FLOOR_SKINS[c]?.kind === 'outdoor';
    mk(
      q,
      t,
      outdoor ? (baked ? YARD : c === ':' ? 0xdde4ee : tint) : tint,
      outdoor && !baked ? (c === ':' ? 0x1c222b : c === 'p' ? 0x0e1116 : 0x101418) : 0x000000,
      group,
      'floor',
      FLOOR_SKINS[c]?.wet && !key[1] ? wetSky : null,
    );
  }
  // the inlays under the bays (ceilings.js INLAY)
  yield;
  for (const [fam, q] of inlays) mk(q, tex[INLAY.tex[fam]] ?? T('floor_tile_a'), INLAY.tint[fam] ?? 0xc8c0b4, 0x000000, group, 'floor');
  // the courses of a large floor: its kerb and its joints, in the floor's own texture, darker (floorcourses.js)
  const courses = new Map();
  yield;
  for (const r of floorCourses(map, (cx, cz) => inlayOf.has(cx + ',' + cz))) {
    const key = r.skin + '|' + r.part,
      p = [
        [r.x0, r.y, r.z0],
        [r.x0, r.y, r.z1],
        [r.x1, r.y, r.z1],
        [r.x1, r.y, r.z0],
      ];
    bucket(courses, key).add(
      p,
      [0, 1, 0],
      // a panel is laid the other way round (its planks, flags or grating turned a quarter), which reads where a shade of tint is lost
      p.map((v) => (r.part === 'panel' ? [v[2] / S, v[0] / S] : [v[0] / S, v[2] / S])),
    );
  }
  yield;
  for (const [key, q] of courses) {
    const [c, part] = key.split('|'),
      [t, tint] = skinTex(c);
    mk(q, t, new THREE.Color(tint).multiplyScalar(COURSE.tint[part]), 0x000000, group, 'floor', FLOOR_SKINS[c]?.wet ? wetSky : null);
  }
  yield;
  for (const [c, q] of risers) {
    if (c.startsWith('cliff:')) {
      const F = c === 'cliff:1' ? cliffOf.fronts : cliffOf;
      mk(q, T(F.tex), F.tint, 0x080a0c, group, 'riser');
      continue;
    }
    const [t] = skinTex(c);
    mk(q, t, 0x9aa0a8, 0x080a0c, group, 'riser');
  }
  const ceilTex = tex.ceiling_a ?? T('floor_planks_a'); // look polish 2: ceilings have their own boards (they wore the floor's planks)
  // each family its own ceiling (ceilings.js); a texture the build lacks falls back to the old boards
  yield;
  for (const [fam, q] of ceils) {
    const F = CEIL.families[fam] ?? CEIL.families.timber;
    mk(q, tex[F.tex] ?? ceilTex, tex[F.tex] ? F.tint : 0xa89888, 0x000000, group, 'ceil');
  }
  mk(ceilSteps, ceilTex, tex.ceiling_a ? 0x887a6e : 0x6a5e52, 0x000000, group, 'riser');
  // the bays: the lifted roof in the family's ceiling, its four sides solid below and above a band of light
  yield;
  for (const b of bays) {
    const F = CEIL.families[b.family] ?? CEIL.families.timber,
      roof = new Quads(),
      sides = new Quads(),
      top = b.y + BAY.rise;
    for (let z = b.z0; z < b.z1; z++) for (let x = b.x0; x < b.x1; x++) flatQuad(roof, S, x, z, top, false);
    const side = (rx, rz, dx, dz) => {
      face(sides, S, rx, rz, dx, dz, b.y, top, b.y); // the whole side; the panes stand a hair inside it
    };
    for (let x = b.x0; x < b.x1; x++) {
      side(x, b.z0 - 1, 0, 1);
      side(x, b.z1, 0, -1);
    }
    for (let z = b.z0; z < b.z1; z++) {
      side(b.x0 - 1, z, 1, 0);
      side(b.x1, z, -1, 0);
    }
    const ft = tex[F.tex] ?? ceilTex;
    mk(roof, ft, F.tint, 0x000000, group, 'ceil');
    mk(sides, ft, F.tint, 0x000000, group, 'ceil');
    group.add(new THREE.Mesh(bayPanes(b, S), new THREE.MeshBasicMaterial({ color: map.atmosphere.bay ?? BAY.glow[b.family] ?? 0xe6d2b0 })));
  }
  mk(fascia, T('floor_planks_a'), 0x5a6068, 0x000000, group, 'riser');
  // sector meshes (lifts, ramps): a group per sector, moved along y by the view
  map.sectors.forEach((sd, i) => {
    const g = new THREE.Group();
    group.add(g);
    sectorViews[i] = g;
    for (const [c, q] of sectorQ[i].top) {
      const [t, tint] = skinTex(c);
      mk(q, t, tint, 0x0a0c10, g, 'floor');
    }
    for (const [c, q] of sectorQ[i].skirt) {
      const [t] = skinTex(c);
      mk(q, t, 0x7a8088, 0x050607, g, 'riser');
    }
    g.position.y = sd.start === 'high' ? sd.high : sd.low;
  });

  // water: one big plane, painted sky reflections; the view scrolls the texture slowly
  const water = new THREE.Mesh(new THREE.PlaneGeometry(wsize, wsize), new THREE.MeshBasicMaterial({ map: tex.water_dusk, color: 0xa8b4c4 }));
  tex.water_dusk.repeat.set(wsize / 8, wsize / 8);
  water.rotation.x = -Math.PI / 2;
  water.position.set((map.w * S) / 2, WATER_Y, (map.h * S) / 2);
  works?.sea(water.material); // (the bell's rings run over it)
  yield;
  if (!map.hasVoid) group.add(water); // (a map with open sky has no sea under it:)
  // wading water and toxic residue: translucent overlays just above the floor (they share the sea texture; the view pulses the toxic one)
  const fxMats = {},
    // ownTex: the textures this level CLONED (a material's dispose never frees its map); `dispose` below frees exactly those, never the shared sea
    // texture
    ownTex = clones;
  yield;
  if (!fxQuads.w.empty) {
    fxMats.w = new THREE.MeshBasicMaterial({ map: tex.water_dusk, color: 0x9ab8c8, transparent: true, opacity: 0.55, depthWrite: false });
    const m = new THREE.Mesh(fxQuads.w.geometry(), fxMats.w);
    m.renderOrder = 2;
    group.add(m);
  }
  yield;
  for (const c of ['>', '<', '^', 'v'])
    if (!fxQuads[c].empty) {
      // a current is wading water that flows: its own copy of the sea texture, scrolled along its direction by the view (view.js), tinted greener
      // than still water
      const t = tex.water_dusk.clone();
      ownTex.push(t);
      t.needsUpdate = true;
      t.repeat.copy(tex.water_dusk.repeat);
      fxMats[c] = new THREE.MeshBasicMaterial({ map: t, color: 0x8ad0c0, transparent: true, opacity: 0.62, depthWrite: false });
      const m = new THREE.Mesh(fxQuads[c].geometry(), fxMats[c]);
      m.renderOrder = 2;
      group.add(m);
      // a second, finer and paler skin of ripples that slides faster (view.js): two layers at two speeds read as water moving, one layer on a green
      // floor read as a green floor (the real-game still of the aqueduct,)
      const t2 = tex.water_dusk.clone();
      ownTex.push(t2);
      t2.needsUpdate = true;
      t2.repeat.set(tex.water_dusk.repeat.x * 2.6, tex.water_dusk.repeat.y * 2.6);
      fxMats[c + '2'] = new THREE.MeshBasicMaterial({ map: t2, color: 0xd8fff0, transparent: true, opacity: 0.3, depthWrite: false });
      const m2 = new THREE.Mesh(fxQuads[c].geometry(), fxMats[c + '2']);
      m2.position.y = 0.012;
      m2.renderOrder = 3;
      group.add(m2);
    }
  yield;
  if (!fxQuads.x.empty) {
    fxMats.x = new THREE.MeshBasicMaterial({ map: tex.water_dusk, color: 0x3fffc0, transparent: true, opacity: 0.62, depthWrite: false });
    const m = new THREE.Mesh(fxQuads.x.geometry(), fxMats.x);
    m.renderOrder = 2;
    group.add(m);
  }

  // the overhead structure of each ceiling family: timber beams, stone ribs, iron girders and pipes, the Vael's sagging ribs and cords, the cave's
  // teeth, the Gate builders' coffers (ceilings.js; drawn only, never lower than CEIL.clear over a floor)
  yield;
  {
    const partTex = { beam: 'crate_wood_a' };
    for (const p of buildCeilingStructure(map, ceilFams, { ce, fl, S, bays })) {
      const F = CEIL.families[p.family];
      const m = new THREE.Mesh(
        p.geometry,
        patchSurface(new THREE.MeshLambertMaterial({ map: tex[partTex[p.part] ?? F.tex] ?? ceilTex, color: PART_TINT[p.part] ?? 0x8a7a6a }), 'trim', S),
      );
      group.add(m);
    }
  }

  // look polish 2 and 3: skirting, cornices, plinths and copings, pilasters on long walls, door frames with their lamps, lever halos and lamp pools
  // (trims.js: drawn only, the sim never sees them)
  yield;
  const trims = buildTrims(map, {
    busy: works?.busy,
    roofUp,
    decor,
    tex: T,
    wallTex: (c) => T(WALL_SKINS[c]),
    patch: (m, k) => patchSurface(m, k, S),
    skinNear: wallSkinNear,
  });
  yield;
  for (const m of [...trims.meshes, ...trims.own.values()]) {
    group.add(m); // (a cracked wall's own skirting moves on to its panel, below)
    if (m.material.isMeshLambertMaterial) {
      m.material.vertexColors = !baked; // (bakeMeshes gives the geometry its colours)
      lit.push({ geometry: m.geometry, surf: 'trim' });
    }
  }

  // doors, closets and secret panels (dynamic meshes; the sim owns their open state)
  yield;
  for (const d of map.doors.values()) {
    const fy = fl(d.cx, d.cz),
      span = ce(d.cx, d.cz) - fy,
      pos = [(d.cx + 0.5) * S, fy, (d.cz + 0.5) * S];
    if (d.closet) {
      // a closet panel is drawn exactly like the wall it sits in
      const q = new Quads();
      for (const [dx, dz] of DIRS) face(q, S, d.cx, d.cz, dx, dz, fy, fy + span, fy);
      const holder = new THREE.Group();
      holder.add(new THREE.Mesh(q.geometry(), new THREE.MeshLambertMaterial({ map: T(WALL_SKINS[wallSkinNear(d.cx, d.cz)]) })));
      holder.userData = { base: 0, span: span - 0.05 };
      group.add(holder);
      doorViews.set(d.cx + ',' + d.cz, holder);
      continue;
    }
    const m = makeDoorSlab(d.breath ? (tex.door_gill_a ?? T('door_hatch_a')) : T('door_hatch_a'), S, span, map.doorAxis(d.cx, d.cz), !d.breath);
    if (!d.breath) {
      const iron = doorIron(S, span, map.doorAxis(d.cx, d.cz), DOOR_THICK, d.key);
      mergeStatic(iron, { cull: true }); // (thirty-odd bolts and bars, one thing to draw)
      m.add(iron);
    }
    m.position.set(...pos);
    m.userData = { base: fy, span: span - 0.05 };
    group.add(m);
    doorViews.set(d.cx + ',' + d.cz, m);
  }
  yield;
  for (const s of map.secrets) {
    if (!s.panel) continue; // (only a place)
    yield;
    // the wall it pretends to be, shaded like its neighbours, and the door in it (secretdoor.js)
    const [cx, cz] = s.panel,
      fy = fl(cx, cz),
      span = ce(cx, cz) - fy,
      q = new Quads();
    if (HATCH[s.look]) {
      const [door, room] = ROOMS[s.look],
        r = door(map, s, tex);
      openWall(q, S, s, HATCH[s.look], fy, fy + span, shaded ? sh : null);
      mk(q, T(WALL_SKINS[wallSkinNear(cx, cz)]));
      if (papers && r.slots) papers.slots = r.slots;
      r.moving.userData = { base: 0, span: r.up, leaves: r.leaves };
      group.add(r.moving);
      if (r.live) group.add(r.live);
      hatches.push(r.still, room(map, s, tex, customsShelf));
      doorViews.set(s.panel.join(','), r.moving);
      continue;
    }
    const pane = map.panes?.get(cz * map.w + cx); // a wall with a window in it, that comes down
    for (const [dx, dz] of DIRS)
      if (pane) faceOpen(q, S, cx, cz, dx, dz, fy - 0.05, fy + span, fy, shaded ? sh : null, span, holesIn(map, cx, cz, dx, dz));
      else if (shaded) faceShaded(q, S, cx, cz, dx, dz, fy, fy + span, fy, sh.foot, sh.patch, 5, span);
      else face(q, S, cx, cz, dx, dz, fy, fy + span, fy, span);
    if (pane) for (const b of baysOf(map).get(cz * map.w + cx)) if (b.q === pane) embrasure(q, b);
    const skin = patchSurface(new THREE.MeshLambertMaterial({ map: T(WALL_SKINS[wallSkinNear(cx, cz)]), vertexColors: true }), 'wall', S),
      r = secretPanel(map, s, S, fy, span, q, skin),
      foot = trims.own.get(s.panel.join(','));
    if (foot) r.holder.add(foot);
    group.add(r.holder, ...r.still);
    if (works)
      for (const o of [r.holder, ...r.still])
        o.traverse((q) => {
          if (q.material?.blending === THREE.AdditiveBlending) glows.push({ m: (q.material = q.material.clone()), x: (cx + 0.5) * S, z: (cz + 0.5) * S });
        });
    doorViews.set(s.panel.join(','), r.holder);
    if (map.smash && s.open === 'shoot') {
      const stones = crumbleWall(map, s.panel, fy, span, skin),
        [rx, rz] = s.cells[0],
        side = s.by === 'load' ? 1 : -1; // (from under what fell on the room, or on into it with what rolled up)
      group.add(stones);
      crumbles.push({ cx, cz, stones, holder: r.holder, ...(s.by ? { way: [side * (cx - rx), side * (cz - rz)] } : {}) });
    }
  }
  // wall switches: an iron panel with a lamp (red = waiting, green = used)
  yield;
  for (const sw of map.switches) {
    const r = WORKS[map.id]?.wake?.winch === sw.id ? winchWall() : makeSwitchPanel();
    const dir = { north: [0, -1], south: [0, 1], east: [1, 0], west: [-1, 0] }[sw.wallDir] || [0, -1];
    r.group.position.set(sw.px, sw.fy + 1.35, sw.pz);
    r.group.rotation.y = Math.atan2(-dir[0], -dir[1]); // faces away from the wall (local +z)
    if (map.atmosphere.dark) {
      // in a dark map a lever shows a big lamp and throws a red glow on the wall round it, so it can be seen from down the corridor
      r.lamp.scale.setScalar(2.6);
      const lt = new THREE.PointLight(0xff4a3a, 22, 10, 2);
      lt.userData.base = 22;
      lt.position.set(sw.px - dir[0] * 0.5, sw.fy + 1.45, sw.pz - dir[1] * 0.5);
      group.add(lt);
      lights.push(lt);
      r.light = lt;
    }
    group.add(r.group);
    switchViews.set(sw.id, r);
  }

  const dressing = new THREE.Group();
  group.add(dressing); // all static props + scenery; merged into a few meshes at the end
  for (const h of hatches) dressing.add(h);
  let seed = 7;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  // what stands on the floor darkens it (shadows.js): not on a moving floor (it would stay behind), and only a hair past the thing beside a step
  const standing = [],
    stand = (m, fy, cx, cz) => {
      if (map.sectorAt(cx, cz) >= 0) return;
      const f = footprint(m, fy);
      if (!f) return;
      const far = 0.3 + Math.max(f.hx, f.hz),
        level = [-1, 1].every((i) =>
          [-1, 1].every((j) => {
            const x = Math.floor((f.x + i * far) / S),
              z = Math.floor((f.z + j * far) / S);
            return map.kind(x, z) === 'wall' || Math.abs(fl(x, z) - fy) < 0.02;
          }),
        );
      standing.push({ ...f, y: fy, out: level ? 0.42 : 0.05 });
    };
  /** a lamp whose glass and halo can be shot out (its iron stays) */
  const flame = (r, hung) => {
    // `hung` = its name among what falls (engine/falls.js): the whole head of it comes down, not the glass alone
    if (!decor) return;
    const id = decor.add('lamp', { light: r.light, hung }),
      head = new Set();
    r.group.traverse((o) => o.userData.head && o.traverse((q) => head.add(q)));
    r.group.traverse((o) => {
      const c = o.material?.color;
      if (o.isMesh && (head.has(o) || o.material.isShaderMaterial || (o.material.isMeshBasicMaterial && c.r + c.g + c.b > 0.6))) o.userData.prop = id;
    });
  };
  const strung = mapPods(map).filter((q) => q.strung);
  if (strung.length) dressing.add(podCords(strung, LAW.strung));
  let nth = 0; // (no two of the quay's own props are the same one)
  yield;
  for (const p of map.props) {
    yield;
    nth++;
    if (p.kind === 'chime' || p.kind === 'chimetree') continue; // drawn by GameView from the sim's own state (chimefx.js)
    // the Mirror Array's furniture is drawn by GameView from the sim's own state (beamfx.js)
    if (['mirror', 'emitter', 'receiver', 'trunk', 'solid', 'post'].includes(p.kind)) continue;
    const yaw = (rnd() - 0.5) * 0.5;
    let m = null;
    const pcx = Math.floor(p.at[0]),
      pcz = Math.floor(p.at[1]),
      fy = fl(pcx, pcz),
      cy = hasCeil(map.kind(pcx, pcz)) ? ce(pcx, pcz) : fy + H,
      lampTop = cy;
    if (p.kind === 'crate') {
      m = works ? quayCrate(tex, nth, p.supply) : makeCrate(tex.crate_wood_a);
      m.position.set(p.x, works ? fy : fy + 0.55, p.z);
      m.rotation.y = yaw;
    } else if (p.kind === 'crate2') {
      m = works ? quayCrates(tex, nth, p.supply) : makeCrate2(tex.crate_wood_a);
      m.position.set(p.x, fy, p.z);
      m.rotation.y = yaw;
    } else if (p.kind === 'barrel') {
      m = works ? quayBarrel(tex, nth, p.supply, p.volatile) : makeBarrel(tex.crate_wood_a);
      m.position.set(p.x, works ? fy : fy + 0.5, p.z);
    } else if (p.kind === 'bollard') {
      m = makeBollard();
      m.position.set(p.x, fy, p.z);
    } else if (p.kind === 'stall') {
      m = works ? quayStall(tex, nth) : makeStall(tex.crate_wood_a, tex.awning_stripe_a);
      m.position.set(p.x, fy, p.z);
      m.rotation.y = (p.yaw ?? 0) + yaw * 0.3;
    } else if (p.kind === 'pillar') {
      m = works && cy - fy > 6 ? hallColumn(cy - fy) : (works ? quayPillar : makePillar)(T(WALL_SKINS[p.skin] ?? 'wall_bulkhead_a'), cy - fy);
      m.position.set(p.x, fy, p.z);
    } else if (p.kind === 'pod') {
      if (p.hatch || p.torn) {
        // one that opens (podmodels.js): it moves, so it stays out of the merged dressing
        const q = podFrom(map, p),
          v = makeHatchPod(q, tex.pod_organic_a, {
            up: q.open ? 0 : roofUp(p.x, p.z) + q.cord,
            dir: q.out ? OUT[q.out][2] : p.stalk,
            mats: podMats,
            shared: true,
          });
        v.torn = !!p.torn;
        v.group.position.set(q.x, q.stands ? q.floor : q.top, q.z);
        podViews.set(podKey(p.x / S, p.z / S), v);
        group.add(v.group);
        v.still.position.copy(v.group.position);
        dressing.add(v.still);
        stand(v.still, fy, pcx, pcz);
        if (!q.open && !p.torn) {
          v.light = podLight(q.look);
          v.light.position.set(p.x, v.group.position.y + v.lightAt, p.z);
          group.add(v.light);
          lights.push(v.light);
        }
        continue;
      }
      const r = makePod(tex.pod_organic_a, roofUp(p.x, p.z));
      m = r.group;
      m.position.set(p.x, cy, p.z);
      r.light.position.set(p.x, cy - 1.6, p.z);
      group.add(r.light);
      lights.push(r.light);
    } else if (p.kind === 'lamp') {
      const more = p.wire ?? 0, // (metres of wire under a high ceiling)
        cy = lampTop - more,
        rise = roofUp(p.x, p.z) + more,
        r = makeLamp(p.tint, rise);
      m = r.group;
      m.position.set(p.x, cy, p.z);
      if (works) {
        // it hangs from its hook and swings (lightfield.js): not merged into the still dressing
        const up = rise,
          hook = new THREE.Group(),
          body = new THREE.Group();
        body.add(...m.children);
        mergeStatic(body); // (a lamp is one piece per material, not one per part)
        hook.position.set(p.x, cy + up, p.z);
        body.position.y = -up;
        hook.add(body);
        hook.traverse((o) => (o.userData.swing = true));
        group.add(hook);
        m = null;
        const near = map.props
          .filter((q) => q !== p && /crate|barrel|pillar|stall|cart|pod|pew/.test(q.kind) && Math.hypot(q.x - p.x, q.z - p.z) < 9)
          .sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z));
        decor?.add('lamp', { light: r.light, swing: swings.length });
        swings.push({
          group: hook,
          body,
          light: r.light,
          pivot: [p.x, cy + up, p.z],
          drop: up + 0.95,
          blocks: near.map((q) => [q.x, q.z, ...(DRUM[q.kind] ?? [0.6, 1.1])]),
        });
      }
      r.light.position.set(p.x, cy - 0.9, p.z);
      group.add(r.light);
      lights.push(r.light);
    } else if (p.kind === 'lamppost' && p.out) {
      m = quayLampPost(0x1c1e2a); // a dead one: what lights it is a flare (hillview.js)
      m.position.set(p.x, fy, p.z);
    } else if (p.kind === 'headstone') {
      m = hillGrave(nth);
      m.position.set(p.x, fy, p.z);
      m.rotation.y = p.yaw ?? 0;
    } else if (p.kind === 'lamppost') {
      const r = makeLampPost(p.tint ?? null, works ? quayLampPost : null);
      flame(r, 'lamppost:' + (nth - 1));
      m = r.group;
      m.position.set(p.x, fy, p.z);
      r.light.position.set(p.x, fy + 3.2, p.z);
      group.add(r.light);
      lights.push(r.light);
    } else if (p.kind === 'lantern') {
      const r = works ? quayLantern(cy - fy + roofUp(p.x, p.z), p.yaw != null) : makeLantern(); // (one with a yaw stands in the open, on a crook)
      flame(r, 'lantern:' + (nth - 1));
      m = r.group;
      m.position.set(p.x, fy, p.z);
      m.rotation.y = p.yaw ?? 0;
      r.light.position.set(p.x, fy + 2.3, p.z);
      group.add(r.light);
      lights.push(r.light);
    } else if (p.kind === 'cart') {
      m = works ? quayCart(tex, nth) : makeCart(tex.crate_wood_a);
      m.position.set(p.x, fy, p.z);
      m.rotation.y = (p.yaw ?? 0) + yaw;
    } else if (p.kind === 'sack') {
      m = works ? quaySacks(tex, nth) : makeSack();
      m.position.set(p.x, fy, p.z);
      m.rotation.y = yaw * 4;
    } else if (p.kind === 'rope') {
      m = makeRope();
      m.position.set(p.x, fy, p.z);
      m.rotation.y = yaw * 4;
    } else if (p.kind === 'coil') {
      m = quayCoil(nth);
      m.position.set(p.x, fy, p.z);
      m.rotation.y = yaw * 4;
      m.traverse((o) => (o.userData.solid = true));
      decor?.tag(m, 'coil', { loose: true });
    } else if (p.kind === 'table') {
      m = works ? customsDesk(tex, nth) : makeTable(tex.crate_wood_a);
      m.position.set(p.x, fy, p.z);
      m.rotation.y = (p.yaw ?? 0) + yaw * (works ? 0.06 : 0.3);
    } else if (p.kind === 'shelf') {
      m = works ? customsShelf(tex, nth, map.floor(pcx, pcz) < 2) : makeShelf(tex.crate_wood_a);
      m.position.set(p.x, fy, p.z);
      m.rotation.y = p.yaw ?? 0;
    } else if (p.kind === 'stack') {
      m = WORKS[map.id]?.luggage ? luggageStack(tex, nth) : customsStack(tex, nth, rowEnds(map, p));
      m.position.set(p.x, fy, p.z);
      m.rotation.y = p.yaw ?? 0;
    } else if (p.kind === 'casks') {
      m = customsCasks(tex, nth, nth - 1);
      m.position.set(p.x, fy, p.z);
      m.rotation.y = p.yaw ?? 0;
    } else if (p.kind === 'ice') {
      m = marketIce(nth, !!p.iced);
      m.position.set(p.x, fy, p.z);
      m.rotation.y = yaw * 0.16;
    } else if (p.kind === 'rack' || p.kind === 'fishbox' || p.kind === 'mast') {
      m = { rack: marketRack, fishbox: marketBoxes, mast: marketMast }[p.kind](tex, nth);
      m.position.set(p.x, fy, p.z);
      m.rotation.y = (p.yaw ?? 0) + (p.kind === 'fishbox' ? yaw * 0.4 : 0);
    } else if (p.kind === 'tallow' || p.kind === 'pump') {
      m = (p.kind === 'pump' ? shipPump : tallowVat)(tex, nth);
      m.position.set(p.x, fy, p.z);
      m.rotation.y = (p.yaw ?? 0) + (p.kind === 'tallow' ? yaw : 0);
    } else if (p.kind === 'cradle') {
      const r = works ? quayCaptive(tex, roofUp(p.x, p.z), nth) : makeCradle(tex.tollbearer_atlas, roofUp(p.x, p.z));
      m = r.group;
      m.position.set(p.x, cy, p.z);
      const [ox, oz] = r.light.userData.front ?? [0, 0];
      r.light.position.set(p.x + ox, cy - 1.8, p.z + oz);
      group.add(r.light);
      lights.push(r.light);
    } else if (p.kind === 'feedpipe') {
      m = makeFeedPipe(p.len ?? 6, Math.max(1, cy - fy));
      m.position.set(p.x, fy, p.z);
      m.rotation.y = p.yaw ?? 0;
      m.traverse((o) => (o.userData.dressing = true)); // a hose lying on the floor, stepped through: not ground (floor truth)
    } else if (p.kind === 'bellnode') {
      m = makeBellNode();
      m.position.set(p.x, fy, p.z);
    } else if (p.kind === 'pew') {
      m = works ? quayBench(tex, nth) : makePew();
      m.position.set(p.x, fy, p.z);
      m.rotation.y = p.yaw ?? 0;
    } else if (p.kind === 'lighter') {
      m = makeLighter();
      m.position.set(p.x, fy, p.z);
      m.rotation.y = p.yaw ?? 0;
    } else if (p.kind === 'organ') {
      m = makeOrgan(cy - fy);
      m.position.set(p.x, fy, p.z);
      m.rotation.y = p.yaw ?? 0;
    } else if (p.kind === 'vat') {
      m = makeVat();
      m.position.set(p.x, fy, p.z);
    } else if (p.kind === 'grave') {
      m = makeGrave(Math.floor(p.x * 7 + p.z * 3));
      m.position.set(p.x, fy, p.z);
      m.rotation.y = p.yaw ?? 0;
    } else if (p.kind === 'resonator') {
      m = makeFork();
      m.position.set(p.x, fy, p.z);
      m.rotation.y = p.yaw ?? 0;
    } else if (p.kind === 'loomstring') {
      m = makeLoomString(cy - fy);
      m.position.set(p.x, fy, p.z);
      m.rotation.y = p.yaw ?? 0;
    }
    if (m) {
      if (map.smash && SMASH[p.kind]) m.traverse((o) => (o.userData.prop ??= nth - 1)); // its place in map.props (a cask of a heap has a name of its own)
      dressing.add(m);
      stand(m, fy, pcx, pcz);
    }
  }
  yield;
  if (works) {
    // the thing worth remembering in each room, and the wires it hangs on (quayworks.js adds them right after it)
    for (const H of decor ? (WORKS[map.id].heroes ?? []) : []) {
      const list = works.still.children,
        i = list.findIndex((o) => Math.hypot(...H.at.map((v, k) => v - o.position.getComponent(k))) < 1e-6);
      if (i < 0) continue;
      const id = decor.tag(list[i], H.kind, { n: H.kind === 'clock' ? [Math.sin(H.yaw), Math.cos(H.yaw)] : null });
      const wires = { ship: 2, whale: 3 }[H.kind] ?? 0;
      for (let k = 1; k <= wires; k++) list[i + k]?.traverse((o) => o.isMesh && (o.userData.prop = id));
    }
    if (decor) for (const { o, n } of works.ropes) decor.tag(o, 'coil', { n });
    // every pane of every window, and the bars between them
    if (decor)
      for (const set of works.glazing) {
        const { panes, bars, n, twin } = set,
          cell = set.cell[1] * map.w + set.cell[0];
        set.ids = panes.map((p) => decor.tag(p, 'pane', { n, cell }));
        // the two faces of one window break together: pane [column, row] is [the last column less it, row] from the other side
        if (twin)
          set.ids.forEach((id, i) => {
            const [nx, ny] = set.grid,
              other = twin.ids[(nx - 1 - Math.floor(i / ny)) * ny + (i % ny)];
            decor.items.get(id).twin = other;
            decor.items.get(other).twin = id;
          });
        const id = (set.sash = decor.add('sash', { n, cell, panes: set.ids }));
        for (const b of bars) b.userData.prop = id;
        if (twin) {
          decor.items.get(id).twin = twin.sash;
          decor.items.get(twin.sash).twin = id;
        }
      }
    decor?.collect(works.still);
    if (papers) {
      decor?.collect(papers.still);
      for (const q of papers.list) q.board.traverse((o) => (q.id ??= o.userData.prop ?? null));
      dressing.add(papers.still);
      group.add(papers.live);
    }
    const quay = map.secrets.find((s) => s.look === 'window');
    if (quay) {
      const [cx, cz] = quay.cells[0],
        g = exciseQuay(tex, { x: cx * S, y: Math.min(...quay.cells.map((c) => fl(...c))), z: (cz + 0.5) * S });
      decor?.collect(g);
      dressing.add(g);
    }
    dressing.add(works.still);
    group.add(works.live);
    if (map.motors.length) group.add(...(motors = ferryMotors(WORKS[map.id], map, T)).map((c) => c.group));
  }
  yield;
  if (standing.length && !baked) group.add(standingShadows(standing));
  for (const h of map.huts ?? []) {
    const m = makeHut(map, h, tex);
    mergeStatic(m, { cull: true });
    group.add(m);
  }
  // scenery: non-colliding landmarks, possibly far outside the playable grid
  let boats = 0,
    towerGlow = null,
    beacon = null,
    quayBell = null,
    ship = null;
  yield;
  for (const sc of map.scenery) {
    yield;
    let m = null;
    if (sc.kind === 'tower' && sc.great) {
      m = makeQuayTower(tex.tower_stone_a, tex.tollbearer_atlas, sc.bare); // the bell that opens the pods (quaybell.js, podbell.js)
      quayBell = m.userData.bell;
    } else if (sc.kind === 'tower') {
      m = makeTower(tex.tower_stone_a, tex.tollbearer_atlas);
      if (sc.beacon) {
        // a harbour beacon, not a Vael bell (Lamplighter Hill): a warm lamp burns in the lamp room in place of the teal glow
        m.userData.glow.visible = false;
        const lamp = new THREE.Mesh(new THREE.IcosahedronGeometry(2.3, 1), new THREE.MeshBasicMaterial({ color: 0xffd27a, fog: false }));
        lamp.position.y = 34;
        m.add(lamp);
      } else towerGlow = m.userData.glow;
    } else if (sc.kind === 'boat') {
      m = works ? quayBoat(tex, boats++) : makeBoat(tex.boat_hull_a);
      m.position.y = -0.35;
    } else if (sc.kind === 'crane' || sc.kind === 'gantry') {
      const two = works && sc.turn ? quayCrane(tex, false, true) : null;
      m = two?.tower ?? (works ? quayCrane(tex, !sc.load) : makeCrane());
      if (works && sc.load) loads.push(hangLoad(tex, map, sc, group, two?.jib));
    } else if (sc.kind === 'davit') {
      m = makeDavit(tex, sc.lantern);
      if (sc.load) loads.push(hangLoad(tex, map, sc, group));
    } else if (sc.kind === 'hoist') {
      const two = works && sc.slide ? makeHoist(true) : null;
      m = two?.rail ?? makeHoist();
      if (works && sc.load) loads.push(hangLoad(tex, map, sc, group, two?.trolley));
    } else if (sc.kind === 'ferry') m = ship = makeFerry(tex, sc.clear);
    else if (sc.kind === 'sign')
      m = makeSign({ text: sc.text, back: sc.back, ceil: (map.ceilingHeight ?? 3.6) + (works ? roofUp(sc.x, sc.z) : 0), arm: signArm(map, sc) });
    else if (sc.kind === 'town') m = makeTown(tex, sc);
    else if (sc.kind === 'lighthouse') {
      m = makeLighthouse(sc.dark);
      beacon = m.userData.beacon;
    } else if (sc.kind === 'arch') m = makeGateArch();
    else if (sc.kind === 'spire') m = makeSpire();
    else if (sc.kind === 'rib') m = makeRib();
    else if (sc.kind === 'cityface') m = makeCityFace();
    else if (sc.kind === 'hangrock') m = makeHangRock();
    else if (sc.kind === 'heartmass') m = makeHeartMass();
    else if (sc.kind === 'hivetower') m = makeHiveTower();
    else if (sc.kind === 'ganglion') m = makeGanglion();
    else if (sc.kind === 'reactor') m = makeReactor();
    else if (sc.kind === 'rails')
      m = makeRails(); // the scenery of Acts C and D (models_c2.js)
    else if (sc.kind === 'crystaltower') m = makeCrystalTower();
    else if (sc.kind === 'rootcolumn') m = makeRootColumn();
    else if (sc.kind === 'shaft') m = makeShaft();
    if (!m) continue;
    m.position.x = sc.x;
    m.position.z = sc.z;
    m.position.y += sc.y ?? 0;
    m.rotation.y = sc.yaw ?? 0;
    if (sc.scale) m.scale.setScalar(sc.scale);
    if (decor && sc.kind === 'sign') decor.tag(m, 'sign');
    if (map.smash && sc.kind === 'boat') {
      // she can go down: a body of her own (her corners in her own space, sinking.js)
      const hull = new THREE.Group(),
        i = map.scenery.indexOf(sc);
      m.traverse((o) => o.isMesh && (o.userData.prop = 'boat:' + i));
      hull.position.copy(m.position);
      hull.rotation.copy(m.rotation);
      m.position.set(0, 0, 0);
      m.rotation.set(0, 0, 0);
      hull.add(...(m.children.length ? m.children : [m]));
      const at = hull.position.clone(),
        ry = hull.rotation.y;
      hull.position.set(0, 0, 0);
      hull.rotation.y = 0;
      mergeStatic(hull);
      hull.position.copy(at);
      hull.rotation.y = ry;
      hull.traverse((o) => o.isMesh && (o.frustumCulled = true));
      group.add(hull);
      sinkers.push({ i, group: hull });
      continue;
    }
    if (m === ship && map.castoff) {
      // the tide takes her when the level is won (castaway.js): a body of her own
      const at = m.position.clone(),
        lean = m.rotation.clone();
      m.position.set(0, 0, 0);
      m.rotation.set(0, 0, 0); // built level: the lean is where she IS, and it goes when she floats (castaway.js)
      mergeStatic(m);
      m.position.copy(at);
      m.rotation.copy(lean);
      group.add(m);
      continue;
    }
    dressing.add(m);
  }
  yield;
  const counter = hangCounter(map, decor); // the brass box at the ferry gate
  yield;
  if (counter) group.add(counter.group, counter.still);
  yield;
  const tally = hangTally(map, decor); // the counting board
  yield;
  if (tally) group.add(tally.group);
  // a skyline for a map that has open sky and little scenery of its own: large dark shapes outside the grid (design/VISUAL_AWE_PLAN.md A6)
  yield;
  const skyline = WORKS[map.id]?.skyline ?? skylinePlan(map);
  yield;
  for (const p of skyline) dressing.add(makeSkylinePiece(p));
  const beside = opts.works === false || opts.beside === false ? null : makeBeside(map, tex, WATER_Y); // the bare walls and the water where nobody has to go
  yield;
  if (beside) dressing.add(beside);
  yield* mergeSteps(dressing);
  for (const e of map.exits) {
    // the gate is set flush against the nearest wall, facing into the room
    const r = makeExitGate(tex.door_hatch_a, H),
      at = gateAt(map, e);
    r.group.position.set(at.x, fl(Math.floor(e.at[0]), Math.floor(e.at[1])), at.z);
    r.group.rotation.y = at.rot;
    r.light.userData.base = 60;
    r.light.userData.flicker = 'lamp';
    r.group.userData.exitId = e.id;
    group.add(r.group);
    lights.push(r.light);
    exitViews.set(e.id, r);
  }
  // forty candles on one hoop are the light of the shop, until the rope goes (fallsview.js)
  for (const q of map.bones ?? []) {
    if (q.look !== 'wheel') continue;
    const l = new THREE.PointLight(0xffa850, 190, 20, 2);
    l.position.set(q.at[0], q.at[1] - 2.1, q.at[2]);
    Object.assign(l.userData, { base: 190, bake: 1700, reach: 28, flicker: 'lamp', hangs: q.id }); // (`bake`, `reach`: how it counts in the baked picture)
    group.add(l);
    lights.push(l);
  }
  // the great lamp of the lighthouse (greatlamp.js): its light stands a little under its glass, which would throw a shadow on everything
  let great = null;
  if (WORKS[map.id]?.great) {
    const G = WORKS[map.id].great;
    great = new THREE.PointLight(0xffd890, 200, 26, 2);
    great.position.set(G.x, G.y - 2.1, G.z);
    Object.assign(great.userData, { base: 200, bake: 2600, reach: 30, flicker: 'lamp', gone: { more: 6, least: 0.1 } });
    group.add(great);
    lights.push(great);
  }
  // (accents.js is generated: a lamp whose spill outshone the way on is softened HERE, by hand. Outside review 2026-11-27, the Unrung Gate: its blue
  // post lit the bare brick brighter than the door ahead; k scales its power, reach its range in metres)
  const ACCENT_DIM = { C2M30: { k: 0.4, reach: 9 } };
  // A8 accent lamps (accents.js): a lamp of the other temperature where a place had only one; drawn here, never in the sim's map, so routes are
  // untouched. A lamp hangs from a low roof; under the sky or a high roof it stands on a post.
  yield;
  for (const a of ACCENTS[map.id] ?? []) {
    const [acx, acz] = a.at,
      ax = (acx + 0.5) * S,
      az = (acz + 0.5) * S,
      afy = fl(acx, acz);
    const r = a.kind === 'lamp' ? makeLamp(a.tint, roofUp(ax, az)) : makeLampPost(a.tint);
    r.group.position.set(ax, a.kind === 'lamp' ? ce(acx, acz) : afy, az);
    r.light.position.set(ax, a.kind === 'lamp' ? ce(acx, acz) - 0.9 : afy + 3.2, az);
    const dim = ACCENT_DIM[map.id];
    if (dim) {
      r.light.intensity *= dim.k;
      r.light.distance = dim.reach;
      r.light.userData.base = (r.light.userData.base ?? r.light.intensity) * dim.k;
    }
    group.add(r.group);
    group.add(r.light);
    lights.push(r.light);
  }
  yield;
  if (!fxQuads.h.empty) {
    fxMats.h = new THREE.MeshBasicMaterial({ map: tex.floor_ember_a, transparent: true, opacity: 0.9, depthWrite: false });
    const m = new THREE.Mesh(fxQuads.h.geometry(), fxMats.h);
    m.renderOrder = 2;
    group.add(m);
  } // ember bed (Kiln Row): a glowing orange wash
  const sporeViews = map.pulses.map((p, i) => {
    // the spore beds: the view sets both materials from the clock every frame
    const bed = new THREE.MeshBasicMaterial({
        map: tex.floor_spore_a ?? tex.floor_ember_a,
        color: 0xffffff,
        transparent: true,
        opacity: 0.2,
        depthWrite: false,
      }),
      mist = new THREE.MeshBasicMaterial({ map: tex.water_dusk, color: 0xd6ee8c, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
    if (!sporeBed[i].empty) {
      const m = new THREE.Mesh(sporeBed[i].geometry(), bed);
      m.renderOrder = 2;
      group.add(m);
    }
    if (!sporeMist[i].empty) {
      const m = new THREE.Mesh(sporeMist[i].geometry(), mist);
      m.renderOrder = 3;
      group.add(m);
    }
    if (p.tint != null) mist.color.setHex(p.tint); // the Hive's beds bloom pink-amber, not spore-green
    return { bed, mist, tint: p.tint != null ? new THREE.Color(p.tint) : null };
  });
  yield;
  {
    const gr = buildGrowth(map, tex);
    if (gr) group.add(gr);
  } // the Vael's growth, thick where it started
  yield;
  // lit air where a roofed room opens onto the sun (design/VISUAL_AWE_PLAN.md A5, shafts.js)
  const shafts = WORKS[map.id]?.under || WORKS[map.id]?.shafts === false ? null : buildShafts(map, look);
  yield;
  if (shafts) group.add(shafts);
  // darkness and pools of light: every lamp of the map, baked once into the still surfaces (design/VISUAL_AWE_PLAN.md A2, lampbake.js)
  group.updateMatrixWorld(true);
  yield;
  const lampBake = opts.lampBake === false || baked ? { lamps: 0, dimmed: false, verts: 0 } : bakeMeshes(lit, lights, map, look);
  const field = baked ? makeField(baked, swings.length) : null;
  yield;
  if (field) {
    // every still surface reads the baked light; the materials of props are shared between levels, so each gets a copy of its own
    const own = new Map(),
      floors = new Set(lit.filter((l) => l.surf === 'floor').map((l) => l.geometry));
    const moving = new Set([...podViews.values()].map((v) => v.group)); // (a pod that opens changes its own materials: it is lit like a creature)
    group.traverse((o) => {
      const m = o.material;
      if (!o.isMesh || !m?.isMeshLambertMaterial || m.transparent || o.userData.swing) return;
      for (let q = o; q; q = q.parent) if (moving.has(q)) return;
      const floor = floors.has(o.geometry),
        key = m.uuid + floor;
      if (!own.has(key)) {
        let c = m;
        if (!m.userData.surface) {
          c = m.clone();
          c.onBeforeCompile = m.onBeforeCompile;
          c.customProgramCacheKey = m.customProgramCacheKey;
        }
        own.set(key, patchField(c, field, floor));
      }
      o.material = own.get(key);
    });
    for (const l of lights) if (l.userData.flicker !== 'pod' && !l.userData.live) l.decay = FIELD.baked; // it is in the picture: the level leaves it out
    ownTex.push(field);
  }
  yield;
  for (const l of lights) if (works && l.userData.flicker !== 'pod' && !l.userData.hangs) l.userData.base *= WORKS[map.id].lampPower ?? 1;
  const swing = works && swings.length ? makeSwing(map, swings, field) : null;
  yield;
  if (swing) group.add(...swing.meshes);
  yield;
  const podHeads = new PodHeads(podViews.values()); // who is in them, all in one go
  yield;
  const podHalos = new PodHalos(podViews.values());
  for (const m of [...podHeads.meshes, ...podHalos.meshes]) group.add(m);
  const dispose = () => {
    for (const t of ownTex) t.dispose();
    ownTex.length = 0;
  }; // outside audit, Gemini finding 1: a map with currents leaked its six flow clones on every restart
  return {
    group,
    lights,
    great,
    doorViews,
    podViews,
    podHeads,
    podHalos,
    roofUp,
    towerGlow,
    beacon,
    quayBell,
    sectorViews,
    fxMats,
    sporeViews,
    switchViews,
    exitViews,
    dispose,
    trims: trims.stats,
    lampBake,
    skyline: skyline.length,
    works,
    glows,
    field,
    swing,
    decor,
    sinkers,
    motors,
    crumbles,
    loads,
    counter,
    tally,
    papers,
    ship: map.castoff ? ship : null,
  };
}
/**
 * a crane's load as a body of its own on its cable, and (hidden) the same cases on the ground under it, for the moment it lands (fallsview.js). `arm` = the part
 * of the crane that goes with it: a jib that turns, a trolley on its rail
 */
function hangLoad(tex, map, sc, into, arm = null) {
  const i = map.scenery.indexOf(sc),
    h = hungOf(map).find((q) => q.key === 'cargo:' + i),
    { top, y } = armOf(sc),
    group = quayLoad(tex, false, sc.kind === 'davit' ? top - y - 0.2 : undefined),
    heap = quayLoad(tex, true),
    yaw = sc.yaw ?? 0;
  mergeStatic(group);
  group.traverse((o) => o.isMesh && (o.userData.swing = true)); // (it moves: not in the baked light, no bullet holes)
  group.position.set(h.x, h.cable, h.z);
  group.rotation.order = 'YXZ';
  group.rotation.y = yaw;
  group.scale.setScalar(sc.scale ?? 1);
  heap.position.set(h.x, map.floor(Math.floor(h.x / map.cell), Math.floor(h.z / map.cell)), h.z);
  heap.rotation.y = yaw;
  heap.scale.setScalar(sc.scale ?? 1);
  heap.traverse((o) => o.isMesh && (o.userData.prop = 'cargo:' + i));
  const wreck = mergeStatic(heap);
  for (const m of wreck) m.visible = false;
  into.add(group, heap);
  if (arm) {
    mergeStatic(arm);
    arm.traverse((o) => o.isMesh && (o.userData.swing = true));
    arm.position.set(sc.x, sc.y ?? 0, sc.z);
    arm.scale.setScalar(sc.scale ?? 1);
    into.add(arm);
  }
  return { i, group, wreck, yaw, arm };
}
