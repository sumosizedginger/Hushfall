// THE PLUG (the Drowned Chandlery): one red hook holds the chain of the cistern's plug. Hit it with anything, or pull it (it is a switch of the map as well), and
// the water of the whole level goes, for good. How high it stands is tide.js; what is too deep to wade is terrain.js deepAt. This file is the hook.
// A map says `tide: { levels: [[0, high], [seconds, low]], plug: { hook: [x, y, z] (metres), switch: '<id of the switch at the hook>' } }`.
// Plain data: w.plug = { at: the tick it was pulled }. No RNG.
import { ENEMIES, TICK } from './defs.js';
import { emit, restY } from './simcore.js';
import { activateSwitch } from './script.js';
import * as DM from './dmath.js';

export const HOOK = Object.freeze({ r: 0.55 }); // metres round it that a shot has to find
const hookOf = (map) => map.tide?.plug?.hook;
/** seconds from the pull to the last of the water */
export const drainTime = (map) => map.tide.levels.at(-1)[0];
export const hookAt = (w, x, y, z) => {
  const h = hookOf(w.map);
  return !!h && !w.plug && Math.hypot(x - h[0], y - h[1], z - h[2]) < HOOK.r;
};
/** a fist, a hammer or a saw reaches it */
export function swingHook(w, reach) {
  const h = hookOf(w.map),
    p = w.player;
  if (!h || w.plug || Math.abs(h[1] - p.y - 1.3) > 1.3) return false;
  const dx = h[0] - p.x,
    dz = h[2] - p.z,
    d = Math.hypot(dx, dz);
  // (right under it there is no wrong way to face)
  if (d > reach + HOOK.r || (d > HOOK.r && (-DM.sin(p.yaw) * dx - DM.cos(p.yaw) * dz) / d < 0.7)) return false;
  pullPlug(w);
  return true;
}
/** the hook lets go: by a shot or by hand it is the same (the switch of the map runs what belongs to it) */
export function pullPlug(w) {
  if (w.plug || !hookOf(w.map)) return;
  const [x, y, z] = hookOf(w.map),
    sw = w.map.switches.find((s) => s.id === w.map.tide.plug.switch);
  w.plug = { at: w.tick };
  emit(w, 'plug_pull', { x, y, z });
  if (sw && !w.switchState[sw.id]?.used) activateSwitch(w, sw);
}
/** one tick: somebody pulled it by hand; the water is out; what floats goes down with it */
export function updatePlug(w) {
  const P = w.map.tide?.plug;
  if (!P) return;
  if (!w.plug) return void (w.switchState[P.switch]?.used && pullPlug(w));
  const t = w.tick - w.plug.at,
    all = Math.ceil(drainTime(w.map) / TICK);
  if (t > all) return;
  for (const e of w.enemies) if (ENEMIES[e.kind].flying) e.y = restY(w, e, ENEMIES[e.kind].radius);
  if (t === all) emit(w, 'plug_dry', { x: P.hook[0], y: P.hook[1], z: P.hook[2] });
}

/**
 * the pump they work in the cellar: three strokes and a breath, for as long as there is water.
 * { x, z, phase 0..4 (3 = the breath), works: somebody is at it } or null when it is gone
 */
export function pumpAt(w) {
  const i = w.map.props.findIndex((q) => q.kind === 'pump');
  if (i < 0 || w.smash?.gone?.includes(i)) return null;
  const { x, z } = w.map.props[i],
    dry = !!w.plug && (w.tick - w.plug.at) * TICK > drainTime(w.map),
    works = !dry && w.enemies.some((e) => e.job === 'haul' && e.state === 'idle' && Math.hypot(e.x - x, e.z - z) < 5);
  return { x, z, phase: w.time % 4, works };
}

const nums = (a, n) => Array.isArray(a) && a.length === n && a.every(Number.isFinite);
/** what is wrong with a map source's `tide.plug` */
export function plugRules(src) {
  const P = src.tide?.plug,
    bad = [];
  for (const k of src.tide?.keep ?? [])
    if (!nums(k?.rect, 4) || !Number.isFinite(k.y) || !P) bad.push('tide.keep: [{ rect: [x0, z0, x1, z1], y }], on a map with a plug');
    else if (k.y >= src.tide.levels[0][1]) bad.push('tide.keep: the water that stays is lower than the water that goes');
  if (P === undefined) return bad;
  if (!P || !nums(P.hook, 3) || typeof P.switch !== 'string') return ['tide.plug: { hook: [x, y, z], switch: the id of a switch }'];
  const sw = (src.entities ?? []).find((e) => e.type === 'switch' && e.id === P.switch),
    L = src.tide.levels;
  if (!sw) bad.push(`tide.plug: there is no switch '${P.switch}'`);
  else if (!sw.once) bad.push(`tide.plug: its switch works once (once: true)`);
  if (src.tide.loop != null) bad.push('tide.plug: water that has gone does not come back (no loop)');
  if (Array.isArray(L) && L.some((q, i) => i > 0 && q[1] > L[i - 1][1])) bad.push('tide.plug: the water only falls');
  return bad;
}
/** a saved `plug` the map could have made */
export function plugErrors(map, s, tick) {
  if (s === undefined) return [];
  return map?.tide?.plug && s && typeof s === 'object' && Number.isInteger(s.at) && s.at >= 0 && s.at <= tick ? [] : ['the plug of the cistern is damaged'];
}
