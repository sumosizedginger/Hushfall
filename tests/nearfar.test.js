// Near and far (src/render/nearfar.js): a sculpted creature wears a fine skin close to you and a light one further off. What must hold: the two are the same creature (nothing
// is lost: a rib, a claw, half a bell), the switch does not flicker on its line, a sleeper near by is left standing and one far away is one single mesh.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { FACTORIES } from '../src/render/models_choir.js';
import { NEAR, atRest, settle, wantsNear } from '../src/render/nearfar.js';

const SCULPTED = Object.keys(FACTORIES).filter((k) => FACTORIES[k](null).detail);
const STILL = { t: 0.7, walk: 0, phase: 0, attack: -1, lunge: 0, dead: 0, flash: 0 };
const boxes = (v) => {
  v.pose(STILL);
  v.root.updateMatrixWorld(true);
  const out = [];
  v.root.traverse((m) => {
    if (m.isMesh && m.scale.x > 0.01) out.push([m.parent.name, new THREE.Box3().setFromObject(m, true)]);
  });
  return out;
};
const lost = (a, b) => Math.max(...['min', 'max'].flatMap((e) => ['x', 'y', 'z'].map((q) => Math.abs(a[e][q] - b[e][q]))));

test('the light cut is the same creature: every piece of it reaches as far as the fine one, to a few centimetres', () => {
  assert.ok(SCULPTED.length >= 2, SCULPTED.join());
  for (const kind of SCULPTED)
    for (const stage of [0, 2]) {
      const v = FACTORIES[kind](null, { stage }),
        fine = boxes(v);
      v.detail(false);
      boxes(v).forEach(([, b], i) => {
        const off = lost(fine[i][1], b);
        assert.ok(off < 0.06, `${kind}: piece ${i} is ${off.toFixed(3)} m short of itself`);
      });
    }
});

test('on the line it does not flicker: in at nine metres, out at eleven and a half', () => {
  const e = { x: 0, y: 0, z: 0 },
    eye = (d) => ({ x: d, y: 1, z: 0 }),
    mid = (NEAR.in + NEAR.out) / 2;
  assert.equal(wantsNear({ near: true }, e, eye(mid)), true);
  assert.equal(wantsNear({ near: false }, e, eye(mid)), false);
  assert.equal(wantsNear({ near: false }, e, eye(NEAR.in - 0.1)), true);
  assert.equal(wantsNear({ near: true }, e, eye(NEAR.out + 0.1)), false);
});

test('a sleeper: far away one mesh, near by left as it stands, awake again its own rig in the scene, shot to pieces nothing at all', () => {
  const scene = new THREE.Scene(),
    v = FACTORIES[SCULPTED[0]](null),
    e = { x: 0, y: 0, z: 0 },
    step = (d, still = true) => settle(scene, v, e, { still, was: e, eye: { x: d, y: 1, z: 0 } }),
    inScene = () => [scene.children.includes(v.root) && v.root.visible, !!v.frozen && scene.children.includes(v.frozen)];
  scene.add(v.root);
  v.pose(STILL);
  step(30);
  assert.deepEqual(inScene(), [false, true], 'far');
  assert.ok(atRest(v, e, true, { x: 30, y: 1, z: 0 }), 'and nothing more to do for it');
  assert.ok(!atRest(v, e, true, { x: 5, y: 1, z: 0 }), 'you come near: it wants its fine skin');
  step(5);
  assert.deepEqual(inScene(), [true, false], 'near');
  assert.ok(atRest(v, e, true, { x: 5, y: 1, z: 0 }), 'near it rests too');
  assert.ok(!atRest(v, { x: 1, y: 0, z: 0 }, true, { x: 5, y: 1, z: 0 }), 'its floor carried it off');
  step(5, false);
  assert.ok(!atRest(v, e, false, { x: 5, y: 1, z: 0 }), 'awake');
  step(30);
  step(30, false);
  assert.deepEqual(inScene(), [true, false], 'woken far away');
  step(30);
  v.gibbed = true;
  step(30);
  assert.deepEqual(inScene(), [false, false], 'in pieces');
  assert.equal(scene.children.length, 1, 'nothing of it is left behind');
});
