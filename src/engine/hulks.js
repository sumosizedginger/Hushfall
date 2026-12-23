// THE BOATS GO DOWN (the owner, F9, 2026-12-23: "Shot a boat with a flare, that should cause the boats to sink"). On a map that says `smash: true` the
// moored boats of its scenery are solid to the player's shots: a flare against the hull holes one, shot takes a few volleys. She is out of the way of
// every shot from the moment she is holed; the picture then takes her down (render/sinking.js).
// Plain data in the world, made by the first hit: w.smash.boats = { index in map.scenery: { hp } or { at: the tick she was holed } }. No RNG.
import { emit } from './simcore.js';
import * as DM from './dmath.js';

/** her hull, her wheelhouse and her sail as boxes in her own space (props_quay.js quayBoat): [x0, x1, y0, y1, half width, z of the middle] */
const BOXES = [
  [-3.9, 4.1, -0.5, 1.05, 1.2, 0],
  [-2.75, -0.75, 1.05, 2.25, 0.78, 0],
];
const SAIL = [-0.95, 2.1, 1.6, 5.4, 0.34, 0.42];
export const HULK = { hp: 150, blast: 2, afloat: -0.35 };

const lists = new WeakMap();
/** the boats of a map that can sink: [{ i, x, y, z, c, s, boxes }] */
export function boatsOf(map) {
  let l = lists.get(map);
  if (!l) {
    l = [];
    if (map.smash)
      (map.scenery ?? []).forEach((sc, i) => {
        if (sc.kind !== 'boat') return;
        const yaw = sc.yaw ?? 0;
        // (the first boat of a harbour has her sail set)
        l.push({ i, x: sc.x, y: HULK.afloat + (sc.y ?? 0), z: sc.z, c: DM.cos(yaw), s: DM.sin(yaw), boxes: l.length % 2 ? BOXES : [...BOXES, SAIL] });
      });
    lists.set(map, l);
  }
  return l;
}
export const sunkAt = (w, i) => w.smash?.boats?.[i]?.at ?? null;
/** how far the point is from her (0 = inside) */
function gap(b, x, y, z) {
  const dx = x - b.x,
    dz = z - b.z,
    lx = dx * b.c - dz * b.s,
    lz = dx * b.s + dz * b.c,
    ly = y - b.y;
  let best = Infinity;
  for (const [x0, x1, y0, y1, half, mid] of b.boxes) {
    // the hull narrows to the bow
    const wide = mid === 0 && x1 > 3 && lx > 1 ? half * Math.max(0.1, 1 - (lx - 1) / 3.6) : half;
    best = Math.min(best, Math.hypot(Math.max(0, x0 - lx, lx - x1), Math.max(0, y0 - ly, ly - y1), Math.max(0, Math.abs(lz - mid) - wide)));
  }
  return best;
}
/** the boat afloat at this point, or null */
export function boatAt(w, x, y, z) {
  for (const b of boatsOf(w.map)) if (Math.abs(x - b.x) < 4.5 && Math.abs(z - b.z) < 4.5 && sunkAt(w, b.i) == null && gap(b, x, y, z) === 0) return b;
  return null;
}
export function hurtBoat(w, b, dmg, x, y, z) {
  if (!(dmg > 0) || sunkAt(w, b.i) != null) return false;
  const all = ((w.smash ??= { hp: {}, gone: [] }).boats ??= {}),
    left = (all[b.i]?.hp ?? HULK.hp) - dmg;
  all[b.i] = left > 0 ? { hp: left } : { at: w.tick };
  if (left <= 0) emit(w, 'boat_sink', { i: b.i, x, y, z });
  return left <= 0;
}
/** a burst of the player's */
export function blastBoats(w, x, y, z, def) {
  for (const b of boatsOf(w.map)) {
    if (sunkAt(w, b.i) != null) continue;
    const d = gap(b, x, y, z);
    if (d < def.splash) hurtBoat(w, b, HULK.blast * (def.splashDamage * (1 - d / def.splash) + def.direct), x, y, z);
  }
}
/** a saved `boats` the map could have made */
export function boatErrors(map, boats, tick) {
  if (boats === undefined) return [];
  if (!boats || typeof boats !== 'object' || Array.isArray(boats)) return ['the sunken boats are damaged'];
  for (const [i, v] of Object.entries(boats)) {
    if (!boatsOf(map).some((b) => String(b.i) === i) || !v || typeof v !== 'object') return ['an unknown sunken boat'];
    const ok = 'at' in v ? Number.isInteger(v.at) && v.at >= 0 && v.at <= tick && !('hp' in v) : v.hp > 0 && v.hp <= HULK.hp;
    if (!ok) return ['an impossible sunken boat'];
  }
  return [];
}
