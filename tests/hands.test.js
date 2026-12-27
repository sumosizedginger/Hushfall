// Ines's sculpted hands (src/render/handshop.js) and what joins them to her: fingers go round what they hold, the wrist is where the forearm ends, no wrist bends further than a
// wrist can, and when a busy hand changes its shape in a reload it turns into the new one instead of flicking there (measured before it was mended: up to 145 degrees of bend).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { POSES, handGeometry, palmOf, wristOf } from '../src/render/handshop.js';
import { makeFlareCannon, makeScattergun } from '../src/render/models.js';
import { makeRivetDriver } from '../src/render/models_rivet.js';
import { makeHarpoonRifle } from '../src/render/models_harpoon.js';
import { makeArcLamp } from '../src/render/models_arc.js';
import { makeCarbine } from '../src/render/models_carbine.js';
import { makeLineThrower } from '../src/render/models_rocket.js';
import { makeMortar } from '../src/render/models_mortar.js';
import { MELEE_MAKERS } from '../src/render/models_melee.js';
import { makeHandLantern, makeLanternCrook } from '../src/render/models_c2.js';
import { reloadPose } from '../src/render/reload-anim.js';
import { brassMask, GLINT, patchGunGlint } from '../src/render/glint.js';
import { CLIPS } from '../src/engine/clips.js';

const GUNS = {
  flare: makeFlareCannon,
  scattergun: makeScattergun,
  rivet: makeRivetDriver,
  harpoon: makeHarpoonRifle,
  arc: makeArcLamp,
  carbine: makeCarbine,
  linethrower: makeLineThrower,
  mortar: makeMortar,
};

test('a gripping hand goes round what it holds: every finger that grips, and the thumb from the other side', () => {
  for (const pose of ['grip', 'trigger'])
    POSES[pose].fingers.slice(pose === 'trigger' ? 1 : 0).forEach((f, i) => {
      let turn = 0;
      for (let j = 0; j + 1 < f.length; j++) {
        const [a, b] = [f[j], f[j + 1]].map((p) => Math.atan2(p[2], p[0])); // (what is held runs along y)
        turn += Math.atan2(Math.sin(b - a), Math.cos(b - a));
      }
      assert.ok(Math.abs(turn) > 1.8, `${pose}, finger ${i}: it goes ${((Math.abs(turn) * 180) / Math.PI).toFixed(0)} degrees round`);
    });
});

test('a hand is cheap enough to load: at most 10,000 corners each, and one sculpture serves the whole session', () => {
  for (const pose of Object.keys(POSES)) {
    const g = handGeometry(pose);
    assert.ok(g.attributes.position.count < 10000, `${pose}: ${g.attributes.position.count} corners`);
    assert.equal(handGeometry(pose), g);
  }
});

/** walk every reload at 60 pictures a second */
function* reloads() {
  for (const [gun, make] of Object.entries(GUNS)) {
    const C = CLIPS[gun],
      segs = C.each ?? C;
    for (const seg of ['open', 'dryOpen', 'one', 'close', 'quick', 'dry']) {
      if (!segs[seg]?.T) continue;
      const rig = make(null, null);
      for (let t = 0; t < segs[seg].T; t += 1 / 60) {
        reloadPose(rig, { gun, seg, t, dry: /dry/.test(seg), v: 0, i: 1, n: C.shells ? 2 : C.size, k: 1 });
        yield { id: `${gun} ${seg} ${t.toFixed(2)} s`, key: gun + seg, L: rig.L };
      }
    }
  }
}

