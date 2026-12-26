// THE GAUNT PROWLS (2026-12-24; the owner: "we have to find a way to make the player get in danger without" waves). Until then it ran straight at the gun. Now
// it minds your eyes. WATCHED (gaze.js: in your picture, nothing between) and out of pouncing range, it slinks sideways for the edge of your picture, where the others
// are not; its patience lasts a few seconds, then it comes straight. UNWATCHED it runs, half as fast again. It bites once and hops back, so that the first bite is the
// warning (render/hitdir.js shows the side) and turning round is worth it.
// Data: `ENEMIES[kind].prowl`; only on finished levels (`smash: true`), so every other world is what it was. Lazy fields: `prowlT`, `prowlS`.
import { inPicture } from './gaze.js';
import { fishBetween } from './fishrail.js';
import { chaseStep } from './simcore.js';
import * as DM from './dmath.js';

export const PROWL = Object.freeze({
  run: { easy: 1.5, normal: 1.6, hard: 1.7 }, // times its speed, unwatched
  near: 6.1, // metres: closer than this it is a pounce, not a prowl
  lean: 0.3, // how much of its sideways way goes toward you
  slink: 0.95, // times its speed, sideways
  nerve: { easy: 3.6, normal: 2.8, hard: 2.2 }, // seconds it stands your eyes
  dash: 2.5, // seconds it then comes straight
  back: 0.85, // seconds it hops back after a bite
});

export const prowls = (w, e, def) => !!def.prowl && !!w.map.smash && !e.hold;

const swift = new Map(); // kind and difficulty -> the same creature, faster
function runner(w, e, def) {
  const k = e.kind + w.difficulty;
  if (!swift.has(k)) swift.set(k, { ...def, speed: def.speed * PROWL.run[w.difficulty] });
  return swift.get(k);
}

/** its step toward the player, in place of a plain chase; true when it took it. `moveAt(a, k)` = a step along heading a at k times its speed; `sees` = nothing between */
export function prowlStep(w, e, def, dt, sees, dist, moveAt) {
  const p = w.player,
    nerve = PROWL.nerve[w.difficulty],
    seen = sees && inPicture(p, e.x, e.z) && !fishBetween(w, p.y, p.x, p.z, e.x, e.z); // (behind a side of fish: you blinked)
  let t = e.prowlT ?? 0; // seconds it has stood your eyes; out of them it calms down slowly (else a crate between you would hold it for ever, half hidden)
  t = t > nerve || seen ? t + dt : Math.max(0, t - dt * 0.3);
  if (t > nerve + PROWL.dash) t = 0;
  e.prowlT = t;
  if (!seen) {
    delete e.prowlS;
    return chaseStep(w, e, runner(w, e, def), dt);
  }
  if (dist < PROWL.near || t > nerve) return false;
  const ux = (e.x - p.x) / dist,
    uz = (e.z - p.z) / dist,
    right = DM.cos(p.yaw) * ux - DM.sin(p.yaw) * uz; // which half of the picture it is in
  e.prowlS ??= Math.abs(right) < 0.08 ? (e.id % 2 ? 1 : -1) : right > 0 ? 1 : -1;
  for (let i = 0; i < 2; i++) {
    const s = e.prowlS,
      a = DM.atan2(-uz * s - ux * PROWL.lean, ux * s - uz * PROWL.lean);
    if (moveAt(a, PROWL.slink)) return true;
    e.prowlS = -s; // a wall: the other way
  }
  return false;
}
