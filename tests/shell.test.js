// THE MENDER'S SHELLS (src/engine/shell.js, src/render/shellfx.js). The owner, 2026-12-30: "give a shield that takes 2 hits to kill what would normally kill in one or
// something, because as it is it didn't do shit."
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { parseMap } from '../src/engine/mapformat.js';
import { createWorld, drainEvents, step } from '../src/engine/world.js';
import { damageEnemy } from '../src/engine/weapons.js';
import { loadWorld, makeSave, parseSave } from '../src/engine/save.js';
import { DIFFICULTY, ENEMIES, WEAPONS } from '../src/engine/defs.js';
import { SHELL, shelled } from '../src/engine/shell.js';
import { ShellFx, petal } from '../src/render/shellfx.js';

const hall = (kinds) => ({
  format: 1,
  id: 'SH',
  version: 1,
  name: 'SH',
  cellSize: 2,
  grid: ['#'.repeat(60), ...Array.from({ length: 7 }, () => '#' + '.'.repeat(58) + '#'), '#'.repeat(60)],
  doors: [],
  secrets: [],
  messages: [],
  entities: [
    { type: 'player', at: [3, 4], facing: 'east' },
    { type: 'exit', at: [58, 4] },
    ...kinds.map(([kind, x, z = 4]) => ({ type: 'enemy', kind, at: [x, z] })),
  ],
});
const PLAYER = { by: { weapon: 'flare', atk: 1 } };
/** a Mender and its company, awake and held where they stand */
const world = (kinds, difficulty = 'easy') => {
  const map = parseMap(hall(kinds)),
    w = createWorld(map, { seed: 1, difficulty });
  w.player.hp = 1e6;
  for (const e of w.enemies) Object.assign(e, { state: 'chase', hunt: true, ...(e.kind === 'mender' ? {} : { stunT: 1e6 }) });
  return w;
};
const run = (w, seconds) => {
  const ev = [];
  for (let i = 0; i < seconds * 60; i++) {
    step(w, {});
    ev.push(...drainEvents(w));
  }
  return ev;
};
const some = [['mender', 40], ['tollbearer', 42], ['gaunt', 41, 6], ['bellhand', 43, 3]]; // prettier-ignore

