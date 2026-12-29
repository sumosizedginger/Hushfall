// CAN SHE SEE THAT POD (2026-12-29). `hasLOS` draws its line from head to head, over the floor under each: right for somebody who stands there, wrong for a pod. One that
// hangs out over an edge has its floor far below, one down the hill is hidden by the ledge its feet are behind, and both are in plain sight. This line goes from the eye
// to the pod itself, and stops where a shot would: at walls, the ground, and the roof of what is not under the sky.
import { inPane, stopsShot } from './panes.js';
import { hasLOS } from './simcore.js';
import { ceilingAt, floorAt } from './terrain.js';

const EYE = 1.6,
  STEP = 0.4;

/** the pod itself, or the place where whoever climbs out of it will stand */
export const seesPod = (w, q) => hasLOS(w, w.player.x, w.player.z, q.x, q.z) || eyeTo(w, q);

export function eyeTo(w, q) {
  const p = w.player,
    y0 = floorAt(w, p.x, p.z) + EYE,
    [dx, dy, dz] = [q.x - p.x, q.y - y0, q.z - p.z],
    d = Math.hypot(dx, dz, dy),
    n = Math.ceil(d / STEP),
    S = w.map.cell;
  for (let i = 1; i < n && (1 - i / n) * d > q.r; i++) {
    const x = p.x + (dx * i) / n,
      y = y0 + (dy * i) / n,
      z = p.z + (dz * i) / n;
    if (inPane(w.map, x, y, z)) continue;
    if (stopsShot(w, x, y, z) || y < floorAt(w, x, z)) return false;
    if (w.map.kind(Math.floor(x / S), Math.floor(z / S)) !== 'outdoor' && y > ceilingAt(w, x, z)) return false;
  }
  return true;
}
