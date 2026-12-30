// WHOLE ROWS GO OVER (src/engine/topple.js, 2026-12-24): the archive's stacks fall like dominoes on whoever is between them, the bonded rum rolls down the store. Each is a
// question of when to shoot, so what is held here is what the player has to be able to trust: which way it goes, that there is time to get out, whom it takes.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createWorld, drainEvents, hasLOS, spawnEnemy, step, wakeEnemy } from '../src/engine/world.js';
import { PROPS, SMASH, TICK, WEAPONS } from '../src/engine/defs.js';
import { MapData, validateMap } from '../src/engine/mapformat.js';
import { CASKS, TOPPLE, leanOf, rowOf, rowState, rowsOf } from '../src/engine/topple.js';
import { hurtProp, inProp, isGone } from '../src/engine/smash.js';
import { loadWorld, makeSave, parseSave } from '../src/engine/save.js';
import { LEFT, caseAt, casesOf } from '../src/render/luggagehill.js';
import { FINISHED, shippedMap } from './helpers.js';

const E = Math.PI / 2,
  stack = (row, x, z0, n = 3) => Array.from({ length: n }, (_, i) => ({ type: 'prop', kind: 'stack', at: [x, z0 + i], yaw: E, row })),
  casks = (row, x, z0, n = 2) => Array.from({ length: n }, (_, i) => ({ type: 'prop', kind: 'casks', at: [x, z0 + i], yaw: E, row }));
const level = (entities = [], more = {}) => ({
  format: 1,
  id: 'ROWS',
  version: 1,
  name: 'Rows',
  objective: 'x',
  smash: true,
  cellSize: 2,
  ceilingHeight: 4.2,
  grid: ['####################', ...Array.from({ length: 10 }, () => '#..................#'), '####################'],
  entities: [{ type: 'player', at: [2, 9], facing: 'east' }, { type: 'exit', at: [18, 10], id: 'out' }, ...entities],
  ...more,
});
const world = (src, difficulty = 'normal') => {
  assert.deepEqual(validateMap(src).errors, []);
  return createWorld(new MapData(src), { seed: 5, difficulty });
};
const run = (w, n, seen = [], each = null) => {
  for (let i = 0; i < n; i++) {
    each?.(w);
    step(w, { move: [0, 0] });
    seen.push(...w.events.splice(0));
  }
  return seen;
};
const FOUR = [...stack('a', 5, 3), ...stack('b', 7, 3), ...stack('c', 9, 3), ...stack('d', 11, 3)],
  prop = (w, row) => w.map.props.find((p) => p.row === row);
/** asleep on its feet, so that it stands where it was put */
const put = (w, x, z, kind = 'tollbearer') => {
  const e = spawnEnemy(w, kind, x, z, 0);
  e.stunT = 99;
  return e;
};

