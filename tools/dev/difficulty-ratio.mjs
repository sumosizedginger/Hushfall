// HOW HARD ARE NORMAL AND HARD, MEASURED IN EASIES? The owner's rule (2026-12-22): Easy is the measure, Normal about 1.5 times as hard, Hard about 2 times.
// The same dodging robot walks the same levels on each difficulty; "hard" is the damage it takes. It is topped up before it can die (a run that ended early
// would look like a gentle one), so the number is the damage a whole level deals. A robot is not a person: trust the ratio, not the damage.
//   node tools/dev/difficulty-ratio.mjs [--seeds=8] [--normal={"enemyHp":0.8}] [--hard={...}] [ID...]     (a minute on ten processes)
import { spawn } from 'node:child_process';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '../..'),
  LEVELS = 'C1E1M01 C1E1M02 C1E1M03 C1E1M05 C1E2M02 C1E2M05 C1E3M03 C1E4M03 C1E4M06 C2M03 C2M07 C2M11 C2M18'.split(' '),
  DS = ['easy', 'normal', 'hard'];
const args = process.argv.slice(2),
  opt = (k, d) =>
    args
      .find((a) => a.startsWith(`--${k}=`))
      ?.split('=')
      .slice(1)
      .join('=') ?? d;

if (args[0] === 'one') {
  const [, id, d, seeds, ov, part = 0, parts = 1] = args;
  const { DIFFICULTY } = await import('../../src/engine/defs.js'),
    { loadMapFile, loadRouteFile, runRoute } = await import('../../src/engine/harness.js');
  Object.assign(DIFFICULTY[d], JSON.parse(ov));
  const map = loadMapFile(path.join(ROOT, 'maps', id + '.json')),
    route = loadRouteFile(path.join(ROOT, 'routes', id + '.main.route.json'));
  const top = (w) => {
    if (w.player.hp > 0 && w.player.hp < 45) w.player.hp = 100;
  };
  for (let seed = 1 + Number(part); seed <= Number(seeds); seed += Number(parts)) {
    const r = runRoute(map, route, { seed, difficulty: d, weave: 2, onTick: top });
    if (r.result === 'complete') console.log(Math.round(r.world.stats.damageTaken)); // (a stuck robot soaks damage for minutes: not a run)
  }
} else {
  const ids = args.filter((a) => !a.startsWith('--')),
    maps = ids.length ? ids : LEVELS,
    seeds = opt('seeds', '8'),
    // one level's seeds are shared out as well: the slowest difficulty of one level used to be a single long job while nine processes stood idle
    parts = Math.max(1, Math.min(Number(seeds), Math.floor(30 / (maps.length * DS.length)) * 2)),
    jobs = maps.flatMap((m) => DS.flatMap((d) => Array.from({ length: parts }, (_, k) => [m, d, k]))),
    got = {},
    mean = {};
  const run = ([m, d, k]) =>
    new Promise((ok) => {
      let out = '';
      const p = spawn(process.execPath, [import.meta.filename, 'one', m, d, seeds, opt(d, '{}'), k, parts]);
      p.stdout.on('data', (x) => (out += x));
      p.on('close', () => {
        const v = ((got[m] ??= {})[d] ??= []);
        v.push(...out.trim().split('\n').filter(Boolean).map(Number));
        (mean[m] ??= {})[d] = { n: v.length, dmg: v.sort((a, b) => a - b)[v.length >> 1] ?? 0, mean: v.reduce((a, x) => a + x, 0) / (v.length || 1) }; // (the typical run: one robot wedged behind a crate soaks a thousand and drags the mean)
        ok();
      });
    });
  await Promise.all(
    Array.from({ length: 10 }, async () => {
      while (jobs.length) await run(jobs.shift());
    }),
  );
  for (const m of maps)
    console.log(m.padEnd(8), DS.map((d) => `${d} ${mean[m][d].dmg.toFixed(0)} (mean ${mean[m][d].mean.toFixed(0)}, ${mean[m][d].n} runs)`).join('  '));
  for (const d of DS.slice(1)) {
    const l = maps.filter((m) => mean[m].easy.dmg > 3 && mean[m][d].dmg > 0).map((m) => Math.log(mean[m][d].dmg / mean[m].easy.dmg));
    console.log(`${d}: ${Math.exp(l.reduce((a, b) => a + b, 0) / l.length).toFixed(2)} x easy (the typical level)`);
  }
}
