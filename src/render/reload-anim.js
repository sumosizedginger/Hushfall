// THE DOOR TO THE RELOADS: the view (and tools/dev/rast-weapon.mjs) asks here where the gun, its parts and both hands are at the instant of `p.rl`.
import * as THREE from 'three';
import { CLIPS, clipOf, segOf } from '../engine/clips.js';
import { TICK } from '../engine/defs.js';
import { homeOf, mix, reach, tempo } from './reload-kit.js';
import { ANIM, BEATS } from './reload-guns.js';

/** put the rig at the instant `p.rl` is at (`blend` < 1: on the way back to rest, a reload that was dropped). -> the gun's offset for weaponPose */
export function reloadPose(rig, rl, blend = 1) {
  const f = ANIM[rl.gun];
  if (!f || !rig.parts || !segOf(rl)) return null;
  const t = tempo(BEATS[rl.gun][rl.seg], segOf(rl), rl.t);
  const A = f(rig, t, { ...rl, t });
  const gun = A.gun.map((v) => v * blend);
  if (rig.L) reach(rig.L, mix(homeOf(rig.L), A.L ?? homeOf(rig.L), blend), gun, blend < 0.5 ? 'glove' : A.shape, rl.t + (1 - blend) * LET_GO);
  if (rig.R) reach(rig.R, mix(homeOf(rig.R), A.R ?? homeOf(rig.R), blend), gun);
  if (blend < 1) rig.parts.held?.forEach((m) => (m.visible = false));
  rig.reloading = true;
  return { pos: gun.slice(0, 3), rot: gun.slice(3) };
}
/** the rig as it is when nobody is loading it (once, after the last frame of a reload) */
const LET_GO = 0.14; // seconds: a reload that is dropped (a run, a blow) is not cut, the hands go back
/**
 * the view's side, once a frame: the held gun's rig is put where the reload is (between two ticks of the simulation, so it is as smooth as the screen), or on
 * its way back from one that was dropped, or at rest. -> the gun's offset for weaponPose, or null
 */
export function handsBusy(view, id, p, upgrades, alpha, dt) {
  const rig = view.rigs[id],
    rl = p.rl?.gun === id ? p.rl : null;
  for (const [k, r] of Object.entries(view.rigs)) if (k !== id && r.reloading) restPose(r);
  if (rl) {
    view.hands = { rl: { ...rl }, left: LET_GO };
    return reloadPose(rig, { ...rl, t: rl.t + (alpha * TICK) / rl.k });
  }
  const H = view.hands;
  if (H && H.rl.gun === id && (H.left -= dt) > 0) return reloadPose(rig, H.rl, H.left / LET_GO);
  view.hands = null;
  if (rig.reloading) restPose(rig);
  rig.parts?.power?.(clipOf(p, id, upgrades) > 0 ? 1 : 0);
  return null;
}
export function restPose(rig) {
  if (!rig.reloading) return;
  rig.reloading = false;
  if (rig.L) reach(rig.L, homeOf(rig.L));
  if (rig.R) reach(rig.R, homeOf(rig.R));
  rig.parts.rest?.();
}
/** a grey puff, hidden until a breech opens */
export function makePuffs(n = 5) {
  return Array.from({ length: n }, () => {
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(0.035, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xcfc6b8, transparent: true, opacity: 0, depthWrite: false }),
    );
    m.material.userData.smoke = true;
    m.visible = false;
    return m;
  });
}
export const RELOAD_GUNS = Object.keys(CLIPS);
