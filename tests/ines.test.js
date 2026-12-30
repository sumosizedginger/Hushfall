// INES, seen from outside (src/render/ines.js): what can be measured about her body in every pose she has. How she LOOKS is the owner's to say
// (node tools/dev/rast-ines.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { makeInes, SHOULD } from '../src/render/ines.js';
import { palmOf, wristOf } from '../src/render/handshop.js';
import { rod } from '../src/render/figurekit.js';
import { makeFlareCannon } from '../src/render/models.js';

const ines = makeInes({ gun: makeFlareCannon(null, null, { hands: false }).group });
const POSES = {
  stand: {},
  walk: { walk: 1, phase: 1.2 },
  run: { run: 1, phase: 1.35 },
  'run, other foot': { run: 1, phase: 4.4 },
  'run, passing': { run: 1, phase: 0.2 },
  aim: { aim: 1 },
  crouch: { crouch: 1, aim: 1 },
  slide: { slide: 1, aim: 1 },
  air: { air: 1 },
};
const seen = (m) => {
  for (let o = m; o; o = o.parent) if (!o.visible) return false;
  return true;
};
const box = () => {
  const b = new THREE.Box3(),
    p = new THREE.Vector3();
  ines.root.updateMatrixWorld(true);
  ines.root.traverse((m) => {
    if (!m.isMesh || !seen(m)) return;
    const pos = m.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) b.expandByPoint(p.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld));
  });
  return b;
};

test('she stands on the ground, as tall as a woman in boots and a hat, and never sinks into it', () => {
  ines.pose({});
  const b = box();
  assert.ok(Math.abs(b.min.y) < 0.015, 'her soles at ' + b.min.y);
  assert.ok(b.max.y > 1.62 && b.max.y < 1.86, 'the top of her hat at ' + b.max.y);
  for (const [name, p] of Object.entries(POSES)) {
    ines.pose(p);
    const low = box().min.y;
    assert.ok(low > -0.035, `${name}: ${low.toFixed(3)} m under the floor`);
  }
});

test('a pose moves her body and never the place she stands (root is the world, rig is the pose)', () => {
  ines.root.position.set(3, 1, 7);
  for (const p of Object.values(POSES)) {
    ines.pose(p);
    assert.deepEqual(ines.root.position.toArray(), [3, 1, 7]);
    assert.deepEqual(ines.root.scale.toArray(), [1, 1, 1]);
    assert.deepEqual([ines.root.rotation.x, ines.root.rotation.z], [0, 0]);
  }
  ines.root.position.set(0, 0, 0);
});

/** how deep the coat is inside a leg, looked at in its corners and in the middle of every patch between them (metres; 0 = nowhere) */
const buried = () => {
  const { net, nu, nv } = ines.skirt;
  let worst = 0;
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const c = [net.at(i, j), net.at(i + 1, j), net.at(i, j + 1), net.at(i + 1, j + 1)],
        mid = [0, 1, 2].map((e) => (c[0][e] + c[1][e] + c[2][e] + c[3][e]) / 4);
      for (const L of ines.legs)
        for (const [A, B, ra, rb] of [
          [L.hip, L.knee, 0.092, 0.076],
          [L.knee, L.ankle, 0.082, 0.07],
        ])
          for (const p of [c[0], mid]) worst = Math.max(worst, -rod(...p, A.toArray(), B.toArray(), ra, rb));
    }
  return worst;
};
test('no leg comes through the cloth of her coat, in any pose or on the way from one to the next', () => {
  for (const [name, p] of Object.entries(POSES)) {
    ines.pose({ ...p, fresh: true });
    assert.ok(buried() < 0.012, `${name}: a leg is ${(buried() * 100).toFixed(1)} cm through the coat`);
  }
  // two seconds of running, then down into a slide, up and into the air
  let worst = 0;
  ines.pose({ run: 1, fresh: true });
  for (let i = 0; i < 200; i++) {
    const k = Math.min(1, Math.max(0, (i - 120) / 12)),
      up = Math.min(1, Math.max(0, (i - 160) / 12));
    ines.pose({ run: 1 - k, phase: i * 0.17, slide: k * (1 - up), air: up, aim: k });
    worst = Math.max(worst, buried());
  }
  assert.ok(worst < 0.03, `moving: a leg is ${(worst * 100).toFixed(1)} cm through the coat`);
});

test('the coat is cloth: it does not stretch, and nothing holds up a corner of it (the pointed shelf over a raised knee)', () => {
  const { net, nu, nv } = ines.skirt;
  for (const [name, p] of Object.entries(POSES)) {
    ines.pose({ ...p, fresh: true });
    const w = nu + 1;
    for (let j = 0; j < nv; j++)
      for (let i = 0; i <= nu; i++) {
        const at = net.at(i, j),
          up = net.at(i, j + 1),
          S = net.sewn,
          [q, r] = [(j * w + i) * 3, ((j + 1) * w + i) * 3],
          long = Math.hypot(at[0] - up[0], at[1] - up[1], at[2] - up[2]) / Math.hypot(S[q] - S[r], S[q + 1] - S[r + 1], S[q + 2] - S[r + 2]);
        assert.ok(long < 1.35, `${name}: a thread is pulled to ${long.toFixed(2)} of its length`);
        // (not in a run, where the air carries it, nor in a slide, where its tail lies out over the ground behind her)
        // a point of cloth that lies on nothing has no business being level with the one above it
        const lies =
          at[1] < 0.05 ||
          ines.legs.some(
            (L) => rod(...at, L.hip.toArray(), L.knee.toArray(), 0.092, 0.076) < 0.05 || rod(...at, L.knee.toArray(), L.ankle.toArray(), 0.082, 0.07) < 0.05,
          );
        if (!lies && j < nv - 5 && !p.run && !p.slide) assert.ok(up[1] - at[1] > 0.004, `${name}: the cloth stands out by itself at ${i}, ${j}`);
      }
  }
});

