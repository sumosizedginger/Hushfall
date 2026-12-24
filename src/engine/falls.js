// WHAT HANGS OVERHEAD COMES DOWN (2026-12-23, Marrow Quay round 3), on a map that says `smash: true`:
//   a ceiling lamp   shot off its wire, it drops on whoever stands under it and leaves a small patch of burning oil
//   a crane's load   (`load: true` on a crane of the map's scenery) shoot the cable, or put enough into the cases: a ton of cargo lands in one place
//   a tar barrel     (`volatile: true` on a barrel) any hit lights it, and it blows up a moment later; hit hard it goes at once, and sets off the next one
// It hurts whoever is there, the player too, less on Easy. Plain data in the world, made by the first hit, like everything smash.js keeps:
//   w.smash.falls = { key: { hp } or { at: the tick it was cut, down: the tick it landed } }, w.smash.fuse = { place in map.props: the tick it blows }
// No RNG. The picture is drawn from these times (render/fallsview.js), so a loaded save finds a lamp where it is.
import { ENEMIES, NOISE, PROPS, TICK } from './defs.js';
import { noise } from './enemies.js';
import { damageEnemy } from './weapons.js';
import { hurtPlayer } from './player.js';
import { emit } from './simcore.js';
import { floorAt } from './terrain.js';
import { hurtProp, standing } from './smash.js';
import { openSupply } from './drops.js';
import * as DM from './dmath.js';

export const HUNG = Object.freeze({
  g: 26, // (more than the world's own: what the shot woke must not have walked off before it lands)
  lamp: { r: 0.38, under: 0.94, hit: 1.05, dmg: 60, you: 10, burn: { r: 1.3, t: 2.6, dps: 10, max: 8 } },
  // the netted cases on a crane (props_quay.js quayCrane), in the crane's own space: x along the jib, the middle of the cases, the top of the cable
  cargo: { hp: 40, x: 8.9, y: 5.4, top: 11.2, r: 1.15, foot: 1.0, hit: 2.3, dmg: 320, you: 45 },
  reach: 1.3, // metres of an enemy's height above the landing that still count as under it
});
/** what a landing or a barrel of ours does to the player, by difficulty */
export const OURS = Object.freeze({ easy: 0.5, normal: 0.8, hard: 1.1 });
export const TAR = Object.freeze({
  slow: 96, // ticks from a scratch to the burst: 1.6 s to get away, or to let them come to it
  quick: 4, // ticks when it was hit hard
  chain: 11, // and when another blast set it off: a row of them goes one after another
  def: { splash: 4.4, splashDamage: 120, direct: 0, knock: 1.7, selfDamage: 0.42, burn: { r: 2, t: 4.5, dps: 10, max: 8 } },
});

const CRANES = ['crane', 'gantry', 'hoist'];
const lists = new WeakMap();
/** everything that hangs on a map: [{ key, kind, x, y (its middle), z, cable (top of the rope, cargo only), i }] */
export function hungOf(map) {
  let l = lists.get(map);
  if (l) return l;
  l = [];
  if (map.smash) {
    map.props.forEach((p, i) => {
      if (p.kind !== 'lamp') return;
      const cx = Math.floor(p.x / map.cell),
        cz = Math.floor(p.z / map.cell);
      l.push({ key: 'lamp:' + i, kind: 'lamp', i, x: p.x, y: map.ceilingAt(cx, cz) - HUNG.lamp.under - (p.wire ?? 0), z: p.z });
    });
    map.scenery.forEach((s, i) => {
      if (!CRANES.includes(s.kind) || !s.load) return;
      const k = s.scale ?? 1,
        C = HUNG.cargo,
        yaw = s.yaw ?? 0;
      l.push({
        key: 'cargo:' + i,
        kind: 'cargo',
        i,
        x: s.x + DM.cos(yaw) * C.x * k,
        y: (s.y ?? 0) + C.y * k,
        z: s.z - DM.sin(yaw) * C.x * k,
        cable: (s.y ?? 0) + C.top * k,
      });
    });
  }
  lists.set(map, l);
  return l;
}
export const fallOf = (w, key) => w.smash?.falls?.[key];
const hangs = (w, h) => fallOf(w, h.key)?.at == null;

