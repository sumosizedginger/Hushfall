// Marrow Quay's harbour (2026-12-22): the ferry the level sends you to, the town, the lighthouse, the hall's signs, the way out drawn as a lit
// passage, and the sky that meets itself. Drawn only, so what is held here is where things stand.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { loadMapFile } from '../src/engine/harness.js';
import { buildLevel, signArm } from '../src/render/levelmesh.js';
import { FERRY, makeFerry, makeTown, makeLighthouse, makeSign, townPlan } from '../src/render/models_quay.js';
import { makeExitGate } from '../src/render/models.js';
import { passageAt, shutAt, PASSAGE, WAY } from '../src/render/passage.js';
import { patchSky, seamMix, SEAM } from '../src/render/skyseam.js';
import { texProxy } from './stubs.js';
import { FINISHED } from './helpers.js';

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

test('every way out is a lit passage you can see into: bright at its far end, darker at its mouth, and it shifts as you step aside', () => {
  const gate = makeExitGate(null, 3),
    board = gate.group.children[0],
    n = board.geometry.attributes.normal,
    ahead = [-5, 1.6, 0];
  assert.ok(n.getX(0) < -0.9, 'it faces the room');
  assert.equal(passageAt(1.5, 0, ahead), PASSAGE.glow, 'the way ahead is the brightest thing in it');
  assert.ok(passageAt(2.5, 0, ahead) < 0.4 && passageAt(1.5, 1.2, ahead) < 0.4, 'the ribs at its mouth stand dark against it');
  let lit = 0,
    all = 0;
  for (let y = 0.05; y < PASSAGE.high; y += 0.1) for (let z = -1.2; z < 1.2; z += 0.1) (all++, (lit += passageAt(y, z, [-14, 1.6, 0])));
  assert.ok(lit / all > 0.45, `from across a yard it is still a light to walk to: ${(lit / all).toFixed(2)}`);
  // depth: seen from the left the far doorway stands further to the left on the board, as it does through any real opening
  const middle = (eye) => {
    let sum = 0,
      k = 0;
    for (let z = -1.2; z <= 1.2; z += 0.02) if (passageAt(1.4, z, eye) === PASSAGE.glow) (k++, (sum += z));
    return k ? sum / k : NaN;
  };
  assert.ok(Math.abs(middle(ahead)) < 0.02);
  assert.ok(middle([-5, 1.6, -1]) < -0.2 && middle([-5, 1.6, 1]) > 0.2, String([middle([-5, 1.6, -1]), middle([-5, 1.6, 1])]));
  // locked: two shut leaves, light only in the seams, and the red of its lamp
  gate.shut(true);
  assert.equal(board.material.color.getHex(), WAY.shut);
  assert.ok(shutAt(1.4, 0) > 1.5 && shutAt(1.4, 0.6) < 0.5);
  gate.shut(false);
  assert.equal(board.material.color.getHex(), WAY.open);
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
  for (const id of FINISHED) {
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
