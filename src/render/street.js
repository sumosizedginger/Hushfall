// THE HOUSES ALONG A STREET (2026-12-25, level 5: "a town with no doors and no windows is a row of boxes"). A wall that stands in the open is cut into fronts: cottages with
// a door and a step, windows with glass, shutters or boards, an upper floor that leans out over the lane, a roof and a chimney; warehouses with a loading door and a hoist
// beam; the wall of a churchyard with its graves in it. `streetPlan` is pure (tests/street.test.js) and says what stands where; `makeStreet` builds it. The simulation knows
// only the wall behind: nothing here stands further out than a hand, except over a man's head. The glass, the shutters and the signs break (decor.js).
import * as THREE from 'three';
import { Kit, chance } from './props_quay.js';

export const STREET = Object.freeze({
  wide: [3, 5], // cells to a house
  step: 1.3, // metres: more than this between two cells of floor, and another house begins
  low: 4.15, // the eaves of a cottage over its highest floor
  high: 6.9, // and of one with an upper floor
  store: 7.4,
  lean: 0.38, // how far an upper floor stands out over the lane, and
  over: 2.95, // how high over the floor it begins
  deep: 2, // cells of wall a house may take behind its front
  near: 17, // metres: a lamp that burns is answered by the windows round it (hillview.js)
});
const SLIM = 0.013; // metres: how much less than the wall a house is, on every side but its face
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]], // prettier-ignore
  tint = (hex, k = 1) => new THREE.Color(hex).multiplyScalar(k).toArray(),
  WOOD = [1, 0.82, 0.66],
  wood =
    (k, by = WOOD) =>
    () =>
      by.map((v) => v * k),
  STONE = 0x8a8496,
  IRON = 0x34323c;
/** what the walls are washed with, and what the doors are painted: a poor town by the sea that liked colours */
const WASH = [0xcdb48c, 0x86a89c, 0xc08a7c, 0xc9c0b4, 0x8c9cba, 0xb8a0b4],
  DOORS = [[0.35, 0.62, 0.6], [0.85, 0.42, 0.3], [0.9, 0.7, 0.32], [0.42, 0.5, 0.72], [0.5, 0.58, 0.36]]; // prettier-ignore

/** the plain top of a wall cell: the highest open floor beside it and the height of a wall over that (levelmesh.js wallTop) */
const topAt = (map, x, z) =>
  Math.max(
    -Infinity,
    ...DIRS.map(([a, b]) => [x + a, z + b])
      .filter(([a, b]) => ['outdoor', 'floor'].includes(map.kind(a, b)))
      .map(([a, b]) => (map.kind(a, b) === 'floor' ? map.ceilingAt(a, b) : map.floor(a, b) + map.ceiling)),
  );

/**
 * the fronts of a map's streets. `rows`: [{ at: [x0, z0, x1, z1] (cells of wall),
 * style: 'house' | 'store' | 'yard', seed, roof: false (it has one already, over `eave` metres), bare: [[x, z]]
 * (cells of floor whose wall is left alone), faces: ['n' | 's' | 'e' | 'w'] (only these) }]. Out: [{ style, n: [nx, nz], at: [x, z] (the middle of its foot, on the wall),
 * w, lo, hi (its floors), eave, deep, seed, cells: [{ x (its own, along the front), y }], door (a cell or -1),
 * windows: [{ x, y (middle), w, h, up, kind: 'glass' | 'shut' | 'boards' }] }]. Metres. Pure.
 */
