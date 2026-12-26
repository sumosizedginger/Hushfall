// THE LAMPS OF THE HILL (level 5). Dead street lamps, each with a pane a flare can find: hit by one, or caught in its burst, it burns for the rest of the level.
// Nobody makes the player do it, nothing is counted on the screen and nothing is given for it, but that far down in the town somebody answers each with a window
// (the picture: render/hillview.js). At the top stands the beacon. A flare lights it, or a hand (it is a switch of the map as well), and every pod that still hangs
// goes grey: nobody comes out of it any more.
// A map says `hill: { lamps: [[x, y, z], ...] (metres, the middle of the pane), beacon: [x, y, z], switch: '<id>' }`. Plain data: w.hill = { lit: { place: tick }, beacon: tick }.
import { emit } from './simcore.js';
import { mapPods } from './pods.js';
import { activateSwitch } from './script.js';

// metres round a pane or the basket that a flare has to find; how far its burst reaches; and the same for the beacon: from close by you shoot steeply up, and its
// legs stop the flare three or four metres short of the basket (10 of 16 flares aimed dead at it did nothing)
export const WICK = Object.freeze({ pane: 0.55, basket: 1.5, burst: 2.6, legs: 4.4 });
const dist = (p, x, y, z) => Math.hypot(p[0] - x, p[1] - y, p[2] - z);
const dark = (w, i) => w.hill?.lit?.[i] === undefined;

/** does a flare on its way meet something here that wants lighting? */
export function wickAt(w, x, y, z) {
  const H = w.map.hill;
  return !!H && (H.lamps.some((p, i) => dark(w, i) && dist(p, x, y, z) < WICK.pane) || (w.hill?.beacon === undefined && dist(H.beacon, x, y, z) < WICK.basket));
}
/** the dead lamp the crosshair is on (or the basket): how far off, or 0. A flare is led to it as to the bell (weapons.js towardCrosshair) */
export function wickAhead(w, eye, aim, max = 60) {
  const H = w.map.hill;
  let best = 0;
  const on = (p, r) => {
    const far = (p[0] - eye[0]) * aim[0] + (p[1] - eye[1]) * aim[1] + (p[2] - eye[2]) * aim[2];
    if (far > 1.5 && far < max && dist(p, eye[0] + aim[0] * far, eye[1] + aim[1] * far, eye[2] + aim[2] * far) < r && !(best && best < far)) best = far;
  };
  if (!H) return 0;
  H.lamps.forEach((p, i) => dark(w, i) && on(p, WICK.pane));
  if (w.hill?.beacon === undefined) on(H.beacon, WICK.basket);
  return best;
}
/** the dead lamp whose post is within reach of the player's hand, in front: its place in the list, or -1 */
export function lampInReach(w, fx, fz) {
  const p = w.player;
  return (w.map.hill?.lamps ?? []).findIndex((q, i) => {
    const [dx, dz] = [q[0] - p.x, q[2] - p.z],
      d = Math.hypot(dx, dz);
    return dark(w, i) && d < 2.4 && Math.abs(q[1] - p.y - 3.3) < 1.6 && (dx * fx + dz * fz) / (d || 1) > 0.5;
  });
}
/** a flare bursts: what is near enough takes the fire */
export function kindle(w, x, y, z) {
  const H = w.map.hill;
  if (!H) return;
  H.lamps.forEach((p, i) => {
    if (!dark(w, i) || dist(p, x, y, z) > WICK.burst) return;
    ((w.hill ??= {}).lit ??= {})[i] = w.tick;
    emit(w, 'lamp_lit', { i, n: Object.keys(w.hill.lit).length, of: H.lamps.length, x: p[0], y: p[1], z: p[2] });
  });
  if (dist(H.beacon, x, y, z) < WICK.legs) lightBeacon(w);
}
export function lightBeacon(w) {
  const H = w.map.hill,
    sw = w.map.switches.find((s) => s.id === H.switch);
  if (w.hill?.beacon !== undefined) return;
  (w.hill ??= {}).beacon = w.tick;
  let n = 0;
  for (const q of mapPods(w.map)) {
    if ((w.pods?.[q.key]?.open ?? null) !== null) continue;
    (w.pods ??= {})[q.key] = { stir: w.time, due: w.time, open: w.time, out: q.n, grey: true };
    n++;
  }
  emit(w, 'beacon_lit', { x: H.beacon[0], y: H.beacon[1], z: H.beacon[2], lamps: Object.keys(w.hill.lit ?? {}).length, pods: n });
  if (sw && !w.switchState[sw.id]?.used) activateSwitch(w, sw);
}
/** one tick: somebody lit it by hand */
export function updateHill(w) {
  if (w.map.hill && w.hill?.beacon === undefined && w.switchState[w.map.hill.switch]?.used) lightBeacon(w);
}

const point = (p) => Array.isArray(p) && p.length === 3 && p.every(Number.isFinite);
/** what is wrong with a map source's `hill` */
export function hillRules(src) {
  const H = src.hill;
  if (H === undefined) return [];
  if (!H || !Array.isArray(H.lamps) || !H.lamps.every(point) || !point(H.beacon))
    return ['hill: { lamps: [[x, y, z], ...], beacon: [x, y, z], switch }, in metres'];
  const sw = (src.entities ?? []).find((e) => e.type === 'switch' && e.id === H.switch);
  return sw?.once ? [] : [`hill: '${H.switch}' must be a switch that works once: the hand that lights the beacon`];
}
/** a saved hill the map could have made */
export function hillErrors(map, s, tick) {
  if (s === undefined) return [];
  const when = (t) => Number.isInteger(t) && t >= 0 && t <= tick,
    lit = s?.lit ?? {};
  const ok = !!map.hill && s && typeof s === 'object' && (s.beacon === undefined || when(s.beacon)) && typeof lit === 'object' && !Array.isArray(lit);
  return ok && Object.entries(lit).every(([i, t]) => map.hill.lamps[Number(i)] && when(t)) ? [] : ['impossible lamps on the hill'];
}
