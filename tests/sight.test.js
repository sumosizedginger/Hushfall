// What walls hide is left out of the picture (src/render/sight.js), and nobody may ever see it happen. The proof on the card is tools/dev/probe-sight.mjs (the same view
// drawn with and without it, on all 68 levels); here are the rules one at a time, on maps small enough to read.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Sight, SIGHT, updateShown } from '../src/render/sight.js';
import { thickTops } from '../src/render/thickwalls.js';
import { makeField } from '../src/render/lightfield.js';
import { loadMapFile } from '../src/engine/harness.js';
import { createWorld } from '../src/engine/world.js';
import { GameView } from '../src/render/view.js';
import { stubRenderer, texProxy } from './stubs.js';

const KIND = { '#': 'wall', '.': 'floor', D: 'door', ' ': 'outdoor', _: 'void' };
/** a map drawn in text; `floor` and `ceil` = heights by square, `h` = how high an open-air wall stands */
function plan(rows, { floor = () => 0, ceil = () => 4, h = 4 } = {}) {
  return {
    id: 'none',
    cell: 2,
    w: rows[0].length,
    h: rows.length,
    ceiling: h,
    hasVoid: rows.some((r) => r.includes('_')),
    kind: (x, z) => KIND[rows[z]?.[x]] ?? 'wall',
    floor: (x, z) => floor(x, z),
    ceilingAt: (x, z) => ceil(x, z),
  };
}
const cam = (x, z, tx, tz, y = 1.6) => ({ position: { x, y, z }, rotation: { x: 0, y: Math.atan2(-(tx - x), -(tz - z)) }, fov: 75, aspect: 16 / 9 });
/** can the eye in the middle of square `from` see something `y` metres high in square `to`? */
function sees(map, from, to, { y = 1.5, eye = 1.6, doors = [] } = {}) {
  const s = new Sight(map),
    c = (q) => (q + 0.5) * map.cell;
  s.look({ doors }, cam(c(from[0]), c(from[1]), c(to[0]), c(to[1]), eye));
  return s.near(c(to[0]), c(to[1]), 0.2, y);
}

test('a wall hides a room, a doorway shows it, a shut door hides it again', () => {
  const at = ['###########', '#....#....#', '#....#....#', '#....#....#', '###########'],
    way = ['###########', '#....#....#', '#.........#', '#....#....#', '###########'],
    door = ['###########', '#....#....#', '#....D....#', '#....#....#', '###########'],
    leaf = { cx: 5, cz: 2, open: 0 };
  assert.equal(sees(plan(at), [2, 2], [8, 2]), false);
  assert.equal(sees(plan(way), [2, 2], [8, 2]), true);
  assert.equal(sees(plan(door), [2, 2], [8, 2], { doors: [leaf] }), false);
  assert.equal(sees(plan(door), [2, 2], [8, 2], { doors: [{ ...leaf, open: 0.02 }] }), true, 'from the moment it begins to open');
});
test('over a wall under the open sky one sees what is higher than the line over its top, and nothing lower', () => {
  const post = plan(['               ', '               ', '       #       ', '               ', '               ']),
    long = plan(Array.from({ length: 41 }, () => '       #        ')),
    at = [2, 20],
    to = [12, 20];
  assert.equal(sees(post, [2, 2], [12, 2]), true, 'round a pillar');
  assert.equal(sees(long, at, to, { y: 2 }), false, 'a body behind a long one');
  assert.equal(sees(long, at, to, { y: 9 }), true, 'a tower behind it');
  assert.equal(sees(long, at, to, { y: 2, eye: 7 }), true, 'from a balcony');
});
test('a room that is open to the sky on one side is looked into over a low wall', () => {
  // the ground, a long low wall, open ground again, and a terrace at 9 m with a roof at 13 m
  const map = plan(
    Array.from({ length: 41 }, () => '    #      .......'),
    { floor: (x) => (x >= 11 ? 9 : 0), ceil: () => 13, h: 3 },
  );
  assert.equal(sees(map, [1, 20], [13, 20], { y: 10 }), true);
});
test('on decks in the sky one looks out under a deck that is higher than the eye', () => {
  const rows = Array.from({ length: 41 }, () => '    ____ ## ____    '),
    map = plan(rows, { floor: (x) => (x >= 8 && x <= 11 ? 8 : 0) });
  assert.equal(sees(map, [1, 20], [18, 20]), true);
});
test('a camera nowhere on the map hides nothing', () => {
  const map = plan(['#####', '#...#', '#####']),
    s = new Sight(map);
  s.look({ doors: [] }, cam(-40, 3, 3, 3));
  assert.equal(s.all, true);
  s.look({ doors: [] }, cam(0.5, 0.5, 3, 3));
  assert.equal(s.all, true, 'in a wall');
});

