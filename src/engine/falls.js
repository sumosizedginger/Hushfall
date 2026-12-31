// WHAT HANGS OVERHEAD COMES DOWN (2026-12-23, Marrow Quay round 3), on a map that says `smash: true`:
//   every lamp with a flame in it (a ceiling lamp, a lantern on its hook, the head of a lamp post): shot, it drops on whoever stands under it and leaves a
//                    small patch of burning oil
//   a crane's load   (`load: true` on a crane of the map's scenery) shoot the cable, or put enough into the cases: a ton of cargo lands in one place. It
//                    travels, so when to shoot is the skill (the owner, 2026-12-24): `turn: [yaw, yaw, seconds]` swings the crane there and back, `slide:
//                    [x, x, seconds]` runs it along its rail (metres before the scale). Where it is is a pure function of the clock.
//   the wheels of the counting board (`rollers`): rollers.js
//   whole rows of props (`row: 'name'` on a stack or casks): topple.js
//   a skeleton on its wires (`bones: [{ id, at: [x, y, z] (metres, its middle), long }]`, lying along x): shot, all of it comes down on whoever is
//                    under any part of it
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
import { tearPods } from './podbell.js';
import { breakBy } from './cracks.js';
import { blastGear, gearAt, hurtGear, marketRules } from './market.js';
import { hookAt, plugRules, pullPlug } from './plug.js';
import { springRules } from './springtide.js';
import { motorRules } from './motors.js';
import { hillRules } from './hill.js';
import { wingRules } from './wings.js';
import { choirRules } from './choir.js';
import { liftRules } from './lift.js';
import { ROLL, laneOf, onBoard, rollerErrors, rollersOf, underWheels } from './rollers.js';
import { rowRules, updateRows, groundOf } from './topple.js';
import * as DM from './dmath.js';

