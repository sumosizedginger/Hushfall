// SHOOTABLE LANDMARKS (Marrow Quay's bell): a thing far above the walls that every gun can ring. A map lists them as `targets`:
// { id, at: [cx, cz], y, r, hits }. Each shot counts and the last one brings it down; nothing in the level waits for it. Only a map that lists one carries `w.targets`, so every other world is byte for byte what it was.
// A gun's own range does not apply (a shotgun that cannot answer the bell is a broken promise), and a shot that has cleared the roofs flies over them:
// walls have no top in the simulation, because nothing else in the game is aimed at from outside and above.
import { emit } from './simcore.js';

export const TARGET = {
  reach: 90, // metres a hitscan shot carries to a target
  sky: 7, // above this a shot is over the roofs of the map
  gap: 0.4, // seconds between two strikes that count (a shotgun's nine pellets, a rivet gun's stream, are one)
};

/** the state a world starts with: when it was last struck and last tolled, how often, and when it fell */
export const makeTargets = (map) => Object.fromEntries(map.targets.map((t) => [t.id, { hits: 0, at: -9, toll: -9, fell: null }]));

/** is this point above the roofs, on a map where that matters? */
export const overRoofs = (map, y) => map.targets.length > 0 && y > TARGET.sky;

/** the standing target a point is inside of, or null */
export function targetAt(w, x, y, z) {
  for (const t of w.map.targets) if (w.targets[t.id].fell === null && (x - t.x) ** 2 + (y - t.y) ** 2 + (z - t.z) ** 2 <= t.r * t.r) return t;
  return null;
}

/** how far along a unit ray from (x, y, z) the first standing target is: { t, dist } or null */
export function targetOnRay(w, x, y, z, f) {
  let best = null;
  for (const t of w.map.targets) {
    if (w.targets[t.id].fell !== null) continue;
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

/** a shot reached it */
export function strikeTarget(w, t) {
  const s = w.targets[t.id];
  if (s.fell !== null || w.time - s.at < TARGET.gap) return;
  s.at = w.time;
  const where = { id: t.id, x: t.x, y: t.y, z: t.z };
  s.hits++;
  if (s.hits >= t.hits) {
    s.fell = w.time;
    emit(w, 'bell_down', where);
  } else emit(w, 'bell_crack', { ...where, left: t.hits - s.hits });
}

/** the bell rings by itself (a map's `toll` action) */
export function tollTarget(w, id) {
  const t = w.map.targets.find((q) => q.id === id),
    s = w.targets?.[id];
  if (!t || !s || s.fell !== null) return;
  s.toll = w.time;
  emit(w, 'bell_toll', { id, x: t.x, y: t.y, z: t.z });
}

/** a saved world's targets are sane: [] or the reasons */
export function targetErrors(map, saved) {
  if (!map?.targets?.length) return [];
  const bad = [];
  for (const t of map.targets) {
    const s = saved?.[t.id];
    if (!s || typeof s !== 'object') bad.push('target ' + t.id + ' missing');
    else if (![s.hits, s.at, s.toll].every(Number.isFinite) || !(s.fell === null || Number.isFinite(s.fell)) || s.hits < 0 || s.hits > t.hits)
      bad.push('target ' + t.id + ' has a bad value');
  }
  return bad;
}

// ---- what a map file may say about a landmark (called by mapformat.js) ----
/** `toll` sounds it, `gaze` turns a group to face it, `stagger` stuns everyone awake, `hush` ends the score */
export const BELL_ACTIONS = ['toll', 'gaze', 'stagger', 'hush'];

/** checks src.targets and returns their ids */
export function targetRules(src, err) {
  const ids = new Set();
  for (const [i, t] of (src.targets || []).entries()) {
    const tag = `target #${i} (${t?.id})`;
    if (!t?.id || ids.has(t.id)) err(`${tag}: missing or duplicate id`);
    ids.add(t?.id);
    if (!Array.isArray(t?.at) || t.at.length !== 2 || !t.at.every(Number.isFinite)) err(`${tag}: at must be [cx, cz]`);
    if (!(t?.y > 0 && t.y <= 60) || !(t?.r >= 0.5 && t.r <= 10)) err(`${tag}: y must be in (0, 60] and r in [0.5, 10] metres`);
    if (!(Number.isInteger(t?.hits) && t.hits >= 1 && t.hits <= 20)) err(`${tag}: hits must be a whole number from 1 to 20`);
  }
  return ids;
}

export function bellActionRules(k, v, tag, err, ids, groups) {
  if (k === 'toll' && !ids.has(v)) err(`${tag}: toll refers to unknown target '${v}'`);
  if (k === 'gaze' && (!ids.has(v?.target) || !groups.has(v?.group))) err(`${tag}: gaze needs {target, group} that exist`);
  if (k === 'stagger' && !(v > 0 && v <= 10)) err(`${tag}: stagger must be in (0, 10] seconds`);
  if (k === 'hush' && v !== true) err(`${tag}: hush must be true`);
}

export const isBellWhen = (wn) => /^(after|fell|hits):/.test(wn);
export function bellWhenRules(wn, tag, err, ids, triggers) {
  if (wn.startsWith('after:')) {
    const m = /^after:([A-Za-z0-9_-]+):([0-9.]+)$/.exec(wn);
    if (!m || !ids.size || !triggers.some((q) => q.id === m[1])) err(`${tag}: '${wn}' must be after:<trigger>:<seconds>, on a map with targets`);
    return;
  }
  if (!ids.has(wn.split(':')[1])) err(`${tag}: unknown target in '${wn}'`);
  if (wn.startsWith('hits:') && !(Number(wn.split(':')[2]) >= 1)) err(`${tag}: '${wn}' must be hits:<target>:<count>`);
}
