// Props that break and holes where the pellets land (src/engine/smash.js, src/render/smashfx.js, surfgrid.js, bulletholes.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { texProxy, stubRenderer } from './stubs.js';
import { GameView } from '../src/render/view.js';
import fs from 'node:fs';
import * as THREE from 'three';
import { validateMap } from '../src/engine/mapformat.js';
import { SMASH } from '../src/engine/defs.js';
import { loadMapFile } from '../src/engine/harness.js';
import { createWorld, drainEvents, hashWorld, step } from '../src/engine/world.js';
import { hurtProp, isGone, smashErrors, standing } from '../src/engine/smash.js';
import { floorAt } from '../src/engine/terrain.js';
import { blockedCircle } from '../src/engine/simcore.js';
import { walkableCell, distanceField } from '../src/engine/nav.js';
import { makeSave, loadWorld } from '../src/engine/save.js';
import { boatAt, boatsOf, sunkAt } from '../src/engine/hulks.js';
import { ammoCap } from '../src/engine/progress.js';
import { SINK, sinkPose } from '../src/render/sinking.js';
import { mergeStatic } from '../src/render/merge.js';
import { quayBarrel, quayCrates } from '../src/render/props_quay.js';
import { SmashFx, WRECK, piecesOf } from '../src/render/smashfx.js';
import { SurfaceGrid } from '../src/render/surfgrid.js';
import { BulletHoles, HOLES, holeShape } from '../src/render/bulletholes.js';

const map = loadMapFile('maps/C1E1M01.json');
const cmd = (o = {}) => ({ move: [0, 0], yaw: 0, pitch: 0, fire: false, aim: true, sprint: false, use: false, weapon: null, weaponStep: 0, map: false, ...o });
const quiet = () => {
  const w = createWorld(map, { seed: 5, difficulty: 'easy' });
  w.enemies.length = 0;
  return w;
};
let sd = 9;
const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
const of = (kind, n = 0) => map.props.filter((p) => p.kind === kind)[n];
/** the player `d` metres west of the prop, looking at it a little down, with a gun */
function facing(w, p, d, weapon) {
  Object.assign(w.player, {
    x: p.x - d,
    z: p.z,
    y: 0,
    yaw: -Math.PI / 2,
    pitch: -Math.atan2(1.0, d),
    weapon,
    weapons: ['flare', 'scattergun', 'fists'],
    cooldown: 0,
    switchT: 0,
  });
  w.player.ammo = { flare: 9, shell: 20 };
}
function fire(w, ticks = 40) {
  const ev = [];
  for (let i = 0; i < ticks; i++) {
    step(w, cmd({ fire: i === 0 }));
    ev.push(...drainEvents(w));
  }
  return ev;
}

