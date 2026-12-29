// WHEN THE BELL STRIKES THERE IS SOMETHING TO SEE (2026-12-29). Levels 1 and 2 passed every law and so did levels 3 to 5, and yet the owner called only the first two done.
// What no law had asked: on level 5 one toll in three opened pods nobody could see, the farthest of them 46 m off. Played by the dodging robot, on Easy.
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { loadMapFile, loadRouteFile, runRoute } from '../src/engine/harness.js';
import { createWorld, step } from '../src/engine/world.js';
import { LAW, litK, nextPods, podsOf, ringBell, roomPods } from '../src/engine/podbell.js';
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

test('the guard at the last gate of level 5 wakes for the key while the bell waits for her to see somebody else', () => {
  // (the clock that waits counted as one about to strike, and he waited with it: from twenty places beside him he never came out)
  const map = loadMapFile(path.join(ROOT, 'maps', 'C1E1M05.json'));
  let places = 0;
  for (let z = 58; z < 66; z++)
    for (let x = 41; x < 53; x++) {
      if (!['floor', 'outdoor'].includes(map.kind(x, z))) continue;
      const w = createWorld(map, { seed: 1, difficulty: 'easy' }),
        S = map.cell;
      w.enemies.length = 0;
      Object.assign(w.player, { x: (x + 0.5) * S, z: (z + 0.5) * S, hp: 1e6, keys: ['iron'] });
      const his = podsOf(w).filter((q) => q.guards && q.sealed && Math.hypot(q.x - w.player.x, q.z - w.player.z) < LAW.guard && seesPod(w, q));
      if (!his.length) continue;
      // everybody else in sight is out already, and somebody free still hangs out of sight in the same room
      w.pods = {};
      for (const q of podsOf(w)) if (!q.sealed && (q.waits || seesPod(w, q))) w.pods[q.key] = { stir: 0, due: 0, open: 0, out: 99 };
      Object.assign(w, { time: 60, tick: 3600, bell: { last: 20, rang: 20, rings: 1, tolls: 3, dark: null, lean: null } });
      if (nextPods(w).length || !roomPods(w, LAW.reach).length) continue;
      places++;
      for (let i = 0; i < 180; i++) step(w, { move: [0, 0], yaw: 0, pitch: 0 });
      assert.ok(
        his.some((q) => w.pods[q.key]),
        `from ${x},${z} he stays shut`,
      );
    }
  assert.ok(places >= 10, `${places} places`);
});

test('a pod of a crowd glows until it opens, however long that takes', () => {
  let late = 0;
  for (const id of LEVELS) {
    const map = loadMapFile(path.join(ROOT, 'maps', id + '.json'));
    for (const at of map.entities.filter((p) => p.type === 'pickup' && p.kind.startsWith('key_'))) {
      const w = createWorld(map, { seed: 1, difficulty: 'easy' });
      w.time = 60;
      Object.assign(w.player, { x: at.x, z: at.z, hp: 1e6 });
      ringBell(w, 'taken', at.kind.slice(4));
      const rung = podsOf(w).filter((q) => !q.sealed && w.pods?.[q.key]); // (one bound in iron never glows)
      for (let t = 60; t < 70; t += 0.1) {
        w.time = t;
        for (const q of rung) {
          const s = w.pods[q.key];
          if (t < s.stir + 0.1 || t >= s.due) continue;
          if (t - s.stir > LAW.glow.easy) late++;
          assert.ok(litK(w, q) > 0, `${id} ${at.kind} ${q.key} is dark ${(s.due - t).toFixed(1)} s before it opens`);
        }
      }
    }
  }
  assert.ok(late > 10, `${late}`);
});