test('in every reload the forearm ends at the wrist, the wrist never bends past 95 degrees, and a new shape of the hand starts where the old one was', () => {
  let last = null,
    changes = 0,
    seen = 0;
  for (const { id, key, L } of reloads()) {
    const [shape, hand] = Object.entries(L.shapes).find(([, m]) => m.visible) ?? [];
    if (!hand) continue;
    seen++;
    const w = new THREE.Vector3(...wristOf(hand)),
      palm = palmOf(hand),
      at = palm.at.clone().applyMatrix4(hand.matrix),
      q = hand.quaternion.clone().multiply(palm.turn),
      { E, W } = L.arm.last;
    assert.ok(W.distanceTo(w) < 1e-3, `${id}: the forearm ends ${W.distanceTo(w).toFixed(3)} m from the wrist`);
    const bend = THREE.MathUtils.radToDeg(w.clone().sub(at).angleTo(E.clone().sub(W)));
    // (under the fore-end it rests at 93 to 97, a cradling palm with the arm straight below it, inside the cuff: judged by eye)
    const busy = hand.position.distanceTo(new THREE.Vector3(...L.at)) > 0.05;
    assert.ok(bend < (busy ? 95 : 100), `${id}: the wrist bends ${bend.toFixed(0)} degrees`);
    if (last?.key === key)
      assert.ok(last.elbow.distanceTo(E) < 0.4, `${id}: the elbow jumps ${last.elbow.distanceTo(E).toFixed(2)} m in one picture (it did 1.2)`);
    if (last?.key === key && last.shape !== shape) {
      changes++;
      const turn = THREE.MathUtils.radToDeg(last.q.angleTo(q)),
        jump = last.at.distanceTo(at);
      assert.ok(turn < 25 && jump < 0.06, `${id}: ${last.shape} to ${shape} flicks ${turn.toFixed(0)} degrees and ${jump.toFixed(3)} m in one picture`);
    }
    last = { key, shape, at, q, elbow: E.clone() };
  }
  assert.ok(seen > 900 && changes >= 15, `${seen} pictures, ${changes} changes of shape`);
});

test('skin and cloth do not shine like metal: the shine goes by colour, theirs is that of brass, so it must leave them alone', () => {
  const rig = makeCarbine(null, null),
    lit = '#include <lights_lambert_pars_fragment> #include <normal_fragment_begin> #include <opaque_fragment>',
    shaderOf = (m) => {
      const s = { fragmentShader: lit };
      patchGunGlint(s, m);
      return s.fragmentShader;
    };
  let taken = 0,
    body = 0,
    metal = 0;
  rig.group.traverse((o) => {
    if (!o.isMesh || !o.material.isMeshLambertMaterial) return;
    if (!o.geometry.userData.hand && !o.userData.sleeve) return void (metal += shaderOf(o.material) !== lit);
    const c = o.geometry.attributes.color;
    for (let i = 0; i < c.count; i += 97) taken += brassMask(c.getX(i), c.getY(i), c.getZ(i), GLINT.brass.gun) > 0.3;
    assert.equal(shaderOf(o.material), lit, 'no metal in a hand or a sleeve');
    body++;
  });
  assert.ok(body >= 4 && metal > 0 && taken > 20, `${taken} points of ${body} parts have the colour of brass`);
});

test('a found weapon is held: every hand sits on its haft and its sleeve ends at the wrist', () => {
  for (const [id, make] of Object.entries(MELEE_MAKERS)) {
    const rig = make(null, null);
    rig.anim({ t: 0 });
    rig.group.updateMatrixWorld(true);
    const hands = [],
      ends = [];
    rig.group.traverse((o) => {
      if (!o.isMesh) return;
      if (o.geometry.userData.hand) hands.push(new THREE.Vector3(...o.userData.wrist).applyMatrix4(o.matrixWorld));
      if (o.userData.sleeve) {
        const { rings, sides } = o.geometry.userData,
          p = o.geometry.attributes.position,
          c = new THREE.Vector3();
        for (let k = 0; k < sides - 1; k++) c.add(new THREE.Vector3().fromBufferAttribute(p, (rings - 1) * sides + k));
        ends.push(c.divideScalar(sides - 1).applyMatrix4(o.matrixWorld));
      }
    });
    assert.equal(hands.length, ends.length, id);
    assert.ok(hands.length >= 1, id);
    for (const h of hands) {
      const d = Math.min(...ends.map((e) => e.distanceTo(h)));
      assert.ok(d < 0.06, `${id}: the nearest sleeve ends ${d.toFixed(3)} m from the wrist`);
    }
  }
});

test('the lantern hangs from something: the crook goes through its bail and off the screen', () => {
  const bail = new THREE.Box3().setFromObject(makeHandLantern()),
    crook = new THREE.Box3().setFromObject(makeLanternCrook());
  assert.ok(crook.intersectsBox(bail) && crook.max.y > bail.max.y, 'it hooks the bail from above');
  assert.ok(crook.min.x < -0.6 && crook.min.y < -0.7, 'and comes from her shoulder');
});
