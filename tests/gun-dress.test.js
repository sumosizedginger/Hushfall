// What a held weapon wears and what moves on it (gundress.js, gunaction.js, gunink.js, 2026-12-27). The lessons: weld() may never swallow a part that must move; every part has its line
// of ink; a gun being reloaded is a weight in a hand and never hangs still while the other hand does all the work.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { makeFlareCannon, makeScattergun } from '../src/render/models_guns.js';
import { makeRivetDriver } from '../src/render/models_rivet.js';
import { makeHarpoonRifle } from '../src/render/models_harpoon.js';
import { makeArcLamp } from '../src/render/models_arc.js';
import { makeCarbine } from '../src/render/models_carbine.js';
import { makeLineThrower } from '../src/render/models_rocket.js';
import { makeMortar } from '../src/render/models_mortar.js';
import { MELEE_MAKERS } from '../src/render/models_melee.js';
import { weldRig } from '../src/render/gunshop.js';
import { inkRig, wearsInk } from '../src/render/gunink.js';
import { gunActs, gunFired, hang, HEAT } from '../src/render/gunaction.js';
import { reloadPose } from '../src/render/reload-anim.js';
import { CLIPS } from '../src/engine/clips.js';

const MAKERS = {
  flare: makeFlareCannon,
  scattergun: makeScattergun,
  rivet: makeRivetDriver,
  harpoon: makeHarpoonRifle,
  arc: makeArcLamp,
  carbine: makeCarbine,
  linethrower: makeLineThrower,
  mortar: makeMortar,
  ...MELEE_MAKERS,
};
const finished = (id) => {
  const rig = MAKERS[id](null, null);
  weldRig(rig);
  inkRig(rig, { value: new THREE.Vector2(0.001, 0.002) });
  return rig;
};
const inside = (o, root) => {
  for (; o; o = o.parent) if (o === root) return true;
  return false;
};
/** where every corner of the weapon is, as one number for each mesh */
const stand = (rig) => {
  const out = [];
  rig.group.updateMatrixWorld(true);
  rig.group.traverse((m) => m.isMesh && !m.userData.ink && out.push(m.matrixWorld.elements.join()));
  return out.join('|');
};

for (const id of Object.keys(MAKERS))
  test(id + ': every part has its ink, of the part’s own corners, and the ink has none of its own', () => {
    const rig = finished(id);
    let parts = 0;
    rig.group.traverse((m) => {
      if (!m.isMesh || m.userData.ink || !wearsInk(m)) return;
      parts++;
      const coats = m.children.filter((c) => c.userData.ink);
      assert.equal(coats.length, 1);
      assert.equal(coats[0].geometry, m.geometry); // no second copy in memory
      assert.equal(coats[0].material.side, THREE.BackSide);
    });
    assert.ok(parts > 2, parts + ' parts');
  });

for (const [id, at] of [
  ['scattergun', 0.1],
  ['carbine', 0.03],
  ['rivet', 0.01],
  ['flare', 0.06],
])
  test(id + ': a shot moves something on the finished gun, and it comes home', () => {
    const rig = finished(id);
    rig.action(9);
    const before = stand(rig);
    rig.action(at);
    assert.notEqual(stand(rig), before);
    if (id === 'rivet') return; // (its drum goes round and stays round)
    rig.action(9);
    assert.equal(stand(rig), before);
  });

test('the wheels and the cloth are still their own after the welding, and a barrel fired without rest glows and cools', () => {
  const V = { shot: 99, heat: {} },
    s = { dt: 1 / 60, time: 0, lag: 0, walk: 0 };
  for (const id of ['rivet', 'mortar']) {
    const rig = finished(id);
    assert.ok(inside(rig.spinner, rig.group), id);
    gunFired(V, id);
    gunActs(rig, id, V, s);
    assert.ok(rig.spinner.rotation.z !== 0, id);
  }
  const rig = finished('carbine');
  for (const o of rig.loose) assert.ok(inside(o, rig.group));
  const cold = rig.glow.mat.emissive.r;
  for (let i = 0; i < 1 / HEAT.carbine; i++) gunFired(V, 'carbine');
  gunActs(rig, 'carbine', V, s);
  assert.ok(rig.glow.mat.emissive.r > cold + 0.3, 'hot');
  for (let i = 0; i < 600; i++) gunActs(rig, 'carbine', V, s);
  assert.ok(Math.abs(rig.glow.mat.emissive.r - cold) < 1e-6, 'cold again');
});

test('cloth hangs down however the gun is held', () => {
  const rig = finished('carbine'),
    down = new THREE.Vector3();
  for (const r of [
    [0, 0, 0],
    [0.6, 0.4, -0.9],
    [-1.1, 0.2, 0.8],
  ]) {
    rig.group.rotation.set(...r);
    hang(rig);
    rig.group.updateMatrixWorld(true);
    down.set(0, -1, 0).transformDirection(rig.loose[0].matrixWorld);
    assert.ok(down.y < -0.97, r + ' -> ' + down.y);
  }
});

for (const id of ['rivet', 'carbine', 'arc'])
  test(id + ': the gun itself turns in her hand while the magazine is changed', () => {
    const rig = finished(id),
      S = CLIPS[id].quick,
      at = (name) => S.steps.find((x) => x[1] === name)[0],
      lo = [9, 9, 9],
      hi = [-9, -9, -9];
    for (let t = at('out'); t < at('in'); t += 1 / 60)
      reloadPose(rig, { gun: id, seg: 'quick', t, dry: false, v: 0, i: 0, n: 1, k: 1 }).rot.forEach((x, i) => {
        lo[i] = Math.min(lo[i], x);
        hi[i] = Math.max(hi[i], x);
      });
    const turned = hi.reduce((n, x, i) => n + x - lo[i], 0);
    assert.ok(turned > 0.45, 'it turned ' + turned.toFixed(2) + ' rad between the old magazine and the new');
  });

test('a gun taken out does not act as if it had just fired because the one put away did', () => {
  const V = { shot: 99, heat: {} },
    seen = [],
    rig = () => ({ action: (t) => seen.push(t) }),
    s = { dt: 0.01, time: 0 };
  gunFired(V, 'rivet');
  gunActs(rig(), 'rivet', V, s);
  gunActs(rig(), 'scattergun', V, s);
  assert.ok(seen[0] < 0.1 && seen[1] > 10, seen.join(' '));
});
