// THE REPORT CARD OF A LEVEL: every row of design/LEVEL_REQUIREMENTS.md, asked of one level, rebuilt or not.
//   node tools/dev/level-card.mjs C1E1M03            the rows a map can answer by itself (a few seconds)
//   node tools/dev/level-card.mjs C1E1M03 --all      and the test files that walk every rebuilt level, told in memory that this one is rebuilt (a minute or two)
// Four words: pass, FAIL, excused (a toy row, with the reason from design/level-sheets.json) and EYES (only a person can say). Node only, no browser.
/* global process, console */
import { spawn } from 'node:child_process';
import path from 'node:path';
import { Case, LAWS, verdict } from './level-laws.mjs';
import { levelPrint, stamp } from './card-stamp.mjs';

const ROOT = path.resolve(import.meta.dirname, '../..'),
  [id] = process.argv.slice(2).filter((a) => !a.startsWith('--')),
  all = process.argv.includes('--all');
if (!id) {
  console.error('node tools/dev/level-card.mjs <ID> [--all]');
  process.exit(2);
}
/** one test file on this level: the names of the tests that failed */
const ask = (file) =>
  new Promise((done) => {
    const p = spawn(process.execPath, ['--import', './tools/dev/as-finished.mjs', '--test', '--test-reporter=tap', `tests/${file}.test.js`], {
      cwd: ROOT,
      env: { ...process.env, LAW_LEVEL: id },
    });
    let out = '';
    p.stdout.on('data', (d) => (out += d));
    p.on('close', (code) => {
      const bad = [...out.matchAll(/^ *not ok \d+ - (.*)$/gm)].map((m) => m[1]).filter((n) => !/\.test\.js$/.test(n));
      done(code ? (bad.length ? bad : [`it stopped with ${code}`]) : []);
    });
  });
const told = new Map();
if (all) {
  const files = [...new Set(LAWS.flatMap((l) => l.files ?? []))].filter((f) => f !== 'finished-levels');
  const next = async () => {
    for (let f = files.shift(); f; f = files.shift()) told.set(f, await ask(f));
  };
  await Promise.all([next(), next(), next(), next()]);
}
const c = new Case(id),
  failed = [],
  print = all ? levelPrint(id) : null, // (as it was when the questions were asked)
  sum = { pass: 0, FAIL: 0, excused: 0, EYES: 0, 'not asked': 0 };
console.log(`${id} ${c.src.name}${c.src.smash ? '' : ' (not rebuilt yet)'}\n`);
for (const l of LAWS) {
  let state = 'pass',
    why = [];
  if (l.check) {
    let v;
    try {
      v = verdict(l, c, l.check(c));
    } catch (e) {
      v = { state: 'fail', why: 'the map cannot even be asked: ' + e.message.slice(0, 160) };
    }
    state = v.state === 'fail' ? 'FAIL' : v.state;
    if (v.why) why.push(v.why);
  }
  const files = (l.files ?? []).filter((f) => f !== 'finished-levels');
  for (const f of files)
    if (told.get(f)?.length)
      [state, why] = [
        state === 'excused' ? state : 'FAIL',
        [
          ...why,
          ...told
            .get(f)
            .slice(0, 3)
            .map((n) => `${f}: ${n}`),
        ],
      ];
  if (!l.check && !all && files.length) [state, why] = ['not asked', ['--all asks ' + files.join(', ')]];
  if (l.eyes && state === 'pass') [state, why] = ['EYES', [l.probe ?? '']];
  sum[state]++;
  if (state === 'FAIL') failed.push(l.n);
  console.log(
    `${String(l.n).padStart(3)}  ${state.padEnd(9)}  ${l.title}${why.filter(Boolean).length ? '\n                  ' + why.filter(Boolean).join('\n                  ') : ''}`,
  );
}
console.log('\n' + Object.entries(sum).filter(([, n]) => n).map(([k, n]) => `${n} ${k}`).join(', ')); // prettier-ignore
// (level 6 went to the owner with four faults that only the long questions find, and the short card had said 0 FAIL: 2026-12-29)
const ready = all && !sum.FAIL;
console.log(
  ready ? 'READY TO SHOW: every question was asked' : `NOT READY TO SHOW${all ? '' : `: ${sum['not asked']} questions were not asked, run it with --all`}`,
);
if (all) console.log(stamp(id, failed, print) ? 'its light may be baked' : 'its light may not be baked yet: mend the level first (card-stamp.mjs)');
process.exitCode = sum.FAIL ? 1 : 0;
