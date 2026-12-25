// What a fish market says between events (Fishmarket Rows): the clock counts the last three seconds before a toll on a wooden tongue, so an ear that is busy
// with a gun knows when every pod is about to glow; and a side of fish that goes by overhead is heard coming, wheels over a rail joint.
import { LAW } from '../engine/podbell.js';
import { lotOf } from '../engine/lotclock.js';
import { sideState, trolleyAt } from '../engine/fishrail.js';

export const TOCKS = 3; // how many seconds it counts
const JOINT = 4; // metres of rail between two joints
const NEAR = 9;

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
  if (!M.rail) return;
  A.joints ??= [];
  for (let i = 0; i < M.rail.n; i++) {
    const at = trolleyAt(M.rail, i, w.time),
      n = Math.floor(at.x / JOINT);
    if (n === A.joints[i]) continue;
    const first = A.joints[i] === undefined;
    A.joints[i] = n;
    const d = Math.hypot(at.x - p.x, M.rail.z - p.z);
    if (!first && d < NEAR) A.play('rail_joint', { pos: [at.x, M.rail.z], gain: (sideState(w, i)?.at ? 0.35 : 0.6) * (1 - d / (NEAR * 1.6)) });
  }
}
