// A BODY ON A LEDGE IS NOT IN YOUR WAY DOWN BELOW. Bodies used to bump into each other whatever their height, so a creature on the stair of the lighthouse
// held the player at its foot, five metres under it, like a wall nobody could see.
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { loadMapFile } from '../src/engine/harness.js';
import { createWorld } from '../src/engine/world.js';
import { blockedCircle } from '../src/engine/simcore.js';
import { ENEMIES } from '../src/engine/defs.js';

const map = loadMapFile(path.join(import.meta.dirname, '..', 'maps', 'C1E1S01.json'));

/** the player on the floor of the shaft, one creature a metre away at height `y`: may the player step towards it, and it towards the player? */
function meet(y) {
  const w = createWorld(map, { seed: 1, difficulty: 'easy' }),
    p = w.player,
    e = w.enemies[0];
  w.enemies = [e];
  Object.assign(p, { x: 30, z: 23, y: 0 });
  Object.assign(e, { x: 31, z: 23, y, state: 'chase' });
  const r = ENEMIES[e.kind].radius;
  return { you: blockedCircle(w, 30.4, 23, 0.32, p), it: blockedCircle(w, 30.6, 23, r, { ...e, y }) };
}

test('on the same floor two bodies stop each other', () => {
  const m = meet(0);
  assert.equal(m.you, true, 'you do not walk through it');
  assert.equal(m.it, true, 'and it does not walk through you');
});

test('one on a floor above, the other under it: neither is in the way', () => {
  assert.deepEqual(meet(5.5), { you: false, it: false });
});

test('half a step up is still the same floor', () => {
  assert.equal(meet(0.5).you, true);
});
