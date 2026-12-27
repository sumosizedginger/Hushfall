// Level viability and quality: what a map must demonstrate before it can be called AGENT_VERIFIED. Shared by tools/verify-map.mjs and the tests,
// so the gate the tools apply and the gate the tests apply cannot drift apart. Pure: maps and routes in, plain data out.
import { runRoute } from './harness.js';
import { createWorld } from './world.js';
import { BOT_GUNS } from './bot.js';
import { analyseReach } from './reach.js';
import { WALL_SKINS, FLOOR_SKINS, PICKUPS, PLAYER, DIFFICULTY, WEAPONS, ENEMIES } from './defs.js';

const DIFFS = ['easy', 'normal', 'hard'];
/*
 * the ammunition the route bot fights with: the capacity the gates count is what a bot with THOSE guns can use; a carbine round or a rocket would
 * only inflate the total and hide a shortage of the rest, and a found melee weapon has no ammunition at all
 */
const FOUGHT = new Set([...BOT_GUNS].map((id) => WEAPONS[id].ammo));
const usable = (p) => (p.type === 'ammo' || p.type === 'weapon') && FOUGHT.has(p.ammo);

/**
 * rounds a player can have over the whole level from a cold start: the entry loadout plus every ammo and weapon pickup on the map, at that
 * difficulty's pickup rate
 */
/** how much more ammunition than the perfect bot fires a map must offer: people miss, and Hard is meant to be lean */
const SLACK = { easy: { type: 1.5, total: 1.5 }, normal: { type: 1.5, total: 1.5 }, hard: { type: 1.15, total: 1.2 } };

export function ammoCapacity(map, difficulty) {
  const dm = DIFFICULTY[difficulty],
    start = Object.values(map.entryLoadout?.ammo ?? PLAYER.startAmmo).reduce((a, b) => a + b, 0);
  const pick = map.entities
    .filter((e) => e.type === 'pickup' && usable(PICKUPS[e.kind]))
    .reduce((a, e) => a + Math.round(PICKUPS[e.kind].amount * dm.ammoPickup), 0);
  return start + pick;
}

/** the same, per ammunition type (flare / shell / rivet) */
export function ammoCapacityBy(map, difficulty) {
  const dm = DIFFICULTY[difficulty],
    cap = { ...(map.entryLoadout?.ammo ?? PLAYER.startAmmo) };
  for (const e of map.entities) {
    if (e.type !== 'pickup') continue;
    const p = PICKUPS[e.kind];
    if (usable(p)) cap[p.ammo] = (cap[p.ammo] ?? 0) + Math.round(p.amount * dm.ammoPickup);
  }
  return cap;
}
/**
 * The same for a map fed by DROPS : there is no box count to add up, so what is available is what the perfect bot's own run shows: what it started
 * with, what it was GIVEN (`stats.gained`: after the caps) and what lies on the
 * floor uncollected (drops and the few boxes a map keeps), per type (only the types the bot fights with count in the total, as above).
 */
export function measuredCapacityBy(map, difficulty, w) {
  const dm = DIFFICULTY[difficulty],
    cap = { ...(map.entryLoadout?.ammo ?? PLAYER.startAmmo) };
  for (const [t, n] of Object.entries(w.stats.gained ?? {})) cap[t] = (cap[t] ?? 0) + n;
  for (const it of w.pickups) {
    const p = PICKUPS[it.kind];
    if (p?.type === 'ammo') cap[p.ammo] = (cap[p.ammo] ?? 0) + Math.round(p.amount * dm.ammoPickup);
  }
  return cap;
}
/** rounds the bot fired, per ammunition type, counted from the run's fire events */
export function firedBy(events) {
  const by = {};
  for (const e of events)
    if (e.type === 'fire') {
      const a = WEAPONS[e.weapon]?.ammo;
      if (a) by[a] = (by[a] || 0) + 1;
    }
  return by;
}
/** enemies a level can put in front of the player: placed ones plus those its scripts spawn */
export function threatCount(map) {
  const spawned = [...map.switches.map((x) => x.do), ...map.triggers.map((t) => t.do)].flat().filter((a) => a?.spawn).length;
  return map.entities.filter((e) => e.type === 'enemy' && !ENEMIES[e.kind]?.peaceful).length + spawned;
}

