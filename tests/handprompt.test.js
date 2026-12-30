// THE WORDS UNDER THE CROSSHAIR FOR WHAT IS NOT A DOOR (src/game/handprompt.js), on the real levels: a switch says what the hand does and is silent once it is done with;
// a fuse board says which fuse it lacks.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createWorld } from '../src/engine/world.js';
import { useTarget } from '../src/engine/player.js';
import { loadMapFile } from '../src/engine/harness.js';
import { handPrompt } from '../src/game/handprompt.js';

const YAW = { north: 0, south: Math.PI, east: -Math.PI / 2, west: Math.PI / 2 };
const before = (id, sw) => {
  const w = createWorld(loadMapFile(`maps/${id}.json`), { seed: 1, difficulty: 'easy' }),
    s = w.map.switches.find((q) => q.id === sw);
  Object.assign(w.player, { x: s.x, z: s.z, y: s.fy ?? w.player.y, yaw: YAW[s.wall] });
  return w;
};
test('a fuse board names the fuse it lacks, asks for it once you have it, and is silent when it is in', () => {
  const w = before('C1E1M07', 'fuse-brass');
  assert.deepEqual(handPrompt(w, useTarget(w)), { use: false, text: 'Empty. It takes the brass fuse' });
  w.player.keys.push('brass');
  assert.deepEqual(handPrompt(w, useTarget(w)), { use: true, text: 'put the fuse in' });
  w.switchState['fuse-brass'].used = true;
  assert.equal(handPrompt(w, useTarget(w)).text, '');
  w.player.keys = ['iron'];
  assert.equal(handPrompt(w, useTarget(w)).text, 'put the fuse in', 'the other fuse, at a socket that is full: it still goes in');
});
test('the breaker can be thrown again, but not while it is live', () => {
  const w = before('C1E1M07', 'breaker');
  assert.equal(handPrompt(w, useTarget(w)).text, 'throw the switch');
  (w.wings ??= {}).live = w.tick;
  assert.equal(handPrompt(w, useTarget(w)).text, '');
});
test('no switch on any level says "open", and one that is spent says nothing', () => {
  let n = 0;
  for (const f of fs.readdirSync('maps').filter((q) => q.endsWith('.json'))) {
    const id = f.slice(0, -5);
    for (const sw of loadMapFile(`maps/${id}.json`).switches) {
      const w = before(id, sw.id),
        t = { switchId: sw.id, once: sw.once, used: false },
        now = handPrompt(w, t).text;
      assert.ok(now && !/open/.test(now), `${id} ${sw.id}: ${now}`);
      if (sw.once) assert.equal(handPrompt(w, { ...t, used: true }).text, '', `${id} ${sw.id}`);
      n++;
    }
  }
  assert.ok(n > 30, n + ' switches');
});
