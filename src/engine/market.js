// A MARKET IS A MACHINE (Fishmarket Rows): it moves bodies from the sea to a buyer. The Vael kept the machine and changed the fish. What it does, and what a shot at
// each part of it does, is in four files: nets.js holds, sluice.js sweeps, fishrail.js moves, lotclock.js rings. This one is the hub the guns and the clock of the
// world talk to (falls.js, weapons.js), the check of a map's `market`, and the check of a saved `w.market`. A map without a `market` has none of it.
import { ENEMIES, NOISE, PROPS } from './defs.js';
import { noise } from './enemies.js';
import { damageEnemy } from './weapons.js';
import { hurtPlayer } from './player.js';
import { emit } from './simcore.js';
import { floorAt } from './terrain.js';
import { hurtProp, standing } from './smash.js';
import { tearPods, tollNow } from './podbell.js';
import { cutNet, netAt, updateNets } from './nets.js';
import { SIDE, hurtSide, railErrors, sideAt, trolleyAt, trolleys, updateSides } from './fishrail.js';
import { openSluice, updateSluice, weightAt } from './sluice.js';
import { hurtLot, lotAt, updateLot } from './lotclock.js';
import { openShop, shopAt, shopErrors } from './shops.js';

/** what the market's own weight does to the player, by difficulty (as everything that is shot down: falls.js OURS) */
const YOURS = Object.freeze({ easy: 0.5, normal: 0.8, hard: 1.1 });

/** the part of the machine a point touches: { h, cut } (h: always the same object for the same part) or null */
export function gearAt(w, x, y, z) {
  const net = netAt(w, x, y, z);
  if (net) return { h: gearOf(net, 'net'), cut: true };
  const weight = weightAt(w, x, y, z);
  if (weight) return { h: gearOf(weight, 'weight'), cut: true };
  const shop = shopAt(w, x, y, z);
  if (shop) return { h: gearOf(shop, 'shop'), cut: true };
  const lot = lotAt(w, x, y, z);
  return lot ? { h: lot, cut: true } : sideAt(w, x, y, z);
}
const known = new WeakMap();
const gearOf = (o, gear) => known.get(o) ?? known.set(o, { gear, o }).get(o);

/** a shot, a bolt or a blast reached it */
export function hurtGear(w, { h, cut }, dmg) {
  if (!(dmg > 0)) return;
  if (h.gear === 'net') cutNet(w, h.o);
  else if (h.gear === 'weight') openSluice(w);
  else if (h.gear === 'shop') openShop(w, h.o);
  else if (h.gear === 'side') hurtSide(w, h, dmg, cut);
  else hurtLot(w, h, () => tollNow(w));
}
/** a burst of the player's */
export function blastGear(w, x, y, z, def) {
  const M = w.map.market,
    r = def.splash * 0.6,
    near = (p) => Math.hypot(p[0] - x, p[1] - y, p[2] - z) < r;
  for (const n of M.nets ?? []) if (near(n.at) || near(n.rope)) cutNet(w, n);
  if (M.sluice && near(M.sluice.weight)) openSluice(w);
  for (const s of M.shops ?? []) if (near(s.weight)) openShop(w, s);
  for (const h of trolleys(w.map)) {
    const at = trolleyAt(h.R, h.k, w.time),
      d = Math.hypot(at.x - x, h.R.deck + 1.4 - y, at.z - z);
    if (d < def.splash) hurtSide(w, h, def.splashDamage * (1 - d / def.splash) + def.direct, false);
  }
  if (M.lot && near(M.lot.bell)) hurtLot(w, { part: 'bell' }, () => tollNow(w));
  if (M.lot) {
    for (const [c, t] of (M.lot.ties ?? []).entries()) if (near([t[0], y, t[1]])) hurtLot(w, { part: 'chain', c }, () => {});
    for (const [c, off] of M.lot.chains.entries())
      if (near([M.lot.hall[0], Math.min(M.lot.roof, Math.max(M.lot.hall[1] + 1, y)), M.lot.hall[2] + off])) hurtLot(w, { part: 'chain', c }, () => {});
  }
}

const forces = new WeakMap(); // one for a world, not one for a tick
/** what the sea, a falling load and a net can do to whoever is under them */
export const world = (w) => forces.get(w) ?? forces.set(w, forceOf(w)).get(w);
const forceOf = (w) => ({
  /** something heavy lands: on creatures, pods, props and you */
  crush(at, reach, dmg, you, what, _size, heavy = false) {
    for (const e of w.enemies) {
      const E = ENEMIES[e.kind];
      if (e.state === 'dead' || E.node || Math.hypot(e.x - at.x, e.z - at.z) > reach + E.radius * 0.5 || Math.abs((e.y ?? 0) - at.y) > 1.3) continue;
      if (!damageEnemy(w, e, dmg, { splash: true, by: null })) emit(w, 'enemy_hit', { id: e.id, kind: e.kind, x: e.x, z: e.z });
      else emit(w, 'crushed', { id: e.id, kind: e.kind, by: what, x: e.x, z: e.z });
    }
    const p = w.player,
      d = Math.hypot(p.x - at.x, p.z - at.z);
    if (d < reach && Math.abs(p.y - at.y) < 1.3) this.her(you * (1 - 0.5 * (d / reach)), at.x, at.z, 'hazard:load');
    noise(w, at.x, at.z, heavy ? NOISE.explosion : NOISE.arc);
    if (!heavy) return;
    tearPods(w, (q) => Math.hypot(q.x - at.x, q.z - at.z) < reach && Math.abs(q.floor - at.y) < 1.3);
    for (const q of [...standing(w)])
      if (Math.hypot(q.x - at.x, q.z - at.z) < reach - 0.3 + PROPS[q.kind].radius) hurtProp(w, q, 999, 'blast', q.x - at.x, q.z - at.z);
  },
  /** the sea has had it */
  drown(e) {
    e.y = floorAt(w, e.x, e.z);
    damageEnemy(w, e, e.hp + 1, { splash: true, by: null });
    emit(w, 'crushed', { id: e.id, kind: e.kind, by: 'sea', x: e.x, z: e.z });
  },
  her: (dmg, x, z, what) => hurtPlayer(w, Math.round(dmg * YOURS[w.difficulty]), { x, z }, what),
});

