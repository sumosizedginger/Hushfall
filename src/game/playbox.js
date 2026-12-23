// EVERY RUN PLAYED ON THIS COMPUTER GOES TO THE PROJECT'S FOLDER (the owner, 2026-12-22: "if you can see a log of my play, treat that as a baseline").
// The stats database already records each run (kills, hits taken, guns, the death); this reads the finished runs out of it and posts them to the same
// local inbox F9 uses (tools/dev/bug-inbox.mjs), so they land in D:\Doom_bugs as <time>_<map>-play. Development build on localhost only: the published
// game never calls it, and nothing leaves the computer. Runs that were never sent (played before this existed, or a closed tab) go with the next one.
import { bugFolder } from './bugreport.js';

export const MARK = 'hushfall.playbox'; // localStorage: the last run already in the folder
const MOST = 60; // runs in one report

/** the finished runs after run `after`, oldest first, each with its hits, kills and guns */
export function runsAfter(db, after = 0) {
  const runs = db.all(
    'SELECT * FROM (SELECT run_id, level_id, difficulty, started_at, from_save, seconds, outcome FROM level_runs WHERE outcome IS NOT NULL AND run_id > ? ORDER BY run_id DESC LIMIT ?) ORDER BY run_id',
    [after, MOST],
  );
  return runs.map((r) => {
    const get = (sql) => db.all(sql, [r.run_id]),
      hits = get('SELECT at_second AS t, source, amount, hp_after AS hp FROM hits_taken WHERE run_id = ? ORDER BY hit_id'),
      kills = get('SELECT at_second AS t, victim, weapon FROM kills WHERE run_id = ? ORDER BY kill_id');
    return {
      ...r,
      damageTaken: Math.round(hits.reduce((a, h) => a + h.amount, 0)),
      lowestHealth: hits.reduce((a, h) => Math.min(a, h.hp), 100),
      killed: kills.length,
      guns: get('SELECT weapon, attacks_fired AS fired, attacks_connected AS connected, damage FROM weapon_use WHERE run_id = ?'),
      death: get('SELECT killer, x, z, at_second AS t FROM deaths WHERE run_id = ?')[0] ?? null,
      hits,
      kills,
    };
  });
}

/** one line a person can read */
export const playLine = (r) =>
  `${r.level_id} on ${r.difficulty}: ${r.outcome}, ${Math.round(r.seconds ?? 0)} s, ${r.killed} killed, ${r.damageTaken} damage taken, lowest health ${r.lowestHealth}`;

/** post what is new; resolves to how many runs went. `last` = facts about the run that just ended that the database does not hold */
export async function sendPlays({ db, storage, fetch = globalThis.fetch, last = null, now = new Date() }) {
  const after = Number(storage.getItem(MARK)) || 0,
    runs = runsAfter(db, after);
  if (!runs.length) return 0;
  const newest = runs.at(-1),
    body = { folder: bugFolder(now, newest.level_id + '-play'), report: { at: now.toISOString(), kind: 'play', tags: [], note: runs.map(playLine).join('\n'), last, runs } };
  const r = await fetch('/__bug', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  if (!(await r.json()).ok) return 0;
  storage.setItem(MARK, String(newest.run_id));
  return runs.length;
}
