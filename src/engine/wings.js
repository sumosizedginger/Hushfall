// THE HOUSE WITHOUT CURRENT (Signal House, level 7; the owner's yes of 2026-12-30). Three rules, each one a sentence:
//   THE DARK    in a wing that has no light, nobody notices the player from more than `SEEN.dark` metres, unless she fires: the flash shows her for a moment. It is asked
//               of the ground SHE stands on, room by room. Whoever climbs out of a pod in there goes to where she last gave herself away (`quarry`): by a shot, by a light,
//               by somebody close enough to touch her. So fire, and be somewhere else. After `SEEN.ear` seconds of nothing they have heard her step, and come on.
//               (Until 2026-12-30 they always knew where she was, and the dark was paint: measured, the same damage with it and without.)
//   THE FUSES   three sockets side by side on one board, each a switch of the map that wants its fuse. A fuse in its socket lights a wing.
//   THE GLARE   the switch that lights the last wing wakes everybody in it, bursts every pod there that waits for nothing, and stuns the lot for `GLARE` seconds.
//   THE ANSWER  the last fuse: every pod in the house that is still shut opens, wherever it hangs, and they come through its doors and windows (podbell.js `wakeHouse`).
// And the cellar's bare cable: while the breaker is in, whatever stands in the water takes the current. So does she.
// A map says `wings: { rooms: { wing: [[x0, z0, x1, z1], ...] }, by: { wing: '<switch>' }, glare: '<wing>', answer: '<switch>', live: { switch: '<id>', rect: [x0, z0, x1, z1] } }`. The water is
// the wading water of the map's `fx` layer inside `rect`. A socket is a switch with `board: true`. Plain data, made by the first thing that happens:
// w.wings = { on: { wing: tick }, shot?: tick of her last shot, spot?: [x, z, tick] where they take her to be, answer?: tick,
//   live?: the tick the breaker went in, jolts?: how many it has given }. No RNG.
import { ENEMIES, TICK } from './defs.js';
import { emit } from './simcore.js';
import { fxAt } from './terrain.js';

export const SEEN = Object.freeze({
  dark: 4.5, // metres
  flash: 1.2, // seconds a shot shows her
  lamp: 3.6, // metres round a lantern that burns
  ear: 4.5, // seconds
});
export const GLARE = 3; // seconds
export const LIVE = Object.freeze({
  secs: 3.2, // until the breaker throws itself out
  rest: 7, // from then until it will go in again
  every: 0.4,
  dmg: 26,
  you: 9, // before the difficulty
  stun: 0.7,
});

const inside = (r, x, z) => x >= r[0] && z >= r[1] && x <= r[2] && z <= r[3];
/** the wing a place (metres) lies in, or null */
export function wingAt(map, x, z) {
  const c = [Math.floor(x / map.cell), Math.floor(z / map.cell)];
  for (const [id, rects] of Object.entries(map.wings?.rooms ?? {})) if (rects.some((r) => inside(r, ...c))) return id;
  return null;
}
/** has this wing its light? */
export const litWing = (w, id) => w.wings?.on?.[id] !== undefined;
/** is there no light where she stands? */
function unlit(w) {
  if (!w.map.wings) return false;
  const p = w.player,
    id = wingAt(w.map, p.x, p.z);
  if (id === null || litWing(w, id)) return false;
  return !w.map.props.some((q) => q.kind === 'lantern' && Math.hypot(q.x - p.x, q.z - p.z) < SEEN.lamp);
}
/** is she standing in the dark, and no flash of hers gives her away? */
export const inDark = (w) => unlit(w) && !(w.wings?.shot !== undefined && (w.tick - w.wings.shot) * TICK < SEEN.flash);
/** where whoever hunts her goes: to her, or in the dark to where she last gave herself away */
export const quarry = (w) => (w.wings?.spot && unlit(w) ? w.wings.spot : [w.player.x, w.player.z]);
function given(w) {
  const p = w.player,
    s = w.wings?.spot,
    close = (e) => e.state !== 'dead' && e.state !== 'idle' && Math.hypot(e.x - p.x, e.z - p.z) < SEEN.dark / 2;
  if (!s || (w.tick - s[2]) * TICK >= SEEN.ear || w.wings.shot === w.tick || !unlit(w) || w.enemies.some(close)) (w.wings ??= {}).spot = [p.x, p.z, w.tick];
}
/** a wall with a window in it is a wall: a shot in one wing does not wake those who stand in another */
export const muffled = (w, ax, az, bx, bz) => !!w.map.wings && wingAt(w.map, ax, az) !== wingAt(w.map, bx, bz);
/** whichever socket of the board she stands at, the fuse in her hand goes where it belongs */
export function socketFor(w, sw) {
  const has = (s) => s.board && !w.switchState[s.id].used && s.needs.every((k) => w.player.keys.includes(k));
  return !sw.board || has(sw) ? sw : (w.map.switches.find(has) ?? sw);
}
/** the breaker is still too hot to go in again (its lever is up, and stays up) */
export const tripped = (w, sw) => sw.id === w.map.wings?.live?.switch && w.wings?.live !== undefined && (w.tick - w.wings.live) * TICK < LIVE.secs + LIVE.rest;
/** the switch of the glare wing hangs on the house's own current: it does nothing until every other wing on the board has its light. (The owner, 2026-12-30: it hung
 *  beside the loft's shut door, woke and blinded everybody behind it, and the door stayed shut: "here I am stuck") */
