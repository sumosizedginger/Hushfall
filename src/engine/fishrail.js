// THE SIDES OF FISH ON THEIR RAILS (Fishmarket Rows): big as a door, they ride along the gutting deck at a walk, and up the middle aisle of the smokehouse. They stop a
// shot, the Marksman's and yours; walk behind one, or cut it down: it falls on whoever is under it. Its trolley comes round again with a fresh one.
// A map says where: `market.rail`, and more of them in `market.rails`: { x: [from, to], z, y (the rail), deck (the floor), n (how many), speed } in metres; one that
// runs north or south has { x, z: [from, to], … }. Where a side is, is a pure function of the clock; w.market.sides = { number: { lap, hp? | at, x, z?, down? } }
// remembers one that was hurt or cut until its trolley has been round. No RNG.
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
/** the rails of a market */
export const railsOf = (M) => (M?.rail ? [M.rail, ...(M.rails ?? [])] : []);
/** does it run north or south? */
export const northward = (R) => Array.isArray(R.z);
/** does a rail that runs north or south take up this cell's aisle? (the cell at the wall it comes out of is where one crosses) */
export const inLane = (map, cx, cz) =>
  (map.market?.rails ?? []).some(
    (R) => northward(R) && Math.floor(R.x / map.cell) === cx && (cz + 1) * map.cell > Math.min(...R.z) && (cz + 1) * map.cell <= Math.max(...R.z),
  );
