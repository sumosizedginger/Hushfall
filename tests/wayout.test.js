// "WE NEED TO PUT UP THE LEVEL 2 END SCREEN, SO PEOPLE CAN HAVE A SECOND, SAVE, PAUSE IF NEEDED" (the owner, F9, 2026-12-24): results, then the line, then the fall, and
// no page between the ride and level 3. And the corner counter: "KILLS 56/28" after shooting at the shore from the ferry.
import test from 'node:test';
import assert from 'node:assert/strict';
import { onArrival, onNext, onWin } from '../src/game/wayout.js';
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

test('Customs Hall: first the page, then the line, and shot loose from it straight into level 3', () => {
  const w = won(two);
  assert.equal(onWin(w), 'page');
  assert.equal(onNext(w), 'lift');
  assert.ok(takeUp(w));
  assert.equal(onWin(w), 'riding');
  assert.equal(onNext(w), 'next', 'it takes her once');
  ride(w, LINE.up + 0.3, 30);
  assert.equal(onWin(w), 'over');
  assert.equal(onArrival(w, three), 'fall');
});
test('Enter on the line skips it: the next level, and not the same page a second time', () => {
  const w = won(two);
  takeUp(w);
  ride(w, 0, 3);
  w.freight.end = w.freight.t + 0.5;
  ride(w, 0, 3);
  assert.equal(onWin(w), 'over');
  assert.equal(onArrival(w, three), 'next');
  assert.equal(onArrival(w, null), 'page', 'played again on its own: there is no next level to go to');
});
test('Marrow Quay: the ferry first, then the page; any other level, and a scripted run: the page', () => {
  const w = won(one);
  assert.equal(onWin(w), 'ferry');
  assert.equal(onWin(w, true), 'page');
  castOff(w);
  assert.equal(onWin(w), 'riding');
  w.ride.t = w.ride.end;
  assert.equal(onWin(w), 'over');
  assert.equal(onArrival(w, two), 'page');
  assert.equal(onNext(w), 'next');
  assert.equal(onWin(won(three)), 'page');
  assert.equal(onNext(won(two), true), 'next');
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