export function streetPlan(map, rows) {
  const S = map.cell,
    out = [];
  for (const [r, R] of rows.entries()) {
    const [x0, z0, x1, z1] = R.at,
      bare = new Set((R.bare ?? []).map((c) => c.join()));
    for (const [dx, dz] of DIRS) {
      if (R.faces && !R.faces.includes(dx ? (dx > 0 ? 'e' : 'w') : dz > 0 ? 's' : 'n')) continue;
      const alongX = dz !== 0,
        turn = dx + dz > 0 === alongX ? 1 : -1, // which way its own x runs along the map
        lines = alongX ? [z0, z1] : [x0, x1],
        span = alongX ? [x0, x1] : [z0, z1];
      for (let l = lines[0]; l <= lines[1]; l++) {
        let run = [];
        const cut = () => {
          if (run.length) out.push(...houses(map, R, run, { dx, dz, alongX, turn, l, S, first: out.length + r * 31 + (R.seed ?? 0) }));
          run = [];
        };
        for (let u = span[0]; u <= span[1]; u++) {
          const [x, z] = alongX ? [u, l] : [l, u],
            open = map.kind(x, z) === 'wall' && map.kind(x + dx, z + dz) === 'outdoor' && !bare.has([x + dx, z + dz].join()),
            y = open ? map.floor(x + dx, z + dz) : 0;
          if (!open || (run.length && Math.abs(y - run.at(-1).y) > STREET.step)) cut();
          if (open) run.push({ u, y, top: topAt(map, x, z) });
        }
        cut();
      }
    }
  }
  return out;
}

function houses(map, R, run, { dx, dz, alongX, turn, l, S, first }) {
  const list = [],
    [least, most] = STREET.wide;
  for (let i = 0, k = 0; i < run.length; k++) {
    const left = run.length - i,
      want = least + Math.floor(chance(first + k, l + run[0].u) * (most - least + 1)),
      take = left - want < least ? (left <= most + 1 ? left : left - least) : want;
    list.push(run.slice(i, i + take));
    i += take;
  }
  return list.map((cells, k) => {
    const seed = first * 7 + k * 13 + l,
      ys = cells.map((c) => c.y),
      lo = Math.min(...ys),
      hi = Math.max(...ys),
      mid = (cells[0].u + cells.at(-1).u + 1) / 2,
      face = l + (dx + dz > 0 ? 1 : 0),
      two = R.style === 'house' && R.roof !== false && cells.length > 2 && chance(seed, 1) < 0.6;
    let deep = 0;
    const solid = (d) =>
      cells.every(({ u }) => map.kind(...(alongX ? [u, l - dz * d] : [l - dx * d, u])) === 'wall' || !inside(map, alongX ? [u, l - dz * d] : [l - dx * d, u]));
    while (deep < STREET.deep && solid(deep)) deep++;
    const h = {
      style: R.style,
      roof: R.roof !== false,
      n: [dx, dz],
      at: alongX ? [mid * S, face * S] : [face * S, mid * S],
      w: cells.length * S,
      lo,
      hi,
      deep: deep * S,
      seed,
      two,
    };
    h.eave = R.eave ?? Math.max(hi + (R.style === 'store' ? STREET.store : two ? STREET.high : STREET.low), ...cells.map((c) => c.top + 0.12));
    h.cells = cells.map((c) => ({ x: (c.u + 0.5 - mid) * S * turn, y: c.y }));
    h.door = R.style !== 'yard' && cells.length > 1 ? Math.floor(chance(seed, 2) * cells.length) : -1;
    h.windows = R.style === 'yard' ? [] : windows(h);
    return h;
  });
}
const inside = (map, [x, z]) => x >= 0 && z >= 0 && x < map.w && z < map.h;

function windows(h) {
  const out = [];
  h.cells.forEach((c, i) => {
    const kind = (k) => ((r) => (r < 0.56 ? 'glass' : r < 0.86 ? 'shut' : 'boards'))(chance(h.seed + i * 3, k));
    if (h.style === 'store') {
      if (i !== h.door && Math.abs(i - h.door) > 1)
        out.push({ x: c.x, y: c.y + 2.6, w: 0.9, h: 0.7, up: false, kind: kind(3) === 'glass' ? 'glass' : 'boards' });
      return;
    }
    if (i !== h.door && chance(h.seed + i, 9) < 0.9) out.push({ x: c.x, y: c.y + 1.66, w: 0.96, h: 1.24, up: false, kind: kind(4) });
    if (h.two && chance(h.seed + i, 10) < 0.86) out.push({ x: c.x, y: h.hi + STREET.over + 1.95, w: 0.86, h: 1.12, up: true, kind: kind(5) });
  });
  return out;
}