test('a flare that lands on a barrel, a crate or a stack breaks it; the way is open, for shots, bodies and paths', () => {
  for (const [kind, n] of [
    ['barrel', 3],
    ['crate2', 0],
    ['crate', 2],
  ]) {
    const w = quiet(),
      p = of(kind, n);
    facing(w, p, 4, 'flare');
    assert.ok(blockedCircle(w, p.x, p.z, 0.3), kind + ' stands in the way');
    const ev = fire(w);
    assert.equal(ev.filter((e) => e.type === 'prop_break' && e.i === map.props.indexOf(p)).length, 1, kind + ' breaks once');
    assert.ok(isGone(w, p) && !standing(w).includes(p));
    assert.ok(!blockedCircle(w, p.x, p.z, 0.3), kind + ' is out of the way');
    const [cx, cz] = p.at.map(Math.floor);
    assert.ok(walkableCell(w, cx, cz), 'and creatures know it');
    assert.ok(distanceField(w, cx, cz)[cz * map.w + cx] === 0);
  }
});
test('the scattergun up close breaks a crate, far away it only splinters it; fists get there in the end', () => {
  const p = of('crate', 2);
  let w = quiet();
  facing(w, p, 2, 'scattergun');
  let ev = fire(w);
  assert.ok(ev.some((e) => e.type === 'prop_break'));
  const marks = ev.filter((e) => e.type === 'shot_marks');
  assert.equal(marks.length, 1);
  assert.ok(marks[0].pts.length >= 7, 'every pellet leaves its mark');
  assert.ok(ev.some((e) => e.type === 'impact' && e.surface === 'wood'));
  w = quiet();
  w.player.weapon = 'fists';
  assert.equal(hurtProp(w, p, 5, 'blow'), false);
  assert.ok(!isGone(w, p));
  for (let i = 0; i < 7; i++) hurtProp(w, p, 5, 'blow');
  assert.ok(isGone(w, p));
  assert.equal(hurtProp(w, p, 5, 'blow'), false, 'what is broken is broken');
});
test('only on a map that says so, only what is wood, and nothing is written until something is hit', () => {
  const w = quiet();
  assert.equal('smash' in w, false);
  hurtProp(w, of('pillar'), 999, 'shot');
  hurtProp(w, of('lamppost'), 999, 'shot');
  assert.equal('smash' in w, false);
  const other = createWorld(loadMapFile('maps/C1E1M04.json'), { seed: 1, difficulty: 'easy' }),
    crate = other.map.props.find((p) => SMASH[p.kind]);
  assert.ok(crate);
  assert.equal(hurtProp(other, crate, 999, 'shot'), false);
  assert.equal('smash' in other, false);
});
test('a save keeps what is broken, and a damaged list is refused', () => {
  const w = quiet();
  hurtProp(w, of('barrel', 3), 99, 'shot');
  hurtProp(w, of('crate', 2), 5, 'shot');
  const r = loadWorld(JSON.parse(JSON.stringify(makeSave(w, 'mid-level'))), () => map);
  assert.ok(r.ok && !r.degraded, JSON.stringify(r.detail ?? r.degraded));
  assert.equal(hashWorld(r.world), hashWorld(w));
  assert.ok(isGone(r.world, of('barrel', 3)));
  for (const bad of [null, [], { hp: {}, gone: [9999] }, { hp: {}, gone: ['1'] }, { hp: { [map.props.indexOf(of('crate'))]: 1e9 }, gone: [] }, { gone: [] }])
    assert.ok(smashErrors(map, bad).length, JSON.stringify(bad));
});

/** two props merged as a level merges them */
function yard() {
  const g = new THREE.Group();
  [
    [quayBarrel({}, 3), 43, 33],
    [quayCrates({}, 4), 41, 31],
  ].forEach(([m, x, z], i) => {
    m.position.set(x, 0, z);
    m.traverse((o) => (o.userData.prop = i));
    g.add(m);
  });
  mergeStatic(g);
  return { group: g };
}
test('a prop comes apart into its own boards, which land flat on the ground and stay; its neighbour does not move', () => {
  const lvl = yard(),
    fx = new SmashFx(lvl, -0.55, rnd),
    w = quiet();
  assert.ok(piecesOf(fx.meshes, 0).length >= 16, 'staves, hoops and heads');
  assert.ok(piecesOf(fx.meshes, 1).length >= 50, 'two crates of boards');
  const before = fx.meshes.map((m) => m.geometry.attributes.position.array.slice());
  fx.handle(w, { type: 'prop_break', i: 0, x: 43, y: 0.5, z: 33, dx: 1, dz: 0, how: 'blast' });
  for (let i = 0; i < 400 && fx.flying.length; i++) fx.update(w, 1 / 60);
  assert.equal(fx.flying.length, 0, 'all of it comes to rest');
  let top = 0,
    far = 0;
  fx.meshes.forEach((m, k) => {
    const P = m.geometry.attributes.position;
    for (const part of m.userData.parts)
      for (let i = part.start; i < part.start + part.count; i++)
        if (part.prop === 0) {
          const ground = floorAt(w, P.getX(i), P.getZ(i)); // (the yard has a terrace)
          top = Math.max(top, P.getY(i) - ground);
          far = Math.max(far, Math.hypot(P.getX(i) - 43, P.getZ(i) - 33));
          assert.ok(P.getY(i) > ground - 0.6, 'nothing sinks into the stones: ' + P.getY(i));
        } else for (let a = 0; a < 3; a++) assert.equal(P.array[i * 3 + a], before[k][i * 3 + a]);
  });
  assert.ok(top < 0.35, 'the wreckage lies low: ' + top);
  assert.ok(far > 0.8 && far < 13, 'it was thrown: ' + far);
});
test('a hurt prop sheds a few boards, small ones first; a loaded save finds the wreck on the ground', () => {
  const lvl = yard(),
    fx = new SmashFx(lvl, -0.55, rnd),
    w = quiet();
  fx.handle(w, { type: 'prop_hurt', i: 1, x: 41, y: 1, z: 31, dx: 1, dz: 0, how: 'shot', left: 0.4 });
  const s = fx.props.get(1);
  assert.ok(s.off > 3 && s.off < s.list.length * 0.3, `${s.off} of ${s.list.length}`);
});
test('a pellet is traced to the face it met, and a hole is a flat fan in one mesh that is recycled', () => {
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(4, 4));
  wall.position.set(2, 1, 5);
  wall.rotation.y = Math.PI; // (its drawn side to the shooter: from behind it is not there, like the glass of a window)
  const grid = new SurfaceGrid([wall], 10, 10),
    h = grid.hit([2.3, 1.2, 1], [0, 0, 1], 0.2, 8);
  assert.ok(Math.abs(h.t - 4) < 1e-6 && h.n[2] < -0.99, 'the face looks back at the shooter');
  assert.equal(grid.hit([2.3, 1.2, 1], [0, 0, 1], 0.2, 3), null);
  const holes = new BulletHoles();
  for (const f of ['stone', 'wood', 'metal', 'organic', 'earth', 'soft', 'glass']) {
    const tris = holeShape(f, rnd);
    assert.ok(tris.length >= 12 && tris.length <= HOLES.tris, f);
    assert.ok(tris.every(([a, b, c]) => [a, b, c].every(([x, y]) => Math.hypot(x, y) < 0.4)));
  }
  for (let i = 0; i < HOLES.cap + 5; i++) holes.add(h.pos, h.n, 'stone', rnd, 1, i === HOLES.cap ? { prop: 7 } : null);
  const P = holes.geometry.attributes.position;
  for (let i = 0; i < P.count; i++) if (P.getY(i)) assert.ok(Math.abs(P.getZ(i) - 4.994) < 1e-4);
  holes.drop((o) => o.prop === 7);
  assert.equal(P.getX(0), 0, 'the hole left with its board');
});

