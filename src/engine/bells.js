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

/** is this point above the roofs, on a map where that matters? */
export const overRoofs = (map, y) => map.targets.length > 0 && y > (map.targets[0].sky ?? TARGET.sky); // (`sky`: a hill's streets are higher than a quay's roofs)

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
