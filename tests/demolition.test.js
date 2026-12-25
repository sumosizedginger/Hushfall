// EVERYTHING THAT BREAKS, BROKEN, on every level that has such things, in the real frame loop (the owner's crash, 2026-12-25: a shot at the tally board of the
// Customs Hall threw 126 pieces that had no corners, so they lay nowhere, "NaN", and the first look at what is under them ended the game). The level's own
// tests broke a crate here and a sign there; nobody had ever shot at THAT board. So here nothing is chosen by hand: the level says what it has.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { PNG } from 'pngjs';
import { texProxy, stubRenderer } from './stubs.js';
import { GameView } from '../src/render/view.js';
import { Kit } from '../src/render/props_quay.js';
import { SWING } from '../src/render/lightfield.js';
import { piecesOf } from '../src/render/smashfx.js';
import { mergeStatic } from '../src/render/merge.js';
import { loadMapFile } from '../src/engine/harness.js';
import { createWorld, drainEvents, step } from '../src/engine/world.js';
import { SMASH, TICK } from '../src/engine/defs.js';
import { hurtProp } from '../src/engine/smash.js';
import { hungOf, hurtHung } from '../src/engine/falls.js';
import { boatsOf, hurtBoat } from '../src/engine/hulks.js';
import * as THREE from 'three';

const LEVELS = fs
  .readdirSync('maps')
  .map((f) => f.replace('.json', ''))
  .filter((id) => JSON.parse(fs.readFileSync(`maps/${id}.json`, 'utf8')).smash);
const sound = (p) => [p.c.x, p.c.y, p.c.z, ...p.half, ...p.axes.flatMap((a) => [a.x, a.y, a.z])].every(Number.isFinite);

/** the paintings as empty cards, and the level's baked light as it is on disk */
const withLight = (id) => {
  const raw = PNG.sync.read(fs.readFileSync(`assets/baked/light_${id}.png`));
  return new Proxy(texProxy(), { get: (o, k) => (k === 'light_' + id ? raw : o[k]) });
};
/** the level, drawn, and every shape its painters handed over that has nothing in it */
function build(id) {
  const map = loadMapFile(`maps/${id}.json`),
    w = createWorld(map, { seed: 1, difficulty: 'easy' }),
    add = Kit.prototype.add,
    empty = [];
  Kit.prototype.add = function (mat, g, ...rest) {
    if (!(g.index ?? g.attributes.position)?.count) empty.push(`${mat} ${g.type} ${JSON.stringify(rest[1])}`);
    return add.call(this, mat, g, ...rest);
  };
  try {
    return { map, w, empty, view: new GameView(stubRenderer(), withLight(id), map, w) };
  } finally {
    Kit.prototype.add = add;
  }
}

test('a thing with an empty shape in it (nothing to draw, nothing to throw) breaks like any other', () => {
  const root = new THREE.Group(),
    paint = new THREE.MeshLambertMaterial(),
    board = new THREE.Mesh(new THREE.BoxGeometry(1, 0.1, 0.4), paint),
    line = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(1, 1)])), paint); // two corners: no face
  for (const m of [board, line]) {
    m.userData.prop = 'board';
    m.position.set(9, 1, 9);
    root.add(m);
  }
  mergeStatic(root);
  const list = piecesOf(root.children, 'board');
  assert.equal(list.length, 1, 'one board, and no piece for what is not there');
  assert.ok(list.every(sound));
});