test('one shot at one end: the four rows go over one after another, away from it, and take everything between them', () => {
  const w = world(level(FOUR)),
    seen = [];
  const between = [13, 17, 21, 25].map((x) => put(w, x, 9)),
    before = put(w, 8.2, 9), // on the shooter's side of the first row
    beside = put(w, 17, 17);
  hurtProp(w, prop(w, 'a'), 3 * WEAPONS.scattergun.damage, 'blow', 1, 0);
  assert.deepEqual(Object.keys(w.smash.rows), ['a']);
  run(w, Math.ceil(5 / TICK), seen);
  const cut = seen.filter((e) => e.type === 'hung_cut').map((e) => e.key),
    down = seen.filter((e) => e.type === 'hung_land').map((e) => e.key);
  assert.deepEqual(cut, ['row:a', 'row:b', 'row:c', 'row:d']);
  assert.deepEqual(down, ['row:a', 'row:b', 'row:c', 'row:d']);
  for (const e of between) assert.equal(e.state, 'dead', `the one at ${e.x}`);
  assert.notEqual(before.state, 'dead');
  assert.notEqual(beside.state, 'dead');
  assert.equal(seen.filter((e) => e.type === 'crushed' && e.by === 'stack').length, 4);
  assert.ok(w.map.props.filter((p) => p.row).every((p) => isGone(w, p)));
});
test('it goes away from the blow, from either side; along the row, away from the player', () => {
  const go = (dx, dz, px) => {
    const w = world(level(stack('a', 9, 3)));
    w.player.x = px;
    hurtProp(w, prop(w, 'a'), 99, 'blow', dx, dz);
    return rowState(w, 'a').dir;
  };
  assert.deepEqual([go(1, 0, 5), go(-1, 0, 30), go(0.5, 0.8, 5), go(0, 1, 5), go(0, 1, 30)], [1, -1, 1, 1, -1]);
});
test('there is time to get out from under it: more than a second, slow to start, and the first half of it is no more than a lean', () => {
  const r = rowOf(world(level(stack('a', 9, 3))).map, 'a');
  assert.ok(r.ways[1].ticks * TICK >= 1.1, `${r.ways[1].ticks * TICK} s`);
  assert.ok(leanOf(r.ways[1].ticks * TICK * 0.5) < 0.35);
  for (let t = 0; t < TOPPLE.secs; t += TICK) assert.ok(leanOf(t + TICK) >= leanOf(t));
  // a player who walks as soon as it creaks is clear from the middle of the aisle
  const w = world(level([...stack('a', 5, 3, 2), ...stack('b', 7, 3, 2)]));
  w.player.x = 13;
  w.player.z = 9.4;
  hurtProp(w, prop(w, 'a'), 99, 'blow', 1, 0);
  const hp = w.player.hp;
  for (let i = 0; i < 200; i++) step(w, { move: [0, -1] });
  assert.equal(w.player.hp, hp);
});
test('it does not care whose side you are on: under it the player is hurt, half as much on Easy, and lives', () => {
  const took = {};
  for (const d of ['easy', 'normal', 'hard']) {
    const w = world(level(stack('a', 9, 3)), d);
    w.player.x = 21;
    w.player.z = 9;
    hurtProp(w, prop(w, 'a'), 99, 'blow', 1, 0);
    run(w, 120);
    took[d] = 100 - w.player.hp;
  }
  assert.ok(took.easy > 10 && took.easy < took.normal && took.normal < took.hard && took.hard < 60, JSON.stringify(took));
});
test('a pod it falls through is torn open, and who was in it stands on the wreckage, awake: a row spent too early lets them all out at once', () => {
  const bell = { bell: { first: [15, 9] }, targets: [{ id: 'bell', at: [2, 2], y: 9, r: 2 }] },
    pod = (x, z) => ({ type: 'prop', kind: 'pod', at: [x, z], hatch: 'gaunt', n: 2 }),
    w = world(level([...FOUR, pod(6, 4), pod(6, 8), pod(15, 9)], bell)),
    under = put(w, 13, 7);
  hurtProp(w, prop(w, 'a'), 99, 'blow', 1, 0);
  const seen = run(w, 100),
    out = w.enemies.filter((e) => e !== under);
  assert.equal(under.state, 'dead', 'who stood there');
  assert.equal(seen.filter((e) => e.type === 'pod_burst').length, 1, 'the one between the rows, not the one past their end');
  assert.equal(out.length, 2);
  for (const e of out) assert.ok(!['dead', 'idle'].includes(e.state), e.state);
});
test('against a wall it leans and still takes who is under it; a row out of its reach stands', () => {
  const w = world(level([...stack('a', 17, 3), ...stack('b', 12, 3), ...stack('c', 7, 3)])),
    e = put(w, 36.8, 9),
    r = rowOf(w.map, 'a');
  assert.ok(r.ways[1].room < TOPPLE.tall && r.ways[1].ticks < r.ways[-1].ticks);
  assert.equal(r.ways[-1].next, null, 'ten metres off');
  hurtProp(w, prop(w, 'a'), 99, 'blow', 1, 0);
  run(w, 150);
  assert.equal(e.state, 'dead');
  assert.equal(rowState(w, 'b'), undefined);
});
test('a shot stops at any height of a stack and in the seam between two, and goes over a pile of casks', () => {
  const w = world(level([...stack('a', 9, 3), ...casks('k', 3, 3)])),
    p = prop(w, 'a'),
    k = prop(w, 'k');
  assert.ok(inProp(w, p, p.x, 3.7, p.z) && inProp(w, p, p.x, 3.7, p.z + 0.99) && !inProp(w, p, p.x, 3.95, p.z));
  assert.ok(!inProp(w, p, p.x + 0.4, 1, p.z), 'its face is where it is drawn');
  assert.ok(inProp(w, k, k.x, 1.5, k.z) && !inProp(w, k, k.x, 1.9, k.z));
});
test('the casks roll the length of the room and over everyone in the lane, once each, and nobody beside it', () => {
  const src = level([...casks('k', 1, 3), { type: 'prop', kind: 'crate', at: [8, 3] }]),
    w = world(src),
    seen = [];
  const lane = [6, 14, 24, 34].map((x) => put(w, x, 8)),
    beside = [put(w, 14, 13), put(w, 24, 13)];
  hurtProp(w, prop(w, 'k'), SMASH.casks.hp, 'blow', -1, 0); // (shot from the front: there is a wall behind them)
  assert.equal(rowState(w, 'k').dir, 1);
  run(w, Math.ceil(9 / TICK), seen);
  for (const e of lane) assert.equal(e.state, 'dead', `the one at ${e.x}`);
  for (const e of beside) assert.notEqual(e.state, 'dead');
  assert.equal(seen.filter((e) => e.type === 'crushed' && e.by === 'casks').length, 4);
  assert.ok(
    isGone(
      w,
      w.map.props.find((p) => p.kind === 'crate'),
    ),
    'and through the furniture',
  );
  const last = seen.find((e) => e.type === 'hung_land' && e.kind === 'casks');
  assert.ok(last.x > 36, `they broke at ${last.x}`);
  const lane2 = rowOf(w.map, 'k').ways[1].lane;
  assert.ok(lane2.length * TICK > 2.5 && Math.max(...lane2.map((d, i) => (d - (lane2[i - 1] ?? 0)) / TICK)) <= CASKS.top + 1e-6);
});
test('a save half way down goes on from there and ends the same; a save the map could not have made is refused', () => {
  const src = level(FOUR),
    a = world(src);
  const who = put(a, 21, 9);
  hurtProp(a, prop(a, 'a'), 99, 'blow', 1, 0);
  run(a, 70);
  const s = parseSave(JSON.stringify(makeSave(a, 'mid-level')));
  assert.ok(s.ok, s.reason);
  const loaded = loadWorld(s.save, () => a.map),
    b = loaded.world;
  assert.ok(b, loaded.reason);
  run(a, 300);
  run(b, 300);
  assert.deepEqual(b.smash.rows, a.smash.rows);
  assert.equal(b.enemies.find((e) => e.id === who.id).state, 'dead');
  for (const bad of [
    { zz: { at: 1, dir: 1 } },
    { a: { at: 1, dir: 0 } },
    { a: { at: 1e9, dir: 1 } },
    { a: { at: 5, down: 2, dir: 1 } },
    { a: { at: 1, dir: 1, hit: [1] } },
    7,
  ]) {
    const t = JSON.parse(JSON.stringify(makeSave(a, 'mid-level')));
    t.world.smash.rows = bad;
    assert.ok(!loadWorld(parseSave(JSON.stringify(t)).save, () => a.map).ok, JSON.stringify(bad));
  }
});
test('a row goes over when you say so: with the crosshair on it, not for the pellets that pass somebody who looks round its end', () => {
  const shots = (yaw, foe) => {
    const w = world(level(FOUR)),
      [r] = rowsOf(w.map),
      p = w.player;
    // before the end of row a, a little to its side, looking along it
    Object.assign(p, { x: r.x - 3, z: r.z, pitch: 0, weapon: 'scattergun', weapons: ['scattergun'] });
    p.ammo.shell = 50;
    if (foe) Object.assign(put(w, r.x - 0.9, r.z + 1.6), { hp: 1e6, stunT: 99 });
    for (let i = 0; i < 240; i++) {
      p.yaw = foe ? Math.atan2(-(r.x - 0.9 - p.x), -(r.z + 1.6 - p.z)) : yaw;
      Object.assign(p, { x: r.x - 3, z: r.z, hp: 100 });
      step(w, { move: [0, 0], yaw: 0, pitch: 0, fire: i % 60 < 5 });
    }
    return !!rowState(w, 'a');
  };
  assert.ok(shots(-Math.PI / 2, false), 'aimed at the row: over it goes');
  assert.ok(!shots(0, true), 'aimed at the one in front of it: it stands');
});
test('the map says which stand together: one kind, one line, no gap, and only where things break', () => {
  const bad = (ents, more) => validateMap(level(ents, more)).errors.join('\n');
  assert.match(bad(stack('a', 5, 3).map((e, i) => (i ? e : { ...e, row: undefined }))), /row/);
  assert.match(bad([...stack('a', 5, 3), ...stack('a', 5, 7)]), /row a/);
  assert.match(bad([...stack('a', 5, 3), ...casks('a', 5, 6, 1)]), /row a/);
  assert.match(bad([{ type: 'prop', kind: 'crate', at: [5, 5], row: 'a' }]), /row/);
  assert.match(bad(stack('a', 5, 3), { smash: false }), /row/);
  assert.equal(rowsOf(new MapData(level([]))).length, 0);
  for (const k of ['stack', 'casks']) assert.ok(PROPS[k].blocksCell && SMASH[k].hp <= 3 * WEAPONS.scattergun.damage, k + ': one fair shot');
});