/** the two laws of the damage a level deals: it rises with the difficulty, and the harder two are not a walk (floors set with DIFFICULTY, 2026-12-22) */
const damageRises = (v) => v.easy.fighter.meanDamage < v.normal.fighter.meanDamage && v.easy.fighter.meanDamage <= v.hard.fighter.meanDamage;
const FLOOR = { normal: 6, hard: 12 };
const damageFloor = (v) => v.normal.fighter.meanDamage >= FLOOR.normal && v.hard.fighter.meanDamage >= FLOOR.hard;

/** how many of `n` plays reach the exit with either policy, standing or strafing */
const livesOf = (map, route, seed, n, difficulty = 'hard') => {
  let lived = 0;
  for (let s = seed; s < seed + n; s++) if ([undefined, 2].some((weave) => runRoute(map, route, { seed: s, difficulty, weave }).result === 'complete')) lived++;
  return lived;
};
/** Hard is judged on a share, not on luck: a level four robots in five live through fails "two of three" one time in ten. When three fail, this many decide */
const MORE = 24;
/** run the main route with a perfect fighter and a passive runner on every difficulty */
export function evaluateViability(map, mainRoute, { seed = 1 } = {}) {
  const out = {};
  for (const difficulty of DIFFS) {
    const runner = runRoute(map, mainRoute, { seed, difficulty, fights: false }),
      fighter = runRoute(map, mainRoute, { seed, difficulty });
    const seeds = [seed, seed + 1, seed + 2],
      runs = seeds.map((sd) => (sd === seed ? fighter : runRoute(map, mainRoute, { seed: sd, difficulty }))),
      strafed = seeds.map((sd, i) => (runs[i].result === 'complete' ? null : runRoute(map, mainRoute, { seed: sd, difficulty, weave: 2 }))),
      eitherSeeds = seeds.filter((sd, i) => runs[i].result === 'complete' || strafed[i]?.result === 'complete').length,
      // a seed is completed if EITHER policy completes it
      best = seeds.map((sd, i) => (runs[i].result === 'complete' || !strafed[i] ? runs[i] : strafed[i])),
      many = difficulty === 'hard' && (eitherSeeds < 2 || best[0].result !== 'complete') ? livesOf(map, mainRoute, seed, MORE) : null,
      // (on Hard, where a third may die, the run that is looked at is the first that lived)
      first = (many && best.find((r) => r.result === 'complete')) || (best[0].result === 'complete' ? best[0] : runs[0]),
      // damage is noisy per seed: ordering is judged on the mean of three
      meanDamage = Math.round(runs.reduce((a, r) => a + r.world.stats.damageTaken, 0) / seeds.length);
    out[difficulty] = {
      runner: { result: runner.result, damage: runner.world.stats.damageTaken, hpLeft: runner.world.player.hp },
      ammo: map.drops
        ? (() => {
            const by = measuredCapacityBy(map, difficulty, first.world);
            return {
              capacity: Object.entries(by)
                .filter(([t]) => FOUGHT.has(t))
                .reduce((a, [, n]) => a + n, 0),
              fired: first.world.stats.shots,
              capacityBy: by,
              firedBy: firedBy(first.events),
              drops: true,
            };
          })()
        : {
            capacity: ammoCapacity(map, difficulty),
            fired: first.world.stats.shots,
            capacityBy: ammoCapacityBy(map, difficulty),
            firedBy: firedBy(first.events),
          }, // the ammunition is judged on the run that COMPLETED (a standing fighter that died at the half-way mark has burnt its shells in a panic)
      fighter: {
        completedSeeds: runs.filter((r) => r.result === 'complete').length,
        eitherSeeds,
        ...(many === null ? {} : { many: MORE, manyLived: many }),
        strafedSeeds: strafed.filter((r) => r?.result === 'complete').length,
        policy: first === runs[0] ? 'standing' : 'strafing',
        seeds: seeds.length,
        result: first.result,
        damage: first.world.stats.damageTaken,
        meanDamage,
        seconds: +(first.ticks / 60).toFixed(1),
        kills: first.world.stats.kills,
        failure: first.failure,
      },
    };
  }
  // Normal is only about 1.5 times Easy (DIFFICULTY in defs.js), and three runs scatter by more than that: when three do not show the rise, twelve decide.
  // And when twelve do not, forty-eight do (Marrow Quay, 2026-12-23: twelve said 29 / 24, a hundred and twenty said 22 / 29; ten lots of twelve on
  // Easy ran from 17 to 29). More plays can only find the truth: a level that is easier on Normal still fails.
  const shows = () => damageRises(out) && damageFloor(out);
  for (const [had, need] of [
    [3, 12],
    [12, 48],
  ])
    if (threatCount(map) > 0 && !shows())
      for (const difficulty of DIFFS) {
        const f = out[difficulty].fighter;
        let sum = f.meanDamage * had;
        for (let sd = seed + had; sd < seed + need; sd++) sum += runRoute(map, mainRoute, { seed: sd, difficulty }).world.stats.damageTaken;
        f.meanDamage = Math.round(sum / need);
        f.meanOf = need;
      }
  out.threats = threatCount(map);
  out.gate = gateSkip(map);
  // robustness: a COMPETENT player (strafes shooters) who is worse than the bot in the two ways humans are: he misses more (aim error) and he wastes
  // ammunition (pickups worth 25% less). One play is one throw of the dice: the Chandlery passed while a third of such players died in it. A finished
  // level is played six times, and five must live (the three levels this was measured on had four and fewer, until their healing lay where one runs).
  // When six say no, forty-eight decide, by the same five in six (level 4, 2026-12-26: six said 4 of 6, forty-eight said 44)
  if (out.threats > 0)
    out.robust = Object.fromEntries(
      Object.entries({ 'aim error of 0.03 rad': { tremor: 0.03 }, 'ammo pickups worth 25% less': { ammoScale: 0.75 } }).map(([name, o]) => {
        const play = (i) => runRoute(map, mainRoute, { seed: seed + i, difficulty: 'normal', weave: true, ...o }),
          out6 = (rs) => rs.filter((r) => r.result !== 'complete').length > rs.length / 6;
        let runs = (map.smash ? [0, 1, 2, 3, 4, 5] : [0]).map(play);
        if (map.smash && out6(runs)) runs = runs.concat(Array.from({ length: 42 }, (_, i) => play(6 + i)));
        const lost = runs.filter((r) => r.result !== 'complete'),
          r = lost.length > runs.length / 6 || runs.length === 1 ? (lost[0] ?? runs[0]) : runs.find((q) => q.result === 'complete');
        return [name, { result: r.result, damage: r.world.stats.damageTaken, failure: r.failure, of: runs.length, lost: lost.length }];
      }),
    );
  return out;
}