test('what is hidden is back before anything else can ask for it, and most of Customs Hall is hidden', () => {
  const map = loadMapFile('maps/C1E1M02.json'),
    w = createWorld(map, { seed: 1, difficulty: 'normal' }),
    view = new GameView(stubRenderer(), texProxy(), map, w);
  view.renderer.shadowMap.needsUpdate = false;
  let during = null;
  const things = () => [...[...view.lvl.podViews.values()].map((v) => v.group), ...view.pickupViews.values()],
    count = () => things().filter((o) => o.visible).length,
    draw = view.post.render;
  for (let i = 0; i < 3; i++) view.render(w, 1, 1 / 60);
  const all = count();
  view.renderer.shadowMap.needsUpdate = false;
  view._sunT = 0; // (a picture in which the sun's shadows are not drawn anew: every second one at most, even beside a crane at work)
  view.post.render = (...a) => ((during = count()), draw.apply(view.post, a));
  view.sight.age = Infinity;
  view.render(w, 1, 1 / 60);
  assert.ok(during < all * 0.5, `${during} of ${all} drawn from the first step into the level`);
  assert.equal(count(), all, 'all of them back afterwards');
  view.setCinematic({ x: 9, y: 2, z: 89, yaw: 0, pitch: 0, fov: 60 });
  view.render(w, 1, 1 / 60);
  assert.equal(during, all, 'a scene has its own camera: it leaves out nothing');
  view.dispose();
});

test('hidden things cost no matrices, and stand in the right place the moment they are shown', () => {
  const scene = new THREE.Scene(),
    a = new THREE.Group(),
    b = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial()),
    at = new THREE.Vector3();
  scene.add(a);
  a.add(b);
  b.position.set(1, 0, 0);
  updateShown(scene);
  a.visible = false;
  a.position.set(5, 0, 0);
  updateShown(scene);
  assert.equal(at.setFromMatrixPosition(b.matrixWorld).x, 1, 'nobody looked');
  a.visible = true;
  updateShown(scene);
  assert.equal(at.setFromMatrixPosition(b.matrixWorld).x, 6);
  // its parent moved while only the child was hidden
  b.visible = false;
  a.position.set(7, 0, 0);
  updateShown(scene);
  updateShown(scene);
  b.visible = true;
  updateShown(scene);
  assert.equal(at.setFromMatrixPosition(b.matrixWorld).x, 8);
});

test('the lamps’ numbers go to the card as they lie: three.js packs a list of vectors again for every material in every picture', () => {
  const U = makeField({ nx: 1, ny: 1, nz: 1, fx: 1, fz: 1, w: 1, h: 1, d: 1 }, 4).uniforms;
  for (const [k, n] of Object.entries({ uSwP: 4, uSwBox: 4, uSwBlock: 4, uSwAxis: 3, uSwColor: 3 })) {
    assert.ok(U[k].value instanceof Float32Array && U[k].value.length % n === 0, k);
    assert.ok(U[k].value.every(Number.isFinite), k + ' (a first number that is none makes three.js read it as a list of vectors)');
  }
});

test('a tall wall behind a low one and a block of rock has a back', () => {
  // outdoors, a wall 3 m high, two squares of rock, a wall 8 m high, its room
  const tops = { 2: 3, 5: 8 },
    row = '  ####...',
    map = (r) => ({ w: r.length, h: 1, kind: (x) => KIND[r[x]] ?? 'wall' }),
    ask = (r) => {
      const f = thickTops(map(r), (x) => tops[x] ?? -Infinity);
      return [2, 3, 4, 5].map((x) => f(x, 0));
    };
  assert.deepEqual(ask(row), [3, 3, 3, 8], 'the rock is as high as the low wall, so the tall one is drawn from 3 m up');
  assert.deepEqual(ask('..####...'), [3, -Infinity, -Infinity, 8], 'a level without any sky has nowhere to see it from');
});
test('the fan of rays is fine enough for a doorway across the longest level', () => {
  assert.ok(100 * SIGHT.step < 0.5, 'half a square at a hundred squares');
});
