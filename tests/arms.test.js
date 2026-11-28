// Ines's arms and hands (the model art brief of 2026-11-28, design/audits/HUSHFALL_MODEL_ART_2026-11-28.md):
//   the scattergun's pump moves the HAND, not the whole arm: the shoulder stays on Ines and the elbow follows;
//   the bare fists are closed: every finger curls DOWN from its knuckle (they used to point forward and up, two open palms).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { makeScattergun } from '../src/render/models.js';
import { makeFists } from '../src/render/models_melee.js';

const SLEEVE_VERTS = 25 * 15; // arm(): (RINGS + 1) x (SIDES + 1)
const sleeves = (root) => {
  const out = [];
  root.traverse((o) => o.isMesh && o.geometry.attributes.position.count === SLEEVE_VERTS && out.push(o));
  return out;
};
const ring = (mesh, i) => {
  mesh.updateMatrixWorld(true);
  const p = mesh.geometry.attributes.position,
    c = new THREE.Vector3();
  for (let k = 0; k < 14; k++) c.add(new THREE.Vector3(p.getX(i * 15 + k), p.getY(i * 15 + k), p.getZ(i * 15 + k)).applyMatrix4(mesh.matrixWorld));
  return c.divideScalar(14); // (vertex 14 repeats vertex 0 at the seam)
};

test('the scattergun pump moves the front hand and bends the elbow; the shoulder stays put (it used to slide the whole arm)', () => {
  const rig = makeScattergun(null);
  assert.equal(typeof rig.pumpArm, 'function', 'the rig re-solves its front arm');
  assert.equal(sleeves(rig.pump).length, 0, 'no sleeve rides the pump');
  const arms = sleeves(rig.group);
  assert.equal(arms.length, 2);
  const before = arms.map((m) => [ring(m, 0), ring(m, 24)]);
  rig.pump.position.z = 0.09;
  rig.pumpArm(0.09);
  rig.group.updateMatrixWorld(true);
  const after = arms.map((m) => [ring(m, 0), ring(m, 24)]);
  const moved = arms.map((_, i) => after[i][1].distanceTo(before[i][1]));
  const front = moved[0] > moved[1] ? 0 : 1;
  assert.ok(after[front][0].distanceTo(before[front][0]) < 1e-6, 'the front shoulder did not move');
  assert.ok(Math.abs(after[front][1].z - before[front][1].z - 0.09) < 0.01, `the front wrist followed the pump (${moved[front].toFixed(3)} m)`);
  assert.ok(moved[1 - front] < 1e-6, 'the grip arm is untouched');
});

test('the bare fists are closed: every finger points down from its knuckle, none forward and up', () => {
  const rig = makeFists(null);
  rig.anim({ t: 0 });
  for (const arm of [rig.parts.R, rig.parts.L]) {
    const hand = arm.children.find((c) => c.isGroup);
    const fingers = hand.children.filter((c) => c.isGroup && c.children.some((m) => m.isGroup)); // the two-joint fingers
    assert.equal(fingers.length, 4, 'four curled fingers');
    for (const f of fingers) {
      const dir = new THREE.Vector3(0, 0, -1).applyEuler(f.rotation); // the first joint's direction in the hand's own space
      assert.ok(dir.y < -0.9, `a finger curls down (${dir.y.toFixed(2)})`);
    }
  }
});
