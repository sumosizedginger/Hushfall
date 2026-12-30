// A WEAPON FOR THE HANDS IS TAKEN, NOT RUN OVER (src/engine/taking.js, src/render/stuckweapon.js). The owner, 2026-12-30: "I keep getting different melee weapons without
// picking them up or having a clue where they come from. they should be found just like everything else, not just given to the player."
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { createWorld, drainEvents, step } from '../src/engine/world.js';
import { useTarget } from '../src/engine/player.js';
import { loadMapFile } from '../src/engine/harness.js';
import { PICKUPS } from '../src/engine/defs.js';
import { atHand, byHand } from '../src/engine/taking.js';
import { handPrompt } from '../src/game/handprompt.js';
import { foundOn } from '../src/game/record.js';
import { armsHtml } from '../src/game/pauseinfo.js';
import { pickupMaker, placePickup } from '../src/render/pickups.js';

/** every one that stands on a shipped level */
const all = fs
  .readdirSync('maps')
  .filter((f) => f.endsWith('.json'))
  .flatMap((f) => createWorld(loadMapFile(`maps/${f}`), { seed: 1, difficulty: 'easy' }).pickups.filter(byHand).map((it) => ({ id: f.slice(0, -5), kind: it.kind }))); // prettier-ignore
const before = ({ id, kind }) => {
  const w = createWorld(loadMapFile(`maps/${id}.json`), { seed: 1, difficulty: 'easy' }),
    it = w.pickups.find((q) => q.kind === kind);
  w.enemies.length = 0;
  Object.assign(w.player, { x: it.x, z: it.z, y: it.y, vx: 0, vz: 0 });
  return { w, it };
};

test('there are some, and running over one changes nothing: not the gun in her hands, not what she carries', () => {
  assert.ok(all.length >= 6);
  for (const q of all) {
    const { w } = before(q),
      had = [...w.player.weapons],
      gun = w.player.weapon;
    for (let i = 0; i < 30; i++) step(w, {});
    assert.deepEqual([w.player.weapons, w.player.weapon], [had, gun], q.id);
    assert.ok(!drainEvents(w).some((e) => e.type === 'weapon_pickup'));
  }
});
test('the screen says which key and what it is; Use takes it, and it is in her hands', () => {
  for (const q of all) {
    const { w, it } = before(q);
    assert.equal(atHand(w), it, q.id);
    assert.match(handPrompt(w, useTarget(w)).text, /^take the \w/, q.id);
    assert.equal(handPrompt(w, useTarget(w)).use, true);
    step(w, { use: true });
    const { weapon } = PICKUPS[q.kind];
    assert.ok(w.player.weapons.includes(weapon) && w.player.weapon === weapon, q.id);
    assert.ok(drainEvents(w).some((e) => e.type === 'weapon_pickup' && e.kind === q.kind));
    assert.ok(!w.pickups.includes(it) && !atHand(w) && w._hand === undefined);
  }
});
test('a second one of the same says nothing and stays; a gun is still walked over', () => {
  const { w, it } = before(all[0]);
  w.player.weapons.push(PICKUPS[it.kind].weapon);
  assert.equal(atHand(w), undefined);
  step(w, { use: true });
  assert.ok(w.pickups.includes(it));
  w.pickups.push({ id: 9999, kind: 'weapon_harpoon', x: w.player.x, z: w.player.z, y: w.player.y });
  step(w, {});
  assert.ok(w.player.weapons.includes('harpoon'));
});
test('it stands: as tall as a chair at least, still, with light round its foot; ammunition turns and bobs', () => {
  for (const kind of new Set(all.map((q) => q.kind))) {
    const v = pickupMaker(kind)(kind, null, null, null),
      it = { id: 3, kind, x: 1, y: 2, z: 3 },
      at = (t) => (placePickup(v, it, t), [v.position.y, v.rotation.y]);
    assert.deepEqual(at(1), at(2.7), 'it does not turn');
    v.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(v);
    assert.ok(b.max.y - 2 > 0.85 && b.min.y > 1.9 - 0.3, `${kind}: ${b.max.y - 2}`);
    assert.ok(b.max.x - b.min.x > 1.8, 'the light on the floor');
  }
  const box = new THREE.Group(),
    y = (t) => (placePickup(box, { id: 1, kind: 'ammo_flare', x: 0, z: 0 }, t), box.position.y);
  assert.notEqual(y(1), y(1.6));
});
test('the pause page says where each weapon was found', () => {
  const progress = { found: { C1E1M03: [['ammo_flare', 3, 1, 1], ['weapon_boathook', 80, 24, 10]], C1E1M05: [['weapon_harpoon', 300, 18, 62]] } }; // prettier-ignore
  assert.equal(foundOn(progress, 'boathook'), 'C1E1M03');
  assert.equal(foundOn(progress, 'harpoon'), 'C1E1M05');
  assert.equal(foundOn(progress, 'axe'), null);
  assert.equal(foundOn(null, 'axe'), null);
  const html = armsHtml({ arms: [{ name: 'Boat hook', key: 6, ammo: null, inHand: false, from: 'Level 3' }] });
  assert.match(html, /found: Level 3/);
});