/** what still hangs at this point: { h, cut (the cable itself) } or null */
export function hungAt(w, x, y, z) {
  if (!w.map.smash) return null;
  for (const h of hungOf(w.map)) {
    const dx = x - h.x,
      dz = z - h.z,
      r = HUNG[h.kind].r;
    if (Math.abs(dx) > r || Math.abs(dz) > r || !hangs(w, h)) continue;
    if (dx * dx + dz * dz + (y - h.y) ** 2 < r * r) return { h, cut: h.kind === 'lamp' };
    if (h.cable && y > h.y && y < h.cable && dx * dx + dz * dz < 0.35 ** 2) return { h, cut: true };
  }
  return null;
}
/** a shot, a bolt or a blast reached it */
export function hurtHung(w, { h, cut }, dmg) {
  if (!hangs(w, h) || !(dmg > 0)) return;
  const all = ((w.smash ??= { hp: {}, gone: [] }).falls ??= {}),
    left = cut ? 0 : (all[h.key]?.hp ?? HUNG.cargo.hp) - dmg;
  if (left > 0) {
    all[h.key] = { hp: left };
    emit(w, 'hung_hurt', { key: h.key, kind: h.kind, x: h.x, y: h.y, z: h.z });
    return;
  }
  all[h.key] = { at: w.tick };
  emit(w, 'hung_cut', { key: h.key, kind: h.kind, x: h.x, y: h.y, z: h.z });
}
export function blastHung(w, x, y, z, def) {
  if (!w.map.smash) return;
  for (const h of hungOf(w.map)) {
    const d = Math.hypot(h.x - x, h.y - y, h.z - z) - HUNG[h.kind].r;
    if (d < def.splash && hangs(w, h)) hurtHung(w, { h, cut: h.kind === 'lamp' }, def.splashDamage * (1 - Math.max(0, d) / def.splash) + def.direct);
  }
}
/** how far it has fallen `t` seconds after it was cut */
export const fallen = (t) => (HUNG.g / 2) * t * t;

function land(w, h, at, ignite) {
  const H = HUNG[h.kind],
    y = floorAt(w, h.x, h.z);
  at.down = w.tick;
  emit(w, 'hung_land', { key: h.key, kind: h.kind, x: h.x, y, z: h.z });
  for (const e of w.enemies) {
    if (e.state === 'dead') continue;
    const E = ENEMIES[e.kind];
    if (E.node || Math.hypot(e.x - h.x, e.z - h.z) > H.hit + E.radius * 0.5 || Math.abs((e.y ?? 0) - y) > HUNG.reach) continue;
    if (!damageEnemy(w, e, H.dmg, { splash: true, by: null })) emit(w, 'enemy_hit', { id: e.id, kind: e.kind, x: e.x, z: e.z });
    else emit(w, 'crushed', { id: e.id, kind: e.kind, by: h.kind, x: e.x, z: e.z });
  }
  noise(w, h.x, h.z, h.kind === 'cargo' ? NOISE.explosion : NOISE.arc);
  const p = w.player,
    d = Math.hypot(p.x - h.x, p.z - h.z);
  if (d < H.hit && Math.abs(p.y - y) < HUNG.reach)
    hurtPlayer(w, Math.round(H.you * OURS[w.difficulty] * (1 - 0.5 * (d / H.hit))), { x: h.x, z: h.z }, h.kind === 'cargo' ? 'hazard:load' : 'hazard:lamp');
  if (H.burn) ignite(w, h.x, y + 0.1, h.z, H.burn);
  if (h.kind !== 'cargo') return;
  for (const q of [...standing(w)])
    if (Math.hypot(q.x - h.x, q.z - h.z) < H.hit - 0.3 + PROPS[q.kind].radius) hurtProp(w, q, 999, 'blast', q.x - h.x, q.z - h.z);
  openSupply(w, h.x, h.z); // the cases were somebody's stores
}

