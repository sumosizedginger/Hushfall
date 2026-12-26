// A HUT UNDER THE OPEN SKY (2026-12-25, the crane gang's hut on Marrow Quay). Everywhere else a wall is a wall as high as anybody looks, because nothing behind one was
// worth shooting at. Over a hut hangs the thing that opens it, so a hut has a height: its walls end at the eaves, its roof goes up in two slopes to a ridge, and a
// shot that clears them flies on. When its secret opens, the middle of the roof is gone with the wall.
// map.huts = [{ rect: [x0, z0, x1, z1] (cells, walls and room together, longer from west to east), eave, ridge (metres), secret (its id) }]
import { doorAtCell } from './simcore.js';

/** the hut that stands on this cell, or null */
export const hutAt = (map, cx, cz) => map.huts?.find(({ rect: [a, b, c, d] }) => cx >= a && cx <= c && cz >= b && cz <= d) ?? null;
/** how high its roof is over (x, z) */
export function roofOf(map, h, z) {
  const S = map.cell,
    from = h.rect[1] * S,
    half = ((h.rect[3] + 1) * S - from) / 2;
  return h.eave + (h.ridge - h.eave) * (1 - Math.min(1, Math.abs(z - from - half) / half));
}
const loose = new WeakMap();
/** the part of the roof that comes down: [from, to] in metres along x, over the room and the panel before it */
export function looseOf(map, h) {
  let r = loose.get(h);
  if (!r) {
    const s = map.secrets.find((q) => q.id === h.secret),
      xs = [s.panel, ...s.cells].map((c) => c[0]);
    loose.set(h, (r = [Math.min(...xs) * map.cell, (Math.max(...xs) + 1) * map.cell]));
  }
  return r;
}
export function hutOpen(w, h) {
  const s = w.map.secrets.find((q) => q.id === h.secret);
  return (doorAtCell(w, s.panel[0], s.panel[1])?.target ?? 0) > 0;
}
/** does a hut stop a shot at (x, y, z)? null when no hut stands there; `solid`: the cell is a wall, or a panel still shut */
export function hutStops(w, x, y, z, solid) {
  const S = w.map.cell,
    h = hutAt(w.map, Math.floor(x / S), Math.floor(z / S));
  if (!h) return null;
  const [a, b] = looseOf(w.map, h),
    roof = (x >= a && x <= b && hutOpen(w, h)) ? h.eave : roofOf(w.map, h, z); // prettier-ignore
  return y < roof && (solid || y > h.eave - 0.12);
}

/** what is wrong with src.huts */
export function hutErrors(src) {
  const bad = [],
    [w, h] = [src.grid[0].length, src.grid.length];
  for (const q of src.huts ?? []) {
    const r = q?.rect;
    if (!Array.isArray(r) || r.length !== 4 || !r.every(Number.isInteger) || r[0] < 0 || r[1] < 0 || r[2] >= w || r[3] >= h || r[2] - r[0] < r[3] - r[1])
      bad.push('hut: rect must be [x0, z0, x1, z1] in cells, longer from west to east');
    else if (!(q.eave > 2) || !(q.ridge > q.eave)) bad.push('hut: the eaves are over 2 m, and the ridge over the eaves');
    else if (!(src.secrets ?? []).some((s) => s.id === q.secret && s.panel)) bad.push('hut: secret must be the id of a secret with a panel');
  }
  return bad;
}
