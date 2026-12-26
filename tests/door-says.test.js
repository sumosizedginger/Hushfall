// A shut secret answers the hand that tries it (2026-12-26). In a blind test another player wanted every one of these doors and pressed E on them first; a door that says
// nothing reads as scenery. So: each panel that looks like a door says one line while it is shut, and nothing once it is open; a plain cracked wall stays silent.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadMapFile } from '../src/engine/harness.js';
import { createWorld, step } from '../src/engine/world.js';
import { useTarget } from '../src/engine/player.js';

const DOORS = { C1E1M05: ['watch'] }; // (the others open to the hand since the owner's play of 2026-12-26: secrets-open.test.js)
/** stand on the outer side of a panel, look at it and press Use: the events */
function tryIt(map, id, opened = false) {
  const s = map.secrets.find((q) => q.id === id),
    w = createWorld(map, { seed: 1, difficulty: 'easy' }),
    [cx, cz] = s.panel,
    [ix, iz] = s.cells.find((c) => Math.abs(c[0] - cx) + Math.abs(c[1] - cz) === 1),
    out = [2 * cx - ix, 2 * cz - iz],
    p = w.player,
    d = w.doors.find((q) => q.secretId === id);
  Object.assign(p, { x: (out[0] + 0.5) * map.cell, z: (out[1] + 0.5) * map.cell });
  p.y = map.floor(...out);
  p.yaw = Math.atan2(-(cx - out[0]), -(cz - out[1]));
  if (opened) Object.assign(d, { target: 1, open: 1 });
  const hit = useTarget(w);
  step(w, { use: true });
  return { w, d, hit, said: w.events.filter((e) => e.type === 'door_remote') };
}
for (const [map, ids] of Object.entries(DOORS))
  for (const id of ids)
    test(`${map}: the ${id} answers while it is shut, stays shut, and is quiet once it is open`, () => {
      const M = loadMapFile(`maps/${map}.json`),
        shut = tryIt(M, id);
      assert.equal(shut.said.length, 1);
      assert.equal(shut.said[0].says, M.secrets.find((q) => q.id === id).says);
      assert.ok(shut.said[0].says.length > 10);
      assert.equal(shut.d.target, 0, 'a hand does not open it');
      assert.equal(tryIt(M, id, true).said.length, 0);
    });
test('a cracked wall with nothing to say is a wall to the hand', () => {
  const M = loadMapFile('maps/C1E1M03.json'),
    r = tryIt(M, 'cupboard');
  assert.equal(r.hit, null);
  assert.equal(r.said.length, 0);
});