/** a box whose paint keeps the walls' scale (one repeat every 2 m) */
function block(w, h, d) {
  const g = new THREE.BoxGeometry(w, h, d),
    uv = g.attributes.uv,
    n = g.attributes.normal;
  for (let i = 0; i < uv.count; i++) {
    const side = Math.abs(n.getX(i)) > 0.5,
      flat = Math.abs(n.getY(i)) > 0.5;
    uv.setXY(i, (uv.getX(i) * (side ? d : w)) / 2, (uv.getY(i) * (flat ? d : h)) / 2);
  }
  return g;
}

/** a front's own frame: x along it, y up from the floors of the level, z out of the wall */
export const frameOf = (h) => [[h.at[0], 0, h.at[1]], [0, Math.atan2(h.n[0], h.n[1]), 0]]; // prettier-ignore
/** a point of a front in the world */
export function frontAt(h, x, y, z) {
  const a = Math.atan2(h.n[0], h.n[1]);
  return [h.at[0] + x * Math.cos(a) + z * Math.sin(a), y, h.at[1] - x * Math.sin(a) + z * Math.cos(a)];
}

function windowAt(k, h, q, nth) {
  const z = q.up ? STREET.lean : 0,
    n = h.n,
    old = 0.5 + 0.22 * chance(h.seed, nth + 20),
    paint = DOORS[Math.floor(chance(h.seed, 6) * DOORS.length)];
  k.breaks = null;
  k.box('plain', q.w, q.h, 0.02, 0x0c0a12, [q.x, q.y, z + 0.055]);
  k.box('wood', q.w + 0.34, 0.1, 0.22, wood(old + 0.2), [q.x, q.y - q.h / 2 - 0.06, z + 0.12]);
  k.box('wood', q.w + 0.26, 0.13, 0.13, wood(old), [q.x, q.y + q.h / 2 + 0.06, z + 0.09]);
  for (const s of [-1, 1]) k.box('wood', 0.1, q.h, 0.11, wood(old), [q.x + s * (q.w / 2 + 0.05), q.y, z + 0.08]);
  if (q.kind === 'boards') {
    for (let i = 0; i < 3; i++) {
      k.breaks = { kind: 'shutter', n };
      k.box(
        'wood',
        q.w + 0.3,
        0.2,
        0.05,
        wood(0.55 + 0.25 * chance(nth, i)),
        [q.x, q.y + (i - 1) * 0.4 * q.h, z + 0.153],
        [0, 0, (chance(nth + i, 7) - 0.5) * 0.36],
      );
    }
    k.breaks = null;
    return;
  }
  // the glass and its bars: one shot takes them, and there is a black room behind
  k.breaks = { kind: 'casement', n };
  k.box('plain', q.w, q.h, 0.012, (x, y) => tint(0x3a4668, 0.62 + 0.5 * (x / q.w + y / q.h)), [q.x, q.y, z + 0.075]);
  k.breaks = q.bars = { kind: 'casement', n };
  k.box('wood', 0.045, q.h, 0.05, wood(old + 0.1), [q.x, q.y, z + 0.1]);
  for (const s of [-1, 1]) k.box('wood', q.w, 0.04, 0.05, wood(old + 0.1), [q.x, q.y + (s * q.h) / 6, z + 0.1]);
  const shut = q.kind === 'shut';
  for (const s of [-1, 1]) {
    k.breaks = { kind: 'shutter', n };
    const slack = !shut && chance(nth, s + 9) < 0.14 ? 0.1 * s : 0,
      leaf = shut ? q.w / 2 - 0.02 : 0.34, // (open, it lies on the wall and stays on its own house)
      x = q.x + s * (shut ? q.w / 4 : q.w / 2 + 0.29 - Math.abs(slack) * 0.5);
    k.box('wood', leaf, q.h - 0.02, 0.05, wood(0.62, paint), [x, q.y - Math.abs(slack) * 0.4, z + (shut ? 0.15 : 0.09)], [0, 0, slack]);
    for (const t of [-1, 1])
      k.box(
        'wood',
        leaf - 0.04,
        0.08,
        0.03,
        wood(0.4, paint),
        [x - t * slack * 0.4, q.y + t * q.h * 0.3 - Math.abs(slack) * 0.4, z + (shut ? 0.185 : 0.125)],
        [0, 0, slack],
      );
  }
  k.breaks = null;
}