/**
 * The gate-skip probe: a FIGHTING bot sent straight at each main exit (no keys, no switches, no fuses, no boss) must not complete the level.
 * Reachability alone cannot show this
 * (reach.js treats moving floors, remote doors and locks optimistically), and a lock that silently does not lock (two exits on one cell) passed every
 * other gate once.
 * Maps with no enemies and no scripted spawns (safe rooms) have nothing to gate. A timeout or a stuck bot is not proof of gating: only a run that
 * ends at a locked exit, or with no path, is (the bot is invulnerable and given 5 simulated minutes). Secret exits are meant to be found and are not
 * probed.
 */
export function gateSkip(level, { seeds = [1, 2, 3, 4] } = {}) {
  if (threatCount(level) === 0) return [];
  // a sound lock opens for whoever stands quiet before it: that is its key, and a robot that waits long enough has it. So the probe gets a lock that
  // never hears silence, and asks whether there is a way ROUND it (C2M10; before the reloads the robot only ever gave up two seconds too early)
  const map = !level.hasSoundlock
    ? level
    : Object.create(level, {
        doors: { value: new Map([...level.doors].map(([k, d]) => [k, d.soundlock ? { ...d, soundlock: { ...d.soundlock, quiet: 1e9 } } : d])) },
      });
  return map.exits
    .filter((x) => x.dest !== 'secret')
    .map((x) => {
      // an invulnerable bot: dying on the way must not read as "gated" (audit R03). Only finishing the level counts as skipping the gate.
      // Several seeds: whether an invulnerable bot with the authored loadout wins a 40-enemy swarm, or stalls in it ("stuck in combat"), is chaotic
      // (M06 with its ramp lowered: 4 of 8 seeds
      // finished before the fairer hit volumes of 2026-10-05, 1 of 8 after). One seed asserted luck; a gate is skippable if ANY of the seeds gets
      // through it.
      const cold = map.entryLoadout ?? null,
        runs = seeds.map((seed) => {
          const w = createWorld(map, {
            seed,
            difficulty: 'normal',
            carry: cold ? { ...cold, hp: 1e9 } : { hp: 1e9, armor: 0, ammo: { ...PLAYER.startAmmo }, weapons: ['flare'] },
          });
          const r = runRoute(
            map,
            [
              { op: 'goto', at: [Math.floor(x.at[0]), Math.floor(x.at[1])] },
              { op: 'wait', seconds: 3 },
            ],
            { world: w, seed, difficulty: 'normal', maxTicks: 60 * 300 },
          );
          return { seed, result: r.result, failure: r.failure || null, ticks: r.ticks };
        }),
        r = runs.find((q) => q.result === 'complete') ?? runs[0];
      return { exit: x.id, result: r.result, failure: r.failure, ticks: r.ticks, seeds: runs.map((q) => q.seed + ':' + q.result) };
    });
}

