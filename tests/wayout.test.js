// "PICKED UP, TAKEN TO THE LINE, SHOOT THE FLOWER, THEN END SCREEN" (the owner, F9, 2026-12-24, after a version that put the page before the ride), so that "people
// can have a second, save, pause if needed". And the corner counter: "KILLS 56/28" after shooting at the shore from the ferry.
import test from 'node:test';
import assert from 'node:assert/strict';
import { held, onNext, onWin } from '../src/game/wayout.js';
import { createWorld, step } from '../src/engine/world.js';
import { loadMapFile } from '../src/engine/harness.js';
import { LINE, stepFreight, takeUp } from '../src/engine/freight.js';
import { castOff, killsShown } from '../src/engine/castoff.js';

const [one, two, three] = ['C1E1M01', 'C1E1M02', 'C1E1M03'].map((id) => loadMapFile(`maps/${id}.json`)),
  idle = { move: [0, 0], yaw: 0, pitch: 0 };
function won(map) {
  const w = createWorld(map, { seed: 1, difficulty: 'easy' }),
    x = map.exits[0];
  Object.assign(w.player, { x: x.x, z: x.z, y: 0, keys: ['brass', 'iron', 'bell'] });
  step(w, idle);
  assert.equal(w.status, 'complete');
  return w;
}
const ride = (w, pitch, s) => {
  for (let i = 0; i < s * 60 && onWin(w) === 'riding'; i++) stepFreight(w, { ...idle, pitch, fire: pitch > 0 && i % 40 === 0 });
};

test('Customs Hall: picked up, taken to the line, the flower, then the page over the held fall, and from it into level 3', () => {
  const w = won(two);
  assert.equal(onWin(w), 'line');
  assert.ok(takeUp(w));
  assert.equal(onWin(w), 'riding');
  assert.ok(!held(w));
  ride(w, LINE.up + 0.3, 30);
  assert.equal(onWin(w), 'over');
  assert.ok(held(w), 'the page lies over the picture');
  assert.ok(w.player.y > 3, `she hangs in the air, not in the water (${w.player.y.toFixed(1)} m)`);
  assert.equal(onNext(w, three), 'fall');
  assert.equal(onNext(w, null), 'next', 'played again on its own: there is no next level to go to');
});
test('Enter on the line skips it: the page in the dark, and the next level simply begins', () => {
  const w = won(two);
  takeUp(w);
  ride(w, 0, 3);
  w.freight.end = w.freight.t + 0.5;
  ride(w, 0, 3);
  assert.equal(onWin(w), 'over');
  assert.ok(!held(w));
  assert.equal(onNext(w, three), 'next');
});
test('wherever on the line she shoots herself loose, time stops before the water', () => {
  for (const s of [LINE.own + 0.2, 12, 20, 28, LINE.tight - 0.5]) {
    const w = won(two);
    takeUp(w);
    ride(w, 0, s);
    ride(w, LINE.up + 0.3, 3);
    assert.ok(held(w) && w.player.y > 1, `after ${s} s: ${w.player.y.toFixed(1)} m`);
  }
});
test('Marrow Quay: the ferry first, then the page; any other level, and a scripted run: the page', () => {
  const w = won(one);
  assert.equal(onWin(w), 'ferry');
  assert.equal(onWin(w, true), 'page');
  castOff(w);
  assert.equal(onWin(w), 'riding');
  w.ride.t = w.ride.end;
  assert.equal(onWin(w), 'over');
  assert.equal(onNext(w, two), 'next');
  assert.equal(onWin(won(three)), 'page');
  assert.equal(onWin(won(two), true), 'page');
});
test('the corner counter keeps to the level: whoever is sent back from the ferry is counted beside it, as on the page', () => {
  const w = won(one);
  w.stats.kills = 26;
  assert.deepEqual(killsShown(w), { level: 26, ride: null });
  castOff(w);
  w.stats.kills = 56;
  w.ride.sky = 4;
  assert.deepEqual(killsShown(w), { level: 26, ride: 34 });
});
