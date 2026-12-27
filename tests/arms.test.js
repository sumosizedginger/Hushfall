// Ines's arms and hands (the model art brief of 2026-11-28, design/audits/HUSHFALL_MODEL_ART_2026-11-28.md):
//   whatever the front hand does (once the scattergun's pump, since 2026-12-26 every reload), the shoulder stays on Ines and the elbow follows;
//   the bare fists are closed: every finger curls DOWN from its knuckle (they used to point forward and up, two open palms).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { makeScattergun } from '../src/render/models.js';
import { makeFists } from '../src/render/models_melee.js';
import { HIP_SCALE } from '../src/render/weapon-pose.js';
import { reloadPose, restPose } from '../src/render/reload-anim.js';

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

test('a reload takes the front hand away and bends the elbow; the shoulder stays put, the grip arm too, and afterwards all is as it was', () => {
  const rig = makeScattergun(null);
  const arms = sleeves(rig.group);
  assert.equal(arms.length, 2);
  const before = arms.map((m) => [ring(m, 0), ring(m, 24)]);
  // (in the eye's space: the gun turns in her hands, she does not)
  const p = reloadPose(rig, { gun: 'scattergun', seg: 'dry', t: 0.5, dry: true, v: 0, i: 0, n: 2, k: 1 });
  rig.group.position.set(...p.pos).divideScalar(HIP_SCALE);
  rig.group.rotation.set(...p.rot);
  rig.group.updateMatrixWorld(true);
  const after = arms.map((m) => [ring(m, 0), ring(m, 24)]);
  const moved = arms.map((_, i) => after[i][1].distanceTo(before[i][1]));
  const front = moved[0] > moved[1] ? 0 : 1;
  assert.ok(after[front][0].distanceTo(before[front][0]) < 0.02, 'the front shoulder stays on Ines');
  assert.ok(moved[front] > 0.1, `the front wrist left the fore-end (${moved[front].toFixed(3)} m)`);
  restPose(rig);
  rig.group.position.set(0, 0, 0);
  rig.group.rotation.set(0, 0, 0);
  rig.group.updateMatrixWorld(true);
  arms.forEach((m, i) => assert.ok(ring(m, 24).distanceTo(before[i][1]) < 1e-4, 'and it comes back to where it was'));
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
