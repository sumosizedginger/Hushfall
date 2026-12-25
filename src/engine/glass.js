// WHICH WINDOWS ARE BROKEN (the owner, 2026-12-24: "in a enclosed building, cannot see, you open the window and see in the room, they appear on the minimap").
// The glass of a whole window is too bright to see through. Creatures behind it have always known where you are (simcore.js `hasLOS`), but what YOU know of a
// room, the floor on the map (automap.js) and who stands on it (game/mapmarks.js), waits until something has gone through the glass. The drawn panes are decor.js's.
// `w.broken` = { cell of the window: 1 }, there only when a window is broken, saved with the world.
import { atGlass, inPane, baysOf, stopsShot } from './panes.js';
import { cellSolid, hasLOS } from './simcore.js';
import { floorAt } from './terrain.js';

const cellOf = (map, x, z) => Math.floor(z / map.cell) * map.w + Math.floor(x / map.cell);
/** the cell of the window whose opening holds (x, y, z), or null (the cut-away masonry reaches into the walls beside it) */
export function windowAt(map, x, y, z) {
  if (!inPane(map, x, y, z)) return null;
  const c = cellOf(map, x, z);
  if (map.panes.has(c)) return c;
  const [cx, cz] = baysOf(map).get(c)[0].q.at;
  return cz * map.w + cx;
}
export const breakPane = (w, cell) => ((w.broken ??= {})[cell] = 1);
/** a shot in flight is at (x, y, z): does a wall stop it there? If that is a window, it goes through, and the glass is broken from now on */
export function meets(w, x, y, z) {
  if (stopsShot(w, x, y, z)) return true;
  if (w.map.panes && atGlass(w.map, x, y, z)) breakPane(w, cellOf(w.map, x, z));
  return false;
}
/** a blast breaks every window it reaches */
export function blastPanes(w, x, z, r) {
  const S = w.map.cell;
  for (const [cell, q] of w.map.panes ?? []) {
    const gx = (q.at[0] + 0.5 - q.n[0] / 2) * S,
      gz = (q.at[1] + 0.5 - q.n[1] / 2) * S;
    if (!q.bare && Math.hypot(gx - x, gz - z) < r && hasLOS(w, x, z, gx, gz)) breakPane(w, cell);
  }
}
/** is whole glass between the player and (x, z)? */
export function glassBetween(w, x, z) {
  const map = w.map;
  if (!map.panes) return false;
  const p = w.player,
    d = Math.hypot(x - p.x, z - p.z),
    n = Math.ceil(d / 0.25),
    a = floorAt(w, p.x, p.z) + 1.4,
    b = floorAt(w, x, z) + 1.4;
  for (let i = 1; i < n; i++) {
    const t = i / n,
      qx = p.x + (x - p.x) * t,
      qz = p.z + (z - p.z) * t;
    if (!cellSolid(w, Math.floor(qx / map.cell), Math.floor(qz / map.cell))) continue;
    const c = windowAt(map, qx, a + (b - a) * t, qz);
    if (c != null && !w.broken?.[c] && !map.panes.get(c).bare) return true;
  }
  return false;
}
