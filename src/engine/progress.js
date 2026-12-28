// Campaign progression: a RANK per map (S/A/B/C from time, kills and secrets), SALVAGE earned from ranks and secrets, and persistent UPGRADES bought
// with it
// (bigger clips and quicker hands for each gun, better plate). Pure data in, data out: the simulation reads only the upgrade tiers (caps, below); the shell owns the
// salvage, the records and the buying.
// Every number here is a tunable first guess: nobody has played it. Change them here, not in the callers.
import { AMMO_MAX, PLAYER, FOLK, ENEMIES, PICKUPS, MODS, MOD_ORDER, WEAPONS } from './defs.js';
import { CLIPS, GUN_UPS, clipSize, sanitizeGunUps } from './clips.js';

export const RANK = {
  weights: { withSecrets: { kills: 0.4, time: 0.35, secrets: 0.25 }, noSecrets: { kills: 0.55, time: 0.45 } },
  time: [
    [0.7, 1.0], // gold. It was half of par: the owner cleared level 2 whole, secrets and all, in 6:39 and it asked for 5:00 (2026-12-28)
    [1.0, 0.75],
    [1.5, 0.5],
    [2.0, 0.25],
  ], // [time / par at most, time score]; slower than twice par scores 0; a map with no par never costs time
  thresholds: [
    ['S', 0.92],
    ['A', 0.78],
    ['B', 0.55],
  ], // anything below B is a C
  salvage: { S: 3, A: 2, B: 1, C: 0 },
  secretSalvage: 2, // the most one secret pays
  secretPot: 4, // and all of a level's together: a level with five of them pays what a level with two did
};
export const RANK_ORDER = ['C', 'B', 'A', 'S'];

/**
 * the upgrade tracks: five tiers each, the cost of each tier in salvage. The satchel is no longer sold (`retired`): the Locker sells clips and hands
 * for each gun instead (clips.js GUN_UPS), and what a player had paid for it is given back once (sanitizeProgress)
 */
export const TRACKS = {
  ammo: { name: 'Ammunition satchel', costs: [3, 5, 8, 12, 18], step: 0.15, retired: true }, // each tier: +15% of every ammunition cap
  armor: { name: 'Plate carrier', costs: [3, 5, 8, 12, 18], step: 20 }, // each tier: +20 points of armour capacity
};

/** what the player may carry of one ammunition type with `up` = {ammo, armor} tiers */
export const ammoCap = (type, up) => Math.round(AMMO_MAX[type] * (1 + TRACKS.ammo.step * clampTier('ammo', up?.ammo)));
export const armorCap = (up) => PLAYER.maxArmor + TRACKS.armor.step * clampTier('armor', up?.armor);
function clampTier(track, v) {
  const n = Math.floor(Number(v));
  return Number.isFinite(n) ? Math.max(0, Math.min(TRACKS[track].costs.length, n)) : 0;
}
/*
 * the second tiers of mods bought at the Locker ({ id: true }): known mods only; null when there are none, so a progress that never bought one is
 * exactly what it was
 */
function sanitizeMods2(m) {
  const o = {};
  if (m && typeof m === 'object' && !Array.isArray(m)) for (const id of MOD_ORDER) if (Object.hasOwn(m, id) && m[id] === true) o[id] = true;
  return Object.keys(o).length ? o : null;
}
export const sanitizeUpgrades = (up) => {
  const o = { ammo: clampTier('ammo', up?.ammo), armor: clampTier('armor', up?.armor) },
    m = sanitizeMods2(up?.mods2);
  if (m) o.mods2 = m;
  return Object.assign(o, sanitizeGunUps(up));
};

