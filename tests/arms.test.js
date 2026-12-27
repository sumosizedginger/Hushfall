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

const sleeves = (root) => {
  const out = [];
  root.traverse((o) => o.isMesh && o.userData.sleeve && out.push(o));
  return out;
};
/** the middle of a sleeve's ring: i = 0 at the shoulder, 1 at the wrist */
const ring = (mesh, i) => {
  mesh.updateMatrixWorld(true);
  const p = mesh.geometry.attributes.position,
    { rings, sides } = mesh.geometry.userData,
    c = new THREE.Vector3();
  for (let k = 0; k < sides - 1; k++) c.add(new THREE.Vector3().fromBufferAttribute(p, i * (rings - 1) * sides + k).applyMatrix4(mesh.matrixWorld));
  return c.divideScalar(sides - 1); // (the last one repeats the first at the seam)
};

test('a reload takes the front hand away and bends the elbow; the shoulder stays put, the grip arm too, and afterwards all is as it was', () => {
  const rig = makeScattergun(null);
  const arms = sleeves(rig.group);
  assert.equal(arms.length, 2);
  const before = arms.map((m) => [ring(m, 0), ring(m, 1)]);
  // (in the eye's space: the gun turns in her hands, she does not)
  const p = reloadPose(rig, { gun: 'scattergun', seg: 'dry', t: 0.5, dry: true, v: 0, i: 0, n: 2, k: 1 });
  rig.group.position.set(...p.pos).divideScalar(HIP_SCALE);
  rig.group.rotation.set(...p.rot);
  rig.group.updateMatrixWorld(true);
  const after = arms.map((m) => [ring(m, 0), ring(m, 1)]);
  const moved = arms.map((_, i) => after[i][1].distanceTo(before[i][1]));
  const front = moved[0] > moved[1] ? 0 : 1;
  assert.ok(after[front][0].distanceTo(before[front][0]) < 0.02, 'the front shoulder stays on Ines');
  assert.ok(moved[front] > 0.1, `the front wrist left the fore-end (${moved[front].toFixed(3)} m)`);
  restPose(rig);
  rig.group.position.set(0, 0, 0);
  rig.group.rotation.set(0, 0, 0);
  rig.group.updateMatrixWorld(true);
  arms.forEach((m, i) => assert.ok(ring(m, 1).distanceTo(before[i][1]) < 1e-4, 'and it comes back to where it was'));
});

test('the bare fists are closed: every finger points down from its knuckle, none forward and up, and its tip is back at the palm', () => {
  const rig = makeFists(null);
  rig.anim({ t: 0 });
  const hands = [];
  rig.group.traverse((o) => o.isMesh && o.geometry.userData.hand && hands.push(o));
  assert.equal(hands.length, 2);
  for (const hand of hands) {
    const { fingers, wrist } = hand.geometry.userData;
    assert.equal(fingers.length, 4, 'four curled fingers');
    for (const f of fingers) {
      const [knuckle, joint, , tip] = f.map((p) => new THREE.Vector3(...p)),
        dir = joint.clone().sub(knuckle).normalize(); // the first joint's direction in the hand's own space
      assert.ok(dir.y < -0.7, `a finger curls down (${dir.y.toFixed(2)})`);
      assert.ok(tip.z > knuckle.z - 0.02 && tip.distanceTo(new THREE.Vector3(...wrist)) < 0.11, 'and comes back to the palm');
    }
  }
});
