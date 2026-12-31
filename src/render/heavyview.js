// How Big Bell Guy shows what he is doing (the rules: src/engine/heavy.js): the bell goes down before he runs, stone and dust fly while he does, a wall
// stops him with a crash that shakes the yard and leaves the bell riding high on him, and light shows through the cracks as he wears down. Render only.
import { HEAVY } from '../engine/heavy.js';

const clamp = (x) => Math.min(1, Math.max(0, x));
/** what his body is told (cast_bulwark.js `bulwark`): `ram` 0..1 while he lowers the bell, 2 while he runs; `stuck` 0..1; `worn` 0..1 */
export function heavyPose(e) {
  const C = HEAVY.charge,
    t = e.chargeT ?? -1,
    held = e.stunT ?? 0;
  return {
    ram: t < 0 ? 0 : t < C.windup ? clamp((t / C.windup) * 1.6) : 2,
    stuck: held > 0 ? clamp(Math.min((C.stun - held) * 6 + 0.3, held * 3)) : 0,
    worn: 1 - e.hp / e.heavy,
  };
}

const jolt = (view, k, s) => {
  view.shakeAmp = Math.max(view.shakeT > 0 ? view.shakeAmp : 0, k);
  view.shakeT = Math.max(view.shakeT || 0, s);
};
/** the events that are his; true when this was one of them */
export function heavyEvent(view, e) {
  if (e.type === 'pod_clank') {
    view.impacts.burst('metal', e.x, e.y, e.z, 2);
    return true;
  }
  if (e.type === 'heavy_crack') {
    view.impacts.spray(e.x, e.y + 1.3, e.z, 0x9fffe8, 22); // the light that gets out
    view.impacts.burst('metal', e.x, e.y + 1.2, e.z, 6);
    jolt(view, 0.25, 0.25);
    return true;
  }
  if (e.type === 'warden_crash' && e.kind) {
    view.wallDust(e.x, e.z);
    jolt(view, 0.7, 0.5);
    return true;
  }
  return false;
}
/** while he runs: what his lip tears out of the floor */
export function heavyTrail(view, e, y, t) {
  if (!((e.chargeT ?? -1) >= HEAVY.charge.windup) || t < (view.trailAt ?? 0)) return;
  view.trailAt = t + 0.05;
  const a = Math.sin(e.yaw),
    b = Math.cos(e.yaw);
  view.impacts.burst('stone', e.x + a * 0.9, y + 0.1, e.z + b * 0.9, 1.5);
  view.impacts.burst('soft', e.x - a * 0.6, y + 0.2, e.z - b * 0.6, 1.5);
}
