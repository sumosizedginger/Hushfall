// THE KEPT, drawn (src/render/keptview.js): the owner met her and wrote "That's not the model we just created....": she was a Bellhand in a yellow hat. What can be
// measured about the one that is Ines. How she LOOKS is the owner's to say (node tools/dev/rast-ines.mjs <out.png> --kept=flare --views=kstand,kwalk,kraise,kface).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { makeKept } from '../src/render/keptview.js';
import { makeInes, stance } from '../src/render/ines.js';
import { TWO_HANDED, twoHands } from '../src/render/twohands.js';
import { outOf, palmOf, wristOf } from '../src/render/handshop.js';
import { ALL_WEAPONS, ENEMIES, WEAPONS } from '../src/engine/defs.js';
import { createWorld, damageEnemy, drainEvents, step } from '../src/engine/world.js';
import { hangBody, podsOf } from '../src/engine/podbell.js';
import { GameView } from '../src/render/view.js';
import { texProxy, stubRenderer } from './stubs.js';
import { shippedMap } from './helpers.js';

const cmd = () => ({ move: [0, 0], yaw: 0, pitch: 0, fire: false, aim: false, sprint: false, use: false, weapon: null, weaponStep: 0, map: false });

const seen = (m) => {
    for (let o = m; o; o = o.parent) if (!o.visible) return false;
    return true;
  },
  box = (root) => {
    const b = new THREE.Box3(),
      p = new THREE.Vector3();
    root.updateMatrixWorld(true);
    root.traverse((m) => {
      if (!m.isMesh || !seen(m)) return;
      const pos = m.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) b.expandByPoint(p.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld));
    });
    return b;
  },
  BLOW = { t: 0.7, awake: true, strike: 0.5, dur: 1.2 },
  kindOf = (gun) => (WEAPONS[gun].ammo ? 'bellhand' : 'tollbearer'),
  /** the way the muzzle looks (the weapon lies along its own +y) */
  aimOf = (k) => new THREE.Vector3(0, 1, 0).applyQuaternion(k.J.gun.getWorldQuaternion(new THREE.Quaternion()));

test('whatever you died holding, she is made, stands on the ground and is as tall as what is shot at', () => {
  for (const gun of ALL_WEAPONS) {
    const k = makeKept({}, gun),
      tall = ENEMIES[kindOf(gun)].height;
    k.root.position.set(3, 1, 7);
    for (const [name, p] of Object.entries({
      stands: { t: 0.7 },
      walks: { t: 1, walk: 1, phase: 1.2 },
      'walks on': { t: 2, walk: 1, phase: 4.4 },
      reels: { t: 1, reel: 1 },
    })) {
      k.pose({ awake: true, ...p });
      const b = box(k.root);
      assert.ok(b.min.y - 1 > -0.05, `${gun} ${name}: ${(b.min.y - 1).toFixed(3)} m under the floor`);
      assert.ok(
        b.max.y - 1 < tall + 0.12 && b.max.y - 1 > tall - (p.reel ? 0.4 : 0.22),
        `${gun} ${name}: her top is at ${(b.max.y - 1).toFixed(2)}, a shot counts up to ${tall}`,
      );
      assert.deepEqual(k.root.position.toArray(), [3, 1, 7], 'a pose never moves the place she stands');
    }
  }
});

test('she warns before she shoots: the gun hangs, the arm goes out, and it points at you when it fires', () => {
  for (const gun of ['flare', 'scattergun', 'carbine']) {
    const k = makeKept({}, gun);
    k.pose({ t: 0.7, awake: true });
    k.root.updateMatrixWorld(true);
    assert.ok(aimOf(k).y < -0.6, gun + ': at rest it points at the ground');
    for (const look of [0, 0.5, -0.5]) {
      k.pose({ ...BLOW, attack: 0.4, look });
      k.root.updateMatrixWorld(true);
      const to = aimOf(k),
        off = Math.abs(Math.atan2(to.x, to.z) - look);
      assert.ok(Math.abs(to.y) < 0.15 && off < 0.35, `${gun}, you at ${look}: it points ${off.toFixed(2)} beside you, ${to.y.toFixed(2)} up`);
    }
  }
});

