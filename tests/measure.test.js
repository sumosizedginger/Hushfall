// THE MEASURE IS EASY (the owner, 2026-12-22: "normal ~50% harder, HARD 2x"; they are the measure). A robot that dodges, and shoots no shut pod, walks every rebuilt
// level forty times on each difficulty, and what counts is the damage a whole level deals it. This was asked only by the long audit (FULL_AUDIT), and so of levels 3, 4
// and 5 by nobody: level 3 had been too steep on Normal since the day it was built. It is asked every time now, shared out over processes (about two minutes).
import test from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { FINISHED, ROOT } from './helpers.js';

const RUNS = 40,
  /** when forty complain, so many decide, by the same limits: on the lighthouse cellar, where a whole play costs 16 health, four different forties said 2.03, 1.50, 1.44
   *  and 1.30 for the same map (all of them: 1.54) */
  DECIDE = 160,
  PARTS = 4,
  AT_ONCE = Math.max(2, Math.min(10, os.availableParallelism() - 4)),
  /** (a robot of 40 runs is good to about a fifth) */
  RULE = { normal: [1.15, 1.95], hard: [1.6, 2.7] },
  LOST = 0.1;

/** damage per finished run of one level on one difficulty -> what is wrong with it, in words */
export function wrong(id, runs, of = RUNS) {
  const mean = (d) => runs[d].reduce((a, b) => a + b, 0) / runs[d].length,
    out = [];
  for (const d of ['easy', 'normal', 'hard'])
    if (of - runs[d].length > LOST * of) out.push(`${id} ${d}: ${of - runs[d].length} of ${of} runs did not get through`);
  for (const [d, [lo, hi]] of Object.entries(RULE)) {
    const k = mean(d) / mean('easy');
    if (!(k > lo && k < hi)) out.push(`${id}: ${d} is ${k.toFixed(2)} x Easy (${mean('easy').toFixed(0)} -> ${mean(d).toFixed(0)}), not ${lo} to ${hi}`);
  }
  return out;
}
const slice = (id, d, part, of = RUNS, parts = PARTS) =>
  new Promise((done, no) => {
    const p = spawn(process.execPath, ['tools/dev/difficulty-ratio.mjs', 'one', id, d, String(of), '{}', String(part), String(parts)], { cwd: ROOT });
    try {
      os.setPriority(p.pid, os.constants.priority.PRIORITY_LOW);
    } catch {} // (it may be over already)
    let said = '',
      bad = '';
    p.stdout.on('data', (x) => (said += x));
    p.stderr.on('data', (x) => (bad += x));
    p.on('close', (code) => (code ? no(new Error(bad.slice(0, 2000))) : done(said.split('\n').filter(Boolean).map(Number))));
  });

test('it would say so: a level too soft, too steep, or one that robots do not get through', () => {
  const n = (v, k = RUNS) => Array(k).fill(v);
  assert.deepEqual(wrong('X', { easy: n(40), normal: n(60), hard: n(80) }), []);
  assert.equal(wrong('X', { easy: n(40), normal: n(41), hard: n(80) }).length, 1);
  assert.equal(wrong('X', { easy: n(40), normal: n(80), hard: n(120) }).length, 2);
  assert.equal(wrong('X', { easy: n(40), normal: n(60), hard: n(80, 35) }).length, 1);
  assert.ok(wrong('X', { easy: n(40), normal: n(60), hard: [] }).length >= 1);
  assert.equal(wrong('X', { easy: n(40, 160), normal: n(80, 160), hard: n(80, 140) }, DECIDE).length, 2, 'and when many decide');
});

test(
  'Normal is about one and a half times Easy and Hard about twice, on every rebuilt level, and the robot lives through all three',
  { skip: !!process.env.LAW_LEVEL },
  async () => {
    const play = async (ids, of, parts) => {
      const jobs = ids.flatMap((id) => ['hard', 'normal', 'easy'].flatMap((d) => Array.from({ length: parts }, (_, k) => [id, d, k, of, parts]))),
        got = Object.fromEntries(ids.map((id) => [id, { easy: [], normal: [], hard: [] }]));
      await Promise.all(
        Array.from({ length: AT_ONCE }, async () => {
          for (let j; (j = jobs.shift());) got[j[0]][j[1]].push(...(await slice(...j)));
        }),
      );
      return ids.filter((id) => wrong(id, got[id], of).length).map((id) => [id, wrong(id, got[id], of)]);
    };
    assert.ok(FINISHED.length >= 6, 'the levels are found: ' + FINISHED);
    const doubt = await play(FINISHED, RUNS, PARTS);
    assert.deepEqual(await play(doubt.map(([id]) => id), DECIDE, PARTS * 3), []); // prettier-ignore
  },
);
