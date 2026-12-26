// Every secret of the Drowned Chandlery can be found by somebody who looks (PT-015: the old one went unseen, "no sign of a secret"). The cupboard behind the counter has
// soot over its boards and candles burning on both sides of them; the lighthouse stair is behind a crack by the gate, with a lamp burning in it and an iron door in front of that.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createWorld, step } from '../src/engine/world.js';
import { pullPlug } from '../src/engine/plug.js';
import { waxDoors } from '../src/render/cellarrooms.js';
import { buildWorks } from '../src/render/quayworks.js';
import { shippedMap } from './helpers.js';

const idle = () => ({ move: [0, 0], yaw: 0, pitch: 0, fire: false, aim: false, sprint: false, use: false, weapon: null, weaponStep: 0, map: false });
const run = (w, s) => {
  for (let i = 0; i < s * 60; i++) step(w, idle());
};
const quiet = (m) => {
  const w = createWorld(m, { seed: 1, difficulty: 'easy' });
  w.enemies.length = 0;
  return w;
};

test('the cupboard behind the counter: two doors with wax in every seam, a gap one sees through, and something burning on the floor on both sides', () => {
  const m = shippedMap('C1E1M04'),
    s = m.secrets.find((q) => q.id === 'cupboard'),
    { panel } = s,
    d = waxDoors(m, s, {}),
    ray = new THREE.Raycaster(new THREE.Vector3(13, 9.2, 32), new THREE.Vector3(0, 0, -1)),
    meets = (x) => (ray.ray.origin.setX(x), ray.intersectObject(d.moving, true).length > 0);
  d.moving.updateMatrixWorld(true);
  assert.ok(!meets(13) && meets(13.3) && meets(12.7), 'one sees in between them, and only there');
  assert.ok(
    m.props.some((p) => p.supply && Math.abs(p.x - 13) < 1.2 && p.z < 24 && p.z > 20),
    'and what one sees is a marked crate',
  );
  const { still } = buildWorks(m, () => new THREE.Texture(), { fade: false }),
    v = new THREE.Vector3(),
    sides = new Set(),
    floor = m.floor(panel[0], panel[1] + 1);
  still.updateMatrixWorld(true);
  still.traverse((o) => {
    const p = o.isMesh && o.material.isMeshBasicMaterial ? o.geometry.attributes.position : null; // (what glows: flames)
    for (let i = 0; p && i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
      const dx = v.x / m.cell - panel[0] - 0.5;
      if (v.y - floor < 1.2 && Math.abs(v.z / m.cell - panel[1] - 1) < 0.3 && Math.abs(dx) < 1.2) sides.add(Math.sign(dx));
    }
  });
  assert.deepEqual([...sides].sort(), [-1, 1]);
});

test('the lighthouse stair: a crack that one shot opens, and behind it a door that wants the iron key: whoever finds it early has not found a way past the office', () => {
  const m = shippedMap('C1E1M04'),
    { panel, open } = m.secrets.find((s) => s.id === 'lighthouse'),
    door = (w) => w.doors.find((d) => d.cx === panel[0] && d.cz === panel[1] - 1),
    at = (w, z) =>
      Object.assign(w.player, { x: (panel[0] + 0.5) * m.cell, z: (panel[1] + z) * m.cell, y: m.floor(panel[0], panel[1] + 1), yaw: 0, pitch: 0, vx: 0, vz: 0 });
  assert.equal(open, 'shoot');
  assert.ok(
    m.props.some((p) => p.kind === 'lamp' && Math.floor(p.x / m.cell) === panel[0] && p.z / m.cell < panel[1]),
    'a lamp burns in it',
  );
  for (const key of [false, true]) {
    const w = quiet(m);
    w.pickups.length = 0;
    pullPlug(w);
    run(w, 20);
    if (key) w.player.keys.push('iron');
    at(w, 1.6);
    const wall = w.doors.find((d) => d.secretId === 'lighthouse');
    assert.ok(wall.open < 0.01, 'shut until somebody shoots it');
    for (let i = 0; i < 90; i++) step(w, { ...idle(), yaw: 0, fire: i % 40 < 6 });
    run(w, 2);
    assert.ok(wall.open > 0.99, 'a shot opens it');
    assert.ok(door(w), 'there is a door behind it');
    at(w, 0.6);
    for (let i = 0; i < 90; i++) step(w, { ...idle(), use: i === 10 });
    assert.equal(door(w).open > 0.5, key, key ? 'the key opens it' : 'and without the key it stays shut');
  }
});
