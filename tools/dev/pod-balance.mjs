// HOW HARD IS A LEVEL WITH PODS, FOR THREE KINDS OF PLAYER? difficulty-ratio.mjs walks a level and leaves the pods to the bell; here the same dodging robot
//   none  shoots no pod        wait  shoots a pod only while the bell's light is on it        rush  shoots every pod it sees
// and it starts a level with what it carried out of the one before, as the game does. The owner's rule: Normal about 1.5 times Easy, Hard about 2, read off
// `wait` (a careful player). It really dies here, so look at the deaths beside the damage. A robot is not a person: trust the ratio.
//   node tools/dev/pod-balance.mjs [--runs=24] [--players=wait,none,rush] [--on=easy] [C1E1M01 C1E1M02]     (levels in the order they are played; about a minute)
// 12 runs say 1 / 2.0 / 2.7 where 24 say 1 / 1.6 / 2.0: ask for 90 runs of one player before believing a decimal.
import { spawn } from 'node:child_process';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '../..'),
  DS = (process.argv.find((a) => a.startsWith('--on='))?.slice(5) ?? 'easy,normal,hard').split(','),
  args = process.argv.slice(2),
  opt = (k, d) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d,
  mid = (a) => [...a].sort((x, y) => x - y)[a.length >> 1] ?? 0;

if (args[0] === 'one') {
  const [, player, difficulty, runs, part, parts, ...ids] = args,
    { loadMapFile, loadRouteFile, runRoute } = await import('../../src/engine/harness.js'),
    { createWorld } = await import('../../src/engine/world.js'),
    { litK, podsOf, shootPod } = await import('../../src/engine/podbell.js'),
    { hasLOS } = await import('../../src/engine/simcore.js'),
    { rideCarry } = await import('../../src/engine/castoff.js'),
    levels = ids.map((id) => ({
      id,
      map: loadMapFile(path.join(ROOT, 'maps', id + '.json')),
      route: loadRouteFile(path.join(ROOT, 'routes', id + '.main.route.json')),
      dmg: [],
      low: [],
      dead: [],
      runs: 0,
    }));
  /** a pod in front of the player, near and in sight for 0.4 s, is shot: ten looks a second */
  const shooter = () => {
    const since = {};
    return (w, n) => {
      if (player === 'none' || n % 6 || !w.map.bell || w.freight || w.ride) return;
      const p = w.player;
      for (const q of podsOf(w)) {
        if ((w.pods?.[q.key]?.open ?? null) !== null) continue;
        const dx = q.x - p.x,
          dz = q.z - p.z,
          d = Math.hypot(dx, dz);
        if (d > 15 || (-Math.sin(p.yaw) * dx - Math.cos(p.yaw) * dz) / d < 0.7 || !hasLOS(w, p.x, p.z, q.x, q.z)) continue;
        if ((since[q.key] ??= n) > n - 24 || (player === 'wait' && !(litK(w, q) > 0))) continue;
        return shootPod(w, q);
      }
    };
  };
  for (let seed = 1 + Number(part); seed <= Number(runs); seed += Number(parts)) {
    let carry = null;
    for (const l of levels) {
      const w = createWorld(l.map, { seed, difficulty, carry }),
        r = runRoute(l.map, l.route, { world: w, seed, difficulty, weave: 2, onTick: shooter() });
      l.runs++;
      if (r.result === 'dead') l.dead.push(`${Math.floor(w.player.x / l.map.cell)},${Math.floor(w.player.z / l.map.cell)}`);
      if (r.result !== 'complete') break; // (a stuck robot is not a run)
      l.dmg.push(w.stats.damageTaken);
      l.low.push(Math.min(100, ...r.events.filter((e) => e.type === 'hurt').map((e) => e.hp)));
      carry = rideCarry(w);
    }
  }
  for (const { id, dmg, low, dead, runs: n } of levels) console.log(JSON.stringify({ id, dmg, low, dead, runs: n }));
} else {
  const runs = opt('runs', '24'),
    players = opt('players', 'none,wait,rush').split(','),
    parts = Math.max(1, Math.min(Number(runs), Math.floor(15 / (players.length * DS.length)))),
    ids = args.filter((a) => !a.startsWith('--')),
    list = ids.length ? ids : ['C1E1M01', 'C1E1M02'],
    got = {};
  await Promise.all(
    players.flatMap((p) =>
      DS.flatMap((d) => Array.from({ length: parts }, (_, k) => [d, k])).map(
        ([d, k]) =>
          new Promise((ok) => {
            let out = '';
            const c = spawn(process.execPath, [import.meta.filename, 'one', p, d, runs, k, parts, ...list], { stdio: ['ignore', 'pipe', 'inherit'] });
            c.stdout.on('data', (x) => (out += x));
            c.on('close', () => {
              for (const l of out
                .trim()
                .split('\n')
                .filter(Boolean)
                .map((q) => JSON.parse(q))) {
                const g = (got[[l.id, p, d]] ??= { dmg: [], low: [], dead: [], runs: 0 });
                for (const f of ['dmg', 'low', 'dead']) g[f].push(...l[f]);
                g.runs += l.runs;
              }
              ok();
            });
          }),
      ),
    ),
  );
  for (const id of list)
    for (const p of players) {
      const r = DS.map((d) => got[[id, p, d]]).map((g) => ({ ...g, dmg: mid(g.dmg), low: mid(g.low) })),
        say = r.map((q, i) => `${DS[i]} ${q.dmg} (lowest ${q.low}, dead ${q.dead.length} of ${q.runs})`).join('  ');
      console.log(id, p.padEnd(5), say, ' x ' + r.map((q) => (q.dmg / (r[0].dmg || 1)).toFixed(1)).join(' / '));
      const at = (r[2]?.dead ?? []).reduce((m, k) => m.set(k, (m.get(k) ?? 0) + 1), new Map());
      if (r[2]?.dead.length > 3) console.log('   on Hard it dies at', [...at].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, n]) => `${k} (${n})`).join(', ')); // prettier-ignore
    }
}
