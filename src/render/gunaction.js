// WHAT MOVES ON A GUN WHEN IT FIRES (2026-12-27: nothing did, but the harpoon's carriage and the riveter's barrels). A rig may name: `action(t, s)` its own
// parts, `t` seconds after the last shot (a rig in a reload is left to its hands: reload-anim.js); `spinner` a wheel; `loose` what swings; `hot` the end of
// the barrel, that glows when the gun is not given a rest. Drawn only: the simulation knows nothing of it.
import * as THREE from 'three';
import { weld } from './gunshop.js';

const clamp01 = (x) => Math.min(1, Math.max(0, x)),
  smooth = (x) => x * x * (3 - 2 * x);
/** out quickly and back a little slower: a bolt thrown by the shot. 0 before, 1 at `out`, 0 at `out + home` */
export const cycle = (t, out, home) => (t < 0 || t > out + home ? 0 : t < out ? Math.sqrt(t / out) : 1 - smooth((t - out) / home));
/** a hammer: down at once, lying there, thumbed back between `from` and `to` */
export const hammer = (t, from, to) => (t < 0 ? 0 : t < 0.03 ? t / 0.03 : t < from ? 1 : 1 - smooth(clamp01((t - from) / (to - from))));
// how much one shot warms the barrel, what it loses in a second, where it begins to glow
export const HEAT = { rivet: 0.028, carbine: 0.05, scattergun: 0.3, cool: 0.24, max: 1, from: 0.3 };

/** the end of a barrel that can glow: these parts get a paint of their own */
export function glows(K, g, parts) {
  const m = K.gmat.clone(),
    o = new THREE.Group();
  m.userData = { ...K.gmat.userData };
  for (const p of parts) {
    p.material = m;
    o.add(p);
  }
  g.add(o);
  weld(o, m);
  return { mat: m, cold: m.emissive.clone(), red: new THREE.Color(0xff3a08), was: 0 };
}
const Q = new THREE.Quaternion(),
  E = new THREE.Euler();
/** what swings hangs DOWN, however the thing it is tied to is held; `a` = how far it is blown */
export function hang(rig, a = 0) {
  for (const o of rig.loose ?? []) {
    Q.identity();
    for (let p = o.parent; p; p = p === rig.group ? null : p.parent) Q.premultiply(p.quaternion);
    o.quaternion.copy(Q.invert()).multiply(Q.setFromEuler(E.set(0.7 * a, 0, -0.12 - 0.35 * Math.abs(a))));
  }
}
/** once a frame, for the gun in the hand. `V` = the view's own memory of it: { shot: seconds since the last one, heat: { gun: 0..1 }, swing } */
export function gunActs(rig, id, V, s) {
  if (V.id !== id) Object.assign(V, { id, shot: 99 }); // (the shot of the gun put away is not this one's)
  V.shot += s.dt;
  for (const k in V.heat) V.heat[k] = Math.max(0, V.heat[k] - HEAT.cool * s.dt * (0.35 + V.heat[k]));
  if (rig.spinner) rig.spinner.rotation.z -= s.dt * (0.0 + 26 * Math.exp(-V.shot * 5) * (V.shot < 3 ? 1 : 0));
  if (rig.loose) {
    // a weight on a string: it is pushed by the shot, by the turning view and by walking
    const push = (V.shot < 0.05 ? 16 : 0) + (s.swing ?? 0) * 34 - (s.lag ?? 0) * 60 + Math.sin(s.time * 1.7) * 0.5 + (s.walk ?? 0) * Math.sin(s.time * 9) * 2.4;
    V.v = (V.v ?? 0) + (push - 70 * (V.a ?? 0) - 5 * (V.v ?? 0)) * Math.min(s.dt, 0.04);
    V.a = Math.max(-0.9, Math.min(0.9, (V.a ?? 0) + V.v * Math.min(s.dt, 0.04)));
    hang(rig, V.a);
  }
  if (rig.action && !rig.reloading) rig.action(V.shot, s);
  if (rig.glow) {
    const h = smooth(clamp01(((V.heat[id] ?? 0) - HEAT.from) / (1 - HEAT.from)));
    if (h !== rig.glow.was) rig.glow.mat.emissive.copy(rig.glow.cold).lerp(rig.glow.red, h);
    rig.glow.was = h;
  }
}
/** a shot was fired from `id` */
export function gunFired(V, id) {
  V.shot = 0;
  V.id = id;
  if (HEAT[id]) V.heat[id] = Math.min(HEAT.max, (V.heat[id] ?? 0) + HEAT[id]);
}