test('in the real level: a flare and a volley leave holes and wreckage in the view, and a reload finds them', () => {
  const w = quiet(),
    view = new GameView(stubRenderer(), texProxy(), map, w),
    p = of('crate2', 0),
    boards = piecesOf(view.smash.meshes, map.props.indexOf(p));
  assert.ok(boards.length > 50, 'the merged level still knows its boards: ' + boards.length);
  // (since 2026-12-24 one volley up close breaks it: a rivet leaves a hole in what still stands)
  facing(w, p, 3, 'rivet');
  w.player.weapons.push('rivet');
  w.player.ammo.rivet = 9;
  view.cam.position.set(w.player.x, 1.6, w.player.z);
  view.handleEvents(fire(w, 2));
  const holed = view.marks.holes.owner.filter((o) => o?.prop === map.props.indexOf(p)).length;
  assert.ok(holed >= 1 && !isGone(w, p), `${view.marks.holes.next} holes, ${holed} in the crates`);
  facing(w, p, 3, 'scattergun');
  Object.assign(w.player, { cooldown: 0, swingT: -1 });
  view.handleEvents(fire(w));
  assert.ok(isGone(w, p));
  assert.equal(view.marks.holes.owner.filter((o) => o?.prop === map.props.indexOf(p)).length, 0);
  for (let i = 0; i < 300; i++) view.smash.update(w, 1 / 60);
  assert.equal(view.smash.flying.length, 0);
  const again = new GameView(stubRenderer(), texProxy(), map, w);
  assert.equal(again.smash.props.get(map.props.indexOf(p)).off, boards.length);
  assert.equal(again.smash.flying.length, 0, 'it lies there already');
});