function doorAt(k, h, c) {
  const paint = DOORS[Math.floor(chance(h.seed, 6) * DOORS.length)],
    y = c.y,
    x = c.x;
  k.box('plain', 1.5, 0.16, 0.22, tint(STONE, 0.9), [x, y + 0.08, 0.125]); // the step
  for (const s of [-1, 1]) k.box('wood', 0.15, 2.34, 0.15, wood(0.56), [x + s * 0.62, y + 1.17, 0.09]);
  k.box('wood', 1.52, 0.18, 0.2, wood(0.62), [x, y + 2.42, 0.11]);
  k.box('plain', 1.1, 2.2, 0.03, 0x0c0a12, [x, y + 1.2, 0.055]);
  for (let i = 0; i < 4; i++) k.box('wood', 0.262, 2.12, 0.05, wood(0.62 + 0.14 * chance(h.seed, i), paint), [x + (i - 1.5) * 0.268, y + 1.22, 0.085]);
  for (const v of [0.62, 1.86]) k.box('wood', 1.02, 0.14, 0.03, wood(0.42, paint), [x, y + v, 0.12]);
  k.ball('plain', 0.05, 0xc9a45a, [x + 0.4, y + 1.2, 0.15], [1, 1, 1], 6);
  // how many were taken out of this house: somebody went round with chalk
  const n = Math.floor(chance(h.seed, 12) * 6);
  for (let i = 0; i < n; i++)
    k.box(
      'plain',
      i === 4 ? 0.44 : 0.026,
      i === 4 ? 0.026 : 0.24,
      0.006,
      0xe8e4dc,
      [x - 0.24 + (i === 4 ? 0.13 : i * 0.085), y + 1.58, 0.113],
      [0, 0, i === 4 ? 0.42 : 0.06 * (chance(h.seed, i) - 0.5)],
    );
}

function cottage(k, h, tex) {
  const D = h.deep + 0.04 - SLIM,
    W = h.w - 2 * SLIM * (1 + (h.seed % 5) / 5),
    skin = Math.floor(chance(h.seed, 13) * tex.length),
    wash = tint(WASH[Math.floor(chance(h.seed, 14) * WASH.length)], 0.94),
    foot = h.lo - 0.1,
    up = h.two ? h.hi + STREET.over : h.eave;
  if (h.roof) k.add(tex[skin], block(W, up - foot, D), wash, [0, (up + foot) / 2, 0.04 - D / 2]);
  else k.add(tex[skin], block(W, up - foot, 0.05), wash, [0, (up + foot) / 2, 0.02]);
  if (h.two) {
    const other = tex[(skin + 1) % tex.length];
    k.add(other, block(W + 0.13 + 0.08 * chance(h.seed, 33), h.eave - up, D + STREET.lean), wash, [
      0,
      (h.eave + up) / 2,
      0.04 + STREET.lean - (D + STREET.lean) / 2,
    ]);
    k.box('wood', h.w + 0.12, 0.24, 0.2, wood(0.46), [0, up + 0.02, STREET.lean]);
    for (const c of [...h.cells.map((q) => q.x + 1), h.cells.at(-1).x - 1, h.cells[0].x - 1])
      if (Math.abs(c) < h.w / 2 + 0.01) k.bar('wood', [c * 0.985, up - 0.62, 0.06], [c * 0.985, up - 0.04, STREET.lean], 0.065, wood(0.42));
    // the timbers of the upper floor
    const t = STREET.lean + 0.05;
    for (const s of [-1, 1]) k.box('wood', 0.18, h.eave - up, 0.07, wood(0.44), [s * (h.w / 2 - 0.08), (h.eave + up) / 2, t]);
    k.box('wood', h.w, 0.16, 0.07, wood(0.46), [0, h.eave - 0.32, t]);
    k.box('wood', h.w, 0.12, 0.06, wood(0.42), [0, up + 0.98, t - 0.01]);
  }
  for (const c of h.cells) k.box('plain', 1.985, 0.52, 0.08, (x, y) => tint(STONE, 0.62 + 0.2 * (y + 0.26)), [c.x, c.y + 0.2, 0.053]);
  if (!h.two) k.box('wood', h.w, 0.2, 0.12, wood(0.44), [0, h.eave - 0.2, 0.09]);
  if (h.door >= 0) doorAt(k, h, h.cells[h.door]);
  h.windows.forEach((q, i) => windowAt(k, h, q, h.seed + i));
  // a pipe down one corner, and now and then a sign over the door
  const pipe = h.w / 2 - 0.14;
  k.bar('plain', [pipe, h.lo + 0.1, 0.12], [pipe, up - 0.1, 0.12], 0.05, IRON);
  for (let y = h.hi + 0.9; y < up - 0.3; y += 1.3) k.box('plain', 0.2, 0.06, 0.12, IRON, [pipe, y, 0.09]);
  if (h.door >= 0 && !h.two && chance(h.seed, 15) < 0.5) hangingSign(k, h, h.cells[h.door]);
}

