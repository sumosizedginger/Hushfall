// The ferry the tide takes (src/engine/castoff.js): the win is settled first, nobody can die or go overboard, a pod can be shot out of the air, and no
// other level, route or save hears of it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, step, drainEvents, hashWorld } from '../src/engine/world.js';
import { loadMapFile } from '../src/engine/harness.js';
import { RIDE, castOff, rideCarry, rideErrors, stepRide } from '../src/engine/castoff.js';
import { DECK, deckBlocks, ferryAt, overDeck } from '../src/engine/ferry.js';
import { shootPod, podAt } from '../src/engine/podbell.js';

const map = loadMapFile('maps/C1E1M01.json'),
  still = { move: [0, 0], yaw: 0, pitch: 0 };
function aboard(difficulty = 'easy', seed = 3) {
  const w = createWorld(map, { seed, difficulty });
  w.enemies.length = 0;
  Object.assign(w.player, { x: map.exits[0].x, z: map.exits[0].z, y: 0, hp: 40 });
  step(w, still);
  assert.equal(w.status, 'complete');
  return w;
}
test('the level is won before she moves: stats and what is carried on do not change on the way', () => {
  const w = aboard(),
    end = JSON.stringify(w.endStats);
  assert.ok(castOff(w) && !castOff(w));
  const carry = JSON.stringify(rideCarry(w));
  while (stepRide(w, { ...still, move: [Math.sin(w.tick / 40), Math.cos(w.tick / 70)] })) {
    assert.ok(overDeck(w, w.player.x, w.player.z) && w.player.y >= DECK.y - 0.01, 'on her deck');
    assert.ok(w.player.hp >= RIDE.floor && w.status === 'complete');
    assert.ok(w.enemies.every((e) => Number.isFinite(e.x + e.y + e.z)));
  }
  assert.equal(JSON.stringify(w.endStats), end);
  assert.equal(JSON.stringify(rideCarry(w)), carry);
  assert.equal(JSON.parse(carry).hp ?? 40, 40);
  const ev = drainEvents(w).map((e) => e.type);
  assert.equal(ev.filter((t) => t === 'pod_hurl').length, map.castoff.pods.length);
  assert.equal(ev.filter((t) => t === 'pod_land').length, map.castoff.pods.length);
  assert.ok(ev.includes('ferry_adrift') && ev.at(-1) === 'ride_over');
  assert.ok(w.enemies.filter((e) => e.state !== 'dead').length <= RIDE.crowd);
});
test('the same ride twice is the same ride', () => {
  const run = () => {
    const w = aboard('hard', 9);
    castOff(w);
    for (let i = 0; i < 1500; i++) stepRide(w, { ...still, yaw: 0.002, fire: i % 40 === 0 });
    return hashWorld(w);
  };
  assert.equal(run(), run());
});
test('a thrown pod shot in the air never lands', () => {
  const w = aboard();
  castOff(w);
  while (!w.ride.pods.length) stepRide(w, still);
  for (let i = 0; i < 40; i++) stepRide(w, still);
  const q = w.ride.pods[0],
    n = w.enemies.length;
  assert.equal(podAt(w, q.x, q.y + 0.5, q.z), q);
  shootPod(w, q);
  assert.equal(w.ride.sky, 1);
  for (let i = 0; i < 60; i++) stepRide(w, still);
  assert.equal(w.ride.pods[0].down, 'shot');
  assert.ok(drainEvents(w).some((e) => e.type === 'sky_pop'));
  assert.ok(w.enemies.length === n || w.ride.pods.length > 1);
});
test('she starts where she is moored, goes smoothly, and clears the pier and the pilot house', () => {
  const s = map.scenery.find((o) => o.kind === 'ferry'),
    P = map.castoff.path,
    a = ferryAt(P, 0);
  assert.ok(Math.hypot(a.x - s.x, a.z - s.z) < 0.5, 'no leap at the start');
  let old = a,
    v = 0;
  for (let t = 1 / 60; t < map.castoff.end; t += 1 / 60) {
    const q = ferryAt(P, t),
      now = Math.hypot(q.x - old.x, q.z - old.z) * 60;
    assert.ok(now < 3 && Math.abs(now - v) < 0.2, 'no jerk at ' + t.toFixed(1));
    // her hull (bow -29 .. stern 12.5, quay side 0) against the solid ground of the map
    for (let u = -18; u <= 12 && q.z < 65.5; u += 2)
      // (past that lies the map's own border: open sea)

      assert.ok(
        !['wall', 'outdoor', 'floor'].includes(map.kind(Math.floor((q.x + u) / 2), Math.floor((q.z + 0.2) / 2))) || t < 1,
        `aground at ${t.toFixed(1)}`,
      );
    v = now;
    old = q;
  }
  const w = aboard();
  castOff(w);
  assert.ok(!deckBlocks(w, w.player.x, w.player.z, 0.4), 'you do not begin inside a wall');
});
test('the map says it right, and only one map has it', () => {
  assert.deepEqual(rideErrors({ targets: [1], castoff: JSON.parse(JSON.stringify(map.castoff)) }), []);
  assert.ok(rideErrors({ targets: [], castoff: { path: [], pods: [{ t: 1, hatch: 'nobody' }], tolls: [] } }).length > 4);
  const w = createWorld(loadMapFile('maps/C1E1M02.json'), { seed: 1 });
  w.status = 'complete';
  assert.equal(castOff(w), false);
});