for (const id of LEVELS)
  test(`${id}: every shape is drawn, every piece lies somewhere, and all that breaks is broken while somebody runs through it`, () => {
    const { map, w, view, empty } = build(id),
      { smash, decor } = view;
    assert.deepEqual(empty.slice(0, 3), [], `${empty.length} shapes with nothing in them: something is missing from the picture`);
    const things = new Set(smash.meshes.flatMap((m) => m.userData.parts.map((p) => p.prop)));
    for (const thing of things) for (const p of piecesOf(smash.meshes, thing)) assert.ok(sound(p), `a piece of ${thing} lies nowhere`);
    // what there is to break, each with where it is: a first hit that only hurts it, then the end of it, each time another way
    const HOW = ['shot', 'blast', 'blow', 'dive'],
      todo = [
        ...map.props
          .filter((p) => SMASH[p.kind])
          .map((p) => ({ x: p.x, z: p.z, hit: (dmg, how, dx, dz) => hurtProp(w, p, dmg, how === 'dive' ? 'shot' : how, dx, dz) })),
        ...[...decor.items.values()].filter((it) => decor.at(it)).map((it) => ({ x: decor.at(it)[0], z: decor.at(it)[2], hit: (dmg, how, dx, dz) => decor.hurt(it, dmg, decor.at(it), [dx, 0, dz], how) })), // prettier-ignore
        ...hungOf(map).map((h) => ({ x: h.x, z: h.z, hit: (dmg) => hurtHung(w, { h, cut: true }, dmg) })),
        ...boatsOf(map).map((b) => ({ x: b.x, z: b.z, hit: (dmg) => hurtBoat(w, b, dmg, b.x, 0, b.z) })),
      ];
    assert.ok(todo.length > 60, `${todo.length} things to break`);
    const frame = (n, yaw) => {
      for (let i = 0; i < n; i++) {
        Object.assign(w.player, { hp: 100, armor: 100 });
        step(w, { move: [0, 1], yaw: 0, pitch: 0, sprint: true });
        w.player.yaw = yaw;
        view.handleEvents(drainEvents(w));
        view.render(w, 0.5, TICK);
      }
    };
    todo.forEach((t, i) => {
      const a = i * 2.4;
      if (w.status !== 'playing') return;
      Object.assign(w.player, { x: t.x + Math.sin(a), z: t.z + Math.cos(a), vx: 0, vz: 0 });
      for (const dmg of [4, 9999]) t.hit(dmg, HOW[i % 4], -Math.sin(a), -Math.cos(a));
      frame(2, a);
    });
    for (const [thing, s] of smash.props) for (const p of s.list) assert.ok(sound(p), `a piece of ${thing} was thrown nowhere`);
    for (const m of smash.meshes) assert.ok(m.geometry.attributes.position.array.every(Number.isFinite), 'every corner of the wreckage is somewhere');
    view.dispose();
  });

test('more lamps than the shader has places for: every one hangs, swings and comes down when it is shot; the light places go to the nearest', () => {
  let many = 0;
  for (const id of LEVELS) {
    const { map, w, view } = build(id),
      S = view.lvl.swing,
      hung = hungOf(map).filter((h) => h.kind === 'lamp');
    if (S.lamps.length > SWING.max) many++;
    assert.equal(view.falls.lamps.filter((l) => l.n != null).length, hung.length, `${id}: a lamp of the simulation that the picture does not know`);
    for (const it of view.decor.items.values()) if (it.swing != null) assert.ok(S.lamps[it.swing], `${id}: ${it.id} hangs nowhere`);
    for (const l of [S.lamps[0], S.lamps.at(-1)]) {
      S.update(1, 99, false, 1, { x: l.pivot[0], z: l.pivot[2] });
      assert.equal(new Set(S.seats).size, Math.min(SWING.max, S.lamps.length), 'no lamp twice');
      const k = S.seats.indexOf(S.lamps.indexOf(l)),
        U = view.lvl.field.uniforms;
      assert.ok(k >= 0, `${id}: the lamp over your head gives light`);
      assert.ok(Math.abs(U.uSwP.value[k * 4] - l.p[0]) < 1e-3 && Math.abs(U.uSwBox.value[k * 4 + 2] - l.box[2]) < 1e-3, 'its own place, its own room');
    }
    for (const h of hung) hurtHung(w, { h, cut: true }, 9999);
    for (let i = 0; i < 150; i++) {
      w.player.hp = 100;
      step(w, { move: [0, 0], yaw: 0, pitch: 0 });
      view.handleEvents(drainEvents(w));
      view.render(w, 0.5, TICK);
    }
    assert.ok(
      S.lamps.every((l) => l.gone),
      `${id}: ${S.lamps.filter((l) => !l.gone).length} lamps still hang`,
    );
    view.dispose();
  }
  assert.ok(many > 0, 'a level that hangs more than there are places for');
  assert.ok(LEVELS.length >= 5);
});
