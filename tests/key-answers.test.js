// EACH KEY HAS ITS OWN ANSWER (podbell.js ANSWER), and THE COUNT OF CREATURES IS THE WHOLE COUNT (podbell.js allFoes). The owner, 2026-12-27, of "by level 5 a player
// knows what a key does" and "the kill counter lies": "So you should fix this".
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, step, drainEvents } from '../src/engine/world.js';
import { makeSave, parseSave, loadWorld } from '../src/engine/save.js';
import { allFoes, ANSWER, podsOf, shootPod } from '../src/engine/podbell.js';
import { automapModel } from '../src/engine/automap.js';
import { shippedMap } from './helpers.js';

const cmd = { move: [0, 0], yaw: 0, pitch: 0, fire: false, aim: false, sprint: false, use: false, weapon: null, weaponStep: 0, map: false };
const run = (w, seconds) => {
  const out = [];
  for (let i = 0; i < seconds * 60; i++) {
    w.player.hp = 100;
    step(w, cmd);
    out.push(...drainEvents(w));
  }
  return out;
};
const tolls = (ev) => ev.filter((e) => e.type === 'bell_toll');
/** a world with nobody awake in it, the player on the key of that colour */
function onKey(id, key) {
  const map = shippedMap(id),
    w = createWorld(map, { seed: 1, difficulty: 'easy' }),
    k = map.entities.find((e) => e.kind === 'key_' + key);
  run(w, 5); // (the ring of the arrival is over, and its dark)
  w.enemies.length = 0;
  Object.assign(w.player, { x: k.x, z: k.z });
  return w;
}
const move = (w, cx, cz) => Object.assign(w.player, { x: (cx + 0.5) * w.map.cell, z: (cz + 0.5) * w.map.cell });
const waiting = (w) => podsOf(w).filter((q) => q.waits === 'brass' && !q.guards);
const stirred = (w) => waiting(w).filter((q) => w.pods?.[q.key]).length;

test('level 3: the bell says nothing to the brass key, until you step out of the smokehouse with it', () => {
  const w = onKey('C1E1M03', 'brass'),
    light = w.ambient ?? w.map.atmosphere?.ambient ?? 1,
    all = waiting(w).length,
    ev = run(w, 8);
  assert.ok(w.player.keys.includes('brass') && all >= 8);
  assert.equal(tolls(ev).length, 0, 'not a ring, and not a toll');
  assert.equal(stirred(w), 0);
  assert.ok(w.ambient < light * 0.8, 'the light is low');
  move(w, 15, 35); // out of the back door
  assert.equal(tolls(run(w, 0.1))[0]?.why, 'taken');
  assert.equal(stirred(w), all, 'and all that waited for it answer');
  run(w, 3);
  assert.ok(Math.abs((w.ambient ?? light) - light) < 1e-9, 'the light is back');
});

test('level 3: whoever stays in there with the key hears nothing (the pods hang in the next room), and a save in the silence keeps it', () => {
  const w = onKey('C1E1M03', 'brass');
  run(w, 4);
  const b = loadWorld(parseSave(JSON.stringify(makeSave(w, 'mid-level'))).save, () => w.map).world;
  assert.ok(b.bell.held, 'still held back after loading');
  assert.equal(tolls(run(b, 30)).length, 0);
  assert.equal(stirred(b), 0);
  move(b, 15, 35);
  assert.equal(tolls(run(b, 0.1)).length, 1);
  assert.equal(b.bell.held, undefined);
});

test('level 4: the iron key takes the light with it, and the light comes back', () => {
  const w = onKey('C1E1M04', 'iron'),
    light = w.ambient ?? w.map.atmosphere?.ambient ?? 1;
  assert.equal(tolls(run(w, 1)).length, 1, 'it rings as ever');
  run(w, 10);
  assert.ok(w.ambient <= light * 0.6, 'still dark after eleven seconds');
  run(w, ANSWER.time + 12);
  assert.ok(Math.abs((w.ambient ?? light) - light) < 1e-9);
});

test('the count of creatures is the whole count from the first second, and does not climb as pods open', () => {
  for (const [id, all] of Object.entries({ C1E1M01: 31, C1E1M02: 94, C1E1M03: 94, C1E1M04: 76, C1E1M05: 101 })) {
    const w = createWorld(shippedMap(id), { seed: 1, difficulty: 'easy' });
    assert.equal(allFoes(w), all, id);
    assert.equal(automapModel(w).totals.enemies, all, id + ', on the map page');
    assert.ok(w.stats.total.enemies < all, id + ' (or this test proves nothing)');
    for (const q of podsOf(w).slice(0, 6)) shootPod(w, q);
    run(w, 4);
    assert.ok(w.stats.total.enemies > w.map.counts('easy').enemies, id + ': pods opened');
    assert.equal(allFoes(w), all, id + ' after some opened');
    // (the results of level 1 said "31 / 37": six shot from the boat were in the one number and not in the other, 2026-12-28)
    w.ride = { kills0: all, sky: 0 };
    w.stats.kills = all + 6;
    assert.equal(allFoes(w), all, id + ', whatever is shot on the way out');
  }
});