test('her hand is on the thing she holds, and at the end of her arm', () => {
  for (const gun of ['flare', 'marlinspike', 'carbine']) {
    const k = makeKept({}, gun);
    for (const p of [{ t: 1 }, { ...BLOW, attack: 0.36 }, { ...BLOW, attack: 0.5 }, { t: 1, walk: 1, phase: 1.2 }]) {
      k.pose({ awake: true, ...p });
      k.root.updateMatrixWorld(true);
      const { poses, a } = k.ines.arms[1],
        hand = poses.grip;
      assert.ok(hand.visible, gun);
      const near = new THREE.Vector3(),
        palm = palmOf(hand).at.clone().applyMatrix4(hand.matrixWorld);
      let d = 9;
      k.J.gun.traverse((m) => {
        if (!m.isMesh) return;
        const pos = m.geometry.attributes.position;
        for (let i = 0; i < pos.count; i++) d = Math.min(d, near.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld).distanceTo(palm));
      });
      assert.ok(d < 0.06, `${gun}: the nearest of it is ${(d * 100).toFixed(1)} cm from her palm`);
      assert.ok(new THREE.Vector3(...wristOf(hand)).distanceTo(a.last.W) < 0.02, gun + ': the hand is off the arm');
    }
  }
});

test('dead, she lies on the floor and not in it, her hat beside her and her lamp out; raised, she stands', () => {
  for (const style of ['thrown', 'crumple', 'topple'])
    for (const side of [1, -1]) {
      const k = makeKept({}, 'flare');
      k.J.gun.scale.setScalar(0.0001); // (the view has thrown it down: dropBell)
      k.glow.color.setHex(0xffffff);
      for (let i = 1; i <= 60; i++) {
        k.glow.color.setHex(0xffffff);
        k.pose({ t: 1 + i / 60, awake: true, dead: Math.min(1, i / 54), die: { style, side, dist: 0.8, lx: 0, lz: -1 } });
      }
      const b = box(k.root);
      assert.ok(b.min.y > -0.06, `${style} ${side}: ${b.min.y.toFixed(3)} m into the floor`);
      assert.ok(box(k.J.chest).min.y < 0.1 && k.J.head.getWorldPosition(new THREE.Vector3()).y < 0.3, `${style} ${side}: she is not lying down`);
      assert.ok(k.ines.hat.position.y < 0.06, 'the hat came off');
      assert.ok(k.glow.color.r < 0.2, 'the lamp is out');
      k.pose({ t: 3, awake: true, dead: 0, fresh: true });
      assert.ok(k.J.head.getWorldPosition(new THREE.Vector3()).y > 1.2, 'she stands up again');
    }
});

test('in the game: she waits unseen while the level begins, comes out as herself, drops the gun, and lies there as one still thing', () => {
  const map = shippedMap('C1E1M01'),
    w = createWorld(map, { seed: 1 });
  hangBody(w, { mapId: 'C1E1M01', x: 50, z: 34, gun: 'scattergun', ammo: { shell: 9 } });
  const view = new GameView(stubRenderer(), texProxy(), map, w);
  view.setSize(640, 360, 640);
  view.setLook({ outline: true, paint: true, fov: 70, brightness: 1 });
  const draw = () => {
    view.beforeStep(w);
    step(w, cmd());
    view.handleEvents(drainEvents(w));
    view.render(w, 0, 1 / 60);
  };
  draw();
  const waiting = view.keptBody;
  assert.ok(waiting?.ines && !waiting.root.visible, 'made while the level loads, not when the pod splits');
  const q = podsOf(w).at(-1);
  w.pods = { ...w.pods, [q.key]: { stir: w.time, due: w.time + 0.1, open: null, out: 0 } };
  for (let i = 0; i < 20; i++) draw();
  const you = w.enemies.find((e) => e.kept),
    v = view.enemyViews.get(you.id);
  assert.equal(v, waiting, 'it is that body, no Bellhand in a hat');
  assert.ok(v.root.visible && view.keptBody === null);
  const bells = view.impacts.bells.length;
  damageEnemy(w, you, you.hp + 1, { by: { weapon: 'flare', atk: 1 } });
  for (let i = 0; i < 100; i++) draw();
  const fell = view.impacts.bells.slice(bells);
  assert.ok(fell.length === 1 && fell[0].g.children.length >= 1, 'the gun fell out of her hand');
  assert.ok(v.J.gun.scale.x < 0.01 && !v.gibbed);
  assert.ok(v.frozen, 'at rest she is one still thing (frozen like any other body)');
  const facets = (m) => (m.isMesh ? (m.geometry.index ?? m.geometry.attributes.position).count / 3 : 0);
  let lying = 0;
  v.frozen.traverse((m) => (lying += facets(m)));
  let seen = 0;
  v.root.children[0].traverseVisible((m) => (seen += facets(m)));
  assert.ok(lying > 20000, 'and all of her is in it: ' + lying);
  const lies = new THREE.Box3().setFromObject(v.frozen, true),
    her = new THREE.Box3();
  v.root.updateMatrixWorld(true);
  v.root.children[0].traverseVisible((m) => m.isMesh && her.expandByObject(m, true));
  assert.ok(lies.min.distanceTo(her.min) < 0.02 && lies.max.distanceTo(her.max) < 0.02, 'and nothing that was hidden ("hand floating after the kill")');
  assert.equal(lying, seen, 'nothing hidden is in it');
  view.dispose();
});

