// A wall between you and a sound dulls it (src/audio/muffle.js), measured in the shipped harbour, and a level saved half smashed loads half smashed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { MUFFLE, muffle } from '../src/audio/muffle.js';
import { createWorld, cellSolid } from '../src/engine/world.js';
import { loadMapFile } from '../src/engine/harness.js';

const rows = (grid) => (cx, cz) => grid[cz]?.[cx] === '#';
test('open ground: nothing; a corner: a little; a wall: a lot; two walls: most of it', () => {
  const open = rows([]);
  assert.equal(muffle(open, 2, 1, 1, 19, 1), null);
  const long = Array.from({ length: 30 }, () => '....#.....'),
    one = rows(long),
    two = rows(long.map(() => '....#.#...'));
  assert.equal(muffle(one, 2, 1, 31, 19, 31), MUFFLE.wall);
  assert.equal(muffle(two, 2, 1, 31, 19, 31), MUFFLE.deep);
  const stub = rows(['..........', '..........', '....#.....', '....#.....']);
  assert.equal(muffle(stub, 2, 1, 7, 19, 7), MUFFLE.corner, 'it comes round the end of the wall');
  assert.equal(muffle(one, 2, 7, 31, 9, 31), null, 'a shot on the wall you stand at is not behind it');
});
test('Marrow Quay: a shut door dulls what is behind it, and opening it lets the sound out', () => {
  const w = createWorld(loadMapFile('maps/C1E1M01.json'), { seed: 1, difficulty: 'easy' }),
    S = w.map.cell,
    solid = (x, z) => cellSolid(w, x, z);
  let tried = 0;
  for (const d of w.doors) {
    if (d.secret) continue;
    for (const [dx, dz] of [
      [1, 0],
      [0, 1],
    ]) {
      const a = [(d.cx + 0.5 - 2 * dx) * S, (d.cz + 0.5 - 2 * dz) * S],
        b = [(d.cx + 0.5 + 2 * dx) * S, (d.cz + 0.5 + 2 * dz) * S];
      if ([-2, -1, 1, 2].some((k) => solid(d.cx + k * dx, d.cz + k * dz))) continue;
      tried++;
      const was = d.open;
      d.open = 0;
      assert.ok(muffle(solid, S, ...a, ...b), 'shut');
      d.open = 1;
      assert.equal(muffle(solid, S, ...a, ...b), null, 'open');
      d.open = was;
    }
  }
  assert.ok(tried >= 2);
});
