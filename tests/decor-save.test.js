// A save remembers what only the picture knows is broken (render/decor.js `state` and `restore`): shelves, signs, wall lamps.
import test from 'node:test';
import assert from 'node:assert/strict';
import { DECOR, Decor } from '../src/render/decor.js';
import { createWorld } from '../src/engine/world.js';
import { makeSave } from '../src/engine/save.js';
import { loadMapFile } from '../src/engine/harness.js';

const V = (x, y, z) => ({ x, y, z, getComponent: (k) => [x, y, z][k] });
function decor() {
  const log = [],
    items = new Map(),
    add = (id, kind, more = {}) => items.set(id, { id, kind, box: { min: V(0, 1, 0), max: V(1, 2, 1) }, ...more });
  add('shelf:0', 'shelf');
  add('sign:1', 'sign');
  add('pane:2', 'pane');
  add('lamp:3', 'lamp', { swing: 0 });
  const smash = { meshes: [], throw: (w, e, share) => (log.push([e.i, share]), []), shed: (l) => 0.35 * (1 - l), settle: () => log.push('settled') },
    marks = { gone: new Set(), holes: { drop() {} } },
    d = new Decor({ decor: { items }, swing: { lamps: [{ p: [0, 3, 0] }] } }, { cell: 2 }, smash, marks);
  for (const it of items.values()) it.box = { min: V(0, 1, 0), max: V(1, 2, 1) };
  return { d, log, marks };
}
test('whole: nothing to save; hurt and gone: both come back, quietly', () => {
  const a = decor();
  assert.equal(a.d.state(), null);
  a.d.hurt(a.d.items.get('shelf:0'), 999, [0, 1, 0], [1, 0, 0], 'shot');
  a.d.hurt(a.d.items.get('sign:1'), 50, [0, 1, 0], [1, 0, 0], 'shot');
  const s = JSON.parse(JSON.stringify(a.d.state()));
  assert.deepEqual(s, { 'shelf:0': 0, 'sign:1': DECOR.sign.hp - 50 });
  const b = decor();
  b.d.restore(null, s);
  assert.deepEqual(b.d.state(), s);
  assert.ok(b.marks.gone.has('shelf:0') && !b.marks.gone.has('sign:1'), 'shots pass where the shelf was');
  assert.equal(b.d.heard().length, 0, 'nobody hears it');
  assert.equal(b.log.at(-1), 'settled');
});
test('a list from nowhere breaks nothing', () => {
  const { d } = decor();
  for (const s of [null, 'x', [], { 'shelf:0': -4, 'sign:1': 1e9, 'nope:9': 0, 'pane:2': 'gone', 'lamp:3': 0 }]) d.restore(null, s);
  assert.equal(d.state(), null);
});
test('the save carries it beside the world, and only a save of play does', () => {
  const w = createWorld(loadMapFile('maps/C1E1M01.json'), { seed: 1 });
  assert.deepEqual(makeSave(w, 'mid-level', { decor: { 'shelf:0': 0 } }).decor, { 'shelf:0': 0 });
  assert.ok(!('decor' in makeSave(w, 'mid-level')) && !('decor' in makeSave(w, 'level-start', { decor: { 'shelf:0': 0 } })));
});