/** one tick of the machine */
export function updateMarket(w) {
  const by = world(w);
  updateNets(w);
  updateSides(w, by);
  updateSluice(w, by);
  updateLot(w, by, w.bell?.tolls ?? 0);
}

const nums = (a, n) => Array.isArray(a) && a.length === n && a.every(Number.isFinite);
/** what is wrong with a map source's `market` */
export function marketRules(src) {
  const M = src.market,
    bad = [];
  if (M === undefined) return bad;
  if (!M || typeof M !== 'object' || !src.smash || !src.bell) return ['market: an object, on a map with smash and a bell'];
  for (const n of M.nets ?? [])
    if (!n?.id || !nums(n.at, 3) || !nums(n.half, 2) || !(n.half[0] > 0 && n.half[1] > 0) || !nums(n.rope, 3))
      bad.push(`net ${n?.id}: { id, at: [x, y, z], half: [x, z], rope: [x, y, z] }`);
  bad.push(...railErrors(M));
  const s = M.sluice;
  if (s && !(nums(s.x, 2) && nums(s.z, 2) && s.z[1] > s.z[0] && nums(s.weight, 3) && nums(s.flap, 2) && nums(s.out, 2)))
    bad.push('market.sluice: { x, z, weight, flap, out }');
  if (s && !(src.secrets ?? []).some((q) => q.panel?.join() === s.flap?.join())) bad.push('market.sluice: its flap must be the panel of a secret');
  bad.push(...shopErrors(src));
  if (
    (src.secrets ?? []).some(
      (p) => p.open === 'sea' && p.panel?.join() !== s?.flap?.join() && !(M.shops ?? []).some((q) => q?.panel?.join() === p.panel?.join()),
    )
  )
    bad.push('a secret that opens by the sea is the flap of the sluice');
  if (M.scales && !(nums(M.scales.plate, 5) && nums(M.scales.dial, 4))) bad.push('market.scales: { plate: [x, y, z, w, d], dial: [x, y, z, r] }');
  const q = M.lot;
  if (q && !(nums(q.dial, 3) && nums(q.hall, 3) && q.r > 0 && q.hr > 0 && q.roof > q.hall[1] && nums(q.chains, 2) && nums(q.bell, 3) && nums(q.door, 2)))
    bad.push('market.lot: { dial, r, hall, hr, roof, chains, bell, door }');
  if (q?.ties && !(q.ties.length === 2 && q.ties.every((t) => nums(t, 2)))) bad.push('market.lot.ties: where each chain is tied off, [[x, z], [x, z]]');
  if (q && !(src.doors ?? []).some((d) => d.at?.join() === q.door?.join() && d.key)) bad.push('market.lot: its door must be a door with a key');
  return bad;
}
/** a saved `market` the map could have made */
export function marketErrors(map, m, tick) {
  if (m === undefined) return [];
  const M = map?.market,
    plain = (o) => !!o && typeof o === 'object' && !Array.isArray(o),
    when = (t) => Number.isInteger(t) && t >= 0 && t <= tick,
    fell = (f) => when(f.at) && (f.down === undefined || (when(f.down) && f.down >= f.at)),
    bad = (s) => [`the market: ${s}`];
  if (!M || !plain(m)) return bad('is damaged');
  for (const [id, f] of Object.entries(m.nets ?? {}))
    if (!M.nets?.some((n) => n.id === id) || !plain(f) || !fell(f) || (f.held !== undefined && !(Array.isArray(f.held) && f.held.every(Number.isInteger))))
      return bad('an impossible net');
  for (const [i, s] of Object.entries(m.sides ?? {}))
    if (
      !(+i >= 0 && +i < trolleys(map).length) ||
      !plain(s) ||
      !Number.isInteger(s.lap) ||
      !('at' in s ? fell(s) && Number.isFinite(s.x) && (s.z === undefined || Number.isFinite(s.z)) : s.hp > 0 && s.hp <= SIDE.hp)
    )
      return bad('an impossible side of fish');
  const s = m.sluice;
  if (s !== undefined && (!M.sluice || !plain(s) || !when(s.at) || !(Number.isInteger(s.n) && s.n >= 0) || (s.you !== undefined && !when(s.you))))
    return bad('an impossible sluice');
  const q = m.lot;
  if (
    q !== undefined &&
    (!M.lot ||
      !plain(q) ||
      !Number.isFinite(q.struck) ||
      !Array.isArray(q.cut) ||
      !q.cut.every((c) => c === 0 || c === 1) ||
      new Set(q.cut).size !== q.cut.length ||
      (q.stop !== undefined && !(q.stop >= 0 && q.stop <= 1)) ||
      (q.at !== undefined && !fell(q)))
  )
    return bad('an impossible clock');
  return [];
}
