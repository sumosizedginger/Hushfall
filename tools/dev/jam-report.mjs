// Creatures standing inside one another, and how each pair came to be there: the route bot plays a map's main route and every pair of living creatures
// whose bodies overlap is followed from the first tick to the last. `jammed` = seconds both were awake, overlapping, and neither moved 5 cm in the second.
// Node only, deterministic.
//   node tools/dev/jam-report.mjs <ID> [easy|normal|hard ...]
import path from 'node:path';
import { loadMapFile, loadRouteFile, runRoute } from '../../src/engine/harness.js';
import { ENEMIES } from '../../src/engine/defs.js';

const root = path.resolve(import.meta.dirname, '../..'),
  [id, ...ds] = process.argv.slice(2);
if (!id) {
  console.error('usage: jam-report.mjs <ID> [difficulty ...]');
  process.exit(2);
}
const map = loadMapFile(process.env.MAP_FILE ?? path.join(root, 'maps', id + '.json')),
  route = loadRouteFile(path.join(root, 'routes', id + '.main.route.json')),
  SLACK = 0.02;
const cell = (v) => (v / map.cell).toFixed(1);

for (const difficulty of ds.length ? ds : ['easy', 'normal', 'hard'])
  for (const seed of [1, 2, 3]) {
    const pairs = new Map(),
      born = new Map(),
      was = new Map();
    const onTick = (w, t) => {
      const live = w.enemies.filter((e) => e.state !== 'dead');
      for (const e of live) if (!born.has(e.id)) born.set(e.id, { t, x: e.x, z: e.z });
      if (t % 60 === 0)
        for (const e of live) {
          const o = was.get(e.id);
          was.set(e.id, { x: e.x, z: e.z, still: !!o && Math.hypot(o.x - e.x, o.z - e.z) < 0.05 });
        }
      for (let i = 0; i < live.length; i++)
        for (let j = i + 1; j < live.length; j++) {
          const a = live[i],
            b = live[j],
            gap = Math.hypot(a.x - b.x, a.z - b.z) - ENEMIES[a.kind].radius - ENEMIES[b.kind].radius;
          if (gap > -SLACK) continue;
          const k = a.id + ':' + b.id;
          let q = pairs.get(k);
          if (!q) pairs.set(k, (q = { a, b, t, ax: a.x, az: a.z, bx: b.x, bz: b.z, sa: a.state, sb: b.state, n: 0, jam: 0, deep: 0 }));
          q.n++;
          q.deep = Math.max(q.deep, -gap);
          const awake = a.state !== 'idle' && b.state !== 'idle' && a.state !== 'calm' && b.state !== 'calm';
          if (awake && was.get(a.id)?.still && was.get(b.id)?.still) q.jam++;
        }
    };
    const r = runRoute(map, route, { seed, difficulty, onTick });
    console.log(
      `${id} ${difficulty} seed ${seed}: ${r.result}${r.failure ? ' (' + r.failure + ')' : ''}, ${(r.ticks / 60).toFixed(0)} s, damage ${r.world.stats.damageTaken}, hp ${Math.round(r.world.player.hp)}, kills ${r.world.stats.kills}`,
    );
    for (const q of [...pairs.values()].sort((x, y) => y.jam - x.jam || y.n - x.n)) {
      const how = (e, s) => {
        const o = born.get(e.id);
        return `${e.kind}#${e.id}${e.group ? '/' + e.group : ''}${e.summoned ? ' summoned' : ''}${e.revived ? ' raised' : ''} ${s} born ${(o.t / 60).toFixed(1)}s @${cell(o.x)},${cell(o.z)}`;
      };
      console.log(
        `  overlap ${q.deep.toFixed(2)} m from ${(q.t / 60).toFixed(1)} s for ${(q.n / 60).toFixed(1)} s, jammed ${(q.jam / 60).toFixed(1)} s, at ${cell(q.ax)},${cell(q.az)}: ${how(q.a, q.sa)} + ${how(q.b, q.sb)}`,
      );
    }
  }