test('what nobody swings with one hand is in both her fists, drowned or a ghost, all through the blow, and it lands in front of her', () => {
  assert.deepEqual([...TWO_HANDED].sort(), ['axe', 'boathook', 'chainsaw', 'mallet']);
  const inv = new THREE.Matrix4(),
    p = new THREE.Vector3();
  for (const id of TWO_HANDED)
    for (const it of [true, false]) {
      let part = {};
      const gun = new THREE.Group(),
        her = makeInes({ light: true, gun, size: 1, moves: (q) => Object.assign(stance(q), { haft: twoHands(id, { ...part, it }) }) });
      for (const [raise, blow, rec] of [
        [0, 0, 0],
        [0.5, 0, 0],
        [1, 0, 0],
        [1, 0.5, 0],
        [1, 1, 0],
        [1, 1, 0.5],
      ]) {
        part = { raise, blow, rec };
        for (const walk of [0, 1]) {
          her.pose({ t: 1, walk, phase: 1.2, fresh: true });
          her.root.updateMatrixWorld(true);
          const want = twoHands(id, { ...part, it }),
            fists = [];
          her.rig.traverse((m) => m.visible && m.userData.hand && fists.push(m));
          assert.equal(fists.length, 2);
          inv.copy(gun.matrixWorld).invert();
          her.arms.forEach(({ a, s }) => {
            const { S, E, W } = a.last,
              name = `${id}, ${it ? 'drowned' : 'ghost'}, ${[raise, blow, rec]}, ${s > 0 ? 'left' : 'right'} arm: `;
            if (W.y < S.y) assert.ok(E.y < S.y - 0.02, name + 'the elbow is up beside her ear');
            const fist = fists[s > 0 ? 0 : 1],
              bend = E.clone()
                .sub(W)
                .normalize()
                .dot(new THREE.Vector3(...outOf(fist, W.toArray())));
            assert.ok(bend > 0.2, name + 'a broken wrist, ' + bend.toFixed(2));
          });
          want.hands.forEach((g, i) => {
            assert.equal(fists[1 - i].userData.hand === 'haft', want.pose === 'haft');
            const off = fists[1 - i]
              .getWorldPosition(p)
              .applyMatrix4(inv)
              .distanceTo(new THREE.Vector3(...g.at));
            assert.ok(
              off < 0.03,
              `${id}, ${it ? 'drowned' : 'ghost'}, ${[raise, blow, rec]}: her ${i ? 'left' : 'right'} fist is ${off.toFixed(2)} m off the haft`,
            );
          });
        }
      }
      if (id === 'mallet' || id === 'axe')
        assert.ok(twoHands(id, { it }).hands[0].at[1] > 0.25, 'the right hand by the head, the left at the end (the owner: "Switch the hands")');
      const down = twoHands(id, { raise: 1, blow: 1, it });
      assert.ok(new THREE.Vector3(0, 0.8, 0).applyQuaternion(down.q).add(down.p).z > 0.8, id + ' lands in front of her');
    }
  assert.equal(twoHands('marlinspike'), null, 'one hand is right for that one');
});