/** a trade's sign on an iron arm: a boot, a fish, a loaf, a candle; nobody in this town ever needed the words. (Never a key: somebody is always looking for one) */
function hangingSign(k, h, c) {
  const x = c.x + (c.x > 0 ? -0.95 : 0.95),
    y = c.y + 3.1,
    what = Math.floor(chance(h.seed, 16) * 4);
  k.bar('plain', [x, y + 0.42, 0.04], [x, y + 0.42, 0.86], 0.03, IRON);
  k.bar('plain', [x, y + 0.02, 0.04], [x, y + 0.42, 0.44], 0.02, IRON);
  k.breaks = { kind: 'sign', n: h.n, swing: true };
  k.box('wood', 0.07, 0.62, 0.62, wood(0.7), [x, y, 0.5]);
  const mark = 0xd8b868;
  for (const s of [-1, 1]) {
    const at = (py, pz) => [x + s * 0.045, y + py, 0.5 + pz];
    if (what === 0) (k.box('plain', 0.02, 0.3, 0.13, mark, at(0.05, -0.08)), k.box('plain', 0.02, 0.11, 0.3, mark, at(-0.13, 0)));
    else if (what === 1) (k.ball('plain', 0.12, mark, at(0, -0.02), [0.12, 0.8, 1.7], 8), k.box('plain', 0.02, 0.2, 0.09, mark, at(0, 0.2)));
    else if (what === 2) k.ball('plain', 0.17, mark, at(-0.02, 0), [0.1, 0.72, 1.2], 10);
    else
      (k.box('plain', 0.02, 0.26, 0.1, mark, at(-0.05, 0)),
        k.box('plain', 0.02, 0.05, 0.26, mark, at(-0.2, 0)),
        k.ball('plain', 0.06, mark, at(0.16, 0), [0.2, 1.5, 0.9], 8));
  }
  k.breaks = null;
}

