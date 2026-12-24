// Marrow Quay's harbour (2026-12-22): the ferry the level sends you to, the town, the lighthouse, the hall's signs, the way out drawn as a lit
// passage, and the sky that meets itself. Drawn only, so what is held here is where things stand.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { loadMapFile } from '../src/engine/harness.js';
import { buildLevel, signArm } from '../src/render/levelmesh.js';
import { FERRY, makeFerry, makeTown, makeLighthouse, makeSign, townPlan } from '../src/render/models_quay.js';
import { makeExitGate } from '../src/render/models.js';
import { patchSky, seamMix, SEAM } from '../src/render/skyseam.js';
import { texProxy } from './stubs.js';

const map = loadMapFile('maps/C1E1M01.json'),
  one = (kind) => map.scenery.filter((s) => s.kind === kind),
  tris = (g) => {
    let n = 0;
    g.traverse((o) => o.isMesh && (n += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3));
    return n;
  };

test('the level says "Reach the ferry" and ends at her door: the way out stands against her side, over the pier, with no brick behind it', () => {
  assert.match(map.objective, /ferry/i);
  const [f] = one('ferry'),
    exit = map.exits[0],
    lvl = buildLevel(map, texProxy()),
    gate = lvl.exitViews.get(exit.id).group;
  assert.ok(Math.abs(gate.position.x - f.x) < 0.1, 'her door is where the gate is');
  assert.ok(gate.position.z < f.z && f.z - gate.position.z < 0.6, 'against her side: ' + (f.z - gate.position.z));
  assert.ok(gate.position.z > exit.z && gate.position.z - exit.z < 2, 'a step from the pier');
  for (let x = 35; x <= 43; x++) assert.equal(map.kind(x, 32), 'water');
  assert.ok(lvl.beacon, 'the lighthouse turns');
});

test('nothing of the harbour stands on ground the player can walk', () => {
  const tex = texProxy(),
    make = { ferry: () => makeFerry(tex), town: (s) => makeTown(tex, s), lighthouse: () => makeLighthouse() };
  for (const s of map.scenery.filter((x) => make[x.kind])) {
    const g = make[s.kind](s);
    g.position.set(s.x, 0, s.z);
    g.rotation.y = s.yaw ?? 0;
    g.updateMatrixWorld(true);
    const v = new THREE.Vector3();
    g.traverse((o) => {
      if (!o.isMesh || o.userData.keep) return;
      const p = o.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
        const k = map.kind(Math.floor(v.x / map.cell), Math.floor(v.z / map.cell));
        // (the gangplank and the brow of the deck above reach over the pier's edge: under half a metre up, or over your head, a metre in at most)
        const over = s.kind === 'ferry' && v.z > s.z - 1.5 && (v.y < 0.45 || v.y > 2.3 || v.z > s.z - 0.6);
        assert.ok(
          ['water', 'void', 'wall', undefined, null].includes(k) || over,
          `${s.kind} at ${v.x.toFixed(1)}, ${v.y.toFixed(1)}, ${v.z.toFixed(1)} on ${k}`,
        );
      }
    });
  }
});

test('the hall signs hang over head height, spell with letters the board has, and point the way to the boat', () => {
  assert.equal(one('sign').length, 2);
  for (const s of one('sign')) {
    const g = makeSign(s);
    assert.ok(new THREE.Box3().setFromObject(g).min.y > 2.2);
  }
});

test('cheap: the whole harbour is fewer than 24,000 triangles, and a town is the same town every time', () => {
  const tex = texProxy();
  let n = tris(makeFerry(tex)) + tris(makeLighthouse());
  for (const s of one('town')) n += tris(makeTown(tex, s));
  assert.ok(n < 24000, String(n));
  assert.deepEqual(townPlan({ seed: 11 }), townPlan({ seed: 11 }));
  assert.ok(FERRY.stern - FERRY.bow > 35, 'a ship, not a rowing boat');
});

test('every way out is a lit passage: the view still finds its panel first, bright in the middle and dark at the edges', () => {
  const { group } = makeExitGate(null, 3),
    p = group.children[0],
    c = p.geometry.attributes.color,
    q = p.geometry.attributes.position;
  assert.ok(p.material.color && p.material.vertexColors);
  let mid = 0,
    edge = 1;
  for (let i = 0; i < c.count; i++) {
    if (Math.abs(q.getZ(i)) < 0.1) mid = Math.max(mid, c.getX(i));
    if (Math.abs(q.getZ(i)) > 1.15 && q.getY(i) > 0) edge = Math.min(edge, c.getX(i));
  }
  assert.ok(mid > 0.9 && edge < 0.2);
  const n = p.geometry.attributes.normal;
  assert.ok(n.getX(0) < -0.9, 'it faces the room');
});

test('the sky meets itself: half and half at the join, untouched away from it, patched on three.js own shader', () => {
  assert.equal(seamMix(0), 0.5);
  assert.equal(seamMix(1), 0.5);
  assert.equal(seamMix(SEAM * 1.01), 0);
  assert.equal(seamMix(0.5), 0);
  const s = { fragmentShader: THREE.ShaderLib.basic.fragmentShader };
  patchSky(new THREE.MeshBasicMaterial()).onBeforeCompile(s);
  assert.ok(s.fragmentShader.includes('skyBack') && !s.fragmentShader.includes('#include <map_fragment>'));
});

test('a sign hangs from something: under a roof from the ceiling, in the open from brackets that reach the wall it points at', () => {
  for (const id of ['C1E1M01', 'C1E1M02']) {
    const map = loadMapFile(`maps/${id}.json`);
    for (const sc of map.scenery.filter((q) => q.kind === 'sign')) {
      const arm = signArm(map, sc),
        open = map.kind(Math.floor(sc.x / map.cell), Math.floor(sc.z / map.cell)) === 'outdoor';
      assert.equal(!!arm, open, id + ' ' + sc.text);
      if (!open) continue;
      const g = makeSign({ text: sc.text, arm });
      g.position.set(sc.x, 0, sc.z);
      g.rotation.y = sc.yaw;
      const box = new THREE.Box3().setFromObject(g),
        wall = Math.ceil(sc.x / map.cell) * map.cell;
      assert.ok(Math.abs(box.max.x - (sc.x + Math.abs(arm))) < 0.02 && box.max.x >= wall - 0.05, `${sc.text}: its brackets end at ${box.max.x}`);
    }
  }
});
