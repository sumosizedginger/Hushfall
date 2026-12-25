// A LANDING IS NOT A SAFE PLACE (2026-12-24, level-laws row 13): two Tollbearers climb a stair, and the place beside the player that each of them wants is in the
// air next to the landing. They used to step off for it, land below, and climb again, for ever: nobody up there was ever hit. Synthetic: one stair, one landing.
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseMap } from '../src/engine/mapformat.js';
import { createWorld, step, drainEvents, spawnEnemy } from '../src/engine/world.js';

const IDLE = { move: [0, 0], yaw: 0, pitch: 0, fire: false, aim: false, sprint: false, use: false, weapon: null, weaponStep: 0, map: false };
/** a room with a landing two metres up along its north wall, one cell wide, and the stair to it at the west end */
const src = (smash) => ({
  format: 1,
  id: 'LEDGE',
  version: 1,
  name: 'Ledge',
  cellSize: 2,
  ceilingHeight: 8,
  ...(smash ? { smash: true } : {}),
  grid: ['#'.repeat(16), ...Array.from({ length: 9 }, () => '#' + '.'.repeat(14) + '#'), '#'.repeat(16)],
  heights: ['.'.repeat(16), '.12344444.......', ...Array.from({ length: 9 }, () => '.'.repeat(16))],
  doors: [],
  secrets: [],
  entities: [
    { type: 'player', at: [5, 1], facing: 'south' },
    { type: 'exit', at: [14, 9] },
  ],
});
const SPOTS = [4, 5, 6, 8].flatMap((x) => [0, 0.7].flatMap((off) => [3, 4].map((n) => ({ x, off, n }))));
/** the player stands still on one spot up there for half a minute with `n` Tollbearers after them: how often does one who has climbed up fall off, and is the player hit? */
const siege = (smash, { x, off, n }) => {
  const w = createWorld(parseMap(src(smash)), { seed: 3, difficulty: 'easy' });
  Object.assign(w.player, { hp: 1e6, x: (x + 0.5) * 2 + off, z: 3 + off });
  for (let i = 0; i < n; i++) spawnEnemy(w, 'tollbearer', (5 + i * 2) * 2, 15).state = 'chase';
  let falls = 0;
  const up = new Map();
  for (let i = 0; i < 30 * 60; i++) {
    step(w, IDLE);
    drainEvents(w);
    for (const e of w.enemies) {
      if (up.get(e.id) && e.y < 0.6) falls++;
      up.set(e.id, e.y > 1.4 ? true : e.y < 0.6 ? false : up.get(e.id));
    }
  }
  return { falls, hurt: w.stats.damageTaken };
};

test('on a finished level whoever climbs to you stays up there and hits you; without the rule they step off the landing again and again', () => {
  const sum = (smash) => SPOTS.map((q) => siege(smash, q)),
    falls = (a) => a.reduce((n, r) => n + r.falls, 0),
    [old, now] = [sum(false), sum(true)];
  assert.ok(falls(old) >= 10, `${falls(old)} falls without the rule: the fault it cures is not in the picture any more, and this test sees nothing`);
  // not none: a crowd on a landing two metres wide still shoves somebody over now and then
  assert.ok(falls(now) * 2 <= falls(old), `${falls(now)} falls with the rule, ${falls(old)} without`);
  assert.ok(
    now.every((r) => r.hurt > 0),
    'somebody stood on the landing for half a minute and was never hit',
  );
});