function store(k, h, tex) {
  const D = h.deep + 0.04 - SLIM,
    W = h.w - 2 * SLIM * (1 + (h.seed % 5) / 5),
    foot = h.lo - 0.1,
    c = h.cells[Math.max(0, h.door)];
  k.add('boards', block(W, h.eave - foot, D), tint(0xffffff, 0.62 + 0.2 * chance(h.seed, 3)), [0, (h.eave + foot) / 2, 0.04 - D / 2]);
  for (const q of h.cells) k.box('plain', 1.985, 0.7, 0.12, (x, y) => tint(STONE, 0.56 + 0.2 * (y + 0.35)), [q.x, q.y + 0.3, 0.07]);
  for (const s of [-1, 1]) k.box('wood', 0.26, h.eave - h.lo, 0.14, wood(0.44), [s * (h.w / 2 - 0.12), (h.eave + h.lo) / 2, 0.08]);
  k.box('wood', W - 0.5, 0.26, 0.14, wood(0.46), [0, h.hi + 3.7, 0.087]);
  k.box('wood', W - 0.5, 0.24, 0.14, wood(0.42), [0, h.eave - 0.2, 0.087]);
  // two leaves wide enough for a cart, barred
  const x = Math.max(-h.w / 2 + 1.7, Math.min(h.w / 2 - 1.7, c.x)),
    y = c.y;
  k.box('plain', 2.7, 2.9, 0.03, 0x0c0a12, [x, y + 1.45, 0.05]);
  for (const s of [-1, 1]) {
    k.box('wood', 1.26, 2.78, 0.06, wood(0.6, DOORS[Math.floor(chance(h.seed, 6) * DOORS.length)]), [x + s * 0.65, y + 1.42, 0.127]);
    for (const v of [0.34, 2.5]) k.box('wood', 1.2, 0.18, 0.04, wood(0.42), [x + s * 0.65, y + v, 0.17]);
    k.box('wood', 0.17, 2.3, 0.035, wood(0.42), [x + s * 0.65, y + 1.42, 0.165], [0, 0, s * 0.48]);
    k.box('wood', 0.2, 3.05, 0.18, wood(0.5), [x + s * 1.42, y + 1.5, 0.1]);
  }
  k.box('wood', 3.1, 0.24, 0.22, wood(0.54), [x, y + 3.02, 0.12]);
  k.box('wood', 1.9, 0.14, 0.09, wood(0.8), [x, y + 1.3, 0.19]);
  // the door upstairs that opens on nothing, and the beam it is loaded by
  const u = h.hi + 5.2;
  k.box('plain', 1.5, 2, 0.03, 0x0c0a12, [x, u, 0.06]);
  for (const s of [-1, 1]) k.box('wood', 0.7, 1.9, 0.05, wood(0.5 + 0.1 * s), [x + s * 0.36, u, 0.11]);
  k.box('wood', 1.9, 0.14, 0.4, wood(0.6), [x, u - 1.08, 0.22]);
  k.box('wood', 0.2, 0.24, 1.7, wood(0.4), [x, u + 1.32, 0.8]);
  k.bar('plain', [x, u + 1.2, 1.5], [x, u - 0.3 - 1.2 * chance(h.seed, 8), 1.5], 0.022, 0x9a8462);
  k.add('plain', new THREE.TorusGeometry(0.12, 0.03, 5, 10, 4.4), IRON, [x, u - 0.42 - 1.2 * chance(h.seed, 8), 1.5]);
  h.windows.forEach((q, i) => windowAt(k, h, q, h.seed + i));
}

/** a churchyard's wall: piers, a coping with spikes, and between the piers the ones there was no ground left for */
function yard(k, h) {
  const top = h.eave - 0.12;
  h.cells.forEach((c, i) => {
    for (const s of i ? [-1] : [-1, 1])
      k.box('plain', 0.42, top - c.y, 0.26, (x, y) => tint(STONE, 0.7 + 0.03 * y), [c.x + (h.cells[1]?.x < h.cells[0].x ? -s : s), (top + c.y) / 2, 0.1]);
    k.box('plain', 2.1, 0.22, 0.6, tint(0xc9bfc4, 0.86), [c.x, top + 0.06, 0]);
    k.bar('plain', [c.x - 1, top + 0.5, 0], [c.x + 1, top + 0.5, 0], 0.025, IRON);
    for (let j = 0; j < 5; j++)
      if (chance(h.seed + i, j) > 0.1) k.add('plain', new THREE.ConeGeometry(0.045, 0.66, 5), IRON, [c.x - 0.8 + j * 0.4, top + 0.48, 0]);
    for (const row of [0, 1]) {
      const y = c.y + 0.95 + row * 1.25,
        r = chance(h.seed + i * 5, row);
      if (y + 0.6 > top) continue;
      k.box('plain', 1.36, 0.94, 0.03, 0x0e0c14, [c.x, y, 0.03]);
      k.box('plain', 1.5, 0.1, 0.16, tint(STONE, 0.95), [c.x, y - 0.485, 0.08]);
      if (r < 0.2) continue; // (this one is open, and empty)
      k.box('plain', 1.24, 0.84, 0.06, (x, q) => tint(0xa49aac, 0.74 + 0.16 * q + 0.1 * r), [c.x, y, 0.087], [0, 0, r < 0.34 ? 0.09 : 0]);
      for (let j = 0; j < 3; j++)
        k.box('plain', 0.72 - 0.16 * chance(h.seed + i, j + row * 3), 0.035, 0.012, tint(STONE, 0.5), [c.x, y + 0.2 - j * 0.15, 0.122]);
    }
  });
}

