// THE TIDE (drop B, E12; design/ACTD.md section 2: used by the Last Tide, C2M28): the water level of the whole map as a pure function of the sim
// clock, like breath.js, platforms.js, loads.js and belts.js, so a save, a replay and a route bot need
// nothing stored. A map's `tide: { levels: [[t, h], ...], loop? }` is a polyline in time: the level (metres) is linear between the points, holds the
// first point's before the start and the last point's after the end; with `loop` the clock wraps. A walkable cell
// whose floor is under the level is WET (terrain.js fxAt returns the wading effect 'w'), and the view draws a sea at that height. A map with no
// `tide` has `map.tide === null` and never reaches any of this.

// THE PLUG (the Drowned Chandlery, level 4): with `tide: { levels, plug: { hook: [x, y, z], switch } }` that clock does not start with the level. It starts when the
// hook is hit (plug.js): w.plug = { at: the tick }. Before that the water stands at the first level. On such a map water deeper than TIDE.deep is no floor for
// anybody who walks (terrain.js deepAt), and what flies stays over it.
// And a hollow in the floor may keep its own (`keep: [{ rect: [x0, z0, x1, z1], y }]`): inside it the water never stands lower than `y`. Too shallow to stop anybody.
import { TICK } from './defs.js';

/** the water level of a world right now */
export const waterNow = (w) => tideLevel(w.map, tideClock(w));
/** what a map's water goes by: the sim clock, the time since its plug was pulled, or a clock that a deed set going (springtide.js) */
export const tideClock = (w) => (w.map.tide?.plug ? drained(w) : w.map.tide?.turn ? turned(w) : w.time);
/** water one can be out of one's depth in: a wall for whoever walks (terrain.js deepAt) */
export const deepens = (map) => !!(map.tide?.plug || map.tide?.turn);
/** the hollow that keeps its water at a cell, or undefined */
export const keptAt = (map, cx, cz) => map.tide?.keep?.find(({ rect: r }) => cx >= r[0] && cx <= r[2] && cz >= r[1] && cz <= r[3]);
/** the same at one cell: a hollow that keeps its water never stands lower than that */
export const waterAt = (w, cx, cz) => Math.max(waterNow(w), keptAt(w.map, cx, cz)?.y ?? -Infinity);
/** seconds since the plug was pulled, 0 before it */
export const drained = (w) => (w.plug ? (w.tick - w.plug.at) * TICK : 0);

/** seconds on the clock of a tide that turns, 0 before it runs */
export const turned = (w) => (w.turn ? (w.tick - w.turn.at) * TICK : 0);

/** the water level in metres at time t (-Infinity for a map with no tide: nothing is ever under it) */
export function tideLevel(map, t) {
  const T = map.tide;
  if (!T) return -Infinity;
  const L = T.levels,
    tt = T.loop ? ((t % T.loop) + T.loop) % T.loop : t;
  if (tt <= L[0][0]) return L[0][1];
  for (let i = 1; i < L.length; i++)
    if (tt <= L[i][0]) {
      const [t0, h0] = L[i - 1],
        [t1, h1] = L[i];
      return h0 + ((h1 - h0) * (tt - t0)) / (t1 - t0);
    }
  return L[L.length - 1][1];
}
/** the level and how it is moving: `rate` in m/s (positive = rising), `next` the seconds until the rate changes (Infinity once it holds for good) */
export function tideState(map, t) {
  const T = map.tide;
  if (!T) return { level: -Infinity, rate: 0, next: Infinity };
  const L = T.levels,
    tt = T.loop ? ((t % T.loop) + T.loop) % T.loop : t,
    level = tideLevel(map, t);
  if (tt >= L[L.length - 1][0]) return { level, rate: 0, next: T.loop ? T.loop - tt : Infinity };
  for (let i = 1; i < L.length; i++)
    if (tt < L[i][0]) {
      const [t0, h0] = L[i - 1],
        [t1, h1] = L[i];
      return { level, rate: (h1 - h0) / (t1 - t0), next: t1 - tt };
    }
  return { level, rate: 0, next: Infinity };
}