// ---- what hides a creature stops its arm (2026-12-25: a Tollbearer beat a robot to death through a bookcase: for the eyes a shelf was a circle, for a
// bullet a box, and at every joint of a row one looked through and the other did not)
test('a row of shelves hides what is behind it along its whole length, joints and all', () => {
  let joints = 0;
  for (const id of FINISHED) {
    const map = shippedMap(id),
      w = createWorld(map, { seed: 1 }),
      kinds = map.props.filter((p) => PROPS[p.kind].box && PROPS[p.kind].tall > 3);
    for (const a of kinds)
      for (const b of kinds) {
        const turned = Math.abs(Math.round((a.yaw ?? 0) / (Math.PI / 2))) % 2 === 1,
          along = turned ? b.z - a.z : b.x - a.x,
          aside = turned ? b.x - a.x : b.z - a.z;
        if (a.row == null || a.row !== b.row || Math.abs(along - 2) > 0.01 || Math.abs(aside) > 0.01) continue; // (its next neighbour in the row)
        const [x, z] = [(a.x + b.x) / 2, (a.z + b.z) / 2],
          [dx, dz] = turned ? [0.9, 0] : [0, 0.9];
        assert.ok(!hasLOS(w, x - dx, z - dz, x + dx, z + dz), `${id}: seen through the joint at ${x / 2},${z / 2}`);
        joints++;
      }
  }
  assert.ok(joints > 20, `only ${joints} joints were looked at`);
});
test('a blow does not go through a shelf, and does land when the shelf is not there', () => {
  const map = shippedMap('C1E1M02'),
    hurt = (standing) => {
      const w = createWorld(map, { seed: 3, difficulty: 'easy' }),
        e = w.enemies.find((q) => q.kind === 'tollbearer');
      w.enemies.length = 0;
      w.enemies.push(e);
      if (!standing) w.smash = { hp: {}, gone: map.props.flatMap((p, i) => (p.kind === 'stack' ? [i] : [])) };
      Object.assign(w.player, { x: 50.3, z: 44, y: map.floor(25, 22), vx: 0, vz: 0 }); // (either side of the joint between two shelves of row E)
      wakeEnemy(w, e, false, true);
      Object.assign(e, { x: 51.75, z: 44, y: map.floor(25, 22), yaw: -Math.PI / 2, attackT: 0, struck: false });
      let n = 0;
      for (let i = 0; i < 90; i++) {
        step(w, { move: [0, 0], yaw: 0, pitch: 0 });
        n += drainEvents(w).filter((q) => q.type === 'hurt').length;
        if (e.struck) break;
      }
      assert.ok(e.struck, 'it did swing');
      return n;
    };
  assert.equal(hurt(true), 0, 'the shelf took the blow');
  assert.equal(hurt(false), 1, '(without the shelf the same blow lands: this can fail)');
});

