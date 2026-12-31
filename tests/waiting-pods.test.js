// "WHEN I GRABBED KEYS IT DIDN'T SET OFF THE BELL AND RELEASE MONSTERS" (the owner, F9, 2026-12-24). It had rung, and every pod it could reach was already
// open. A pod may WAIT for a key now: no other ring opens it, that key's ring opens every one that waits for it, and a shot still opens it early.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createWorld, step } from '../src/engine/world.js';
import { loadMapFile } from '../src/engine/harness.js';
import { mapPods } from '../src/engine/pods.js';
import { nearPods, ringBell, shootPod } from '../src/engine/podbell.js';
import { pullPlug } from '../src/engine/plug.js';

const map = loadMapFile('maps/C1E1M02.json'),
  idle = { move: [0, 0], yaw: 0, pitch: 0 },
  waiting = (key) => mapPods(map).filter((q) => q.waits === key),
  opened = (w, list) => list.filter((q) => w.pods?.[q.key]?.open != null).length;
function world(difficulty = 'easy') {
  const w = createWorld(map, { seed: 4, difficulty });
  w.enemies.length = 0;
  w.player.hp = 1e6;
  return w;
}
const run = (w, s) => {
  for (let i = 0; i < s * 60; i++) step(w, idle);
};
/** stand on a pickup, as a player who walks over it does */
function take(w, kind) {
  const k = w.pickups.find((q) => q.kind === kind);
  Object.assign(w.player, { x: k.x, z: k.z, y: k.y });
  run(w, 0.1);
  assert.ok(w.player.keys.includes(kind.slice(4)), kind);
}

test('every key of the level has pods that wait for it: some for the first two, ten for the last', () => {
  assert.ok(waiting('brass').length >= 4 && waiting('iron').length >= 4);
  assert.equal(waiting('bell').length, 10);
});
test('no other ring touches them, however often the bell goes', () => {
  const w = world();
  for (let i = 0; i < 40; i++) {
    w.time += 20;
    ringBell(w, i % 2 ? 'taken' : 'shot');
    run(w, 0.05);
  }
  assert.equal(nearPods(w).length, 0, 'everything else has been opened');
  for (const k of ['brass', 'iron', 'bell'])
    assert.ok(
      waiting(k).every((q) => !w.pods[q.key]),
      k,
    );
});
for (const key of ['brass', 'iron', 'bell'])
  test(`the ${key} key opens all of its own, one after the other, and none of the others'`, () => {
    const w = world(),
      mine = waiting(key);
    run(w, 3);
    take(w, 'key_' + key);
    run(w, 1);
    assert.ok(opened(w, mine) < mine.length, 'not all at once: you see them shake');
    run(w, 14);
    assert.equal(opened(w, mine), mine.length);
    for (const k of ['brass', 'iron', 'bell'].filter((o) => o !== key)) assert.equal(opened(w, waiting(k)), 0);
  });