const ends = (R) => (northward(R) ? R.z : R.x);
const lists = new WeakMap();
/** one object for each trolley of a map, always the same one: { gear: 'side', i (its number), k (its place on its own rail), R (that rail) } */
export function trolleys(map) {
  let l = lists.get(map);
  if (!l) {
    l = [];
    for (const R of railsOf(map.market)) for (let k = 0; k < R.n; k++) l.push({ gear: 'side', i: l.length, k, R });
    lists.set(map, l);
  }
  return l;
}
/** where trolley k of a rail is at a time: { x, z, lap } */
export function trolleyAt(R, k, time) {
  const [from, to] = ends(R),
    L = Math.abs(to - from),
    s = (k * L) / R.n + R.speed * time,
    lap = Math.floor(s / L),
    q = from + Math.sign(to - from) * (s - lap * L);
  return northward(R) ? { x: R.x, z: q, lap } : { x: q, z: R.z, lap };
}
const placeOf = (w, h) => trolleyAt(h.R, h.k, w.time);
/** what became of the fish trolley i of the map carries on this lap */
export function sideState(w, i, lap = placeOf(w, trolleys(w.map)[i]).lap) {
  const s = w.market?.sides?.[i];
  return s?.lap === lap ? s : null;
}
/** how far apart along the rail, and across it */
const apart = (R, dx, dz) => (northward(R) ? [dz, dx] : [dx, dz]);
const far = (R, x, z) => Math.abs(northward(R) ? x - R.x : z - R.z);
/** the side a point is inside of: { h: its trolley, cut } */
export function sideAt(w, x, y, z) {
  for (const h of trolleys(w.map)) {
    const R = h.R,
      off = far(R, x, z);
    if (off > SIDE.half[1] || y > R.y || y < R.deck) continue;
    const at = placeOf(w, h);
    if (Math.abs(apart(R, x - at.x, z - at.z)[0]) > SIDE.half[0] || sideState(w, h.i, at.lap)?.at != null) continue;
    if (y > R.deck + SIDE.lo && y < R.deck + SIDE.hi) return { h, cut: false };
    if (y >= R.deck + SIDE.hi && off < SIDE.hook) return { h, cut: true };
  }
  return null;
}
export function hurtSide(w, h, dmg, cut) {
  const R = h.R,
    at = placeOf(w, h),
    s = sideState(w, h.i, at.lap),
    all = ((w.market ??= {}).sides ??= {}),
    left = cut ? 0 : (s?.hp ?? SIDE.hp) - dmg;
  if (s?.at != null) return;
  if (left > 0) {
    all[h.i] = { lap: at.lap, hp: left };
    emit(w, 'side_hit', { i: h.i, x: at.x, y: R.deck + 1.5, z: at.z });
    return;
  }
  all[h.i] = { lap: at.lap, at: w.tick, x: at.x, ...(northward(R) ? { z: at.z } : {}) };
  emit(w, 'side_cut', { i: h.i, x: at.x, y: R.deck + 1.5, z: at.z });
}
/** it shoulders whoever stands in its way aside, or along */
function shoulder(w, h) {
  const p = w.player,
    R = h.R;
  if (far(R, p.x, p.z) >= SIDE.half[1] + PLAYER.radius || Math.abs(p.y - R.deck) >= 1) return;
  const at = placeOf(w, h),
    dx = p.x - at.x,
    dz = p.z - at.z,
    [hx, hz] = northward(R) ? [SIDE.half[1], SIDE.half[0]] : SIDE.half,
    ox = hx + PLAYER.radius - Math.abs(dx),
    oz = hz + PLAYER.radius - Math.abs(dz);
  if (ox <= 0 || oz <= 0 || sideState(w, h.i, at.lap)?.at != null) return;
  if (ox < oz) tryMove(w, p, Math.min(ox, 0.2) * (dx < 0 ? -1 : 1), 0, PLAYER.radius);
  else tryMove(w, p, 0, Math.min(oz, 0.2) * (dz < 0 ? -1 : 1), PLAYER.radius);
}
/** `by` = what a thing from above does to the world (market.js) */
export function updateSides(w, by) {
  const all = trolleys(w.map);
  for (const h of all) shoulder(w, h);
  for (const [i, s] of Object.entries(w.market?.sides ?? {})) {
    const h = all[+i],
      R = h.R;
    if (placeOf(w, h).lap !== s.lap) {
      delete w.market.sides[i]; // round again, with a fresh one
      continue;
    }
    if (s.at == null || s.down != null) continue;
    const t = (w.tick - s.at) * TICK;
    if ((SIDE.g / 2) * t * t < SIDE.lo) continue;
    s.down = w.tick;
    const z = s.z ?? R.z;
    emit(w, 'side_land', { i: +i, x: s.x, y: R.deck, z });
    by.crush({ x: s.x, z, y: R.deck }, SIDE.hit, SIDE.dmg, SIDE.you, 'side', (e) => ENEMIES[e.kind].radius);
  }
}
/** the fish a bored Marksman would shoot at from (x, z): the nearest between `from` and `to` metres off that `sees` allows, or null */
export function sport(w, x, z, from, to, sees) {
  let best = null;
  for (const h of trolleys(w.map)) {
    const at = placeOf(w, h),
      d = Math.hypot(at.x - x, at.z - z);
    if (d < from || d > to || (best && d >= best.d) || sideState(w, h.i, at.lap)?.at != null || !sees(at.x, at.z)) continue;
    best = { d, i: h.i, x: at.x, y: h.R.deck + 1.6, z: at.z };
  }
  return best;
}
/** where the fish a Marksman follows is now, and whether it still hangs there: { x, z, gone } */
export function sportAt(w, i) {
  const at = placeOf(w, trolleys(w.map)[i]);
  return { x: at.x, z: at.z, gone: sideState(w, i, at.lap)?.at != null };
}
/** what is wrong with a map's rails */
export function railErrors(M) {
  const num = (a) => Array.isArray(a) && a.length === 2 && a.every(Number.isFinite) && a[0] !== a[1],
    ok = (R) =>
      !!R &&
      (northward(R) ? num(R.z) && Number.isFinite(R.x) : num(R.x) && Number.isFinite(R.z)) &&
      [R.y, R.deck].every(Number.isFinite) &&
      R.n >= 1 &&
      R.speed > 0 &&
      Math.abs(ends(R)[1] - ends(R)[0]) / R.n > SIDE.half[0] * 3;
  if (M.rails && !M.rail) return ['market.rails: the first one is market.rail'];
  return railsOf(M).every(ok) ? [] : ['market.rail: { x: [from, to], z, y, deck, n, speed } or { x, z: [from, to], … }, and room between two sides'];
}
/** does a side of fish hang between two points of one floor? For the eyes: what walks behind one is out of your sight (gaze.js) */
export function fishBetween(w, y, x0, z0, x1, z1) {
  for (const h of trolleys(w.map)) {
    if (Math.abs(h.R.deck - y) > 1) continue;
    const at = placeOf(w, h);
    if (sideState(w, h.i, at.lap)?.at != null) continue;
    const half = northward(h.R) ? [SIDE.half[1], SIDE.half[0]] : SIDE.half;
    let [t0, t1] = [0, 1];
    for (const [a, d, c, r] of [
      [x0, x1 - x0, at.x, half[0]],
      [z0, z1 - z0, at.z, half[1]],
    ])
      // prettier-ignore
      if (Math.abs(d) < 1e-9) t1 = Math.abs(a - c) < r ? t1 : -1;
      else {
        const [p, q] = [(c - r - a) / d, (c + r - a) / d];
        t0 = Math.max(t0, Math.min(p, q));
        t1 = Math.min(t1, Math.max(p, q));
      }
    if (t0 < t1) return true;
  }
  return false;
}
