// WHAT THE PLAYER HAS IN SIGHT (2026-12-24): a place is watched when it is in the picture and nothing stands between, a window being a hole (simcore.js `hasLOS`).
// One rule for two things: what the corner map marks (game/mapmarks.js), and when a Gaunt dares to run (prowl.js). Reads the world, changes nothing.
import { hasLOS } from './simcore.js';
import { fishBetween } from './fishrail.js';
import * as DM from './dmath.js';

export const GAZE = Object.freeze({ cos: 0.6 }); // (53 degrees either side of the middle: the width of the picture on a wide screen)

/** is (x, z) in the picture? */
export function inPicture(p, x, z, cos = GAZE.cos) {
  const dx = x - p.x,
    dz = z - p.z,
    d = Math.hypot(dx, dz);
  return d < 0.5 || (-DM.sin(p.yaw) * dx - DM.cos(p.yaw) * dz) / d > cos;
}
export const watched = (w, x, z, cos = GAZE.cos) =>
  inPicture(w.player, x, z, cos) && hasLOS(w, w.player.x, w.player.z, x, z) && !fishBetween(w, w.player.y, w.player.x, w.player.z, x, z);
