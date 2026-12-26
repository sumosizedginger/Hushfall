// What a fish market says between events (Fishmarket Rows): the clock counts the last three seconds before a toll on a wooden tongue, so an ear that is busy
// with a gun knows when every pod is about to glow; and a side of fish that goes by overhead is heard coming, wheels over a rail joint.
import { LAW } from '../engine/podbell.js';
import { lotOf } from '../engine/lotclock.js';
import { northward, sideState, trolleyAt, trolleys } from '../engine/fishrail.js';

export const TOCKS = 3; // how many seconds it counts
const JOINT = 4; // metres of rail between two joints
const NEAR = 9;
const SLAP = 14; // metres: how far off the leather is heard

/** once a frame. `A` = the audio engine (play, and the two notes this keeps on it) */
export function marketSounds(A, w, M) {
  const p = w.player;
  if (M.lot && w.bell && lotOf(w)?.at == null) {
    const left = Math.ceil(LAW.toll - (w.time - w.bell.last));
    if (left !== A.lotLeft) {
      A.lotLeft = left;
      const [x, , z] = M.lot.dial;
      if (left >= 1 && left <= TOCKS && Math.hypot(x - p.x, z - p.z) < 70) A.play('lot_tock', { pos: [x, z], gain: 1.15 - 0.2 * left });
    }
  }
  // the leather in the hole slaps to behind every fish that comes out of it: that is where they come from
  if (M.hole) {
    const by = trolleys(w.map).filter((h) => h.R === M.rail && trolleyAt(h.R, h.k, w.time).x > M.hole.x + 1.2).length,
      d = Math.hypot(M.hole.x - p.x, M.hole.z - p.z);
    if (A.slapBy !== undefined && by > A.slapBy && d < SLAP) A.play('side_slap', { pos: [M.hole.x, M.hole.z], gain: 0.5 * (1 - d / (SLAP * 1.3)) });
    A.slapBy = by;
  }
  A.joints ??= [];
  for (const { i, k, R } of trolleys(w.map)) {
    const at = trolleyAt(R, k, w.time),
      n = Math.floor((northward(R) ? at.z : at.x) / JOINT);
    if (n === A.joints[i]) continue;
    const first = A.joints[i] === undefined;
    A.joints[i] = n;
    const d = Math.hypot(at.x - p.x, at.z - p.z);
    if (!first && d < NEAR) A.play('rail_joint', { pos: [at.x, at.z], gain: (sideState(w, i)?.at ? 0.35 : 0.6) * (1 - d / (NEAR * 1.6)) });
  }
}
