// THE SIDES OF FISH ON THEIR RAIL (Fishmarket Rows): big as a door, they ride along the gutting deck at a walk. They stop a shot, the Marksman's and yours; walk behind
// one, or cut it down: it falls on whoever is under it. Its trolley comes round again with a fresh one.
// A map says where: `market.rail`: { x: [from, to], z, y (the rail), deck (the floor), n (how many), speed } in metres. Where a side is, is a pure function of the
// clock; w.market.sides = { number: { lap, hp? | at, x, down? } } remembers one that was hurt or cut until its trolley has been round. No RNG.
import { ENEMIES, PLAYER, TICK } from './defs.js';
import { emit, tryMove } from './simcore.js';

export const SIDE = Object.freeze({
  g: 26,
  half: [0.32, 0.62], // metres each way along the rail and across it
  lo: 0.3, // over the deck
  hi: 2.65,
  hook: 0.32, // the gaff between the fish and its trolley: a hit there cuts it at once
  hp: 40,
  hit: 0.95,
  dmg: 120,
  you: 10,
});
const lists = new WeakMap();
/** one object for each trolley of a map, always the same one: { gear: 'side', i } */
export function trolleys(map) {
  let l = lists.get(map);
  if (!l) lists.set(map, (l = Array.from({ length: map.market?.rail?.n ?? 0 }, (_, i) => ({ gear: 'side', i }))));
  return l;
}
/** where trolley i is at a time: { x, lap } */
export function trolleyAt(R, i, time) {
  const L = R.x[1] - R.x[0],
    s = (i * L) / R.n + R.speed * time,
    lap = Math.floor(s / L);
  return { x: R.x[0] + s - lap * L, lap };
}
/** what became of the fish it carries on this lap */
export function sideState(w, i, lap = trolleyAt(w.map.market.rail, i, w.time).lap) {
  const s = w.market?.sides?.[i];
  return s?.lap === lap ? s : null;
}
/** the side a point is inside of: { h: its trolley, cut } */
export function sideAt(w, x, y, z) {
  const R = w.map.market.rail;
  if (!R || Math.abs(z - R.z) > SIDE.half[1] || y > R.y || y < R.deck) return null;
  for (const h of trolleys(w.map)) {
    const at = trolleyAt(R, h.i, w.time),
      dx = Math.abs(x - at.x);
    if (dx > SIDE.half[0] || sideState(w, h.i, at.lap)?.at != null) continue;
    if (y > R.deck + SIDE.lo && y < R.deck + SIDE.hi) return { h, cut: false };
    if (y >= R.deck + SIDE.hi && Math.abs(z - R.z) < SIDE.hook) return { h, cut: true };
  }
  return null;
}
export function hurtSide(w, h, dmg, cut) {
  const R = w.map.market.rail,
    at = trolleyAt(R, h.i, w.time),
    s = sideState(w, h.i, at.lap),
    all = ((w.market ??= {}).sides ??= {}),
    left = cut ? 0 : (s?.hp ?? SIDE.hp) - dmg;
  if (s?.at != null) return;
  if (left > 0) {
    all[h.i] = { lap: at.lap, hp: left };
    emit(w, 'side_hit', { i: h.i, x: at.x, y: R.deck + 1.5, z: R.z });
    return;
  }
  all[h.i] = { lap: at.lap, at: w.tick, x: at.x };
  emit(w, 'side_cut', { i: h.i, x: at.x, y: R.deck + 1.5, z: R.z });
}
/** `by` = what a thing from above does to the world (market.js) */
export function updateSides(w, by) {
  const R = w.map.market.rail;
  if (!R) return;
  const p = w.player;
  // it shoulders whoever stands in its way aside, or along
  if (Math.abs(p.z - R.z) < SIDE.half[1] + PLAYER.radius && Math.abs(p.y - R.deck) < 1)
    for (const h of trolleys(w.map)) {
      const at = trolleyAt(R, h.i, w.time),
        dx = p.x - at.x,
        dz = p.z - R.z,
        ox = SIDE.half[0] + PLAYER.radius - Math.abs(dx),
        oz = SIDE.half[1] + PLAYER.radius - Math.abs(dz);
      if (ox <= 0 || oz <= 0 || sideState(w, h.i, at.lap)?.at != null) continue;
      if (ox < oz) tryMove(w, p, Math.min(ox, 0.2) * (dx < 0 ? -1 : 1), 0, PLAYER.radius);
      else tryMove(w, p, 0, Math.min(oz, 0.2) * (dz < 0 ? -1 : 1), PLAYER.radius);
    }
  for (const [i, s] of Object.entries(w.market?.sides ?? {})) {
    if (trolleyAt(R, +i, w.time).lap !== s.lap) {
      delete w.market.sides[i]; // round again, with a fresh one
      continue;
    }
    if (s.at == null || s.down != null) continue;
    const t = (w.tick - s.at) * TICK;
    if ((SIDE.g / 2) * t * t < SIDE.lo) continue;
    s.down = w.tick;
    emit(w, 'side_land', { i: +i, x: s.x, y: R.deck, z: R.z });
    by.crush({ x: s.x, z: R.z, y: R.deck }, SIDE.hit, SIDE.dmg, SIDE.you, 'side', (e) => ENEMIES[e.kind].radius);
  }
}
/** the fish a bored Marksman would shoot at from (x, z): the nearest between `from` and `to` metres off that `sees` allows, or null */
export function sport(w, x, z, from, to, sees) {
  const R = w.map.market?.rail;
  let best = null;
  for (const h of R ? trolleys(w.map) : []) {
    const at = trolleyAt(R, h.i, w.time),
      d = Math.hypot(at.x - x, R.z - z);
    if (d < from || d > to || (best && d >= best.d) || sideState(w, h.i, at.lap)?.at != null || !sees(at.x, R.z)) continue;
    best = { d, i: h.i, x: at.x, y: R.deck + 1.6, z: R.z };
  }
  return best;
}
