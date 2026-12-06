// Movement kit: a hop clears a low prop (a crate), a walker does not, and a hop that comes down short never leaves the body stuck inside it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseMap } from '../src/engine/mapformat.js';
import { createWorld, step, drainEvents, blockedCircle } from '../src/engine/world.js';
import { PLAYER } from '../src/engine/defs.js';

const idle = (o = {}) => ({ move: [0, 0], yaw: 0, pitch: 0, fire: false, aim: false, sprint: false, use: false, weapon: null, weaponStep: 0, map: false, ...o });
const SPRINT = (o = {}) => idle({ move: [0, 1], sprint: true, ...o });
const W = 40,
  row = ':'.repeat(W - 2);
const grid = ['#'.repeat(W), '#' + row + '#', '#' + row + '#', '#' + row + '#', '#'.repeat(W)];
const src = {
  format: 1,
  id: 'MV2',
  version: 1,
  name: 'Props',
  cellSize: 2,
  grid,
  doors: [],
  secrets: [],
  heights: grid.map(() => '.'.repeat(W)),
  entities: [
    { type: 'player', at: [2, 2], facing: 'east' },
    { type: 'exit', at: [W - 3, 3] },
    { type: 'prop', kind: 'crate', at: [6, 2] },
  ],
};
const world = (x) => {
  const w = createWorld(parseMap(src), { seed: 1, difficulty: 'normal' });
  Object.assign(w.player, { x, z: 5, yaw: -Math.PI / 2, y: 0 });
  return w;
};
const CRATE_X = 13;

test('a sprint-hop clears a crate; a walker is stopped by it', () => {
  const w = world(5);
  let crossed = false;
  for (let i = 0; i < 400 && !crossed; i++) {
    const d = CRATE_X - w.player.x;
    step(w, SPRINT({ jump: d < 3.6 && d > 2.6 && !w.player.air }));
    drainEvents(w);
    if (w.player.x > CRATE_X + 2) crossed = true;
  }
  assert.ok(crossed, 'cleared the crate: x ' + w.player.x);
  assert.equal(blockedCircle(w, w.player.x, w.player.z, PLAYER.radius, w.player), false, 'free after landing');
  const w2 = world(5);
  for (let i = 0; i < 300; i++) step(w2, SPRINT());
  assert.ok(w2.player.x < CRATE_X, 'a crate still blocks a walker: ' + w2.player.x);
});

test('a hop onto a crate lands ON it (y = its top), you can walk across the top, and walking off drops you to the floor', () => {
  const w = world(11.5);
  let perched = 0;
  for (let i = 0; i < 70; i++) {
    step(w, idle({ move: [0, 0.5], jump: i === 0 }));
    if (!w.player.air && Math.abs(w.player.y - 1.1) < 1e-9) perched++;
  }
  drainEvents(w);
  assert.ok(perched > 5, 'stood on the crate for a while: ' + perched + ' ticks');
  for (let i = 0; i < 120; i++) step(w, idle({ move: [0, 0.5] }));
  assert.equal(w.player.y, 0, 'walked off the far side and dropped to the floor');
  assert.equal(blockedCircle(w, w.player.x, w.player.z, PLAYER.radius, w.player), false);
});

test('a short hop at the crate never leaves the body stuck inside it', () => {
  for (const x0 of [9.5, 10.2, 10.8, 11.2]) {
    const w = world(x0);
    for (let i = 0; i < 30; i++) step(w, idle({ move: [0, 1], jump: true }));
    for (let i = 0; i < 120; i++) step(w, idle({ move: [0, 1] }));
    drainEvents(w);
    assert.equal(blockedCircle(w, w.player.x, w.player.z, PLAYER.radius, w.player), false, 'start ' + x0 + ' ended at ' + w.player.x);
  }
});
