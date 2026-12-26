// THE GREAT BELL as a thing in the sky (Marrow Quay): a landmark far above the walls that every gun can reach. A map lists it as `targets`:
// { id, at: [cx, cz], y, r }. Nobody brings it down (the owner, 2026-12-22; the end of the game may have a word on that): a shot clanks off it,
// and where the map has the law of the bell (podbell.js) it answers a shot by ringing.
// What its ringing MEANS is podbell.js. Only a map that lists one carries `w.targets`, so every other world is byte for byte what it was.
// A gun's own range does not apply, and a shot that has cleared the roofs flies over them: walls have no top in the simulation, because nothing else
// in the game is aimed at from outside and above.
import { emit } from './simcore.js';

export const TARGET = {
  reach: 90, // metres a hitscan shot carries to a target
  sky: 7, // above this a shot is over the roofs of the map
  gap: 0.4, // seconds between two strikes that count (a shotgun's nine pellets, a rivet gun's stream, are one)
};

/** the state a world starts with: when it was last struck and last rang */
export const makeTargets = (map) => Object.fromEntries(map.targets.map((t) => [t.id, { at: -9, toll: -9 }]));

const tops = new WeakMap();
/** how high each square stands, as levelmesh.js draws it: a room to its ceiling, a street to the top of a wall beside it, and a wall to the highest of the squares it touches */
function wallTops(map) {
  if (tops.has(map)) return tops.get(map);
  const T = new Float32Array(map.w * map.h),
    roof = (x, z) => {
      const k = map.kind(x, z);
      return k === 'wall' ? 0 : k === 'floor' || k === 'door' || k === 'secret' ? map.ceilingAt(x, z) : map.floor(x, z) + map.ceiling;
    };
  for (let z = 0; z < map.h; z++)
    for (let x = 0; x < map.w; x++)
      T[z * map.w + x] = map.kind(x, z) === 'wall' ? Math.max(roof(x + 1, z), roof(x - 1, z), roof(x, z + 1), roof(x, z - 1)) : roof(x, z);
  for (const {
    rect: [a, b, c, d],
    ridge,
  } of map.huts ?? [])
    for (let z = b; z <= d; z++) T.fill(ridge, z * map.w + a, z * map.w + c + 1);
  tops.set(map, T);
  return T;
}

/** a place with a roof over it, or in a wall: not under the open sky */
const covered = (map, x, z) => map.kind(Math.floor(x / map.cell), Math.floor(z / map.cell)) !== 'outdoor';
/**
 * is the point `at` above the roofs, on a map where that matters? `from`, the point the shot was at just before; both { x, y, z }. A shot in a ROOM is under its ceiling, however
 * high up the room is: the shop of the chandlery stands on the eighth metre, and every flare fired in there went through the walls (the owner, 2026-12-25). `was` = it was over the roofs
 * already: then a wall under it is only a roof's edge; else a wall is a wall, and whoever fires with the muzzle against one hits it. Where a target says `hill`, the
 * streets climb higher than the roofs further down, and every wall counts at its own height (wallTops)
 */
export function overRoofs(map, at, from = null, was = false) {
  if (!map.targets.length) return false;
  if (map.targets[0].hill) {
    const T = wallTops(map),
      top = (q) => T[Math.floor(q.z / map.cell) * map.w + Math.floor(q.x / map.cell)] ?? 0;
    return at.y > top(at) && (was || !from || !covered(map, from.x, from.z) || from.y > top(from)); // (out of a room only over its own ceiling)
  }
  if (at.y <= TARGET.sky) return false;
  if (!from || !covered(map, from.x, from.z)) return true;
  const c = [Math.floor(from.x / map.cell), Math.floor(from.z / map.cell)];
  return map.kind(...c) === 'wall' ? was : from.y > map.ceilingAt(...c); // (over a roof it is out there already)
}

/** the target a point is inside of, or null */
export const targetAt = (w, x, y, z) => w.map.targets.find((t) => (x - t.x) ** 2 + (y - t.y) ** 2 + (z - t.z) ** 2 <= t.r * t.r) ?? null;

/** how far along a unit ray from (x, y, z) the first target is: { t, dist } or null */
export function targetOnRay(w, x, y, z, f) {
  let best = null;
  for (const t of w.map.targets) {
    const dx = t.x - x,
      dy = t.y - y,
      dz = t.z - z,
      along = dx * f[0] + dy * f[1] + dz * f[2],
      off = dx * dx + dy * dy + dz * dz - along * along;
    if (along <= 0 || off > t.r * t.r) continue;
    const dist = along - Math.sqrt(t.r * t.r - off);
    if (dist <= TARGET.reach && (!best || dist < best.dist)) best = { t, dist };
  }
  return best;
}

/** a shot reached it: a clank (podbell.js hears it and may ring) */
export function strikeTarget(w, t) {
  const s = w.targets[t.id];
  if (w.time - s.at < TARGET.gap) return;
  s.at = w.time;
  emit(w, 'bell_clank', { id: t.id, x: t.x, y: t.y, z: t.z });
}

/** a saved world's targets are sane: [] or the reasons */
export function targetErrors(map, saved) {
  const bad = [];
  for (const t of map?.targets ?? []) {
    const s = saved?.[t.id];
    if (!s || ![s.at, s.toll].every(Number.isFinite)) bad.push('target ' + t.id + ' has a bad value');
  }
  return bad;
}

/** checks src.targets */
export function targetRules(src, err) {
  const ids = new Set();
  for (const [i, t] of (src.targets || []).entries()) {
    const tag = `target #${i} (${t?.id})`;
    if (!t?.id || ids.has(t.id)) err(`${tag}: missing or duplicate id`);
    ids.add(t?.id);
    if (!Array.isArray(t?.at) || t.at.length !== 2 || !t.at.every(Number.isFinite)) err(`${tag}: at must be [cx, cz]`);
    if (!(t?.y > 0 && t.y <= 60) || !(t?.r >= 0.5 && t.r <= 10)) err(`${tag}: y must be in (0, 60] and r in [0.5, 10] metres`);
  }
}
/** a trigger's `after:<trigger>:<seconds>`: only a map with a landmark keeps the time a trigger fired */
export function afterRules(wn, tag, err, src) {
  const m = /^after:([A-Za-z0-9_-]+):([0-9.]+)$/.exec(wn);
  if (!m || !src.targets?.length || !(src.triggers || []).some((q) => q.id === m[1]))
    err(`${tag}: '${wn}' must be after:<trigger>:<seconds>, on a map with targets`);
}
