// "I WOULD LIKE TO BE ABLE TO HAVE ALL BUT THE WALLS BE FULLY DESTRUCTIBLE" (the owner, F9, 2026-12-24, before the chart of the reading room). Every picture, its lamp,
// the oak, the rails, the coats, the tubes and the bells of the first two levels break; and what comes through a window takes the glass along.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { GameView } from '../src/render/view.js';
import { createWorld } from '../src/engine/world.js';
import { loadMapFile } from '../src/engine/harness.js';
import { WORKS } from '../src/render/quayworks.js';
import { DECOR } from '../src/render/decor.js';
import { propOf } from '../src/render/surfgrid.js';
import { stubRenderer, texProxy } from './stubs.js';

const scene = (id) => {
    const map = loadMapFile(`maps/${id}.json`),
      w = createWorld(map, { seed: 1 });
    return { map, w, view: new GameView(stubRenderer(), texProxy(), map, w) };
  },
  two = Object.fromEntries(['C1E1M01', 'C1E1M02'].map((id) => [id, scene(id)])),
  of = (view, ...kinds) => [...view.decor.items.values()].filter((i) => kinds.includes(i.kind));

for (const id of ['C1E1M01', 'C1E1M02'])
  test(`${id}: every picture takes a shot from the room, comes down after a few, and its lamp goes with it`, () => {
    const { view } = two[id],
      D = view.decor;
    for (const P of WORKS[id].pictures.filter((p) => p.kind !== 'ghost')) {
      const eye = { x: P.at[0] + P.n[0] * 1.6, y: P.at[1], z: P.at[2] + P.n[1] * 1.6 },
        off = 0.11 * P.w,
        pt = [P.at[0] + P.n[1] * off, P.at[1] + 0.03, P.at[2] + P.n[0] * off],
        hit = view.marks.shot({ pts: [pt], weapon: 'scattergun' }, eye)[0],
        it = hit && D.items.get(hit.id);
      assert.ok(it && ['picture', 'mural'].includes(it.kind), `${P.kind} at ${P.at}: ${hit?.id}`);
      const lamps = (it.panes ?? []).map((k) => D.items.get(k));
      assert.equal(lamps.length > 0, !!P.lamp, `${P.kind} has its lamps`);
      assert.ok(DECOR[it.kind].hp <= 90, 'a few shots');
      D.hurt(it, DECOR[it.kind].hp, hit.pos, hit.d, 'shot');
      assert.ok(it.hp <= 0 && lamps.every((l) => l.hp <= 0 && l.light.userData.base === 0));
      const after = view.marks.shot({ pts: [pt], weapon: 'scattergun' }, eye)[0];
      assert.notEqual(after?.id, it.id, 'the wall behind it takes the next one');
    }
  });

test('Customs Hall: the oak, the rails, the coats, the tubes, the grilles and the bells under the roof break as well, each on its own', () => {
  const { view } = two.C1E1M02;
  for (const [kind, n] of Object.entries({ panel: 20, rail: 12, coat: 40, tube: 10, grille: 5, bell: 15 })) {
    const all = of(view, kind);
    assert.ok(all.length >= n, `${kind}: ${all.length}`);
    for (const it of all) assert.ok(view.decor.at(it), `${it.id} has a place`);
  }
  const bell = of(view, 'bell')[0],
    before = view.smash.flying.length;
  view.decor.hurt(bell, 99, view.decor.at(bell), [1, 0, 0], 'shot');
  assert.ok(view.smash.flying.length - before <= 5, 'a bell falls in one piece');
});

test('a creature that dives through a window takes every pane and bar of that window along, in both faces, and none of the next one; a shot takes one pane', () => {
  const { view, map } = scene('C1E1M01'),
    [key, q] = [...map.panes][0],
    S = map.cell,
    mid = [(q.at[0] + 0.5) * S, (q.y[0] + q.y[1]) / 2, (q.at[1] + 0.5) * S],
    whole = () => of(view, 'pane', 'sash').filter((i) => i.hp > 0),
    all = whole().length;
  const e = { x: mid[0], y: mid[1], z: mid[2], dx: -q.n[0], dz: -q.n[1] };
  view.handleEvents([{ type: 'pane_shot', ...e, x: mid[0] + q.n[0] * 0.9, z: mid[2] + q.n[1] * 0.9 }]);
  assert.equal(all - whole().length, 2, 'one pane, in both faces');
  view.handleEvents([{ type: 'pane_break', at: key, ...e }]);
  const near = whole().filter((i) => Math.hypot(view.decor.at(i)[0] - mid[0], view.decor.at(i)[2] - mid[2]) < 1.3);
  assert.deepEqual(near, []);
  assert.equal(all - whole().length, 26, 'two faces of twelve panes and their bars');
});

