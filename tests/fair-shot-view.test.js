// THE OWNER'S NOTES OF 2026-12-24, LATE MORNING, AS THEY ARE DRAWN: what tests/fair-shot.test.js says of the rules, the picture shows in the same place.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { GameView } from '../src/render/view.js';
import { createWorld, drainEvents, step } from '../src/engine/world.js';
import { loadMapFile } from '../src/engine/harness.js';
import { hungAt, hungOf, hurtHung, whereHung } from '../src/engine/falls.js';
import { ROLL, laneOf, rollersOf } from '../src/engine/rollers.js';
import { stubRenderer, texProxy } from './stubs.js';
import { FINISHED } from './helpers.js';

const quay = loadMapFile('maps/C1E1M01.json'),
  hall = loadMapFile('maps/C1E1M02.json');
const still = { move: [0, 0], yaw: 0, pitch: 0 };
function game(map) {
  const w = createWorld(map, { seed: 5, difficulty: 'easy' }),
    view = new GameView(stubRenderer(), texProxy(), map, w),
    run = (n, cmd = still) => {
      for (let i = 0; i < n; i++) {
        step(w, { ...still, ...cmd });
        view.handleEvents(drainEvents(w));
        view.render(w, 1, 1 / 60);
      }
    };
  w.enemies.length = 0;
  return { w, view, run };
}
const boxOf = (view, id) => {
  const b = new THREE.Box3(),
    v = new THREE.Vector3();
  for (const p of view.smash.own(id).list) for (const i of p.ids) b.expandByPoint(v.fromBufferAttribute(p.mesh.geometry.attributes.position, i));
  return b;
};

test('a lantern comes off its hook whole, and lies in pieces on the floor with its light out', () => {
  const { w, view, run } = game(quay),
    h = hungOf(quay).find((q) => q.kind === 'lantern'),
    it = [...view.decor.items.values()].find((q) => q.hung === h.key);
  Object.assign(w.player, { x: 9, z: 33 });
  run(2);
  const up = boxOf(view, it.id);
  assert.ok(up.min.y > 1.5 && up.max.y - up.min.y > 0.3, 'all of it, not the glass alone');
  hurtHung(w, hungAt(w, h.x, h.y, h.z), 1);
  run(12);
  const mid = boxOf(view, it.id);
  assert.ok(mid.max.y < up.max.y - 0.2 && mid.min.y > 0.1, 'on its way down');
  run(150);
  assert.ok(boxOf(view, it.id).max.y < 0.8, 'on the floor');
  assert.ok(it.light.userData.out, 'and dark');
  assert.ok(!view.decor.state()?.[it.id], 'the simulation keeps it');
});

test('the crane and its load are drawn where the simulation has them, and the wreck lies where it fell', () => {
  for (const m of FINISHED.map((id) => loadMapFile(`maps/${id}.json`))) {
    const { w, view, run } = game(m);
    run(200);
    for (const l of view.falls.loads) {
      const at = whereHung(w, l.h);
      if (l.h.s.kind === 'davit') continue; // (an iron arm bolted to a wall: nothing of it moves; tests/cracks.test.js drops its load)
      assert.ok(l.arm, `${m.id} ${l.h.key} has a part that moves`);
      assert.ok(Math.hypot(l.group.position.x - at.x, l.group.position.z - at.z) < 0.01, l.h.key);
      // the tip of the jib, or the trolley, is over the cable
      const tip = new THREE.Box3().setFromObject(l.arm);
      assert.ok(at.x > tip.min.x - 0.6 && at.x < tip.max.x + 0.6 && at.z > tip.min.z - 0.6 && at.z < tip.max.z + 0.6, 'the arm reaches it');
      hurtHung(w, { h: l.h, cut: true }, 1);
      run(90);
      const b = boxOf(view, 'cargo:' + l.i).getCenter(new THREE.Vector3());
      assert.ok(Math.hypot(b.x - at.x, b.z - at.z) < 2.5, `${m.id} ${l.h.key}: the wreck is ${Math.hypot(b.x - at.x, b.z - at.z).toFixed(1)} m off`);
    }
  }
});