/** the rank of a finished level. `end` = the world's endStats ({time, kills, secrets, total: {enemies, secrets}}), `par` = seconds or undefined */
export function rankFor(end, par) {
  const total = end.total ?? {};
  const kills = total.enemies ? Math.min(1, end.kills / total.enemies) : 1;
  let time = 1;
  if (par) {
    time = 0;
    for (const [limit, score] of RANK.time)
      if (end.time / par <= limit) {
        time = score;
        break;
      }
  }
  const hasSecrets = (total.secrets ?? 0) > 0,
    secrets = hasSecrets ? Math.min(1, end.secrets / total.secrets) : null;
  const w = hasSecrets ? RANK.weights.withSecrets : RANK.weights.noSecrets;
  // a Vael who never raised a hand and is dead costs the rank, and only a map that has such Vael ever carries the count
  const cost = Math.min(FOLK.innocentMax, (end.innocents ?? 0) * FOLK.innocentCost);
  const score = Math.max(0, Math.round((w.kills * kills + w.time * time + (hasSecrets ? w.secrets * secrets : 0) - cost) * 1000) / 1000);
  const rank = String((RANK.thresholds.find((t) => score >= Number(t[1])) ?? ['C'])[0]);
  return { rank, score, parts: { kills, time, secrets } };
}
/**
 * LEAN: finished on a third or less of the supplies the level offers, counting what fell out of crates and bodies too (`drops`, where a map keeps it). Pride only:
 * it is not in the score, so nobody is punished for picking up a medkit. null, or { items, total }
 */
export function leanRun(end) {
  const total = end.total?.items ?? 0,
    items = end.items + (end.drops ?? 0);
  return total >= 4 && items * 3 <= total ? { items, total } : null;
}
/** what cost the most of the score, in one line for the results screen; '' when the rank is already S (the gold time stands in the Time row) */
export function rankAdvice(result) {
  if (result.rank === 'S') return '';
  const { kills, time, secrets } = result.parts,
    w = secrets === null ? RANK.weights.noSecrets : RANK.weights.withSecrets,
    lost = [
      [w.kills * (1 - kills), 'Most of what you lost: creatures left alive.'],
      [w.time * (1 - time), 'Most of what you lost: time.'],
      [secrets === null ? 0 : RANK.weights.withSecrets.secrets * (1 - secrets), 'Most of what you lost: a secret not found.'],
    ].sort((a, b) => Number(b[0]) - Number(a[0]))[0];
  return Number(lost[0]) > 0 ? String(lost[1]) : '';
}
/** what a level pays for its secrets: the pot is shared by how many of them were found, and one alone is never worth more than `secretSalvage` */
export const secretPay = (found, total) =>
  total > 0 ? Math.min(RANK.secretSalvage * found, Math.round((RANK.secretPot * Math.min(found, total)) / total)) : 0;
export const salvageFor = (rank, found, total = found) => (RANK.salvage[rank] ?? 0) + secretPay(Math.max(0, found | 0), Math.max(0, total | 0));

