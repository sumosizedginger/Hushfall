// Two creatures whose bodies overlap may always step apart (2026-12-22: two Gaunts stood jammed in one spot on Marrow Quay). A spawn or a boss's
// summons can land a creature on a cell where another already stands; every step either of them tried still overlapped, so both froze for good.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, step, spawnEnemy, wakeEnemy, damageEnemy } from '../src/engine/world.js';
import { blockedCircle } from '../src/engine/simcore.js';
import { ENEMIES } from '../src/engine/defs.js';
import { loadMap, shippedSrc } from './helpers.js';

const idle = { move: [0, 0], yaw: 0, pitch: 0, fire: false, aim: false, sprint: false, use: false, weapon: null, weaponStep: 0 };
const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z) - ENEMIES[a.kind].radius - ENEMIES[b.kind].radius;

/** the fixture's hall with nobody in it but the player, and two creatures 8 m off, `apart` metres from one another */
function pair(kindA, kindB, apart) {
  const w = createWorld(loadMap(), { seed: 1 }),
    p = w.player;
  for (const e of w.enemies) damageEnemy(w, e, 1e6);
  p.hp = 1e9;
  const spot = [];
  for (let a = 0; a < 16 && !spot.length; a++) {
    const x = p.x + 8 * Math.sin((a * Math.PI) / 8),
      z = p.z + 8 * Math.cos((a * Math.PI) / 8);
    if (!blockedCircle(w, x, z, 1.5)) spot.push(x, z);
  }
  assert.ok(spot.length, 'open floor 8 m from the start');
  return [w, spawnEnemy(w, kindA, spot[0], spot[1]), spawnEnemy(w, kindB, spot[0] + apart, spot[1])];
}

test('two awake creatures born inside one another separate within two seconds, whatever they are', () => {
  for (const [ka, kb] of [
    ['gaunt', 'gaunt'],
    ['tollbearer', 'tollbearer'],
    ['gaunt', 'tollbearer'],
    ['chorister', 'tollbearer'],
  ])
    for (const apart of [0, 0.2]) {
      const [w, a, b] = pair(ka, kb, apart);
      assert.ok(gap(a, b) < -0.3, 'they start overlapping');
      wakeEnemy(w, a, false, true);
      wakeEnemy(w, b, false, true);
      let t = 0;
      while (gap(a, b) < 0 && t < 120) {
        step(w, idle);
        t++;
      }
      assert.ok(gap(a, b) >= 0, `${ka} + ${kb}, ${apart} m apart: still overlapping by ${(-gap(a, b)).toFixed(2)} m after 2 s`);
    }
});

test('only a step APART is let through: closer is blocked, and bodies that do not overlap stay solid to one another', () => {
  const [w, a, b] = pair('gaunt', 'gaunt', 0.3),
    r = ENEMIES.gaunt.radius;
  assert.equal(blockedCircle(w, a.x - 0.05, a.z, r, a), false, 'away');
  assert.equal(blockedCircle(w, a.x + 0.05, a.z, r, a), true, 'closer');
  assert.equal(blockedCircle(w, a.x, a.z, r, a), true, 'where it stands');
  b.x = a.x + 2 * r + 0.02;
  assert.equal(blockedCircle(w, a.x + 0.05, a.z, r, a), true, 'into a body it does not overlap');
  assert.equal(blockedCircle(w, a.x - 0.05, a.z, r, a), false, 'free floor');
});

test('the three levels where the jam was holding a creature out of the fight no longer land one creature on another', () => {
  for (const id of ['C1E3M08', 'C2M04', 'C2M13']) {
    const src = shippedSrc(id),
      stands = new Set(src.entities.filter((e) => e.type === 'enemy').map((e) => e.at.join())),
      lands = src.entities.flatMap((e) => e.summons ?? []);
    const collect = (o) => {
      if (!o || typeof o !== 'object') return;
      if (o.spawn) lands.push(o.spawn.at);
      Object.values(o).forEach(collect);
    };
    collect(src.triggers);
    collect(src.entities);
    assert.ok(lands.length, id + ' calls creatures up');
    for (const at of lands) assert.ok(!stands.has(at.join()), `${id}: a creature is called up at ${at} where another stands`);
  }
});