test('the lantern hangs, and lies on the coat instead of in it', () => {
  const down = new THREE.Vector3(),
    q = new THREE.Quaternion();
  for (const [name, p] of Object.entries(POSES)) {
    ines.pose({ ...p, fresh: true });
    ines.root.updateMatrixWorld(true);
    down.set(0, -1, 0).applyQuaternion(ines.J.lamp.getWorldQuaternion(q));
    const tilt = (Math.acos(-down.y) * 180) / Math.PI;
    const foot = ines.J.lamp.localToWorld(new THREE.Vector3(0, -0.12, 0));
    for (const L of ines.legs) {
      const d = rod(...foot.toArray(), L.hip.toArray(), L.knee.toArray(), 0.086, 0.066);
      assert.ok(d > 0.02, `${name}: it is ${((0.045 - d) * 100).toFixed(1)} cm into her thigh`);
    }
    assert.ok(tilt < (p.slide ? 60 : 42), `${name}: it stands out at ${tilt.toFixed(0)} degrees`);
  }
});

test('her legs are joined to a body: behind the open end of each trouser leg there is a seat', () => {
  const ray = new THREE.Raycaster(),
    way = new THREE.Vector3(),
    from = new THREE.Vector3(),
    side = new THREE.Vector3();
  for (const [name, p] of Object.entries(POSES)) {
    ines.pose({ ...p, fresh: true });
    ines.root.updateMatrixWorld(true);
    for (const L of ines.legs) {
      way.subVectors(L.knee, L.hip).normalize();
      for (let k = 0; k < 8; k++) {
        side
          .set(Math.sin(k * 0.785), 0.01, Math.cos(k * 0.785))
          .cross(way)
          .normalize();
        from.copy(L.hip).addScaledVector(side, 0.06).addScaledVector(way, -0.5);
        ray.set(ines.root.localToWorld(from), way);
        const hit = ray.intersectObject(ines.seat, false)[0];
        assert.ok(hit && hit.distance < 0.5, `${name}: leg ${L.s} begins in the air`);
      }
    }
  }
});

test('an empty hand goes on where its forearm points', () => {
  for (const [name, p] of Object.entries(POSES)) {
    if (p.aim) continue;
    ines.pose({ ...p, fresh: true });
    for (const { a, poses, s } of ines.arms) {
      if (name === 'stand' && s > 0) continue; // (that fist is on her hip)
      const hand = Object.values(poses).find((h) => h.visible),
        { E, W } = a.last,
        palm = palmOf(hand).at.clone().applyMatrix4(hand.matrix),
        bend = (palm.sub(W).angleTo(new THREE.Vector3().subVectors(W, E)) * 180) / Math.PI;
      assert.ok(bend < 45, `${name}: wrist ${s} is bent ${bend.toFixed(0)} degrees`);
    }
  }
});

test('her wrists meet her sleeves, and both hands are on the gun when she aims', () => {
  for (const [name, p] of Object.entries(POSES)) {
    ines.pose(p);
    ines.root.updateMatrixWorld(true);
    for (const { a, poses, s } of ines.arms) {
      const hand = Object.values(poses).find((h) => h.visible);
      assert.ok(hand, name + ': no hand on arm ' + s);
      const near = (p) => {
          let d = 9;
          const q = new THREE.Vector3();
          a.mesh.traverse((m) => {
            const pos = m.geometry?.attributes.position;
            for (let i = 0; i < (pos?.count ?? 0); i++) d = Math.min(d, q.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld).distanceTo(p));
          });
          return d;
        },
        shoulder = new THREE.Vector3(s * 0.17, 0.322, -0.012).applyMatrix4(ines.J.chest.matrixWorld);
      assert.ok(near(new THREE.Vector3(...wristOf(hand))) < 0.05, `${name}: hand ${s} is off its sleeve`);
      assert.ok(near(shoulder) < 0.056, `${name}: arm ${s} is ${(near(shoulder) * 100).toFixed(1)} cm out of its shoulder`);
      if (p.aim) assert.equal(hand, poses.grip, name + ': a hand off the gun');
    }
  }
});

test('she is one figure, not a crowd: under the budget of triangles, and quick to pose', () => {
  let n = 0;
  ines.pose({ aim: 1 });
  ines.root.traverse((m) => {
    if (m.isMesh && seen(m)) n += (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3;
  });
  assert.ok(n < SHOULD.triangles, Math.round(n) + ' triangles');
});

test('for a weak machine: a lighter Ines, and each sleeve is cut once a picture', () => {
  const count = (o) => {
    let n = 0;
    o.root.traverseVisible((m) => m.geometry && (n += (m.geometry.index ?? m.geometry.attributes.position).count / 3));
    return n;
  };
  const light = makeInes({ light: true });
  assert.ok(count(light) < 70_000, `the light one has ${count(light)} triangles`);
  let cut = 0;
  const sleeve = light.arms[0].a.mesh.children[0].geometry,
    cutting = sleeve.computeVertexNormals.bind(sleeve);
  sleeve.computeVertexNormals = () => (cut++, cutting());
  light.pose({ run: 1, phase: 1 });
  assert.equal(cut, 1, `one picture cut the same sleeve ${cut} times`);
});
