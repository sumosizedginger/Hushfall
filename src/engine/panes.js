// A WINDOW IS A HOLE FOR A SHOT (the owner, 2026-12-23: "like a window, both ways"). A wall cell with a window in it is still a wall for bodies, but eyes
// (simcore.js `hasLOS`) and shots, the player's and the creatures', go through its opening from both sides; vault.js says who dives through it. A map lists the windows with a place on both sides:
// { at: [cx, cz], n: [nx, nz] (into the room), w (metres), y: [low, high] }; tests/panes.test.js holds the list to the windows that are drawn.
import { cellSolid } from './simcore.js';

/** is (x, y, z), in a solid cell, inside the opening of a window there */
export function inPane(map, x, y, z) {
  if (!map.panes) return false;
  const S = map.cell,
    cx = Math.floor(x / S),
    q = map.panes.get(Math.floor(z / S) * map.w + cx);
  if (!q || y < q.y[0] || y > q.y[1]) return false;
  const along = q.n[0] ? z - (q.at[1] + 0.5) * S : x - (q.at[0] + 0.5) * S;
  return Math.abs(along) <= q.w / 2;
}
/** does a wall stop a shot at (x, y, z) */
export const stopsShot = (w, x, y, z) => cellSolid(w, Math.floor(x / w.map.cell), Math.floor(z / w.map.cell)) && !inPane(w.map, x, y, z);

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