export const newProgress = () => ({ salvage: 0, upgrades: { ammo: 0, armor: 0 }, records: {} });
/** a progress object read from a save or a dev field: anything malformed becomes safe zeros (a damaged save must not take the shell down) */
export function sanitizeProgress(p) {
  const out = newProgress();
  if (!p || typeof p !== 'object') return out;
  out.salvage = Number.isFinite(p.salvage) ? Math.min(1e9, Math.max(0, Math.floor(p.salvage))) : 0; // a safe integer, never 1e308 (Grok G-05)
  out.upgrades = sanitizeUpgrades(p.upgrades);
  out.salvage += TRACKS.ammo.costs.slice(0, out.upgrades.ammo).reduce((a, b) => a + b, 0); // the satchel, given back
  out.upgrades.ammo = 0;
  if (p.records && typeof p.records === 'object')
    for (const [id, r] of Object.entries(p.records))
      if (r && RANK_ORDER.includes(r.rank))
        out.records[id] = {
          rank: r.rank,
          score: Number(r.score) || 0,
          time: Number(r.time) || 0,
          kills: Number(r.kills) || 0,
          secrets: Number(r.secrets) || 0,
          paid: Math.max(0, Math.floor(r.paid) || 0),
        };
  if (p.record && typeof p.record === 'object') {
    // THE RECORD: the ids of the messages a player has received, per map (the text is read from the map, so a corrected line corrects the Record).
    // Lazy: absent until the first message.
    const rec = {};
    for (const [id, list] of Object.entries(p.record))
      if (Array.isArray(list)) {
        const ids = [...new Set(list.filter((x) => typeof x === 'string' && x.length > 0 && x.length <= 48))].slice(0, 400);
        if (ids.length) rec[String(id).slice(0, 16)] = ids;
      }
    if (Object.keys(rec).length) out.record = rec;
  }
  if (p.choices && typeof p.choices === 'object') {
    // the choices a player has made (a wing taken at C2M11): id -> value, short lower-case tokens. Lazy: absent until the first choice.
    const ch = {};
    for (const [id, v] of Object.entries(p.choices)) if (/^[a-z0-9-]{1,24}$/.test(id) && typeof v === 'string' && /^[a-z0-9-]{1,24}$/.test(v)) ch[id] = v;
    if (Object.keys(ch).length) out.choices = ch;
  }
  // which playthrough of the stats database this run belongs to (a row id there). Lazy: absent in a save made before the stats.
  if (Number.isSafeInteger(p.statsPt) && p.statsPt > 0) out.statsPt = p.statsPt;
  if (Array.isArray(p.cinematicsSeen)) {
    // the ids of the scenes a player has watched (a scene plays once by default; the Record replays one). Lazy: absent until the first scene.
    const seen = [...new Set(p.cinematicsSeen.filter((x) => typeof x === 'string' && /^[a-z0-9-]{2,32}$/.test(x)))].slice(0, 40);
    if (seen.length) out.cinematicsSeen = seen;
  }
  if (p.recordAt && typeof p.recordAt === 'object') {
    // when and where each message was received, [seconds, cell x, cell z], per map. Lazy: absent until the first message.
    const ra = {};
    for (const [mid, byId] of Object.entries(p.recordAt))
      if (byId && typeof byId === 'object' && !Array.isArray(byId)) {
        const m = {};
        let n = 0;
        for (const [id, v] of Object.entries(byId)) {
          if (n >= 400) break;
          if (id.length > 0 && id.length <= 48 && Array.isArray(v) && v.length === 3 && v.every((x) => Number.isFinite(x))) {
            m[id] = [
              Math.min(1e6, Math.max(0, Math.round(v[0]))),
              Math.min(2000, Math.max(0, Math.round(v[1]))),
              Math.min(2000, Math.max(0, Math.round(v[2]))),
            ];
            n++;
          }
        }
        if (n) ra[String(mid).slice(0, 16)] = m;
      }
    if (Object.keys(ra).length) out.recordAt = ra;
  }
  if (p.found && typeof p.found === 'object') {
    // the pickups of the attempt being played, [kind, seconds, cell x, cell z], per map, at most 300 each. Lazy: absent until the first pickup.
    const fo = {};
    for (const [mid, list] of Object.entries(p.found))
      if (Array.isArray(list)) {
        const l = list
          .filter(
            (v) =>
              Array.isArray(v) && v.length === 4 && typeof v[0] === 'string' && Object.hasOwn(PICKUPS, v[0]) && v.slice(1).every((x) => Number.isFinite(x)),
          )
          .slice(-300)
          .map((v) => [
            v[0],
            Math.min(1e6, Math.max(0, Math.round(v[1]))),
            Math.min(2000, Math.max(0, Math.round(v[2]))),
            Math.min(2000, Math.max(0, Math.round(v[3]))),
          ]);
        if (l.length) fo[String(mid).slice(0, 16)] = l;
      }
    if (Object.keys(fo).length) out.found = fo;
  }
  if (Array.isArray(p.bestiary)) {
    // b (the Bestiary): the kinds of creature the player has met, in the order of ENEMIES. Lazy: absent until the first meeting.
    const met = new Set(p.bestiary.filter((k) => typeof k === 'string')),
      b = Object.keys(ENEMIES).filter((k) => met.has(k));
    if (b.length) out.bestiary = b;
  }
  return out;
}

