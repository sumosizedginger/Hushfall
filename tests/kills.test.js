// How a kill feels (2026-12-22): three deaths, the reel of a big hit, the bell that drops, and a bell sound nobody gets sick of.
// Also: nothing hangs from thin air (the owner's report of the lamp under the raised roof).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { FACTORIES } from '../src/render/models_choir.js';
import { deathStyle, reelAt, REEL, BELL_DROP } from '../src/render/feel.js';
import { THROWN } from '../src/render/deathpose.js';
import { BellDrops, BELL_NOTES, BELL_PARTIALS, DROP } from '../src/audio/belldrop.js';
import { soundsForEvent } from '../src/audio/events.js';
import { GameView } from '../src/render/view.js';
import { BAY } from '../src/render/ceilings.js';
import { createWorld, step, drainEvents, damageEnemy } from '../src/engine/world.js';
import { cellSolid } from '../src/engine/simcore.js';
import { podFrom } from '../src/engine/pods.js';
import { parseMap } from '../src/engine/mapformat.js';
import { texProxy, stubRenderer } from './stubs.js';
import { shippedMap } from './helpers.js';

const KINDS = ['tollbearer', 'bellhand', 'gaunt', 'chorister', 'sexton', 'marksman', 'zealot', 'acolyte', 'mender'],
  still = { move: [0, 0], yaw: 0, pitch: 0, fire: false, aim: false, sprint: false, use: false, weapon: null, weaponStep: 0, map: false };
const box = (c) => {
  c.root.updateMatrixWorld(true);
  return new THREE.Box3().setFromObject(c.rig, true);
};
const lay = (kind, die, dead = 1) => {
  const c = FACTORIES[kind](null);
  if (BELL_DROP.joint[kind]) c.J[BELL_DROP.joint[kind][0]].scale.setScalar(0.0001);
  for (let i = 1; i <= 54; i++) c.pose({ t: i / 60, walk: 0, phase: 0, attack: -1, lunge: 0, flash: 0, dead: (dead * i) / 54, die });
  return c;
};

const LOW = { sexton: 1.35, marksman: 1.2, mender: 1.3 };
test('the gun decides the death: a shotgun close in throws, the same gun far off and a flare fold them, a body lies ON the floor and low', () => {
  assert.equal(deathStyle('scattergun', 4), 'thrown');
  assert.equal(deathStyle('scattergun', 14), 'crumple');
  assert.equal(deathStyle('flare', 4), 'crumple');
  assert.equal(deathStyle(null), 'topple');
  for (const kind of KINDS)
    for (const style of ['thrown', 'crumple', 'topple'])
      for (const side of [-1, 1]) {
        const b = box(lay(kind, { style, side, dist: 1, lx: 0, lz: -1 }));
        assert.ok(Math.abs(b.min.y) < 0.01, `${kind} ${style}: rests on the floor (${b.min.y.toFixed(3)})`);
        // (a Sexton lies on his coffin with the spade arm flung out, or under it; a Marksman on folded wings; a Mender's needles curl up over her)
        assert.ok(b.max.y < (LOW[kind] ?? 1.0), `${kind} ${style}: lies down (${b.max.y.toFixed(2)} m high)`);
      }
});

test('a body that is raised again stands exactly as one that never fell', () => {
  for (const kind of KINDS)
    for (const style of ['thrown', 'crumple', 'topple']) {
      const pose = { walk: 0, phase: 0, attack: -1, lunge: 0, flash: 0, dead: 0, cut: true },
        c = lay(kind, { style, side: 1, dist: 1, lx: 0, lz: -1 }),
        fresh = FACTORIES[kind](null);
      if (BELL_DROP.joint[kind]) c.J[BELL_DROP.joint[kind][0]].scale.setScalar(1);
      for (const q of [c, fresh]) for (const t of [2, 2.02]) q.pose({ ...pose, t });
      const a = box(c),
        b = box(fresh);
      assert.ok(a.min.distanceTo(b.min) < 0.02 && a.max.distanceTo(b.max) < 0.02, kind + ' ' + style);
    }
});

/** a yard with one creature in front of the player, drawn */
function scene(kind) {
  const map = shippedMap('C1E1M01'),
    w = createWorld(map, { seed: 1, difficulty: 'normal' }),
    view = new GameView(stubRenderer(), texProxy(), map, w);
  view.setSize(640, 360, 640);
  view.setLook({ outline: true, paint: true, fov: 70, brightness: 1 });
  const e = w.enemies.find((q) => q.kind === kind);
  const tick = (extra = []) => {
    view.beforeStep(w);
    step(w, still);
    view.handleEvents([...extra, ...drainEvents(w)]);
    view.render(w, 0, 1 / 60);
  };
  tick();
  return { w, view, e, tick };
}

test('a dead ringer drops his bell: it leaves him, lands on the beat of its own sound, lies still on the floor, and he takes it back if he is raised', () => {
  for (const kind of ['tollbearer', 'bellhand']) {
    const { w, view, e, tick } = scene(kind);
    w.player.x = e.x;
    w.player.z = e.z + 4;
    damageEnemy(w, e, e.hp + 1, { by: { weapon: 'flare', atk: 1 } });
    tick();
    const [b] = view.impacts.bells,
      floor = e.y ?? 0;
    assert.ok(b && b.g.children.length > 0, kind + ' dropped it');
    let landed = null;
    for (let i = 1; i <= 70; i++) {
      tick();
      assert.ok(b.g.position.y > floor, 'never through the floor');
      if (landed === null && b.g.position.y <= floor + b.r + 0.02) landed = i / 60;
    }
    assert.ok(Math.abs(landed - BELL_DROP.land) < 0.05, 'lands at ' + landed);
    assert.equal(soundsForEvent({ type: 'enemy_died', kind, x: 1, z: 1 }).find((s) => s.id === 'bell_drop').delay, BELL_DROP.land);
    assert.ok(b.rest && Math.abs(b.g.position.y - floor - b.r) < 0.02, 'lies there');
    view.handleEvents([{ type: 'enemy_revived', id: e.id }]);
    assert.equal(view.impacts.bells.length, 0);
    assert.equal(view.enemyViews.get(e.id).J[BELL_DROP.joint[kind][0]].scale.x, 1);
    view.dispose();
  }
});