test('the hill of luggage in the shed comes down from any side ("You can\'t knock these over?"), into the room and never into its wall, on whoever stands in front', () => {
  const map = shippedMap('C1E1M06'),
    r = rowsOf(map).find((q) => q.kind === 'cases');
  assert.ok(r && r.props.length === 5, 'it is there');
  for (const [dx, dz] of [
    [-1, 0],
    [1, 0],
    [0, 1],
  ]) {
    // prettier-ignore
    const w = createWorld(map, { seed: 3, difficulty: 'easy' }),
      seen = [],
      near = put(w, r.x + 2.4, r.z),
      far = put(w, r.x + 6.5, r.z);
    hurtProp(w, map.props[r.props[2]], 3 * WEAPONS.scattergun.damage, 'blow', dx, dz);
    assert.equal(rowState(w, r.id)?.dir, 1, 'away from the wall, shot from ' + [dx, dz]);
    run(w, Math.ceil(1.6 / TICK), seen);
    assert.ok(near.state === 'dead' && far.state !== 'dead', 'who stands under it, and nobody else');
    assert.ok(
      r.props.every((i) => isGone(w, map.props[i])),
      'and the way to the wall is free',
    );
    assert.ok(seen.some((e) => e.type === 'hung_land' && e.kind === 'cases'));
  }
});