/**
 * record a finished map. Only the IMPROVEMENT over what this map has already paid is awarded, so replaying a level cannot farm salvage. -> {
 * progress, gain, record }
 */
export function earn(progress, mapId, end, par) {
  if (
    !end ||
    typeof end !== 'object' ||
    ![end.time, end.kills, end.secrets].every((v) => Number.isFinite(v) && v >= 0) ||
    !end.total ||
    typeof end.total !== 'object'
  )
    // a finish without real numbers pays nothing and records nothing (Grok G-01, G-04)
    return { progress, gain: 0, record: progress.records?.[mapId] ?? null, result: { rank: 'C', score: 0, parts: { kills: 0, time: 0, secrets: null } } };
  const res = rankFor(end, par),
    value = salvageFor(res.rank, end.secrets, end.total.secrets),
    prev = progress.records[mapId];
  const paid = Math.max(prev?.paid ?? 0, value),
    gain = paid - (prev?.paid ?? 0);
  const record = {
    rank: prev && RANK_ORDER.indexOf(prev.rank) > RANK_ORDER.indexOf(res.rank) ? prev.rank : res.rank,
    score: Math.max(prev?.score ?? 0, res.score),
    time: prev ? Math.min(prev.time, end.time) : end.time,
    kills: Math.max(prev?.kills ?? 0, end.kills),
    secrets: Math.max(prev?.secrets ?? 0, end.secrets),
    paid,
  };
  return { progress: { ...progress, salvage: progress.salvage + gain, records: { ...progress.records, [mapId]: record } }, gain, record, result: res };
}

/** buy the next tier of a track. -> { ok, progress, cost, reason } (reason: 'maxed' | 'salvage' | 'unknown') */
export function buy(progress, track) {
  const t = Object.hasOwn(TRACKS, track) ? TRACKS[track] : null;
  if (!t || t.retired) return { ok: false, progress, cost: 0, reason: 'unknown' };
  const tier = clampTier(track, progress.upgrades?.[track]);
  if (tier >= t.costs.length) return { ok: false, progress, cost: 0, reason: 'maxed' };
  const cost = t.costs[tier];
  if (progress.salvage < cost) return { ok: false, progress, cost, reason: 'salvage' };
  return {
    ok: true,
    cost,
    progress: { ...progress, salvage: progress.salvage - cost, upgrades: { ...sanitizeUpgrades(progress.upgrades), [track]: tier + 1 } },
  };
}

/*
 * buy tier two of a mod the player has FOUND (`owned` = the mod ids the world says they carry). -> { ok, progress, cost, reason } (reason: 'unknown'
 * | 'notfound' | 'bought' | 'salvage')
 */
export function buyMod(progress, id, owned) {
  if (!Object.hasOwn(MODS, id)) return { ok: false, progress, cost: 0, reason: 'unknown' };
  if (!owned?.includes(id)) return { ok: false, progress, cost: 0, reason: 'notfound' };
  const up = sanitizeUpgrades(progress.upgrades);
  if (up.mods2?.[id]) return { ok: false, progress, cost: 0, reason: 'bought' };
  const cost = MODS[id].tier2.cost;
  if (progress.salvage < cost) return { ok: false, progress, cost, reason: 'salvage' };
  return { ok: true, cost, progress: { ...progress, salvage: progress.salvage - cost, upgrades: { ...up, mods2: { ...(up.mods2 ?? {}), [id]: true } } } };
}
/* * the Locker's rows for the mods a player owns: [{ id, name, tier, cost, text }] (cost null once bought) */
export const modRows = (progress, owned) =>
  MOD_ORDER.filter((id) => owned?.includes(id)).map((id) => {
    const M = MODS[id],
      two = !!sanitizeUpgrades(progress.upgrades).mods2?.[id];
    return { id, name: M.name, tier: two ? 2 : 1, cost: two ? null : M.tier2.cost, text: two ? M.tier2.line + ' (bought)' : M.tier2.line };
  });

