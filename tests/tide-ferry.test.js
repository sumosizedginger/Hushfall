// THE FERRY TERMINAL'S OWN QUAY (level 6): the mechanism is tested in tests/springtide.test.js; this holds what the MAP does with it. Wherever on the low quay the water
// finds her, it carries her out to dry steps, once and with one bruise; wherever she stands when the horn blows, ten seconds are enough to walk out; and nothing else floods.
// (2026-12-29: beside the shed steps the sea saw no way out while it was only just deep, and took her again every tick: dead in a third of a second. A robot found it.)
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, step, drainEvents } from '../src/engine/world.js';
import { cellFloor, deepAt, floorAt, tideWet } from '../src/engine/terrain.js';
import { waterNow } from '../src/engine/tide.js';
import { SPRING } from '../src/engine/springtide.js';
import { PLAYER, STEP, TICK } from '../src/engine/defs.js';
import { shippedMap } from './helpers.js';

const map = shippedMap('C1E1M06'),
  C = map.cell,
  T = map.tide.turn,
  idle = { move: [0, 0], yaw: 0, pitch: 0, fire: false, aim: false, sprint: false, use: false, weapon: null, weaponStep: 0, map: false },
  open = (x, z) => ['floor', 'outdoor'].includes(map.kind(x, z)),
  cells = [];
for (let z = 0; z < map.h; z++) for (let x = 0; x < map.w; x++) if (open(x, z)) cells.push([x, z]);
/** a world whose clock stands at second t, with nobody in it but her */
const at = (t, opt = {}) => {
  const w = createWorld(map, { seed: 1, difficulty: 'normal', ...opt });
  w.enemies.length = 0;
  w.pickups.length = 0;
  w.tick = 10000;
  w.time = w.tick * TICK;
  w.turn = { at: w.tick - Math.round(t / TICK), n: 0, horn: 0 };
  return w;
};
const top = map.tide.levels[2],
  high = at(top[0] + 1),
  drowned = cells.filter(([x, z]) => deepAt(high, x, z) && map.sectorAt(x, z) < 0),
  props = new Set(map.props.filter((p) => p.kind === 'solid' || p.kind === 'pillar').map((p) => [Math.floor(p.x / C), Math.floor(p.z / C)].join())),
  stand = drowned.filter((c) => !props.has(c.join()));

test('the quay is a real place, and it is the only one that drowns', () => {
  assert.ok(stand.length > 300, stand.length + ' cells');
  const R = map.tide.rect;
  for (const [x, z] of cells) if (tideWet(high, x, z)) assert.ok(x >= R[0] && x <= R[2] && z >= R[1] && z <= R[3], `${x},${z} floods and is not the quay`);
  const low = at(map.tide.levels[1][0] - 1);
  for (const [x, z] of cells) assert.equal(tideWet(low, x, z), false, `${x},${z} is wet at low water`);
});

test('the steps where the sea puts her down are ground she can stand on, over the highest water', () => {
  for (const [x, z] of T.steps) {
    assert.ok(open(x, z), `${x},${z}`);
    assert.ok(cellFloor(high, x, z) > waterNow(high), `${x},${z} is under water`);
  }
});

test('wherever the water finds her, it carries her out: once, to the steps, for one bruise', () => {
  const floor = stand.find((c) => map.floor(...c) === 0);
  let just = map.tide.levels[1][0]; // the first moment that the floor of the quay is out of her depth
  while (just < top[0] && !deepAt(at(just), ...floor)) just += 0.1;
  assert.ok(just < top[0], 'the test asks at the right second');
  const bad = [];
  for (const t of [just, top[0] + 2])
    for (const [x, z] of stand) {
      if (!deepAt(at(t), x, z)) continue; // (a low step, before the top of the tide)
      const w = at(t),
        p = w.player;
      Object.assign(p, { x: (x + 0.5) * C, z: (z + 0.5) * C, y: floorAt(w, (x + 0.5) * C, (z + 0.5) * C), hp: 100, armor: 0 });
      let swept = 0,
        i = 0;
      for (; i < 9 / TICK && (!i || w.turn.you); i++) {
        step(w, idle);
        swept += drainEvents(w).filter((e) => e.type === 'swept' && e.you).length;
      }
      // (and she is left alone there: the whole of that high water)
      for (let k = 0; k < 60; k++) {
        step(w, idle);
        swept += drainEvents(w).filter((e) => e.type === 'swept' && e.you).length;
      }
      const c = [Math.floor(p.x / C), Math.floor(p.z / C)];
      if (swept !== 1 || !T.steps.some((q) => q.join() === c.join()) || p.hp < 100 - SPRING.you || p.hp > 95) bad.push(`${x},${z} at ${t.toFixed(0)} s: ${swept} times, put down at ${c}, ${p.hp} health`); // prettier-ignore
    }
  assert.deepEqual(bad.slice(0, 5), [], bad.length + ' places');
});

test('ten seconds from the horn are enough to walk out, from every cell of the quay', () => {
  // (metres to the nearest step over her depth, walking and not running, over ground a step at a time)
  const far = new Map(T.steps.map((q) => [q.join(), 0])),
    todo = T.steps.map((q) => [...q]);
  for (const [x, z] of todo)
    for (const [i, j] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const n = [x + i, z + j];
      if (far.has(n.join()) || !open(...n) || props.has(n.join()) || map.sectorAt(...n) >= 0 || Math.abs(map.floor(x, z) - map.floor(...n)) > STEP + 1e-6) continue; // prettier-ignore
      far.set(n.join(), far.get(x + ',' + z) + C);
      todo.push(n);
    }
  const late = stand.filter((c) => !(far.get(c.join()) / PLAYER.speed < SPRING.horn));
  assert.deepEqual(late, [], 'too far to walk');
});

test('no puddle hangs down a stair: every tread of the level is drawn with dry stone, and the open quay is not', async () => {
  const { buildLevel } = await import('../src/render/levelmesh.js'),
    { nodeTextures } = await import('../tools/dev/raytrace.mjs'),
    m = map,
    { group } = buildLevel(m, nodeTextures(), { field: false, lampBake: false }),
    wet = new Set();
  group.updateMatrixWorld(true);
  group.traverse((o) => {
    if (!o.isMesh || o.material.userData?.surface !== 'floor' || o.material.userData.dry) return;
    const p = o.geometry.attributes.position,
      at = o.geometry.index?.array ?? Array.from({ length: p.count }, (_, i) => i);
    for (let i = 0; i + 2 < at.length; i += 3) {
      const mid = (g) => (g(at[i]) + g(at[i + 1]) + g(at[i + 2])) / 3;
      wet.add([mid((k) => p.getX(k)), mid((k) => p.getZ(k))].map((v) => Math.floor(v / m.cell)).join());
    }
  });
  const stair = [];
  for (let z = 12; z <= 21; z++) for (let x = 50; x <= 52; x++) stair.push(x + ',' + z);
  for (let z = 19; z <= 25; z++) for (let x = 28; x <= 31; x++) stair.push(x + ',' + z);
  assert.deepEqual(stair.filter((c) => wet.has(c)), []); // prettier-ignore
  assert.ok(wet.size > 200, `the quay has its puddles (${wet.size} cells)`);
});
