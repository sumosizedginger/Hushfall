// A WINDOW IS A HOLE FOR A SHOT (the owner, 2026-12-23: "like a window, both ways"). A wall cell with a window in it is still a wall for bodies, but eyes
// (simcore.js `hasLOS`) and shots, the player's and the creatures', go through its opening from both sides; vault.js says who dives through it. A map lists the windows with a place on both sides:
// { at: [cx, cz], n: [nx, nz] (into the room), w (metres), y: [low, high], bare (it never had glass) };
// tests/panes.test.js holds the list to the windows that are drawn.
// "DEEPEST WINDOWS EVER! ... not a tunnel but a hole" (the owner, 2026-12-24). A wall is a cell thick, two metres, and cannot be thinner for bodies. So its masonry is
// cut away on the room's side, as the walls of forts are: at the outer face the hole is a hand deep and holds the glass, and from there it opens to the sides, up
// and a little down, into the wall cells beside it. `gapAt` is the one place that knows that shape: shots and eyes ask it, and levelmesh.js draws it.
import { cellSolid } from './simcore.js';
import { hutAt, hutStops } from './huts.js';

export const LIP = 0.26; // metres from the wall's outer face to the glass; the rest of the wall is cut away
/** what is cut: the frame's width round the glass, how far to each side at the room's face (`shut` = the next cell has a window or no free face), down, up, under the ceiling */
export const CUT = Object.freeze({ frame: 0.1, side: 1.7, shut: 0.9, sill: 0.22, head: 0.6, under: 0.25 });

/** is (x, y, z), in a solid cell, inside the opening of a window there */
export function inPane(map, x, y, z) {
  if (!map.panes) return false;
  const S = map.cell,
    list = baysOf(map).get(Math.floor(z / S) * map.w + Math.floor(x / S));
  for (const b of list ?? []) {
    const d = (x - b.x) * b.n[0] + (z - b.z) * b.n[1],
      u = (x - b.x) * b.t[0] + (z - b.z) * b.t[1],
      g = gapAt(b, d);
    if (d >= 0 && d <= S && u >= g[0] && u <= g[1] && y >= g[2] && y <= g[3]) return true;
  }
  return false;
}
/** is that point where the glass is: in the hand's breadth at the outer face, or just behind it */
export function atGlass(map, x, y, z) {
  if (!inPane(map, x, y, z)) return false;
  const q = map.panes.get(Math.floor(z / map.cell) * map.w + Math.floor(x / map.cell)),
    b =
      q &&
      baysOf(map)
        .get(q.at[1] * map.w + q.at[0])
        .find((o) => o.q === q);
  return !!b && !q.bare && (x - b.x) * b.n[0] + (z - b.z) * b.n[1] < LIP + 0.3;
}
/** the hole `d` metres in from the outer face: [from, to] along the wall and [low, high] */
export function gapAt(b, d) {
  const h = b.q.w / 2,
    [lo, hi] = b.q.y;
  if (d < LIP) return [-h, h, lo, hi];
  const k = Math.min(1, (d - LIP) / (b.deep - LIP)),
    f = CUT.frame;
  return [-h - f - (b.side[0] - h - f) * k, h + f + (b.side[1] - h - f) * k, lo - f + (b.y[0] - lo + f) * k, hi + f + (b.y[1] - hi - f) * k];
}
const known = new WeakMap();
/**
 * the cut-away walls of a map, by every wall cell they reach into: { q (the window), x, z (the middle of its outer face), n, t, deep, side: [left, right], y: [low,
 * high] at the room's face, cells }
 */
export function baysOf(map) {
  let at = known.get(map);
  if (at) return at;
  known.set(map, (at = new Map()));
  const S = map.cell,
    wall = (x, z) => map.kind(x, z) === 'wall';
  for (const q of map.panes?.values() ?? []) {
    const [cx, cz] = q.at,
      n = q.n,
      t = [-n[1], n[0]],
      floor = map.floor(cx + n[0], cz + n[1]),
      roof = map.kind(cx + n[0], cz + n[1]) === 'floor' || hutAt(map, cx, cz) ? map.ceilingAt(cx + n[0], cz + n[1]) : Infinity,
      cells = [cz * map.w + cx],
      side = [-1, 1].map((s) => {
        const [x, z] = [cx + t[0] * s, cz + t[1] * s],
          [fx, fz] = [x + n[0], z + n[1]];
        // (as far as a wall goes on there with the same free floor before it, and no window of its own)
        if (!wall(x, z) || map.panes.has(z * map.w + x) || map.kind(fx, fz) !== map.kind(cx + n[0], cz + n[1]) || map.floor(fx, fz) !== floor) return CUT.shut;
        if (roof < Infinity && map.ceilingAt(fx, fz) !== roof) return CUT.shut;
        cells.push(z * map.w + x);
        return CUT.side;
      }),
      b = {
        q,
        x: (cx + 0.5 - n[0] / 2) * S,
        z: (cz + 0.5 - n[1] / 2) * S,
        n,
        t,
        deep: S,
        side,
        y: [Math.max(floor + 0.5, q.y[0] - CUT.sill), Math.max(q.y[1] + CUT.frame, Math.min(q.y[1] + CUT.head, roof - CUT.under))],
        cells,
      };
    for (const c of cells) at.set(c, [...(at.get(c) ?? []), b]);
  }
  return at;
}
/** does a wall stop a shot at (x, y, z) (or the roof of a hut) */
export function stopsShot(w, x, y, z) {
  const solid = cellSolid(w, Math.floor(x / w.map.cell), Math.floor(z / w.map.cell));
  return ((w.map.huts && hutStops(w, x, y, z, solid)) ?? solid) && !inPane(w.map, x, y, z);
}

export const panesOf = (src) => (src.windows?.length ? new Map(src.windows.map((q) => [q.at[1] * src.grid[0].length + q.at[0], q])) : null);

/** what is wrong with src.windows */
export function paneErrors(src) {
  const bad = [],
    err = (s) => bad.push(s);
  for (const q of src.windows ?? []) {
    const tag = `window at ${q?.at}`;
    if (!Array.isArray(q?.at) || q.at.length !== 2 || !q.at.every(Number.isInteger)) err(`${tag}: at must be [cx, cz]`);
    else if (!Array.isArray(q.n) || Math.abs(q.n[0]) + Math.abs(q.n[1]) !== 1) err(`${tag}: n must be one step along x or z`);
    else if (!(q.w > 0 && q.w <= 2) || !(q.y?.[0] >= 0 && q.y[1] > q.y[0])) err(`${tag}: w in (0, 2] metres and y: [low, high]`);
  }
  return bad;
}