/** objective checks of a viability result: [{name, ok, detail}] */
export function viabilityChecks(v, par, { safe = false } = {}) {
  const c = [];
  // a safe room (quality.safe: no enemies by design) only has to be completable; there is nothing to survive, so the runner/damage gates do not apply
  if (safe) {
    c.push({ name: 'safe room: contains no enemies (placed or scripted)', ok: (v.threats ?? 0) === 0, detail: String(v.threats) });
    for (const d of DIFFS)
      c.push({ name: `safe room ${d}: the route completes`, ok: v[d].fighter.result === 'complete', detail: v[d].fighter.failure || v[d].fighter.result });
    return c;
  }
  for (const [name, r] of Object.entries(v.robust ?? {}))
    c.push({
      name: `robustness (normal, strafing fighter): completes with ${name} (${r.result}, ${r.damage} damage${r.of > 1 ? `, ${r.of - r.lost} of ${r.of}` : ''})`,
      ok: r.result === 'complete',
      detail: r.failure || r.result,
    });
  for (const g of v.gate ?? [])
    c.push({
      name: `gate: an invulnerable fighting bot sent straight at exit '${g.exit}' cannot complete the level (${g.result}${g.failure ? ': ' + g.failure : ''})`,
      ok: g.result !== 'complete' && g.result !== 'dead',
      detail: '',
    });
  for (const d of DIFFS)
    c.push({
      name: `viability ${d}: a passive runner does not walk through (${v[d].runner.result}, ${v[d].runner.damage} damage)`,
      ok: v[d].runner.result !== 'complete' || v[d].runner.damage >= 60,
      detail: '',
    });
  for (const d of DIFFS)
    for (const [type, fired] of Object.entries(v[d].ammo?.firedBy ?? {}))
      if (fired >= 5) {
        const cap = v[d].ammo.capacityBy[type] ?? 0;
        c.push({
          name: `ammo ${d}: ${type} rounds available (${cap}) are at least ${SLACK[d].type}x what the perfect bot fires (${fired})`,
          ok: cap >= fired * SLACK[d].type,
          detail: 'x' + (cap / fired).toFixed(2),
        });
      }
  for (const d of DIFFS)
    if (v[d].ammo)
      c.push({
        name: `ammo ${d}: rounds available (${v[d].ammo.capacity}) are at least ${SLACK[d].total}x what the perfect bot fires (${v[d].ammo.fired}): humans miss`,
        ok: v[d].ammo.capacity >= v[d].ammo.fired * SLACK[d].total,
        detail: 'x' + (v[d].ammo.capacity / Math.max(1, v[d].ammo.fired)).toFixed(2),
      });
  for (const d of DIFFS)
    c.push({
      name: `viability ${d}: a perfect fighter completes the level`,
      ok: v[d].fighter.result === 'complete',
      detail: v[d].fighter.failure || v[d].fighter.result,
    });
  // one seed is an anecdote: the three seeds already simulated must mostly finish (all of them on easy and normal, two of three on hard)
  for (const d of DIFFS)
    if (v[d].fighter.seeds) {
      const F = v[d].fighter,
        need = d === 'hard' ? 2 : F.seeds,
        did = F.eitherSeeds ?? F.completedSeeds;
      c.push({
        name: `viability ${d}: the perfect fighter completes on ${need} of ${v[d].fighter.seeds} seeds (${did} did${did > v[d].fighter.completedSeeds ? ', ' + (did - v[d].fighter.completedSeeds) + ' only by strafing' : ''})`,
        ok: F.many ? F.manyLived / F.many >= need / F.seeds : did >= need,
        detail: F.many ? `${F.manyLived} of ${F.many}` : '',
      });
    }
  c.push({
    name: `viability: a perfect fighter takes real damage on normal and hard (>= ${FLOOR.normal} / >= ${FLOOR.hard})`,
    ok: damageFloor(v),
    detail: JSON.stringify({ normal: v.normal.fighter.meanDamage, hard: v.hard.fighter.meanDamage }),
  });
  // per map only what is stable. A deterministic bot takes 2-6 hits on a map, so ONE hit moves a single map's hard/normal ratio by a quarter (M06
  // measured 54 vs 70, then 36 vs 82 after a fairer Gaunt hit volume, while the episode total stayed 182 < 418 < 651): the hard-vs-normal trend is
  // judged over the whole episode by episodeDifficultyChecks (the Gate bundle).
  c.push({
    name: 'viability: damage rises with difficulty (per map: easy < normal and easy <= hard; the trend over the whole episode is gated by the bundle)',
    ok: damageRises(v),
    detail: [v.easy, v.normal, v.hard].map((x) => x.fighter.meanDamage).join(' / ') + ` (mean of ${v.normal.fighter.meanOf ?? 3} seeds)`,
  });
  if (par) {
    const ratio = par / v.normal.fighter.seconds;
    c.push({ name: `par time is 2x-8x the bot's time (${ratio.toFixed(1)}x; placeholder until a human plays it)`, ok: ratio >= 2 && ratio <= 8, detail: '' });
  }
  return c;
}

