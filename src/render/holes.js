// WHERE A WALL IS OPEN TO THE EYE (levelmesh.js draws the wall round it, sight.js looks through it). Two kinds: the windows a shot goes through (engine/panes.js) and,
// drawn only, a room cut into the thickness of a wall behind armoured glass (`through` in a level's set pieces; Signal House has one, listening.js). To the
// simulation that one is a wall like any other: nothing goes in, nothing comes out.
import { baysOf, gapAt } from '../engine/panes.js';
import { WORKS } from './quayworks.js';

/** [{ at: [cx, cz], n: [nx, nz] (which face, north or south), x: [from, to] in metres of the world, y: [low, high] }] */
export const throughOf = (map) => WORKS[map.id]?.through ?? [];
/** the holes that cut-away windows (panes.js) and rooms cut into a wall leave in the face (dx, dz) of a wall cell, from left to right; [] = none */
export function holesIn(map, cx, cz, dx, dz) {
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
  for (const t of throughOf(map))
    if (t.at[0] === cx && t.at[1] === cz && t.n[0] === dx && t.n[1] === dz) {
      const u = [t.x[0], t.x[1]].map((x) => Math.min(S / 2, Math.max(-S / 2, (x - (cx + 0.5) * S) * dz))).sort((m, n) => m - n);
      out.push([...u, ...t.y]);
    }
  return out.sort((m, n) => m[0] - n[0]);
}
