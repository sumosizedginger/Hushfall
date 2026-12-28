// THE CABLE GOES OVER THE FLOWER, NOT THROUGH IT (the owner, 2026-12-28: "a funky little hole in the petals"): from where the player hangs, no look upward meets the
// cable before it meets a petal, all through the ride out of level 2.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Lineway } from '../src/render/freightview.js';
import { LINE } from '../src/engine/freight.js';
import { BOW } from '../src/render/taker.js';
import { loadMapFile } from '../src/engine/harness.js';

const cam = new THREE.PerspectiveCamera(),
  L = new Lineway({ map: loadMapFile('maps/C1E1M02.json'), tex: {}, scene: new THREE.Scene(), cam, impacts: {} });
/** how many of the looks upward see the cable through the petals, `t` seconds into the ride; `straight` = as it was */
function through(t, straight = false) {
  L.update({ freight: { t, freed: {}, cut: null } }, 1, 1 / 60);
  if (straight) {
    L.cable.geometry.attributes.position.array.set(L.cable.userData.home);
    L.cable.geometry.computeBoundingSphere();
  }
  L.cable.geometry.boundingSphere = null;
  L.group.updateMatrixWorld(true);
  const at = L.shell.position,
    eye = new THREE.Vector3(at.x, at.y - 0.9 - LINE.hook + 1.6, at.z),
    skin = [...L.own.petals, ...L.flower.inner],
    ray = new THREE.Raycaster();
  let n = 0;
  for (let a = 0; a < 360; a++)
    for (let q = 0.4; q < 1.36; q += 0.08) {
      ray.set(eye, new THREE.Vector3(Math.sin(q) * Math.cos(a * 0.01745), Math.cos(q), Math.sin(q) * Math.sin(a * 0.01745)));
      const c = ray.intersectObject(L.cable, false)[0];
      if (!c) continue;
      const p = ray.intersectObjects(skin, true)[0];
      if (p && c.distance < p.distance) n++;
    }
  return n;
}
test('the test can see it: a straight cable runs through the petals', () => {
  assert.ok(through(5.75, true) > 0);
  assert.ok(BOW.reach < 7, 'the pods next to yours hang from a straight stretch');
});
/** how many of the looks up into the middle of the flower meet nothing of it, `t` seconds into the ride */
function hole(t, throat = true) {
  L.update({ freight: { t, freed: {}, cut: null } }, 1, 1 / 60);
  L.group.updateMatrixWorld(true);
  const at = L.shell.position,
    eye = new THREE.Vector3(at.x, at.y - 0.9 - LINE.hook + 1.6, at.z),
    skin = [...L.own.petals, ...L.flower.inner, ...(throat ? [L.cup, L.heart, L.flower.stamens].filter((o) => o.visible) : [])],
    ray = new THREE.Raycaster();
  let n = 0;
  for (let a = 0; a < 360; a += 6)
    for (let q = 0; q < 0.3; q += 0.03) {
      ray.set(eye, new THREE.Vector3(Math.sin(q) * Math.cos(a * 0.01745), Math.cos(q), Math.sin(q) * Math.sin(a * 0.01745)));
      if (!ray.intersectObjects(skin, true).length) n++;
    }
  return n;
}
// "There was still a gap in the flower petals for the first few seconds. It needs to have the inside of the flower look the same from the very start." (2026-12-28)
test('the middle of the flower is whole from the first moment: petals alone leave a hole, and nothing of the throat comes later', () => {
  assert.ok(hole(1.3, false) > 0, 'the test can see it');
  for (let t = 0.02; t < 8; t += 0.33) {
    assert.equal(hole(t), 0, t.toFixed(2) + ' s');
    assert.ok(L.cup.visible && L.heart.visible && L.flower.stamens.visible && L.heart.scale.x > 0.3, t.toFixed(2) + ' s');
  }
});
for (const t of [0.05, 0.7, 1.3, 2, 2.8, 3.6, 4.5, 5.75, 9, 18, 28])
  test(`${t} s into the ride no cable shows between the petals`, () => assert.equal(through(t), 0));
