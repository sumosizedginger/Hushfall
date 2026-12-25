// WHO IS ON THE MAP (the owner, 2026-12-24: "include enemies and pods marked on the minimap when you can see them ... in a enclosed building, cannot see, you
// open the window and see in the room, they appear"): src/game/mapmarks.js, and the broken glass it waits for (src/engine/glass.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, step, spawnEnemy } from '../src/engine/world.js';
import { automapModel } from '../src/engine/automap.js';
import { glassBetween } from '../src/engine/glass.js';
import { shootPod, podsOf, isShut } from '../src/engine/podbell.js';
import { makeSave, parseSave, loadWorld } from '../src/engine/save.js';
import { MARKS, MapMarks } from '../src/game/mapmarks.js';
import { minimapView } from '../src/game/minimap.js';
import { shippedMap } from './helpers.js';

const map = shippedMap('C1E1M01'),
  S = map.cell,
  still = { move: [0, 0], yaw: 0, pitch: 0 };
const mid = (c) => (c + 0.5) * S;
/** the player outside the window of the net loft's row at [33, 15], looking in; one Tollbearer in the room behind it */
function outside() {
  const w = createWorld(map, { seed: 1, difficulty: 'easy' });
  w.enemies = [];
  const q = map.panes.get(15 * map.w + 33);
  assert.deepEqual(q.n, [1, 0]);
  Object.assign(w.player, { x: mid(31), z: mid(15), y: map.floor(31, 15), yaw: -Math.PI / 2, pitch: 0, weapon: 'flare', weapons: ['flare'] });
  w.player.ammo.flare = 20;
  const e = spawnEnemy(w, 'tollbearer', mid(35), mid(15), 0);
  return { w, e, marks: new MapMarks() };
}
const shoot = (w) => {
  for (let i = 0; i < 40; i++) step(w, { ...still, fire: i < 4 });
};

test('behind whole glass nobody is marked; a shot through it and there they are, and the floor they stand on', () => {
  const { w, e, marks } = outside();
  assert.ok(glassBetween(w, e.x, e.z), 'whole glass between');
  assert.equal(marks.update(w).foes.length, 0);
  e.x = mid(36.5);
  e.z = mid(16);
  const i = 15 * map.w + 35;
  for (let k = 0; k < 12; k++) step(w, still);
  assert.ok(!w.explored[i], 'the room is not on the map either');
  Object.assign(w.player, { x: mid(31), z: mid(15), yaw: -Math.PI / 2, hp: 100 });
  shoot(w);
  assert.deepEqual(Object.keys(w.broken ?? {}), [String(15 * map.w + 33)]);
  Object.assign(w.player, { x: mid(31), z: mid(15), yaw: -Math.PI / 2, hp: 100 });
  w.enemies = [];
  const one = spawnEnemy(w, 'tollbearer', mid(35), mid(15), 0);
  assert.deepEqual(
    marks.update(w).foes.map((m) => [m.x, m.z, m.k]),
    [[one.x, one.z, 1]],
  );
  w.enemies = [];
  for (let k = 0; k < 12; k++) step(w, still);
  assert.ok(w.explored[i], 'and now the room is');
  const back = loadWorld(parseSave(JSON.stringify(makeSave(w, 'mid-level'))).save, () => map);
  assert.ok(back.ok, back.detail);
  assert.deepEqual(back.world.broken, w.broken, 'a save remembers the window');
  const bad = JSON.parse(JSON.stringify(makeSave(w, 'mid-level')));
  bad.world.broken = 7;
  assert.equal(loadWorld(bad, () => map).ok, false, 'and a spoiled one is refused');
});

test('a wall hides them, and so does your back: the mark stays where you last saw it and is gone in a moment', () => {
  const { w, e, marks } = outside();
  Object.assign(e, { x: mid(26), z: mid(15) });
  assert.equal(marks.update(w).foes.length, 0, 'behind you');
  w.player.yaw = Math.PI / 2;
  assert.equal(marks.update(w).foes.length, 1, 'before you');
  const [x0] = [e.x];
  w.player.yaw = -Math.PI / 2;
  e.x += 3;
  w.time += MARKS.keep / 2;
  const [m] = marks.update(w).foes;
  assert.ok(m.x === x0 && m.k > 0.4 && m.k < 0.6, 'the old place, half faded');
  w.time += MARKS.keep / 2 + 0.05;
  assert.equal(marks.update(w).foes.length, 0);
  Object.assign(e, { x: mid(35), z: mid(12) });
  assert.equal(marks.update(w).foes.length, 0, 'behind a wall');
  w.player.yaw = Math.PI / 2;
  Object.assign(e, { x: mid(26), z: mid(15), state: 'dead' });
  assert.equal(marks.update(w).foes.length, 0, 'the dead are not marked');
});

test('a pod you have seen stays on the map until it opens; one you have not seen is not there; both reach the corner map', () => {
  const w = createWorld(map, { seed: 1, difficulty: 'easy' }),
    marks = new MapMarks(),
    q = podsOf(w).find((o) => !o.waits);
  w.enemies = [];
  Object.assign(w.player, { x: q.x - 5, z: q.z, yaw: -Math.PI / 2 });
  const shown = () => marks.update(w).pods.some((o) => o.x === q.x && o.z === q.z);
  assert.ok(shown());
  assert.ok(marks.update(w).pods.length < podsOf(w).filter((o) => isShut(w, o)).length, 'not all of them');
  w.player.yaw = Math.PI / 2;
  w.time += 60;
  assert.ok(shown(), 'a minute later, back turned');
  const model = automapModel(w);
  model.marks = marks.update(w);
  const rel = minimapView(model, 10).marks.pods.find((o) => o.x === q.x && o.z === q.z);
  assert.ok(Math.abs(rel.fx - 5 / S) < 1e-6 && Math.abs(rel.fz) < 1e-6, 'five metres east of the arrow');
  shootPod(w, q);
  assert.ok(!shown());
});