test('a coil of rope is pushed along by whoever walks into it, and can still be shot', () => {
  const { w, view, run } = game(quay),
    it = [...view.decor.items.values()].find((q) => q.kind === 'coil' && q.loose && q.box.max.z < 9);
  const c = it.box.getCenter(new THREE.Vector3());
  Object.assign(w.player, { x: c.x, z: c.z + 0.9, yaw: 0, pitch: 0 });
  run(24, { move: [0, 1] });
  const d = it.box.getCenter(new THREE.Vector3());
  assert.ok(Math.hypot(d.x - c.x, d.z - c.z) > 0.25, `it moved ${Math.hypot(d.x - c.x, d.z - c.z).toFixed(2)} m`);
  assert.ok(boxOf(view, it.id).getCenter(new THREE.Vector3()).distanceTo(d) < 0.15, 'and its pieces with it');
  const eye = new THREE.Vector3(d.x, 1.6, d.z + 2.5),
    hit = view.decor.lampOn(eye.toArray(), d.clone().add(d.clone().sub(eye).multiplyScalar(0.2)).toArray());
  assert.equal(hit?.it, it);
});

test('the boxes that count people break, and their wheels go with them', () => {
  const { view, run } = game(hall),
    boxes = [...view.decor.items.values()].filter((q) => q.kind === 'counter');
  assert.equal(boxes.length, 6);
  run(1);
  view.decor.hurt(boxes[0], 27, boxes[0].box.getCenter(new THREE.Vector3()).toArray(), [0, 0, 1], 'shot');
  run(1);
  const [white] = view.lvl.tally.group.children.filter((o) => o.isInstancedMesh),
    m = new THREE.Matrix4();
  white.getMatrixAt(2 * 3, m); // (the two numbers of the great board come first)
  assert.equal(m.elements[0], 0, 'gone');
  white.getMatrixAt(3 * 3, m);
  assert.notEqual(m.elements[0] + m.elements[2], 0, 'the next one still counts');
  // (the ticket machine by the hut is the same brass and breaks the same way: the one meant here hangs where the numbers are)
  const M = game(quay),
    far = (q) => q.box.getCenter(new THREE.Vector3()).distanceTo(M.view.lvl.counter.group.position),
    [c] = [...M.view.decor.items.values()].filter((q) => q.kind === 'counter').sort((a, b) => far(a) - far(b));
  M.view.decor.hurt(c, 27, c.box.getCenter(new THREE.Vector3()).toArray(), [0, 0, 1], 'shot');
  M.run(1);
  assert.equal(M.view.lvl.counter.group.visible, false);
});

test('the wheels of the great board are drawn down the whole of their lane, and break at the end of it', () => {
  const { w, view, run } = game(hall),
    [R] = rollersOf(hall),
    lane = laneOf(hall, R),
    [white] = view.lvl.tally.group.children.filter((o) => o.isInstancedMesh),
    m = new THREE.Matrix4();
  Object.assign(w.player, { x: 9, z: 90 });
  run(1);
  white.getMatrixAt(1, m);
  assert.ok(Math.abs(m.elements[14] - (R.z + 0.3 - ROLL.r)) < 0.01 && Math.abs(m.elements[13] - R.y) < 0.01, 'on the wall');
  hurtHung(w, hungAt(w, R.x, R.y, R.z + 0.2), 30);
  run(120);
  white.getMatrixAt(1, m);
  const at = lane[w.tick - w.smash.falls[R.key].at];
  assert.ok(Math.abs(m.elements[14] - at.z) < 0.3 && Math.abs(m.elements[13] - at.y) < 0.3, 'where the simulation has them');
  run(lane.length);
  white.getMatrixAt(1, m);
  assert.equal(m.elements[13], 0, 'gone');
  const b = boxOf(view, 'wreck:' + R.key).getCenter(new THREE.Vector3());
  assert.ok(Math.abs(b.z - lane.at(-1).z) < 4 && b.y < 1.2, 'their staves lie at the far wall');
});