/** every front of a plan as one group for the level's merge. `T(name)` = a baked texture */
export function makeStreet(plan, T) {
  // (no side of a house lies in the side of the wall it stands on: two paints in one plane flicker)
  const k = new Kit({ crate_wood_a: T('crate_wood_a') }),
    paint = (name) => () => new THREE.MeshLambertMaterial({ map: T(name), vertexColors: true });
  Object.assign(k.mats, { brick: paint('brick_warm_a'), plaster: paint('wall_plaster_a'), salt: paint('wall_saltbrick_a'), boards: paint('wall_timber_a') });
  const skins = ['plaster', 'salt', 'plaster', 'brick'];
  for (const h of plan) {
    k.place(...frameOf(h));
    if (h.style === 'yard') yard(k, h);
    else if (h.style === 'store') store(k, h);
    else cottage(k, h, skins);
  }
  k.place();
  return k.group();
}

/** their roofs, as buildWorks wants them (quayworks.js gable): along the lane, or a gable end to it */
export function roofsOf(plan) {
  return plan
    .filter((h) => h.style !== 'yard' && h.roof && h.deep > 0)
    .map((h) => {
      const lean = h.two ? STREET.lean : 0,
        [nx, nz] = h.n,
        a = h.deep, // behind the front
        half = h.w / 2,
        // from its back to its face, along the way it looks; and from one end of it to the other
        reach = (at, n) => (n > 0 ? [at - a, at + lean] : [at - lean, at + a]),
        wide = (at) => [at - half, at + half],
        [x0, x1] = nx ? reach(h.at[0], nx) : wide(h.at[0]),
        [z0, z1] = nx ? wide(h.at[1]) : reach(h.at[1], nz),
        turned = h.style === 'store' || (h.w < 7 && chance(h.seed, 17) < 0.45), // its gable to the lane
        axis = (nz !== 0) !== turned ? 'x' : 'z',
        across = axis === 'x' ? z1 - z0 : x1 - x0,
        cx = x0 + (x1 - x0) * (0.25 + 0.5 * chance(h.seed, 18)),
        cz = z0 + (z1 - z0) * (0.25 + 0.5 * chance(h.seed, 19));
      return {
        box: [x0, z0, x1, z1],
        y: h.eave,
        rise: across * (0.4 + 0.14 * chance(h.seed, 20)),
        axis,
        above: true, // (from another roof, or from high up the hill, one sees the back of it)
        over: 0.3,
        chimney: h.style === 'store' ? null : axis === 'x' ? [cx, (z0 + z1) / 2 + 0.5] : [(x0 + x1) / 2 + 0.5, cz],
      };
    });
}

/** which windows answer a lamp when it burns: for each lamp [x, y, z] up to three panes of glass near it: [{ h, q }]. Pure */
export function answeredBy(plan, lamps, most = 3) {
  const glass = plan.flatMap((h) => h.windows.filter((q) => q.kind === 'glass').map((q) => ({ h, q, p: frontAt(h, q.x, q.y, 0) }))),
    taken = new Set();
  return lamps.map((L) => {
    const near = glass
      .filter((g) => !taken.has(g) && Math.hypot(g.p[0] - L[0], (g.p[1] - L[1]) * 1.6, g.p[2] - L[2]) < STREET.near)
      .sort((a, b) => Math.hypot(a.p[0] - L[0], a.p[2] - L[2]) - Math.hypot(b.p[0] - L[0], b.p[2] - L[2]))
      .slice(0, most);
    near.forEach((g) => taken.add(g));
    return near;
  });
}