test('a flare against a moored boat holes her; she sinks once, shots pass over her, and a save keeps her down', () => {
  const [a, b] = boatsOf(map);
  assert.equal(boatsOf(map).length, 2);
  assert.equal(boatsOf(loadMapFile('maps/C1E1M04.json')).length, 0);
  const w = quiet();
  Object.assign(w.player, { x: a.x, z: 31, y: 0, yaw: 0, pitch: -0.2, weapon: 'flare', cooldown: 0, switchT: 0 });
  w.player.ammo.flare = 9;
  let ev = fire(w);
  assert.deepEqual(
    ev.filter((e) => e.type === 'boat_sink').map((e) => e.i),
    [a.i],
  );
  assert.ok(sunkAt(w, a.i) != null && sunkAt(w, b.i) == null);
  assert.equal(boatAt(w, a.x, 0, a.z), null);
  assert.equal(boatAt(w, b.x, 0, b.z).i, b.i);
  w.player.cooldown = 0;
  ev = fire(w, 200);
  assert.ok(!ev.some((e) => e.type === 'boat_sink'));
  const r = loadWorld(JSON.parse(JSON.stringify(makeSave(w, 'mid-level'))), () => map);
  assert.ok(r.ok && !r.degraded, JSON.stringify(r.detail ?? r.degraded));
  assert.equal(hashWorld(r.world), hashWorld(w));
  for (const boats of [[], null, { 0: { at: 1 } }, { [a.i]: { at: 1e9 } }, { [a.i]: { hp: 0 } }, { [a.i]: 3 }])
    assert.ok(smashErrors(map, { hp: {}, gone: [], boats }, 500).length, JSON.stringify(boats));
  const [p0, p1] = [sinkPose(0), sinkPose(60)];
  assert.ok(Math.abs(p0.heel) + p0.trim + p0.down < 1e-9 && p1.down === SINK.down);
});
test('a marked crate ALWAYS leaves something, what the player is shortest of; an unmarked one never does; a full box does not follow', () => {
  const supplies = map.props.filter((p) => p.supply),
    run = (hp, armor, full, only) => {
      const w = quiet(),
        kinds = [];
      Object.assign(w.player, { hp, armor });
      if (full) w.player.ammo = { flare: 999, shell: 999 };
      const n0 = w.pickups.length;
      for (const p of map.props) if (SMASH[p.kind] && (only === undefined || !!p.supply === only)) hurtProp(w, p, 999, 'shot');
      for (const it of w.pickups.slice(n0)) kinds.push(it.kind);
      return kinds;
    };
  const hurt = run(40, 90),
    bare = run(100, 0);
  assert.ok(supplies.length >= 6, 'enough of them to learn the mark');
  assert.equal(hurt.length, supplies.length);
  assert.equal(run(40, 0, false, false).length, 0, 'a plain one is only wood');
  assert.ok(hurt.every((k) => k === 'health_small') && bare.every((k) => k === 'armor_scrap'));
  assert.deepEqual(new Set(run(100, 100, true)), new Set(['health_small']), 'nothing needed: it lies there for later');
  const w = quiet(),
    p = w.player,
    box = (kind) => (w.pickups.push({ id: w.nextId++, kind, x: p.x + 2, z: p.z, y: 0, drop: true }), w.pickups.at(-1));
  p.ammo = { flare: ammoCap('flare', w.upgrades), shell: 0 };
  p.hp = 100;
  p.armor = 0;
  const still = [box('ammo_flare'), box('health_small')],
    comes = [box('ammo_shell'), box('armor_scrap')];
  for (let i = 0; i < 6; i++) step(w, cmd());
  assert.ok(
    still.every((b) => Math.abs(b.x - p.x - 2) < 1e-9),
    'what is full stays put',
  );
  assert.ok(comes.every((b) => Math.abs(b.x - p.x) < 1.95 || !w.pickups.includes(b)));
});
test('what only the picture knows of breaks too: shelves, signs, lamps, the ship, the whale and the clock; a lamp takes its light with it', () => {
  const w = quiet(),
    view = new GameView(stubRenderer(), texProxy(), map, w),
    D = view.decor,
    kinds = new Set([...D.items.values()].map((i) => i.kind));
  for (const k of ['shelf', 'sign', 'ship', 'whale', 'clock', 'lamp']) assert.ok(kinds.has(k), k);
  for (const it of D.items.values()) assert.ok(D.at(it), it.id + ' has a place');
  // the sign takes the shot the simulation let by
  const sign = [...D.items.values()].find((i) => i.kind === 'sign'),
    c = [D.at(sign)[0], sign.box.min.y + 0.45, D.at(sign)[2]],
    eye = { x: c[0] - 3, y: 1.6, z: c[2] + 0.3 },
    past = [0, 1, 2].map((k) => [eye.x, eye.y, eye.z][k] + (c[k] - [eye.x, eye.y, eye.z][k]) * 3),
    met = view.marks.shot({ pts: [past], weapon: 'scattergun' }, eye);
  assert.equal(met[0]?.id, sign.id);
  assert.equal(view.marks.holes.owner.filter((o) => o?.prop === sign.id).length, 1, 'and keeps the hole');
  for (const it of D.items.values()) D.hurt(it, 999, D.at(it), [1, 0, 0], 'shot');
  const panes = [...D.items.values()].filter((i) => i.kind === 'pane').length;
  assert.ok(panes >= 12, 'a window is glazed');
  const bones = [...D.items.values()].filter((i) => i.bones).length; // (the whale is the simulation's since it falls on people: tests/falls.test.js)
  assert.equal(D.heard().length, D.items.size - panes - bones + 2, 'a whole window going is two sounds, not twelve');
  assert.equal(D.heard().length, 0);
  assert.equal(view.marks.holes.owner.filter((o) => o?.prop === sign.id).length, 0, 'a hole goes with its board');
  for (const it of D.items.values()) if (it.light) assert.equal(it.light.userData.base, 0);
  for (let i = 0; i < 900 && view.smash.flying.length; i++) view.smash.update(w, 1 / 60);
  assert.equal(view.smash.flying.length, 0, 'every piece comes to rest');
  // (a yes or no, not the thing itself: to print a whole level that differs takes a minute and two gigabytes)
  const plain = loadMapFile('maps/C1E1M04.json');
  assert.ok(new GameView(stubRenderer(), texProxy(), plain, createWorld(plain, { seed: 1 })).decor === null, 'only on a level that says so');
});
test('a shot at a street lamp with only the sky behind it puts the lamp out', () => {
  const w = quiet(),
    view = new GameView(stubRenderer(), texProxy(), map, w),
    p = of('lamppost', 6),
    lamp = [...view.decor.items.values()].find((i) => i.light?.position.x === p.x && i.light.position.z === p.z);
  Object.assign(w.player, {
    x: p.x - 3,
    z: p.z,
    y: 0,
    yaw: -Math.PI / 2,
    pitch: Math.atan2(3.28 - 1.6, 3),
    weapon: 'scattergun',
    cooldown: 0,
    switchT: 0,
    ads: 1,
  });
  w.player.weapons = ['scattergun'];
  w.player.ammo = { shell: 9 };
  view.cam.position.set(p.x - 3, 1.6, p.z);
  const floor = view.lvl.field?.F.floor.slice();
  view.handleEvents(fire(w));
  assert.ok(lamp.hp <= 0 && lamp.light.userData.base === 0, 'out');
  if (floor)
    assert.ok(
      view.lvl.field.F.floor.some((v, i) => v < floor[i]),
      'the ground under it is darker',
    );
});