/** structural facts a level's `quality` block can be checked against */
export function levelFacts(map) {
  const kinds = {};
  // (the peaceful are scenery to the quality gates:)
  for (const e of map.entities) if (e.type === 'enemy' && !ENEMIES[e.kind]?.peaceful) kinds[e.kind] = (kinds[e.kind] || 0) + 1;
  const keys = new Set(map.entities.filter((e) => e.type === 'pickup' && e.kind.startsWith('key_')).map((e) => e.kind));
  const wallSkins = new Set(),
    floorSkins = new Set();
  for (let z = 0; z < map.h; z++)
    for (let x = 0; x < map.w; x++) {
      const c = map.tile(x, z);
      if (c in WALL_SKINS) wallSkins.add(c);
      else if (c in FLOOR_SKINS) floorSkins.add(c);
    }
  let maxFloor = 0;
  if (!map.flat) for (let z = 0; z < map.h; z++) for (let x = 0; x < map.w; x++) if (map.kind(x, z) !== 'wall') maxFloor = Math.max(maxFloor, map.floor(x, z));
  let fx = 0;
  if (map.fxRows) for (let z = 0; z < map.h; z++) for (let x = 0; x < map.w; x++) if (map.fx(x, z)) fx++;
  return {
    enemies: map.entities.filter((e) => e.type === 'enemy' && !ENEMIES[e.kind]?.peaceful).length,
    enemyKinds: kinds,
    keys: keys.size,
    closets: [...map.doors.values()].filter((d) => d.closet).length,
    triggers: map.triggers.length,
    switches: map.switches.length,
    sectors: map.sectors.length,
    heights: !map.flat && maxFloor > 0,
    maxFloor,
    fxCells: fx,
    skins: wallSkins.size + floorSkins.size,
    wallSkins: [...wallSkins],
    floorSkins: [...floorSkins],
    props: map.entities.filter((e) => e.type === 'prop').length,
    secrets: map.secrets.length,
    cells: map.w * map.h,
    gates: [...map.doors.values()].filter((d) => d.breath).length,
    spores: map.pulses.length,
  };
}