export const noCurrent = (w, sw) =>
  !!w.map.wings?.glare && sw.id === w.map.wings.by[w.map.wings.glare] && Object.entries(w.map.wings.by).some(([id, s]) => s !== sw.id && !litWing(w, id));
/** seconds the water has been live, or -1 */
export function liveFor(w) {
  const t = w.wings?.live === undefined ? Infinity : (w.tick - w.wings.live) * TICK;
  return t < LIVE.secs ? t : -1;
}
/** is this place in the water with the cable in it? */
export const wetAt = (w, x, z) => {
  const L = w.map.wings?.live;
  return !!L && inside(L.rect, Math.floor(x / w.map.cell), Math.floor(z / w.map.cell)) && fxAt(w, x, z) === 'w';
};

/** one tick. `by` = { shock(enemy, damage), wake(enemy), her(damage, x, z, what), burst(pods it is true of), house() } */
export function updateWings(w, by) {
  const M = w.map.wings;
  if (w._fireTick === w.tick) (w.wings ??= {}).shot = w.tick;
  given(w);
  if (M.answer && w.wings.answer === undefined && w.switchState[M.answer]?.used) {
    w.wings.answer = w.tick;
    by.house();
  }
  for (const [id, sw] of Object.entries(M.by)) {
    if (litWing(w, id) || !w.switchState[sw]?.used) continue;
    ((w.wings ??= {}).on ??= {})[id] = w.tick;
    let n = 0;
    if (id === M.glare) {
      by.burst((q) => !q.waits && wingAt(w.map, q.x, q.z) === id);
      for (const e of w.enemies)
        if (e.state !== 'dead' && !ENEMIES[e.kind].node && wingAt(w.map, e.x, e.z) === id) {
          if (e.state === 'idle') by.wake(e);
          e.stunT = Math.max(e.stunT || 0, GLARE);
          n++;
        }
    }
    emit(w, 'wing_on', { wing: id, ...(id === M.glare ? { glare: n } : {}) });
  }
  if (M.live) current(w, M.live, by);
}
function current(w, L, by) {
  const s = w.switchState[L.switch];
  if (s.on) {
    s.on = false;
    Object.assign((w.wings ??= {}), { live: w.tick, jolts: 0 });
    emit(w, 'water_live', {});
  }
  if (w.wings?.jolts === undefined) return;
  const t = (w.tick - w.wings.live) * TICK;
  if (t >= LIVE.secs) {
    delete w.wings.jolts;
    emit(w, 'water_dead', {});
    return;
  }
  if (t < w.wings.jolts * LIVE.every) return;
  w.wings.jolts++;
  for (const e of w.enemies) {
    if (e.state === 'dead' || ENEMIES[e.kind].flying || !wetAt(w, e.x, e.z)) continue;
    e.stunT = Math.max(e.stunT || 0, LIVE.stun);
    emit(w, 'jolt', { id: e.id, x: e.x, z: e.z });
    by.shock(e, LIVE.dmg);
  }
  const p = w.player;
  if (p.hp > 0 && !p.air && wetAt(w, p.x, p.z)) by.her(LIVE.you, p.x, p.z - 1, 'hazard:live');
}

const rect = (r) => Array.isArray(r) && r.length === 4 && r.every(Number.isInteger) && r[0] <= r[2] && r[1] <= r[3];
/** what is wrong with a map source's `wings` */
export function wingRules(src) {
  const M = src.wings,
    sw = (id) => (src.entities ?? []).find((e) => e.type === 'switch' && e.id === id),
    bad = [];
  if (M === undefined) return bad;
  if (!M || typeof M.rooms !== 'object' || !M.by || !Object.values(M.rooms).every((l) => Array.isArray(l) && l.length && l.every(rect)))
    return ['wings: { rooms: { wing: [[x0, z0, x1, z1], ...] }, by: { wing: a switch }, glare?, live? }'];
  for (const [id, s] of Object.entries(M.by)) {
    if (!M.rooms[id]) bad.push(`wings: '${id}' is lit by a switch and has no room`);
    if (!sw(s) || sw(s).once === false) bad.push(`wings: '${id}' wants a switch that works once, and '${s}' is none`);
  }
  if (M.glare !== undefined && !M.by[M.glare]) bad.push(`wings: glare: '${M.glare}' is no wing with a switch`);
  if (M.answer !== undefined && !sw(M.answer)) bad.push(`wings: answer: '${M.answer}' is no switch`);
  if (M.live !== undefined && !(rect(M.live?.rect) && sw(M.live.switch)?.once === false))
    bad.push('wings.live: { switch: one that works again and again (once: false), rect }');
  return bad;
}
/** a saved house the map could have made */
export function wingErrors(map, s, tick) {
  if (s === undefined) return [];
  const when = (t) => t === undefined || (Number.isInteger(t) && t >= 0 && t <= tick),
    on = s?.on ?? {},
    ok =
      !!map.wings &&
      typeof s === 'object' &&
      typeof on === 'object' &&
      Object.entries(on).every(([id, t]) => map.wings.by[id] && t !== undefined && when(t)) &&
      when(s?.shot) &&
      when(s?.live) &&
      when(s?.answer) &&
      (s?.spot === undefined || (Array.isArray(s.spot) && s.spot.length === 3 && s.spot.every(Number.isFinite) && when(s.spot[2]))) &&
      (s?.jolts === undefined || (s.live !== undefined && Number.isInteger(s.jolts) && s.jolts >= 0 && s.jolts <= LIVE.secs / LIVE.every + 1));
  return ok ? [] : ['impossible lights in the house'];
}
