// The Rime Vault's objective follows the valves the player HOLDS, in every order (outside review 2026-11-27: the old lines assumed A, B, C
// and gave wrong progress in five of the six orders; 12 wrong counts in 18 pickups). 18 pickups, 18 right counts, and the last one agrees
// with the lever (which needs all three).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseMap } from '../src/engine/mapformat.js';
import { createWorld, step } from '../src/engine/world.js';

const idle = () => ({ move: [0, 0], yaw: 0, pitch: 0, fire: false, aim: false, sprint: false, use: false, weapon: null, weaponStep: 0 });
const SRC = JSON.parse(readFileSync(new URL('../maps/C1E2S01.json', import.meta.url), 'utf8'));
const NAME = { brass: 'A', iron: 'B', bell: 'C' };
const perms = (a) => (a.length <= 1 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map((p) => [x, ...p])));

test('every one of the six valve orders: each objective names what is held and what is left', () => {
  let right = 0;
  for (const order of perms(['brass', 'iron', 'bell'])) {
    const w = createWorld(parseMap(SRC), { seed: 1, difficulty: 'normal' });
    for (let i = 0; i < 3; i++) step(w, idle());
    for (let n = 0; n < 3; n++) {
      w.player.keys.push(order[n]);
      for (let i = 0; i < 3; i++) step(w, idle());
      const held = order.slice(0, n + 1).map((k) => NAME[k]),
        left = Object.values(NAME).filter((v) => !held.includes(v)),
        o = String(w.objective);
      if (left.length === 0) assert.match(o, /All three valves/, `${order}: ${o}`);
      else {
        assert.match(o, new RegExp(`${left.length === 1 ? 'One' : 'Two'} left`), `${order} after ${n + 1}: ${o}`);
        for (const v of held) assert.match(o, new RegExp(`\\b${v}\\b.*taken`), `${order}: ${o} should name ${v} as taken`);
        const tail = o.split('left:')[1];
        for (const v of left) assert.match(tail, new RegExp(`\\b${v}\\b`), `${order}: ${o} should name ${v} as left`);
        for (const v of held) assert.doesNotMatch(tail, new RegExp(`\\b${v}\\b`), `${order}: ${o} lists ${v} as left`);
      }
      right++;
    }
  }
  assert.equal(right, 18);
  const lever = SRC.entities.find((e) => e.type === 'switch' && e.id === 'vault');
  assert.deepEqual([...lever.needs].sort(), ['bell', 'brass', 'iron']);
});
