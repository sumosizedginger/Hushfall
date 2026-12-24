// THE LINE (Customs Hall's ending): the win is settled first, nothing can hurt you, the people come down alive, your own cord parts only when you mean it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, drainEvents, restartWorld, step } from '../src/engine/world.js';
import { loadWorld, makeSave, parseSave } from '../src/engine/save.js';
import { loadMapFile } from '../src/engine/harness.js';
import { LINE, freightCarry, freightErrors, lineAt, linePods, shutting, stepFreight, takeUp } from '../src/engine/freight.js';

const map = loadMapFile('maps/C1E1M02.json'),
  still = { move: [0, 0], yaw: 0, pitch: 0 };
function won() {
  const w = createWorld(map, { seed: 3, difficulty: 'easy' }),
    x = map.exits[0];
  Object.assign(w.player, { x: x.x, z: x.z, y: 0, keys: ['brass', 'iron'] });
  for (let i = 0; i < 3 && w.status === 'playing'; i++) step(w, still);
  assert.equal(w.status, 'complete');
  drainEvents(w);
  return w;
}
const run = (w, s, cmd = still) => {
  for (let i = 0; i < s * 60 && stepFreight(w, cmd); i++);
};
/** turn the player to a pod of the line and shoot at it, for at most `s` seconds */
function shootAt(w, i, s) {
  for (let k = 0; k < s * 60 && w.freight.freed[i] == null; k++) {
    const q = linePods(w).find((o) => o.i === i),
      p = w.player,
      dx = q.x - p.x,
      dy = q.y - (p.y + 1.6),
      dz = q.z - p.z;
    p.yaw = Math.atan2(-dx, -dz);
    p.pitch = Math.atan2(dy, Math.hypot(dx, dz));
    stepFreight(w, { ...still, fire: true });
  }
}

test('left alone the flower shuts on you, opens again, and never costs you the win', () => {
  const w = won(),
    hp = w.player.hp;
  assert.ok(takeUp(w) && !takeUp(w));
  assert.equal(shutting(w.freight), 0);
  let top = 0,
    tight = 0;
  for (let i = 0; i < 100 * 60; i++) {
    assert.ok(stepFreight(w, still));
    top = Math.max(top, w.player.y);
    tight = Math.max(tight, shutting(w.freight));
    const f = lineAt(map.freight.path, w.freight.t);
    assert.ok(Math.abs(w.player.x - f.x) < 1e-6 && Math.abs(w.player.y - (f.y - LINE.hook)) < 1e-6);
  }
  assert.ok(top > 12 && tight === 1 && w.freight.laps >= 2 && w.player.hp >= hp && w.status === 'complete');
  assert.ok(!drainEvents(w).some((e) => e.type === 'ride_over'));
});

test('who was let down stays let down when it opens again', () => {
  const w = won();
  takeUp(w);
  run(w, 13);
  shootAt(w, 1, 4);
  while (!w.freight.laps) stepFreight(w, still);
  assert.ok(w.freight.freed[1] < w.freight.t && !linePods(w).some((q) => q.i === 1) && w.freight.n === 1);
});

test('shot loose, you fall out of the sky into the next level, once, and a save made on the way down still loads', () => {
  const next = loadMapFile('maps/C1E1M03.json'),
    w = won();
  takeUp(w);
  const w3 = createWorld(next, { seed: 4, difficulty: 'easy', carry: { ...freightCarry(w), fall: true } }),
    ground = createWorld(next, { seed: 4, difficulty: 'easy' }).player.y,
    hp = w3.player.hp;
  assert.ok(w3.player.y > ground + 15 && w3.player.air);
  const back = loadWorld(parseSave(JSON.stringify(makeSave(w3, 'level-start', { now: 1 }))).save, () => next);
  assert.ok(back.ok, back.detail);
  let n = 0;
  while (w3.player.air && n++ < 300) step(w3, still);
  assert.ok(n > 40 && n < 150 && Math.abs(w3.player.y - ground) < 0.01 && w3.player.hp === hp, `${n} ticks`);
  assert.ok(Math.hypot(w3.player.x - next.spawn.x, w3.player.z - next.spawn.z) < 0.1);
  assert.ok(!restartWorld(w3).player.air);
  const inside = createWorld(map, { seed: 4, difficulty: 'easy', carry: { fall: true } });
  assert.equal(!!inside.player.air, map.kind(Math.floor(map.spawn.x / map.cell), Math.floor(map.spawn.z / map.cell)) === 'outdoor');
});

test('every gun opens a pod of the line, before you and behind you', () => {
  for (const gun of ['flare', 'scattergun', 'rivet'])
    for (const i of [1, -1, gun === 'scattergun' ? 2 : 3]) {
      const w = won();
      if (!w.player.weapons.includes(gun)) w.player.weapons.push(gun);
      w.player.weapon = gun;
      takeUp(w);
      run(w, 13);
      shootAt(w, i, 4);
      assert.ok(w.freight.freed[i] != null, `${gun} at ${i}`);
      assert.equal(w.freight.n, Object.keys(w.freight.freed).length);
    }
});

test('a shot straight up parts your own cord over the water; level, or too early, it does not', () => {
  const w = won();
  takeUp(w);
  w.player.pitch = 1.2;
  run(w, LINE.own - 0.5, { ...still, fire: true });
  assert.equal(w.freight.cut, null);
  w.player.pitch = 0;
  w.player.yaw = 0;
  run(w, 6, { ...still, fire: true });
  assert.equal(w.freight.cut, null);
  w.player.pitch = 1.2;
  run(w, 5, { ...still, fire: true });
  assert.ok(w.freight.cut != null && w.freight.t >= w.freight.end && w.freight.end < map.freight.end);
  assert.equal(drainEvents(w).at(-1).type, 'ride_over');
});

test('a map file that is wrong is told so', () => {
  assert.deepEqual(freightErrors({ freight: map.freight }), []);
  assert.ok(freightErrors({ freight: { ...map.freight, path: [[0, 1, 2]] } }).length);
  assert.ok(freightErrors({ freight: map.freight, castoff: {} }).length);
});

test('the Heavy passes for a bell: shots beside it do not wake it, the key does', () => {
  const w = createWorld(map, { seed: 3, difficulty: 'easy' }),
    e = w.enemies.find((o) => o.kind === 'bulwark'),
    key = w.pickups.find((o) => o.kind === 'key_brass');
  assert.ok(e && Math.hypot(e.x - key.x, e.z - key.z) < 6);
  w.enemies = [e];
  Object.assign(w.player, { x: e.x, z: e.z - 9, y: 0, yaw: 0, hp: 1e5 });
  for (let i = 0; i < 90; i++) step(w, { ...still, fire: true });
  assert.equal(e.state, 'idle');
  Object.assign(w.player, { x: key.x, z: key.z, y: key.y });
  for (let i = 0; i < 5; i++) step(w, still);
  assert.notEqual(e.state, 'idle');
});
