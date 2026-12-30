// "AND HERE I AM STUCK, UNABLE TO MOVE FORWARD" (the owner, 2026-12-30, level 7): both fuses in the hand, in front of the loft's shut door. The door said "Opened from
// elsewhere", the goal had left the screen, and the loft's big switch beside it had already been thrown, for nobody. Whoever stands there now is told where to go.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createWorld, drainEvents, step } from '../src/engine/world.js';
import { useTarget } from '../src/engine/player.js';
import { loadMapFile } from '../src/engine/harness.js';
import { litWing } from '../src/engine/wings.js';
import { parseMap } from '../src/engine/mapformat.js';
import { handPrompt } from '../src/game/handprompt.js';
import { errandMarks, socketMarks } from '../src/game/keymarks.js';
import { Goal, QUIET } from '../src/game/goal.js';

const EAST = -Math.PI / 2;
const at = (w, cx, cz, yaw) => Object.assign(w.player, { x: (cx + 0.5) * w.map.cell, z: (cz + 0.5) * w.map.cell, yaw, vx: 0, vz: 0 });
const use = (w) => {
  step(w, { use: true });
  return drainEvents(w);
};
/** as it was in the save: both fuses found, neither in the board, at the end of the passage */
const stuck = () => {
  const w = createWorld(loadMapFile('maps/C1E1M07.json'), { seed: 1, difficulty: 'easy' });
  w.enemies.length = 0;
  w.player.keys.push('brass', 'iron');
  w.player.y = 3;
  at(w, 42, 23, EAST);
  step(w, {});
  drainEvents(w);
  return w;
};

test('the loft door says what it wants, before Use and after it, and the goal says where', () => {
  const w = stuck(),
    said = handPrompt(w, useTarget(w));
  assert.match(said?.text ?? '', /board.*both fuses/);
  assert.equal(said.use, false);
  assert.match(use(w).find((e) => e.type === 'door_remote')?.says ?? '', /board.*both fuses/);
  assert.match(w.objective, /^Both fuses/);
});
test('both maps mark the board for whoever holds a fuse, until it is in', () => {
  const w = stuck();
  assert.deepEqual(socketMarks(w).map((m) => m.key), ['brass', 'iron']); // prettier-ignore
  assert.equal(errandMarks(w, null).length, 2);
  w.switchState['fuse-brass'].used = true;
  assert.equal(socketMarks(w).length, 1);
  w.player.keys = [];
  assert.equal(socketMarks(w).length, 0);
});
test('the big switch beside the door is dead until the board has both fuses; then the door opens, and it works', () => {
  const w = stuck(),
    sw = w.map.switches.find((s) => s.id === 'lamps'),
    big = () => Object.assign(w.player, { x: sw.x, z: sw.z, yaw: EAST });
  big();
  assert.deepEqual(handPrompt(w, useTarget(w)), { use: false, text: 'Dead: no current yet' });
  assert.ok(use(w).some((e) => e.type === 'switch_dead' && /current/.test(e.says)));
  assert.ok(!w.switchState.lamps.used && !litWing(w, 'loft'), 'nobody behind the door was woken for nothing');
  for (const id of ['fuse-brass', 'fuse-iron']) w.switchState[id].used = true;
  for (let i = 0; i < 30; i++) step(w, {});
  assert.equal(w.doors.find((d) => d.cx === 43 && d.cz === 23).target, 1, 'the loft door opens');
  big();
  use(w);
  assert.ok(w.switchState.lamps.used);
  step(w, {});
  assert.ok(litWing(w, 'loft'));
});
test('the goal comes back on the screen when something will not open', () => {
  const g = new Goal(),
    w = { objective: 'Up to the house', time: 0 };
  assert.ok(g.update(w));
  w.time = QUIET.goal + 5;
  assert.ok(!g.update(w));
  g.heard({ type: 'door_open' });
  assert.ok(!g.update(w));
  for (const type of ['door_remote', 'door_locked', 'exit_locked', 'switch_need', 'switch_dead']) {
    w.time += QUIET.goal + 1;
    g.at = w.time - QUIET.goal - 5;
    assert.ok(!g.update(w));
    g.heard({ type });
    assert.ok(g.update(w), type);
  }
});
test('a door says one line, and only a door that something else opens', () => {
  const src = JSON.parse(fs.readFileSync('maps/C1E1M07.json', 'utf8')),
    d = src.doors.find((q) => q.says);
  for (const [bad, remote] of [
    ['No', true],
    [d.says, false],
  ]) {
    const s = structuredClone(src);
    Object.assign(s.doors.find((q) => q.says), { says: bad, remote }); // prettier-ignore
    assert.throws(() => parseMap(s), /says is one line/);
  }
});