/** check a map's declared `quality` contract against its facts and its measured bot time: [{name, ok, detail}] */
export function qualityChecks(map, q, facts, botSeconds) {
  if (!q) return [];
  const c = [],
    add = (name, ok, detail = '') => c.push({ name: 'quality: ' + name, ok: !!ok, detail });
  if (q.enemies) add(`enemy count in [${q.enemies}]`, facts.enemies >= q.enemies[0] && facts.enemies <= q.enemies[1], facts.enemies);
  if (q.botSeconds) add(`perfect-bot time in [${q.botSeconds}] s`, botSeconds >= q.botSeconds[0] && botSeconds <= q.botSeconds[1], botSeconds + ' s');
  if (q.skins) add(`uses at least ${q.skins} distinct wall/floor skins`, facts.skins >= q.skins, facts.skins);
  for (const m of q.mechanics || []) {
    const need = m.startsWith('keys>=')
      ? [facts.keys >= Number(m.slice(6)), 'keys ' + facts.keys]
      : {
          heights: [facts.heights, 'max floor ' + facts.maxFloor],
          closets: [facts.closets > 0, facts.closets + ' closets'],
          triggers: [facts.triggers > 0, facts.triggers + ' triggers'],
          switches: [facts.switches > 0, facts.switches + ' switches'],
          sectors: [facts.sectors > 0, facts.sectors + ' sectors'],
          gates: [facts.gates > 0, facts.gates + ' breathing gates'],
          spores: [facts.spores > 0 && facts.fxCells > 0, facts.spores + ' spore regions'],
          hazards: [facts.fxCells > 0, facts.fxCells + ' hazard cells'],
          secret: [facts.secrets > 0, facts.secrets + ' secrets'],
        }[m];
    add(`uses mechanic '${m}'`, need?.[0], need?.[1] ?? 'unknown mechanic');
  }
  for (const [kind, n] of Object.entries(q.enemyKinds || {})) add(`has at least ${n} ${kind}`, (facts.enemyKinds[kind] || 0) >= n, facts.enemyKinds[kind] || 0);
  return c;
}

export { analyseReach };

/**
 * The damage-vs-difficulty relation, judged over a whole episode where it is stable. rows: [{ id, easy, normal, hard }] = the perfect fighter's mean
 * damage per map (maps with no enemies left out).
 */
export function episodeDifficultyChecks(rows) {
  const sum = (k) => rows.reduce((a, r) => a + (r[k] ?? 0), 0),
    e = sum('easy'),
    n = sum('normal'),
    h = sum('hard');
  return [
    {
      name: `episode: damage rises with difficulty (summed over ${rows.length} maps: easy < normal, easy < hard, hard >= normal)`,
      ok: rows.length >= 2 && e < n && e < h && h >= n,
      detail: `${e} / ${n} / ${h}`,
    },
  ];
}
