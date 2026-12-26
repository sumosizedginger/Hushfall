// What a drowned cellar says between events: the pump (three strokes and a breath, as long as somebody works it), the drain for as long as it runs, and drops.
import { TICK } from '../engine/defs.js';
import { drainTime, pumpAt } from '../engine/plug.js';

/** once a frame. `A` = the audio engine (play, and the few notes this keeps on it) */
export function cellarSounds(A, w) {
  const p = w.player,
    P = pumpAt(w);
  if (P) {
    const n = Math.floor(P.phase);
    if (n !== A.pumpN && P.works && Math.hypot(P.x - p.x, P.z - p.z) < 34) A.play(n === 3 ? 'pump_breath' : 'pump_stroke', { pos: [P.x, P.z] });
    A.pumpN = n;
  }
  if (w.plug) {
    const t = (w.tick - w.plug.at) * TICK,
      [x, , z] = w.map.tide.plug.hook;
    if (t > 1.4 && t < drainTime(w.map) - 1.6 && A.clock > (A.nextRun ?? 0)) {
      A.play('drain_run', { pos: [x, z - 8], gain: 0.8 + 0.5 * (t / drainTime(w.map)) });
      A.nextRun = A.clock + 1.75;
    }
  }
  // one hatch still pours (a secret of the map): heard from across the cistern, a little louder with every step
  const S = w.map.secrets.find((s) => s.look === 'pour');
  if (S && w.plug && (w.tick - w.plug.at) * TICK > drainTime(w.map) * 0.7 && A.clock > (A.nextPour ?? 0)) {
    const [x, z] = [(S.panel[0] - 0.5) * w.map.cell, (S.panel[1] + 0.5) * w.map.cell],
      d = Math.hypot(x - p.x, z - p.z);
    if (d < 26) A.play('drain_run', { pos: [x, z], gain: 0.5 * (1 - d / 32) });
    A.nextPour = A.clock + 1.7;
  }
  if (A.clock > (A.nextDrip ?? 0)) {
    const a = A.rand() * Math.PI * 2,
      d = 4 + A.rand() * 9;
    if (A.nextDrip) A.play('cellar_drip', { pos: [p.x + Math.sin(a) * d, p.z + Math.cos(a) * d], gain: 0.8 });
    A.nextDrip = A.clock + 1.2 + A.rand() * 4.5;
  }
}