test('a thrown body and a dropped bell stay out of the walls', () => {
  const { w, view } = scene('tollbearer'),
    S = w.map.cell;
  let tried = 0;
  for (let z = 1; z < w.map.h - 1; z++)
    for (let x = 1; x < w.map.w - 1; x++) {
      if (!['floor', 'outdoor'].includes(w.map.kind(x, z))) continue;
      for (const [dx, dz] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const at = { id: 1, x: (x + 0.5) * S, z: (z + 0.5) * S, weapon: 'scattergun' },
          how = view.dieHow(at, 2, dx, dz, 0),
          to = how.dist ? how.dist + 1.3 : 0;
        assert.ok(how.dist <= THROWN.dist && !cellSolid(w, Math.floor((at.x + dx * to) / S), Math.floor((at.z + dz * to) / S)));
        tried++;
      }
    }
  assert.ok(tried > 1000);
  view.dispose();
});

test('a big hit knocks it off balance, a small one does not, and never while its own blow is coming at you', () => {
  assert.ok(reelAt(REEL.rise) > 0.99 && reelAt(REEL.fall + 0.01) === 0);
  const { view, e, w, tick } = scene('tollbearer'),
    v = view.enemyViews.get(e.id);
  e.state = 'chase';
  const hit = (amount) => tick([{ type: 'dmg', id: e.id, amount, killed: false }]);
  hit(3);
  assert.equal(v.reelT ?? null, null);
  hit(30);
  assert.ok(v.reelT != null, 'it reels');
  const seen = [];
  const pose = v.pose;
  v.pose = (p) => (seen.push(p.reel ?? 0), pose(p));
  e.attackT = 0.1;
  view.render(w, 0, 1 / 60);
  assert.equal(seen.at(-1), 0, 'the blow it has begun is drawn as it is');
  view.dispose();
});

test('the kill sound never grates: warm, short, quiet, never the same note twice, and it goes dull in a long fight', () => {
  const top = Math.max(...Object.values(BELL_NOTES).flat()) * Math.max(...BELL_PARTIALS.map((p) => p[0]));
  assert.ok(top < 2400, 'nothing in the harsh band: ' + top.toFixed(0) + ' Hz');
  assert.ok(DROP.decay <= 1 && DROP.gain <= 0.2);
  let s = 7;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647,
    slow = new BellDrops();
  let last = 0;
  for (let i = 0; i < 200; i++) {
    const b = slow.next('tollbearer', i * 20, r);
    assert.ok(b && b.note !== last, 'a new note');
    last = b.note;
  }
  const fast = new BellDrops(),
    rings = Array.from({ length: 30 }, (_, i) => fast.next('tollbearer', i, r)).filter(Boolean);
  assert.ok(rings.length <= 2 + 2 * DROP.dullAfter, rings.length + ' of 30 kills in 30 s ring');
  assert.ok(rings[1].gain < rings[0].gain, 'and each is softer than the one before');
  const two = new BellDrops();
  assert.ok(two.next('tollbearer', 5, r));
  assert.equal(two.next('bellhand', 5.1, r), null, 'two at once are one ring');
});

test('no lamp, pod or cocoon hangs from thin air: under a raised roof its rods reach the roof that is drawn', () => {
  let raised = 0;
  for (const id of ['C1E1M01', 'C1E1M04', 'C1E1M07']) {
    const map = parseMap(JSON.parse(fs.readFileSync(`maps/${id}.json`, 'utf8'))),
      w = createWorld(map, { seed: 1 }),
      view = new GameView(stubRenderer(), texProxy(), map, w),
      ray = new THREE.Raycaster();
    view.lvl.group.updateMatrixWorld(true);
    const meshes = [];
    view.lvl.group.traverse((o) => o.isMesh && meshes.push(o));
    for (const p of map.props.filter((q) => ['lamp', 'pod', 'cradle'].includes(q.kind))) {
      if (p.kind === 'pod' && p.hatch && (podFrom(map, p).open || podFrom(map, p).look === 'sacs')) continue; // on a stalk of its own, or on the floor
      const cy = map.ceilingAt(Math.floor(p.x / 2), Math.floor(p.z / 2)),
        reach = p.kind === 'lamp' ? [[0, 0]] : p.kind === 'pod' ? [p.hatch || p.torn ? [0.09, 0.05] : [0.18, 0.1]] : [[0.14, 0]];
      for (const [dx, dz] of reach) {
        // a flat look at the rod half way up the raise, from the side: something must be there if the roof over it is raised
        ray.set(new THREE.Vector3(p.x + 0.55, cy - 0.3, p.z + 0.45), new THREE.Vector3(0, 1, 0));
        ray.far = 0.6;
        const low = ray.intersectObjects(meshes, false).length;
        if (low) continue; // the roof is right there
        ray.set(new THREE.Vector3(p.x + dx - 0.4, cy + BAY.rise / 2, p.z + dz), new THREE.Vector3(1, 0, 0));
        ray.far = 0.8;
        assert.ok(ray.intersectObjects(meshes, false).length > 0, `${id}: the ${p.kind} at ${p.x}, ${p.z}`);
        raised++;
      }
    }
    view.dispose();
  }
  assert.ok(raised >= 8, raised + ' under a raised roof');
});