export const HUNG = Object.freeze({
  g: 26, // (more than the world's own: what the shot woke must not have walked off before it lands)
  lamp: { r: 0.38, under: 0.94, hit: 1.05, dmg: 60, you: 10, burn: { r: 1.3, t: 2.6, dps: 10, max: 8 } },
  lantern: { r: 0.3, up: 2.27, hit: 0.95, dmg: 45, you: 8, burn: { r: 1.2, t: 2.6, dps: 10, max: 8 } }, // (`up` = metres over the floor)
  lamppost: { r: 0.42, up: 3.4, hit: 0.95, dmg: 45, you: 8, burn: { r: 1.2, t: 2.6, dps: 10, max: 8 } },
  // the netted cases on a crane (props_quay.js quayCrane), in the crane's own space: x along the jib, the middle of the cases, the top of the cable
  cargo: { hp: 24, x: 8.9, y: 5.4, top: 11.2, r: 1.15, foot: 1.0, hit: 2.9, blast: 99, dmg: 320, you: 45 },
  davit: { x: 5.6, y: 5.5, top: 8.3, hit: 2.3, blast: 1.2 }, // the small iron davit beside a hut (render/quayhut.js): the same cases on a shorter arm and rope
  drums: { hp: 27, r: 2.6 },
  rack: { dmg: 60, you: 8 }, // (a frame of drying candles hangs as bones do, long and on two ropes, but any shot parts them and it is mostly wax)
  bones: { hp: 24, blast: 1.3, r: 0.8, up: 0.5, low: 0.95, foot: 0.7, hit: 1.45, dmg: 320, you: 36 }, // (`hit` = metres to each side of its back; a burst further off than `blast` leaves it up: when it falls is for the player to say)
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

const THE_HOOK = Object.freeze({ kind: 'hook', key: 'hook' }); // of the cistern's plug (plug.js)
const CRANES = ['crane', 'gantry', 'hoist', 'davit'],
  FLAMES = ['lamp', 'lantern', 'lamppost'];
const lists = new WeakMap();
/**
 * everything that hangs on a map: [{ key, kind, x, y (its middle), z, cable (top of the rope, cargo only), i }]; x and z are where it is when the clock
 * starts: `whereHung` for where it is now
 */
export function hungOf(map) {
  let l = lists.get(map);
  if (l) return l;
  l = [];
  if (map.smash) {
    map.props.forEach((p, i) => {
      if (!FLAMES.includes(p.kind) || p.out) return; // (a dead one has no flame to fall: it waits for a flare, hill.js)
      const cx = Math.floor(p.x / map.cell),
        cz = Math.floor(p.z / map.cell),
        y = p.kind === 'lamp' ? map.ceilingAt(cx, cz) - HUNG.lamp.under - (p.wire ?? 0) : map.floor(cx, cz) + HUNG[p.kind].up;
      l.push({ key: p.kind + ':' + i, kind: p.kind, i, x: p.x, y, z: p.z });
    });
    map.scenery.forEach((s, i) => {
      if (!CRANES.includes(s.kind) || !s.load) return;
      const k = s.scale ?? 1,
        C = armOf(s);
      l.push({ key: 'cargo:' + i, kind: 'cargo', i, s, ...swungTo(s, 0), y: (s.y ?? 0) + C.y * k, cable: (s.y ?? 0) + C.top * k, hit: C.hit, blast: C.blast });
    });
    l.push(...rollersOf(map));
    for (const q of map.bones ?? []) l.push({ key: 'bones:' + q.id, kind: 'bones', id: q.id, look: q.look, x: q.at[0], y: q.at[1], z: q.at[2], long: q.long });
  }
  lists.set(map, l);
  return l;
}
/** metres from the thing at `at` to the point (x, z): from its back, not from its middle, when it is long */
const apart = (h, at, x, z) => Math.hypot(Math.max(0, Math.abs(at.x - x) - (h.long ?? 0) / 2), at.z - z);
export const fallOf = (w, key) => w.smash?.falls?.[key];
const hangs = (w, h) => fallOf(w, h.key)?.at == null;
/** the arm of a crane of this kind: how far out, how high the cases hang and where the rope ends */
export const armOf = (s) => (s.kind === 'davit' ? HUNG.davit : HUNG.cargo);
/** 0..1..0 over `sec` seconds, slow at both ends */
const thereAndBack = (t, sec) => 0.5 - 0.5 * DM.cos((t / sec) * Math.PI * 2);
/** where a crane holds its load `t` seconds after the level began: { x, z, yaw (of the jib), along (the rail) } */
export function swungTo(s, t) {
  const k = s.scale ?? 1,
    yaw = s.turn ? s.turn[0] + (s.turn[1] - s.turn[0]) * thereAndBack(t, s.turn[2]) : (s.yaw ?? 0),
    along = s.slide ? s.slide[0] + (s.slide[1] - s.slide[0]) * thereAndBack(t, s.slide[2]) : armOf(s).x;
  return { x: s.x + DM.cos(yaw) * along * k, z: s.z - DM.sin(yaw) * along * k, yaw, along };
}
/** where it hangs now, or where it was cut; `ahead` = so many ticks (or a part of one) later, for the picture between two of them */
export function whereHung(w, h, ahead = 0) {
  if (!h.s?.turn && !h.s?.slide) return h;
  return swungTo(h.s, (fallOf(w, h.key)?.at ?? w.tick + ahead) * TICK);
}

/** what still hangs at this point: { h, cut (the cable itself) } or null */
export function hungAt(w, x, y, z) {
  if (!w.map.smash) return null;
  const gear = w.map.market ? gearAt(w, x, y, z) : null;
  if (gear) return gear;
  if (hookAt(w, x, y, z)) return { h: THE_HOOK, cut: true };
  for (const h of hungOf(w.map)) {
    if (h.kind === 'drums') {
      if (onBoard(h, x, y, z) && hangs(w, h)) return { h, cut: false };
      continue;
    }
    if (h.kind === 'bones') {
      const B = HUNG.bones;
      if (y > h.y - B.low && y < h.y + B.up && apart(h, h, x, z) < B.r && hangs(w, h)) return { h, cut: h.look === 'rack' };
      continue;
    }
    const at = whereHung(w, h),
      dx = x - at.x,
      dz = z - at.z,
      r = HUNG[h.kind].r;
    if (Math.abs(dx) > r || Math.abs(dz) > r || !hangs(w, h)) continue;
    if (dx * dx + dz * dz + (y - h.y) ** 2 < r * r) return { h, cut: h.kind !== 'cargo' };
    if (h.cable && y > h.y && y < h.cable && dx * dx + dz * dz < 0.35 ** 2) return { h, cut: true };
  }
  return null;
}
/** a shot, a bolt or a blast reached it */
export function hurtHung(w, { h, cut }, dmg) {
  if (h === THE_HOOK) return dmg > 0 ? pullPlug(w) : undefined;
  if (h.gear) return hurtGear(w, { h, cut }, dmg);
  if (!hangs(w, h) || !(dmg > 0)) return;
  const all = ((w.smash ??= { hp: {}, gone: [] }).falls ??= {}),
    left = cut ? 0 : (all[h.key]?.hp ?? HUNG[h.kind].hp) - dmg,
    { x, z } = whereHung(w, h);
  if (left > 0) {
    all[h.key] = { hp: left };
    emit(w, 'hung_hurt', { key: h.key, kind: h.kind, x, y: h.y, z });
    return;
  }
  all[h.key] = { at: w.tick };
  emit(w, 'hung_cut', { key: h.key, kind: h.kind, ...(h.look ? { look: h.look } : {}), x, y: h.y, z });
  if (h.kind === 'drums') noise(w, x, z, NOISE.explosion);
}
export function blastHung(w, x, y, z, def) {
  if (!w.map.smash) return;
  if (w.map.market) blastGear(w, x, y, z, def);
  if (w.map.tide?.plug && Math.hypot(...w.map.tide.plug.hook.map((v, i) => v - [x, y, z][i])) < def.splash * 0.6) pullPlug(w);
  for (const h of hungOf(w.map)) {
    const at = whereHung(w, h),
      d = Math.hypot(apart(h, at, x, z), h.y - y) - HUNG[h.kind].r;
    if (d < Math.min(def.splash, h.blast ?? HUNG[h.kind].blast ?? 99) && hangs(w, h))
      hurtHung(w, { h, cut: !HUNG[h.kind].hp }, def.splashDamage * (1 - Math.max(0, d) / def.splash) + def.direct);
  }
}
/** how far it has fallen `t` seconds after it was cut */
export const fallen = (t) => (HUNG.g / 2) * t * t;

/** a blow of ours from above on one creature */
function crush(w, h, e, dmg) {
  if (!damageEnemy(w, e, dmg, { splash: true, by: null })) emit(w, 'enemy_hit', { id: e.id, kind: e.kind, x: e.x, z: e.z });
  else emit(w, 'crushed', { id: e.id, kind: e.kind, by: h.kind, x: e.x, z: e.z });
}
function land(w, h, at, ignite) {
  const H = h.look === 'rack' ? { ...HUNG.bones, ...HUNG.rack } : HUNG[h.kind],
    wide = h.hit ?? H.hit,
    { x, z } = whereHung(w, h),
    y = floorAt(w, x, z);
  at.down = w.tick;
  emit(w, 'hung_land', { key: h.key, kind: h.kind, x, y, z });
  for (const e of w.enemies) {
    if (e.state === 'dead') continue;
    const E = ENEMIES[e.kind];
    if (E.node || apart(h, { x, z }, e.x, e.z) > wide + E.radius * 0.5 || Math.abs((e.y ?? 0) - y) > HUNG.reach) continue;
    crush(w, h, e, H.dmg);
  }
  const heavy = h.kind === 'cargo' || (h.kind === 'bones' && h.look !== 'rack');
  noise(w, x, z, heavy ? NOISE.explosion : NOISE.arc);
  const p = w.player,
    d = apart(h, { x, z }, p.x, p.z);
  if (d < wide && Math.abs(p.y - y) < HUNG.reach)
    hurtPlayer(w, Math.round(H.you * OURS[w.difficulty] * (1 - 0.5 * (d / wide))), { x, z }, heavy ? 'hazard:load' : 'hazard:lamp');
  if (H.burn) ignite(w, x, y + 0.1, z, H.burn);
  if (!heavy) return;
  tearPods(w, (q) => apart(h, { x, z }, q.x, q.z) < wide && Math.abs(q.floor - y) < HUNG.reach);
  for (const q of [...standing(w)]) if (apart(h, { x, z }, q.x, q.z) < wide - 0.3 + PROPS[q.kind].radius) hurtProp(w, q, 999, 'blast', q.x - x, q.z - z);
  if (h.kind !== 'cargo') return;
  for (const q of hungOf(w.map)) if (q.kind === 'lantern' && apart(h, { x, z }, q.x, q.z) < wide) hurtHung(w, { h: q, cut: true }, 1); // off its hook
  openSupply(w, x, z); // the cases were somebody's stores
  breakBy(w, 'load', x, z);
}
/** one tick of the wheels on their way down the hall: each creature they reach is hit once, and so is the player */
function roll(w, h, f) {
  const lane = laneOf(w.map, h),
    k = w.tick - f.at,
    at = lane[Math.min(k, lane.length - 1)];
  if (k >= lane.length) {
    f.down = w.tick;
    emit(w, 'hung_land', { key: h.key, kind: h.kind, x: at.x, y: at.y - ROLL.r, z: at.z });
    noise(w, at.x, at.z, NOISE.explosion);
    return;
  }
  if (at.ground && !lane[k - 1]?.ground) emit(w, 'drums_bounce', { x: at.x, y: at.y - ROLL.r, z: at.z });
  const hit = (f.hit ??= []),
    { them, her, reach } = underWheels(w, h, at);
  for (const e of them)
    if (!hit.includes(e.id)) {
      hit.push(e.id);
      crush(w, h, e, ROLL.dmg);
    }
  if (her && !hit.includes(0)) {
    hit.push(0); // (0 is the player)
    hurtPlayer(w, Math.round(ROLL.you * OURS[w.difficulty]), { x: at.x, z: at.z }, 'hazard:load');
  }
  tearPods(w, (q) => reach({ x: q.x, z: q.z, y: q.floor }, 0.4));
  for (const q of [...standing(w)]) if (reach({ x: q.x, z: q.z, y: floorAt(w, q.x, q.z) }, PROPS[q.kind].radius)) hurtProp(w, q, 999, 'blast', h.n[0], h.n[1]);
}

/** the barrel at place `i` in map.props is alight: it goes in so many ticks (the sooner of what it was told) */
export function lightBarrel(w, i, ticks) {
  const f = (w.smash.fuse ??= {}),
    due = w.tick + ticks,
    fresh = f[i] === undefined;
  if (fresh || due < f[i]) f[i] = due;
  return fresh;
}

/** what the rows of topple.js do to the world */
const byRow = (w) => ({
  emit,
  crush: (e, dmg, r) => crush(w, r, e, dmg),
  her: (dmg, x, z) => hurtPlayer(w, Math.round(dmg * OURS[w.difficulty]), { x, z }, 'hazard:load'),
  pods: (test) => tearPods(w, (q) => test({ x: q.x, z: q.z, y: q.floor })),
  props(test, dx, dz) {
    for (const q of [...standing(w)]) if (test(q)) hurtProp(w, q, 999, 'blast', dx, dz);
  },
  land(r, x, z) {
    emit(w, 'hung_land', { key: 'row:' + r.id, kind: r.kind, x, y: r.kind === 'casks' ? groundOf(w.map, x, z) : r.y, z });
    noise(w, x, z, NOISE.explosion);
    if (r.kind === 'casks') breakBy(w, 'casks', x, z);
  },
});

/** one tick: what was cut lands, what was lit bursts. `explode` and `ignite` are the weapons' own (weapons.js) */
export function updateFalls(w, explode, ignite) {
  const s = w.smash;
  if (s?.falls)
    for (const h of hungOf(w.map)) {
      const f = s.falls[h.key];
      if (f?.at == null || f.down != null) continue;
      if (h.kind === 'drums') {
        roll(w, h, f);
        continue;
      }
      const foot = HUNG[h.kind].foot ?? 0.1,
        at = whereHung(w, h);
      if (fallen((w.tick - f.at) * TICK) >= h.y - foot - floorAt(w, at.x, at.z)) land(w, h, f, ignite);
    }
  if (s?.rows) updateRows(w, byRow(w));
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
    const h = hungOf(map).find((q) => q.key === key);
    if (!f || typeof f !== 'object' || !h) return ['an unknown fallen thing'];
    const ok = 'at' in f ? when(f.at) && !('hp' in f) && (f.down === undefined || (when(f.down) && f.down >= f.at)) : f.hp > 0 && f.hp <= HUNG[h.kind].hp;
    if (f.hit !== undefined && (h.kind !== 'drums' || !Array.isArray(f.hit) || !f.hit.every(Number.isInteger))) return ['an impossible fallen thing'];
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
    if (e.iced != null && (e.kind !== 'ice' || !ENEMIES[e.iced])) bad.push(`entity ${i}: iced: a creature, in a stack of ice`);
    if (e.job != null && (e.type !== 'enemy' || !JOBS.includes(e.job))) bad.push(`entity ${i}: job must be one of ${JOBS.join(', ')}, on an enemy`);
  });
  (src.scenery ?? []).forEach((s, i) => {
    if (s.load != null && (!CRANES.includes(s.kind) || s.load !== true || !src.smash))
      bad.push(`scenery #${i}: load: true is for a crane, on a map with smash`);
    for (const k of ['turn', 'slide']) {
      const q = s[k];
      if (q != null && !(s.load && Array.isArray(q) && q.length === 3 && q.every(Number.isFinite) && q[2] >= 4))
        bad.push(`scenery #${i}: ${k}: [from, to, seconds there and back] is for a crane with a load`);
    }
  });
  for (const q of src.bones ?? [])
    if (!q?.id || !Array.isArray(q.at) || q.at.length !== 3 || !q.at.every(Number.isFinite) || !(q.long > 0) || !src.smash)
      bad.push(`bones ${q?.id}: { id, at: [x, y, z], long } on a map with smash`);
  bad.push(...rollerErrors(src), ...rowRules(src), ...marketRules(src), ...plugRules(src), ...springRules(src), ...motorRules(src), ...hillRules(src), ...liftRules(src));
  bad.push(...wingRules(src), ...choirRules(src));
  return bad;
}
/** what a sleeper is still doing, as its body remembers it (render/jobs.js): drawn only, it stops the moment it wakes. 'bell' = a thing that passes for a
 * church bell: it is deaf and blind until a blow or the map's own `wake`. 'sport' = a Marksman who shoots at the fish that go by (marksman.js) */
export const JOBS = ['haul', 'count', 'scrub', 'bell', 'sport'];
/** may a trigger wait for this load to lie on the ground? `fell:cargo:<n>` a crane's, `fell:bones:<id>` a hung thing's (level 7: her great lens) */
export const knownFall = (wn, src) =>
  !!src.bones?.some((q) => wn === 'fell:bones:' + q.id) || (/^fell:cargo:\d+$/.test(wn) && !!src.scenery?.[wn.slice(11)]?.load);
