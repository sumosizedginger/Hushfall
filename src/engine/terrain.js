// Terrain queries for the sim: floor height (static per cell, or a moving sector), ceiling, floor effects.
// Everything takes the world `w` because sector heights are sim state. A map with no terrain layers and no sectors is "flat": every
// query short-circuits to 0, so Gate 1 maps and frozen test fixtures behave exactly as before.
import { STEP, FX, LOWG, TIDE, MOVE } from './defs.js';
import { sporeOnAt } from './breath.js';
import { deepens, waterAt, waterNow } from './tide.js';
import { carDeckY } from './cars.js';
import { deckY } from './ferry.js';
import { hutAt } from './huts.js';

const isFlat = (m) => m.flat && m.sectors.length === 0;

/** floor height of a cell right now (metres): the sector's current height if it belongs to one, else the map's static height */
export function cellFloor(w, cx, cz) {
  const m = w.map;
  if (m.hasVoid && m.kind(cx, cz) === 'void') return -LOWG.voidDepth; // open sky has no floor to speak of
  if (m.sectors.length) {
    const si = m.sectorAt(cx, cz);
    if (si >= 0 && w.sectors?.[si]) return w.sectors[si].h;
  }
  return m.flat ? 0 : m.floor(cx, cz);
}
export function floorAt(w, x, z) {
  const m = w.map;
  if (w.freight) return -2; // over the water, on the line (freight.js)
  if (isFlat(m)) return 0;
  const f = cellFloor(w, Math.floor(x / m.cell), Math.floor(z / m.cell));
  if (w.ride) return Math.max(f, deckY(w, x, z)); // the ferry under way (castoff.js)
  return m.cars.length ? Math.max(f, carDeckY(m, w.time, x, z)) : f;
}

/**
 * where an actor of radius r standing at (x,z) rests: the highest floor its footprint touches (centre + four edge points), like a Doom sector overlap
 */
export function groundAt(w, x, z, r) {
  const m = w.map;
  if (isFlat(m)) return 0;
  const S = m.cell,
    cars = m.cars.length;
  let g = cellFloor(w, Math.floor(x / S), Math.floor(z / S));
  if (w.ride) g = Math.max(g, deckY(w, x, z));
  if (cars) g = Math.max(g, carDeckY(m, w.time, x, z));
  for (const [dx, dz] of [
    [r, 0],
    [-r, 0],
    [0, r],
    [0, -r],
  ]) {
    g = Math.max(g, cellFloor(w, Math.floor((x + dx) / S), Math.floor((z + dz) / S)));
    if (cars) g = Math.max(g, carDeckY(m, w.time, x + dx, z + dz));
  }
  return g;
}
/** highest floor under the footprint that is NOT a step too high: used to decide whether a move is blocked by a ledge */
export function tooHigh(w, o, x, z, r) {
  const m = w.map;
  if (isFlat(m)) return false;
  const S = m.cell;
  let y0 = o.y ?? 0;
  // a hop may mount a ledge STEP + climb high at most, however high the arc has carried the feet (defs.js MOVE.jump.climb)
  // (a map with `leaps`: or as high as where it began. Under a leap from one pier to the next lies the bottom of the well, and measured from there every pier is a wall)
  if (o.air?.jump) y0 = Math.min(y0, Math.max(groundAt(w, o.x, o.z, r) + MOVE.jump.climb, m.leaps ? o.air.from : -Infinity));
  const cars = m.cars.length;
  for (const [dx, dz] of [
    [0, 0],
    [r, 0],
    [-r, 0],
    [0, r],
    [0, -r],
  ]) {
    let f = cellFloor(w, Math.floor((x + dx) / S), Math.floor((z + dz) / S));
    if (cars) f = Math.max(f, carDeckY(m, w.time, x + dx, z + dz));
    if (f - y0 > STEP + 1e-6) return true;
  }
  return false;
}
/** ceiling above sea level at a point: the interior cell's ceiling, or Infinity in the open */
export function ceilingAt(w, x, z) {
  if (w.freight) return Infinity;
  const m = w.map,
    cx = Math.floor(x / m.cell),
    cz = Math.floor(z / m.cell),
    k = m.kind(cx, cz);
  if (m.huts && hutAt(m, cx, cz)) return Infinity; // (its roof is where it is: huts.js)
  return k === 'floor' || k === 'door' || k === 'secret' ? m.ceilingAt(cx, cz) : Infinity;
}
/** the floor-effect char under a point ('w' | 'x' | null) */
export function fxAt(w, x, z) {
  const m = w.map;
  if (!m.fxRows && !m.tide) return null;
  const cx = Math.floor(x / m.cell),
    cz = Math.floor(z / m.cell),
    c = m.fxRows ? m.fx(cx, cz) : null,
    base = c && FX[c]?.pulse && !sporeOnAt(m, cx, cz, w.time) ? null : c; // a spore bed does nothing while it is dormant (breath.js)
  return base || (m.tide && tideWet(w, cx, cz) ? 'w' : base); // the tide wets every walkable cell whose floor is under the water
}
/** is this cell under the tide right now (a walkable cell only: a wall, a door and the void are never flooded) */
export function tideWet(w, cx, cz) {
  const m = w.map,
    k = m.kind(cx, cz),
    r = m.tide.rect;
  return (
    (k === 'floor' || k === 'outdoor') && (!r || (cx >= r[0] && cx <= r[2] && cz >= r[1] && cz <= r[3])) && cellFloor(w, cx, cz) < waterAt(w, cx, cz) - TIDE.wet
  );
}
/** the water level as the feet know it, in steps of a quarter of a metre: a field of nav.js is good for as long as this stands still */
export const deepStep = (w) => (deepens(w.map) ? Math.round(waterNow(w) * 4) : 0);
/** water nobody can wade (only on a map with a plug, tide.js): a wall for whoever walks, until it has gone */
export function deepAt(w, cx, cz) {
  const m = w.map,
    r = m.tide?.rect;
  if (!deepens(m) || (r && (cx < r[0] || cx > r[2] || cz < r[1] || cz > r[3]))) return false;
  const k = m.kind(cx, cz);
  return (k === 'floor' || k === 'outdoor') && cellFloor(w, cx, cz) < deepStep(w) / 4 - TIDE.deep;
}
export const fxSpeed = (c) => (c ? (FX[c]?.speed ?? 1) : 1);
