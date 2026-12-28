// What this player has done, across every campaign run: the best on each map at each difficulty, the challenges met, the documents found. It is kept
// apart from the saves: a new game does not forget it.
// Pure: the shell reads and writes the storage. It drives the levels page.
import { RANK, leanRun } from '../engine/progress.js';
import { foundOf } from './totals.js';

const KEY = 'hushfall.profile';
export const PROFILE_VERSION = 1;
export const DIFFS = ['easy', 'normal', 'hard'];
/** the marks a run can earn on a level: the name, and after the colon what it asks */
export const CHALLENGES = {
  allSecrets: 'Every secret: in one run',
  allKills: 'Every creature: all of them, with no pod left shut',
  underPar: 'Under par: quicker than the par time',
  gold: 'Gold time: seven tenths of par',
  noDamage: 'Untouched: no damage taken',
  lean: 'Lean: a third of the supplies, or less',
};
export const markName = (k) => CHALLENGES[k].split(':')[0];
/** the gold time of a level, in seconds */
export const goldOf = (par) => par * RANK.time[0][0];
const RANKS = ['C', 'B', 'A', 'S'];
export const defaultProfile = () => ({ version: PROFILE_VERSION, maps: {} });
const num = (x) => (Number.isFinite(x) && x >= 0 ? x : 0);

export function sanitizeProfile(raw) {
  const out = defaultProfile();
  if (!raw || raw.version !== PROFILE_VERSION || typeof raw.maps !== 'object' || !raw.maps) return out;
  if (raw.again && Array.isArray(raw.again.weapons) && raw.again.weapons.every((w) => typeof w === 'string'))
    out.again = {
      weapons: raw.again.weapons,
      mods: raw.again.mods && typeof raw.again.mods === 'object' ? raw.again.mods : {},
      upgrades: raw.again.upgrades && typeof raw.again.upgrades === 'object' ? raw.again.upgrades : {},
    };
  for (const [id, m] of Object.entries(raw.maps)) {
    if (!m || typeof m !== 'object' || typeof m.byDiff !== 'object' || !m.byDiff) continue;
    const names = (l) => (Array.isArray(l) ? l.filter((d) => typeof d === 'string') : []),
      row = { byDiff: {}, docs: names(m.docs), ...(names(m.secrets).length ? { secrets: names(m.secrets) } : {}) };
    for (const d of DIFFS) {
      const b = m.byDiff[d];
      if (!b || typeof b !== 'object') continue;
      row.byDiff[d] = {
        rank: RANKS.includes(b.rank) ? b.rank : 'C',
        time: num(b.time),
        kills: num(b.kills),
        secrets: num(b.secrets),
        done: Object.fromEntries(
          Object.keys(CHALLENGES)
            .filter((k) => b.done?.[k] === true)
            .map((k) => [k, true]),
        ),
      };
    }
    out.maps[id] = row;
  }
  return out;
}

export function loadProfile(storage) {
  try {
    const t = storage?.getItem(KEY);
    return t == null ? defaultProfile() : sanitizeProfile(JSON.parse(t));
  } catch {
    return defaultProfile();
  }
}
export function saveProfile(storage, profile) {
  try {
    storage?.setItem(KEY, JSON.stringify(profile));
    return true;
  } catch {
    return false;
  }
}

/** what a finished campaign leaves for the next: the guns, the mods and the Locker's tiers */
export function keepForAgain(profile, carry) {
  return { ...profile, again: { weapons: [...(carry.weapons ?? [])], mods: { ...(carry.mods ?? {}) }, upgrades: { ...(carry.upgrades ?? {}) } } };
}
/** the inventory a campaign played again starts with */
export const againCarry = (profile) =>
  profile.again
    ? {
        hp: 100,
        armor: 50,
        ammo: { flare: 12, shell: 16, rivet: 80 },
        weapons: [...profile.again.weapons],
        mods: { ...profile.again.mods },
        upgrades: { ...profile.again.upgrades },
      }
    : null;

/** the marks a finished run earned (`podsLeft`: whoever still hangs in a pod was not killed, though nobody has counted him yet) */
export function challengesOf(end, par, podsLeft = 0) {
  const t = end.total ?? {};
  return {
    ...(t.secrets > 0 && end.secrets >= t.secrets ? { allSecrets: true } : {}),
    ...(t.enemies > 0 && end.kills >= t.enemies && !podsLeft ? { allKills: true } : {}),
    ...(par > 0 && end.time <= par ? { underPar: true } : {}),
    ...(par > 0 && end.time <= goldOf(par) ? { gold: true } : {}),
    ...(end.damageTaken === 0 ? { noDamage: true } : {}),
    ...(leanRun(end) ? { lean: true } : {}),
  };
}