test('a window through a wall is lined all the way: from inside it, sideways, up and down, the wall is there', () => {
  const { map, view } = two.C1E1M01,
    S = map.cell,
    ray = new THREE.Raycaster();
  view.scene.updateMatrixWorld(true);
  const solid = [];
  view.lvl.group.traverse((o) => o.isMesh && !o.isInstancedMesh && !o.material.transparent && !o.userData.parts && solid.push(o));
  for (const [, q] of map.panes)
    for (const d of [-0.6, 0, 0.6]) {
      const at = new THREE.Vector3((q.at[0] + 0.5) * S + q.n[0] * d, (q.y[0] + q.y[1]) / 2, (q.at[1] + 0.5) * S + q.n[1] * d);
      for (const dir of [
        [q.n[1], 0, q.n[0]],
        [-q.n[1], 0, -q.n[0]],
        [0, 1, 0],
        [0, -1, 0],
      ]) {
        ray.set(at, new THREE.Vector3(...dir));
        const h = ray.intersectObjects(solid, false)[0];
        assert.ok(h && h.distance < 1, `window ${q.at}, ${d} m from its middle, toward ${dir}: ${h?.distance}`);
      }
    }
});

test('whose piece a corner belongs to is found the same way, however many pieces there are', () => {
  const parts = [{ prop: 'a', start: 3, count: 6 }, { prop: 7, start: 9, count: 3 }, { prop: 'b', start: 30, count: 9 }]; // prettier-ignore
  const m = { userData: { parts } };
  assert.deepEqual([0, 3, 8, 9, 11, 12, 29, 30, 38, 39].map((v) => propOf(m, v)), [null, 'a', 'a', 7, 7, null, null, 'b', 'b', null]); // prettier-ignore
});

test('the harbour’s flags: a shot at a flag cuts its string; its flags come down, flutter, and lie on the ground; the other strings hang on; a save finds them lying', () => {
  const { view, map } = scene('C1E1M01'),
    D = view.decor,
    strings = of(view, 'bunting'),
    height = (it) => it.wave.at.map((p, i) => D.flagAt(it, i).y - map.floor(Math.floor(p.x / map.cell), Math.floor(p.z / map.cell)));
  assert.equal(strings.length, WORKS.C1E1M01.bunting.length);
  const [a, b] = strings,
    p = a.wave.at[Math.floor(a.wave.at.length / 2)];
  assert.ok(Math.min(...height(a)) > 2, 'over your head');
  const eye = { x: p.x + 1.5, y: 1.6, z: p.z + 1.5 },
    met = view.marks.shot({ pts: [[p.x, p.y - 0.15, p.z]], weapon: 'flare' }, eye);
  assert.equal(met[0]?.id, a.id);
  D.shot({ weapon: 'flare' }, met);
  assert.ok(a.hp <= 0);
  D.flutter(0.3);
  assert.ok(Math.max(...height(a)) > 1, 'they fall, they are not gone');
  for (let i = 0; i < 300; i++) D.flutter(1 / 60);
  assert.ok(Math.max(...height(a)) < 0.1 && Math.min(...height(a)) > 0);
  assert.ok(b.hp > 0 && Math.min(...height(b)) > 2);
  const fresh = scene('C1E1M01').view,
    again = fresh.decor;
  again.restore(fresh.world, D.state());
  const c = again.items.get(a.id);
  assert.ok(c.wave.at.every((_, i) => again.flagAt(c, i).y < 0.2 + map.floor(Math.floor(c.wave.at[i].x / map.cell), Math.floor(c.wave.at[i].z / map.cell))));
});