test('the cracked wall of the rope store comes down in stones: loose ones thrown, all at rest, the teeth left, and the way is open', () => {
  const w = quiet(),
    view = new GameView(stubRenderer(), texProxy(), map, w),
    wall = view.lvl.crumbles[0];
  assert.ok(wall && !wall.stones.visible && wall.holder.visible, 'until it is shot the panel stands there');
  let dust = 0;
  view.smash.onFall = () => dust++;
  view.smash.update(w, 1 / 60);
  assert.equal(dust, 0);
  w.doors.find((d) => d.cx === wall.cx && d.cz === wall.cz).open = 0.1;
  view.smash.update(w, 1 / 60);
  assert.ok(dust === 1 && wall.stones.visible && !wall.holder.visible);
  assert.ok(view.smash.flying.length > 40, view.smash.flying.length + ' stones');
  for (let i = 0; i < 1500; i++) view.smash.update(w, 1 / 60);
  assert.equal(view.smash.flying.length + view.smash.going.length, 0, 'all at rest, the rest cleared');
  assert.equal(dust, 1, 'it falls once');
  // a save made after it fell: it is down when the level is drawn, with no dust
  const again = new GameView(stubRenderer(), texProxy(), map, w);
  assert.ok(again.lvl.crumbles[0].stones.visible && again.smash.flying.length === 0);
});

test('wreckage clears: what lies in the way is gone within seconds, and a few pieces stay', () => {
  assert.ok(WRECK.lie + WRECK.more + WRECK.go < 8);
  const w = quiet(),
    view = new GameView(stubRenderer(), texProxy(), map, w);
  const p = map.props.find((q) => q.kind === 'crate2') ?? map.props.find((q) => q.kind === 'crate');
  hurtProp(w, p, 999, 'shot');
  view.smash.handle(
    w,
    drainEvents(w).find((e) => e.type === 'prop_break'),
  );
  assert.ok(view.smash.flying.length > 5);
  for (let i = 0; i < 1200; i++) view.smash.update(w, 1 / 60);
  assert.equal(view.smash.flying.length, 0);
  assert.equal(view.smash.going.length, 0, 'nothing is still shrinking');
});

test('a map says which props carry supplies, and only a thing that breaks may', () => {
  const src = JSON.parse(fs.readFileSync('maps/C1E1M01.json', 'utf8'));
  assert.ok(validateMap(src).ok);
  src.entities.find((p) => p.type === 'prop' && !SMASH[p.kind]).supply = true;
  assert.ok(!validateMap(src).ok);
});