/** has this level ever been finished? (a row may hold only what was found on the way to dying there) */
export const finishedBefore = (profile, mapId) => Object.keys(profile.maps[mapId]?.byDiff ?? {}).length > 0;

/** what was found stays found, whatever became of the run: the names of its secrets and documents. The same profile when there is nothing new */
export function keepFinds(profile, mapId, { secrets = [], docs = [] }) {
  const m = profile.maps[mapId] ?? { byDiff: {}, docs: [] },
    s = [...new Set([...(m.secrets ?? []), ...secrets])],
    d = [...new Set([...m.docs, ...docs])];
  if (s.length === (m.secrets ?? []).length && d.length === m.docs.length) return profile;
  return { ...profile, maps: { ...profile.maps, [mapId]: { ...m, docs: d, ...(s.length ? { secrets: s } : {}) } } };
}

/** a level finished: the profile with the best of this run kept, nothing ever made worse */
export function recordFinish(profile, mapId, difficulty, { end, rank, par, docs = [], secrets = [], podsLeft = 0 }) {
  profile = keepFinds(profile, mapId, { secrets, docs });
  const m = profile.maps[mapId] ?? { byDiff: {}, docs: [] },
    was = m.byDiff[difficulty],
    best = {
      rank: was && RANKS.indexOf(was.rank) > RANKS.indexOf(rank) ? was.rank : RANKS.includes(rank) ? rank : 'C',
      time: was ? Math.min(was.time, num(end.time)) : num(end.time),
      kills: Math.max(was?.kills ?? 0, num(end.kills)),
      secrets: Math.max(was?.secrets ?? 0, num(end.secrets)),
      done: { ...(was?.done ?? {}), ...challengesOf(end, par, podsLeft) },
    };
  return {
    ...profile,
    maps: { ...profile.maps, [mapId]: { ...m, byDiff: { ...m.byDiff, [difficulty]: best } } },
  };
}

const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/**
 * the map select: every map this player has finished, by campaign and episode, in the order of the campaign. `manifest` = CAMPAIGN, `maps` = id ->
 * parsed map, `isDocument` = (speaker) -> bool.
 * -> [{ title, rows: [mapRow, ...] }]
 */
/** the marks that still hold: 'every secret' was every secret the level had THEN, and a level may have been given more */
export const marksOf = (best, secrets) => Object.keys(CHALLENGES).filter((k) => best?.done?.[k] && (k !== 'allSecrets' || best.secrets >= secrets));
/**
 * one level on a list (`m` = its place in the profile, or nothing) -> { id, name, par, gold, secrets, docs: { found, total }, marks: [{ key, name, on }] (`on`: the
 * hardest difficulty it was earned on, or null), diffs: { easy: { rank, time, secrets, done: [labels] } | null, ... } }
 */
export function mapRow(slot, map, m, isDocument) {
  const par = map.par?.time,
    all = (map.secrets ?? []).length,
    can = (k) => (k === 'allSecrets' ? all > 0 : k === 'underPar' || k === 'gold' ? !!par : true);
  return {
    id: slot.id,
    name: map.name,
    par: par ? mmss(par) : null,
    gold: par ? mmss(goldOf(par)) : null,
    ...foundOf(map, m, isDocument),
    marks: Object.keys(CHALLENGES)
      .filter(can)
      .map((key) => ({ key, name: markName(key), on: DIFFS.findLast((d) => marksOf(m?.byDiff[d], all).includes(key)) ?? null })),
    diffs: Object.fromEntries(
      DIFFS.map((d) => {
        const b = m?.byDiff[d];
        return [d, b ? { rank: b.rank, time: mmss(b.time), secrets: b.secrets, done: marksOf(b, all).map((k) => CHALLENGES[k]) } : null];
      }),
    ),
  };
}
export function mapRows(manifest, maps, profile, isDocument) {
  const groups = new Map();
  for (const slot of manifest.maps ?? []) {
    const m = profile.maps[slot.id],
      map = maps[slot.id];
    if (!m || !map || !Object.keys(m.byDiff).length) continue;
    const camp = manifest.campaigns?.find((c) => c.id === slot.campaign),
      title = camp?.episodes?.find((e) => e.episode === slot.episode)?.title ?? camp?.name ?? 'Campaign';
    if (!groups.has(title)) groups.set(title, []);
    groups.get(title).push(mapRow(slot, map, m, isDocument));
  }
  return [...groups].map(([title, rows]) => ({ title, rows }));
}