test('every case of the hill starts where it was built, never sinks through the floor or the wall, and lies in the room when it is down', () => {
  const map = shippedMap('C1E1M06'),
    r = rowsOf(map).find((q) => q.kind === 'cases'),
    list = casesOf(map, r),
    wall = r.x - map.cell / 2,
    m = new THREE.Matrix4(),
    v = new THREE.Vector3(),
    box = (c, t) => {
      const b = new THREE.Box3(),
        own = new THREE.Matrix4().compose(
          new THREE.Vector3(...c.at),
          new THREE.Quaternion().setFromEuler(new THREE.Euler(...c.turn)),
          new THREE.Vector3(1, 1, 1),
        );
      caseAt(r, c, t, m).multiply(own);
      for (const x of [-c.w / 2, c.w / 2]) for (const y of [0, c.h]) for (const z of [-0.23, 0.27]) b.expandByPoint(v.set(x, y, z).applyMatrix4(m)); // prettier-ignore
      return b;
    };
  assert.ok(list.length > 40 && new Set(list.map((c) => c.id)).size === list.length);
  // the picture says where the danger is: some lie as far out as the rules still crush, and the room between is not empty
  const lie = list.map((c) => c.far + c.at[0] - r.x).sort((a, b) => b - a);
  assert.ok(
    lie[2] > TOPPLE.tall - 1.2 && lie[Math.floor(list.length / 2)] > 1,
    'it spills into the room: ' + lie[2].toFixed(1) + ', ' + lie[Math.floor(list.length / 2)].toFixed(1),
  );
  assert.ok(
    list.some((c) => c.s % LEFT === 0),
    'and some of it stays there',
  );
  for (const c of list) {
    const deep = Math.min(wall, box(c, 0).min.x) - 0.15; // (the topmost are half in the wall as they are built)
    assert.ok(
      caseAt(r, c, 0, m).elements.every((x, i) => Math.abs(x - (i % 5 ? 0 : 1)) < 1e-9),
      'at rest',
    );
    for (let t = 0; t <= TOPPLE.secs + 0.01; t += 0.05) {
      const b = box(c, t);
      assert.ok(b.min.y > r.y - 0.12, `${c.id} in the floor at ${t.toFixed(2)}: ${b.min.y - r.y}`);
      assert.ok(b.min.x > deep, c.id + ' in the wall');
    }
    const end = box(c, TOPPLE.secs);
    assert.ok(end.min.y < r.y + 0.12, c.id + ' hangs in the air: ' + (end.min.y - r.y));
    assert.ok(end.max.x < wall + 1 + TOPPLE.tall + 0.9, c.id + ' flew too far');
  }
});

test('level 6: the luggage tears open the plant that hangs in front of it, and buries whoever stands there', () => {
  const map = shippedMap('C1E1M06'),
    r = rowsOf(map).find((q) => q.kind === 'cases');
  assert.ok(r, 'the pile stands');
  const run = (falls) => {
    const w = createWorld(map, { seed: 1, difficulty: 'easy' }),
      seen = [];
    step(w, {});
    const e = spawnEnemy(w, 'gaunt', r.x + 2, r.z);
    if (falls) hurtProp(w, map.props[r.props[2]], 99, 'blow', 1, 0);
    assert.equal(!!rowState(w, r.id), falls, 'one blow is enough');
    for (let i = 0; i < 2 / TICK; i++) {
      step(w, {});
      if (e.hp > 0 && !w.smash?.rows?.[r.id]?.down) [e.x, e.z] = [r.x + 2, r.z]; // (he stands there)
      seen.push(...drainEvents(w).map((q) => q.type));
    }
    return { dead: !(e.hp > 0), burst: seen.includes('pod_burst') };
  };
  assert.deepEqual(run(true), { dead: true, burst: true });
  assert.deepEqual(run(false), { dead: false, burst: false }, 'and neither happens by itself');
});