/** the barrel at place `i` in map.props is alight: it goes in so many ticks (the sooner of what it was told) */
export function lightBarrel(w, i, ticks) {
  const f = (w.smash.fuse ??= {}),
    due = w.tick + ticks,
    fresh = f[i] === undefined;
  if (fresh || due < f[i]) f[i] = due;
  return fresh;
}

/** one tick: what was cut lands, what was lit bursts. `explode` and `ignite` are the weapons' own (weapons.js) */
export function updateFalls(w, explode, ignite) {
  const s = w.smash;
  if (s?.falls)
    for (const h of hungOf(w.map)) {
      const f = s.falls[h.key];
      if (f?.at == null || f.down != null) continue;
      const foot = h.kind === 'cargo' ? HUNG.cargo.foot : 0.1;
      if (fallen((w.tick - f.at) * TICK) >= h.y - foot - floorAt(w, h.x, h.z)) land(w, h, f, ignite);
    }
  if (!s?.fuse) return;
  for (const [k, due] of Object.entries(s.fuse)) {
    if (w.tick < due) continue;
    const i = Number(k),
      p = w.map.props[i],
      y = floorAt(w, p.x, p.z) + 0.6;
    delete s.fuse[k];
    delete s.hp[i];
    s.gone.push(i);
    emit(w, 'prop_break', { i, kind: p.kind, x: p.x, y, z: p.z, how: 'blast', dx: 0, dz: 0, tar: true });
    explode(w, p.x, y, p.z, true, { ...TAR.def, selfDamage: TAR.def.selfDamage * OURS[w.difficulty] });
  }
  if (!Object.keys(s.fuse).length) delete s.fuse;
}

/** a saved `falls` and `fuse` the map could have made */
export function fallErrors(map, s, tick) {
  const plain = (o) => o === undefined || (!!o && typeof o === 'object' && !Array.isArray(o)),
    when = (t) => Number.isInteger(t) && t >= 0 && t <= tick;
  if (!plain(s.falls) || !plain(s.fuse)) return ['what hangs overhead is damaged'];
  for (const [key, f] of Object.entries(s.falls ?? {})) {
    if (!f || typeof f !== 'object' || !hungOf(map).some((h) => h.key === key)) return ['an unknown fallen thing'];
    const ok = 'at' in f ? when(f.at) && !('hp' in f) && (f.down === undefined || (when(f.down) && f.down >= f.at)) : f.hp > 0 && f.hp <= HUNG.cargo.hp;
    if (!ok) return ['an impossible fallen thing'];
  }
  for (const [i, due] of Object.entries(s.fuse ?? {}))
    if (!map.props[+i]?.volatile || s.gone.includes(+i) || !Number.isInteger(due) || due < 0 || due > tick + TAR.slow) return ['an impossible burning barrel'];
  return [];
}
/** what is wrong with the `volatile`, `load` and `job` marks of a map source */
export function toyErrors(src) {
  const bad = [];
  (src.entities ?? []).forEach((e, i) => {
    // `wire`: so many metres of wire more under a high ceiling
    if (e.wire != null && (e.kind !== 'lamp' || !(e.wire > 0 && e.wire <= 12))) bad.push(`entity ${i}: wire (metres, up to 12) is for a ceiling lamp`);
    if (e.volatile != null && (e.type !== 'prop' || e.kind !== 'barrel' || e.volatile !== true || e.supply || e.movable || !src.smash))
      bad.push(`entity ${i}: volatile: true is for a barrel without supplies, on a map with smash`);
    if (e.job != null && (e.type !== 'enemy' || !JOBS.includes(e.job))) bad.push(`entity ${i}: job must be one of ${JOBS.join(', ')}, on an enemy`);
  });
  (src.scenery ?? []).forEach((s, i) => {
    if (s.load != null && (!CRANES.includes(s.kind) || s.load !== true || !src.smash))
      bad.push(`scenery #${i}: load: true is for a crane, on a map with smash`);
  });
  return bad;
}
/** what a sleeper is still doing, as its body remembers it (render/jobs.js): drawn only, it stops the moment it wakes. 'bell' = a thing that passes for a
 * church bell: it is deaf and blind until a blow or the map's own `wake` */
export const JOBS = ['haul', 'count', 'scrub', 'bell'];