test('one flare kills a Tollbearer; with a Mender near it takes two, on every difficulty', () => {
  for (const difficulty of ['easy', 'normal', 'hard']) {
    const w = world(some, difficulty),
      [, t] = w.enemies,
      dead = ENEMIES.tollbearer.hp * DIFFICULTY[difficulty].enemyHp + 1;
    run(w, 3);
    assert.ok(t.shell > 0, 'it has one');
    const hp = t.hp;
    assert.equal(damageEnemy(w, t, dead, PLAYER), false);
    assert.equal(t.hp, hp, 'not a scratch');
    assert.deepEqual(drainEvents(w).map((e) => e.type), ['shell_break']); // prettier-ignore
    assert.equal(damageEnemy(w, t, dead, PLAYER), false, 'the rest of the same volley is still in the glass');
    run(w, 0.05);
    assert.equal(damageEnemy(w, t, dead, PLAYER), true, 'the second blow');
  }
});
test('no Mender, no shells: nothing else in the game changes', () => {
  const w = world(some.slice(1));
  run(w, 3);
  assert.ok(w.enemies.every((e) => !('shell' in e)));
  assert.equal(damageEnemy(w, w.enemies[0], 500, PLAYER), true);
});
test('they go on one after the other, the nearest first, and never on the Mender', () => {
  const w = world(some),
    ev = run(w, 4).filter((e) => e.type === 'shell_on');
  assert.deepEqual(ev.map((e) => w.enemies.find((q) => q.id === e.id).kind), ['tollbearer', 'gaunt', 'bellhand']); // prettier-ignore
  assert.ok(!(w.enemies[0].shell > 0));
  assert.ok(ev[0].tick < 5 && Math.abs((ev[1].tick - ev[0].tick) / 60 - SHELL.every) < 0.1);
});
test('small shots wear it down: rivets break it in a few, and a big gun in one', () => {
  const w = world(some),
    t = w.enemies[1];
  run(w, 2);
  let n = 0;
  while (t.shell > 0) {
    damageEnemy(w, t, WEAPONS.rivet.damage ?? 7, { by: { weapon: 'rivet', atk: n++ } });
    w.tick++;
  }
  assert.ok(n >= 2 && n <= 8, 'rivets: ' + n);
});
test('it is made new after a while, but not at once', () => {
  const w = world(some),
    t = w.enemies[1];
  run(w, 2);
  damageEnemy(w, t, 400, PLAYER);
  run(w, SHELL.again - 0.5);
  assert.ok(!(t.shell > 0));
  run(w, 1.2);
  assert.ok(t.shell > 0);
});
test('kill the Mender: every shell it made breaks, and whoever was inside stands stunned', () => {
  const w = world(some);
  run(w, 3);
  for (const e of w.enemies.slice(1)) e.stunT = 0;
  drainEvents(w);
  assert.equal(damageEnemy(w, w.enemies[0], 999, PLAYER), true);
  const ev = drainEvents(w).filter((e) => e.type === 'shell_break');
  assert.equal(ev.length, 3);
  assert.equal(ev.filter((e) => e.first).length, 1, 'one sound for all of them');
  for (const e of w.enemies.slice(1)) assert.ok(!(e.shell > 0) && e.stunT >= SHELL.daze && shelled(w, e.id));
});
test('fire and the house itself go through', () => {
  const w = world(some),
    t = w.enemies[1];
  run(w, 2);
  const s = t.shell;
  damageEnemy(w, t, 5, { burn: true });
  damageEnemy(w, t, 5, { splash: true, by: null });
  assert.equal(t.shell, s);
  assert.equal(t.hp, ENEMIES.tollbearer.hp * DIFFICULTY.easy.enemyHp - 10);
});
test('a save keeps them', () => {
  const w = world(some);
  run(w, 2);
  w.player.hp = 100;
  const p = parseSave(JSON.stringify(makeSave(w, 'mid-level'))),
    r = loadWorld(p.save, () => w.map);
  assert.ok(r.ok !== false && !r.degraded, r.detail);
  assert.equal(r.world.enemies[1].shell, w.enemies[1].shell);
});
test('the picture: three petals that fly out, close round the whole body, flare when hit, and are gone after they fall', () => {
  const g = petal();
  g.computeBoundingBox();
  assert.ok(g.boundingBox.max.z > 0.9 && g.boundingBox.min.y === 0 && g.boundingBox.max.y > 1);
  const w = world(some),
    fx = new ShellFx(new THREE.Group()),
    lamp = (e, out) => out.set(e.x, 1.2, e.z),
    t = w.enemies[1];
  run(w, 0.05);
  fx.update(w, 1 / 60, lamp);
  const [leaf] = fx.on.get(t.id).leaves;
  assert.ok(Math.abs(leaf.position.x - w.enemies[0].x) < 0.6, 'it sets out from the lantern');
  for (let i = 0; i < 40; i++) fx.update(w, 1 / 60, lamp);
  assert.ok(leaf.position.distanceTo(new THREE.Vector3(t.x, 0, t.z)) < 0.1);
  assert.ok(leaf.scale.y >= ENEMIES.tollbearer.height && leaf.scale.x > ENEMIES.tollbearer.radius);
  t.shell -= 1;
  fx.update(w, 1 / 60, lamp);
  assert.equal(leaf.material, fx.mats[1]);
  damageEnemy(w, t, 400, PLAYER);
  fx.update(w, 1 / 60, lamp);
  assert.ok(!fx.on.has(t.id) && fx.falling.length === 3);
  for (let i = 0; i < 60; i++) fx.update(w, 1 / 60, lamp);
  assert.equal(fx.falling.length, 0);
  assert.ok(!fx.group.children.includes(leaf));
});
