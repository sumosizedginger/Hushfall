// WHEN THE BELL STRIKES THERE IS SOMETHING TO SEE (2026-12-29). Levels 1 and 2 passed every law and so did levels 3 to 5, and yet the owner called only the first two done.
// What no law had asked: on level 5 one toll in three opened pods nobody could see, the farthest of them 46 m off. Played by the dodging robot, on Easy.
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { loadMapFile, loadRouteFile, runRoute } from '../src/engine/harness.js';
import { createWorld } from '../src/engine/world.js';
import { LAW, nextPods, podsOf } from '../src/engine/podbell.js';
import { eyeTo, seesPod } from '../src/engine/podsight.js';
import { hasLOS } from '../src/engine/simcore.js';

const ROOT = path.resolve(import.meta.dirname, '..'),
  LEVELS = ['C1E1M01', 'C1E1M02', 'C1E1M03', 'C1E1M04', 'C1E1M05'];

for (const id of LEVELS)
  test(`${id}: nine tolls in ten open a pod she sees shake or open`, () => {
    const map = loadMapFile(path.join(ROOT, 'maps', id + '.json')),
      route = loadRouteFile(path.join(ROOT, 'routes', id + '.main.route.json'));
    let of = 0,
      seen = 0;
    for (const seed of [1, 2, 3]) {
      const w = createWorld(map, { seed, difficulty: 'easy' }),
        rung = [];
      let tolls = 0;
      runRoute(map, route, {
        world: w,
        seed,
        difficulty: 'easy',
        weave: 2,
        onTick: () => {
          if ((w.bell?.tolls ?? 0) > tolls && !w.freight && !w.ride) {
            tolls = w.bell.tolls;
            const pods = podsOf(w).filter((q) => w.pods?.[q.key]?.lit && w.pods[q.key].open === null && w.pods[q.key].stir >= w.time - 0.05);
            if (pods.length) rung.push({ pods, at: w.time, ok: false });
          }
          for (const r of rung) if (!r.ok && w.time < r.at + 4) r.ok = r.pods.some((q) => eyeTo(w, q));
        },
      });
      of += rung.length;
      seen += rung.filter((r) => r.ok).length;
    }
    assert.ok(of >= 9, `${of} tolls`);
    assert.ok(seen / of >= 0.9, `${seen} of ${of}`);
  });

test('a pod over the edge is in sight although its floor is not, and one far off and out of sight is left for later', () => {
  let edge = 0,
    left = 0;
  for (const id of LEVELS) {
    const map = loadMapFile(path.join(ROOT, 'maps', id + '.json'));
    for (let z = 1; z < map.h; z += 3)
      for (let x = 1; x < map.w; x += 3) {
        if (!['floor', 'outdoor'].includes(map.kind(x, z))) continue;
        const w = createWorld(map, { seed: 1, difficulty: 'easy' });
        Object.assign(w.player, { x: (x + 0.5) * map.cell, z: (z + 0.5) * map.cell });
        const next = nextPods(w);
        edge += podsOf(w).filter((q) => q.out && eyeTo(w, q) && !hasLOS(w, w.player.x, w.player.z, q.x, q.z)).length;
        for (const q of next) if (!seesPod(w, q)) assert.ok(Math.hypot((q.home?.[0] ?? q.x) - w.player.x, (q.home?.[1] ?? q.z) - w.player.z) <= LAW.unseen + map.cell, `${id} ${x},${z}: ${q.key}`); // prettier-ignore
        if (!next.length) left++;
      }
  }
  assert.ok(edge > 20 && left > 20, `${edge} over an edge, ${left} places where it waits`);
});