// (level 2's own last hall goes off all at once now, tests/room-flash.test.js: this is the rule of a string on any other level)
test('those that hang on one line: shoot one and the next ones shake and open too, and it goes no further', () => {
  const w = world(),
    plain = { first: map.bell.first },
    mine = waiting('bell');
  Object.defineProperty(w, 'map', { value: Object.create(map, { bell: { value: plain } }), enumerable: false, configurable: true });
  Object.assign(w.player, { x: mine[0].x, z: mine[0].z - 3, y: 0 });
  shootPod(w, mine[0]);
  assert.equal(opened(w, mine), 1);
  run(w, 5);
  const n = opened(w, mine);
  assert.ok(n >= 2 && n <= 4, `${n}`);
  run(w, 6);
  assert.equal(opened(w, mine), n);
});
// "The ending can be run past" (AGY, 2026-12-25): the whole crowd of a key came to where the key had lain, and nobody was at the door
test('whoever guards a door sleeps through the ring of its key, under water or not, and opens when the player brings the key there', () => {
  const m = loadMapFile('maps/C1E1M04.json'),
    guards = mapPods(m).filter((q) => q.guards && q.x > 58 * m.cell),
    landing = mapPods(m).filter((q) => q.guards && q.x <= 58 * m.cell), // (three by the office door: they come when you are among them)
    others = mapPods(m).filter((q) => q.waits === 'iron' && !q.guards),
    gate = [...m.doors.values()].find((d) => d.key === 'iron' && d.cx === 73);
  assert.ok(guards.length >= 4 && others.length >= 6);
  for (const drained of [false, true]) {
    const w = createWorld(m, { seed: 4, difficulty: 'easy' });
    w.enemies.length = 0;
    w.player.hp = 1e6;
    if (drained) pullPlug(w);
    // (this is about the RING of the key: since 2026-12-28 a toll wakes a guard too, when all else in sight is open, so here the bell never comes to toll)
    const run = (x, s) => {
      for (let i = 0; i < s * 60; i++) {
        if (x.bell?.last) x.bell.last = Math.max(x.bell.last, x.time - 5);
        step(x, idle);
      }
    };
    run(w, 20);
    take(w, 'key_iron');
    run(w, 30);
    assert.equal(opened(w, others), others.length, 'the ones that wait for it come');
    assert.equal(opened(w, guards), 0, 'the guards do not');
    if (drained) assert.equal(opened(w, landing), 0, 'nor those by the office door');
    if (!drained) pullPlug(w);
    w.enemies.length = 0;
    run(w, 20);
    Object.assign(w.player, { x: 123, z: 41, y: 0 });
    run(w, 1);
    assert.equal(opened(w, guards), 0, 'first they shake');
    run(w, 6);
    assert.equal(opened(w, guards), 2, 'then the two at the foot of the steps');
    Object.assign(w.player, { x: 131, z: 41, y: 0 });
    run(w, 6);
    assert.equal(opened(w, guards), guards.length, 'and as she goes on, the two in the bay: between her and the door');
    assert.ok(w.enemies.every((e) => e.x < gate.cx * m.cell));
  }
});
test('the hall can be left: its shutter asks for the key, and the key is there', () => {
  const door = [...map.doors.values()].find((d) => d.key === 'bell');
  assert.ok(door && map.entities.some((e) => e.type === 'pickup' && e.kind === 'key_bell'));
  assert.ok(map.exits[0].x > (door.cx + 1) * map.cell, 'the way out is behind it');
});
// THE LAW ("we firmly established that in Marrow it needs to carry forward"), for every level with the bell, the ones not built yet too. What they met: a careful
// player had emptied every pod the ring could reach. So: everything that does not wait is open already, and each key still lets something out. Marrow Quay is
// left as it is: its keys open the nearest three and its owner calls it perfect
for (const id of fs
  .readdirSync('maps')
  .map((f) => f.slice(0, -5))
  .filter((f) => f !== 'C1E1M01' && JSON.parse(fs.readFileSync(`maps/${f}.json`, 'utf8')).bell)
  .filter((f) => !loadMapFile(`maps/${f}.json`).choir)) // (the tower has no key: the bells of its stair open its pods, tests/choir.test.js)
  test(`${id}: each key lets something out, even for somebody who has emptied everything on the way`, () => {
    const m = loadMapFile(`maps/${id}.json`),
      keys = [...new Set(createWorld(m, { seed: 1, difficulty: 'easy' }).pickups.map((q) => q.kind))].filter((k) => k.startsWith('key_'));
    assert.ok(keys.length);
    for (const kind of keys) {
      const w = createWorld(m, { seed: 1, difficulty: 'easy' });
      w.enemies.length = 0;
      w.player.hp = 1e6;
      w.pods ??= {};
      for (const q of mapPods(m)) if (!q.waits) w.pods[q.key] = { stir: 0, due: 0, open: 0, out: q.n };
      run(w, 3); // (the first ring, two seconds in, comes before anybody has a key)
      const before = mapPods(m).filter((q) => w.pods[q.key]).length;
      take(w, kind);
      const own = !mapPods(m).some((q) => w.pods[q.key] && q.waits) && mapPods(m).find((q) => q.waits === kind.slice(4));
      if (own) Object.assign(w.player, { x: own.x, z: own.z }); // (into the room they hang in)
      run(w, 8); // (a key whose pods hang in the next room is answered there: podbell.js `owed`, `late`)
      assert.ok(mapPods(m).filter((q) => w.pods[q.key]?.open != null).length >= before + 2, kind);
    }
  });