/** buy one gun's next tier (`kind` = 'clip' | 'hands') for a gun the player carries (`owned`). -> { ok, progress, cost, reason } as buyMod */
export function buyGunUp(progress, kind, gun, owned) {
  const G = Object.hasOwn(GUN_UPS, kind) ? GUN_UPS[kind] : null;
  if (!G || !Object.hasOwn(CLIPS, gun) || (kind === 'clip' && !CLIPS[gun].sizes)) return { ok: false, progress, cost: 0, reason: 'unknown' };
  if (!owned?.includes(gun)) return { ok: false, progress, cost: 0, reason: 'notfound' };
  const up = sanitizeUpgrades(progress.upgrades),
    tier = up[kind]?.[gun] ?? 0;
  if (tier >= G.costs.length) return { ok: false, progress, cost: 0, reason: 'maxed' };
  const cost = G.costs[tier];
  if (progress.salvage < cost) return { ok: false, progress, cost, reason: 'salvage' };
  return {
    ok: true,
    cost,
    progress: { ...progress, salvage: progress.salvage - cost, upgrades: { ...up, [kind]: { ...(up[kind] ?? {}), [gun]: tier + 1 } } },
  };
}
/** the Locker's rows for the guns a player carries: [{ gun, name, ups: [{ kind, tier, max, cost, text }] }] (cost null when there is no more) */
export const gunRows = (progress, owned) => {
  const up = sanitizeUpgrades(progress.upgrades);
  return Object.keys(CLIPS)
    .filter((gun) => owned?.includes(gun))
    .map((gun) => ({
      gun,
      name: WEAPONS[gun].name,
      ups: Object.entries(GUN_UPS)
        .filter(([kind]) => kind !== 'clip' || CLIPS[gun].sizes)
        .map(([kind, G]) => {
          const tier = up[kind]?.[gun] ?? 0,
            more = tier < G.costs.length,
            now = kind === 'clip' ? clipSize(gun, up) : Math.round((1 - (tier ? G.k[tier - 1] : 1)) * 100),
            next = !more ? null : kind === 'clip' ? CLIPS[gun].sizes[tier] : Math.round((1 - G.k[tier]) * 100);
          return {
            kind,
            tier,
            max: G.costs.length,
            cost: more ? G.costs[tier] : null,
            text: kind === 'clip' ? `Clip ${now}${more ? ' to ' + next : ''}` : more ? `Reload ${next}% quicker` : `Reload ${now}% quicker`,
          };
        }),
    }));
};

/** one line for the Locker: what the next tier of a track gives and costs ('maxed' when there is none) */
export function describeNext(progress, track) {
  if (!Object.hasOwn(TRACKS, track)) return { name: 'Unknown', tier: 0, text: '', cost: null }; // H-S6
  const t = TRACKS[track],
    tier = clampTier(track, progress.upgrades?.[track]);
  if (tier >= t.costs.length) return { name: t.name, tier, text: 'fully upgraded', cost: null };
  const next = { ...progress.upgrades, [track]: tier + 1 };
  const text =
    track === 'ammo'
      ? `+${Math.round(t.step * 100)}% carried: flares ${ammoCap('flare', next)}, shells ${ammoCap('shell', next)}, rivets ${ammoCap('rivet', next)}, bolts ${ammoCap('bolt', next)}, cells ${ammoCap('cell', next)}, rounds ${ammoCap('round', next)}, rockets ${ammoCap('rocket', next)}`
      : `armour holds up to ${armorCap(next)}`;
  return { name: t.name, tier, text, cost: t.costs[tier] };
}
