// PROJECT OBSERVATORY x the movement kit (1.0.1): a recording of a player who hops, crouches and slides replays to the same world. Before this
// the codec refused the `jump` field, so every recording made after 1.0.1 would have thrown when it finished.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadMapFile } from '../src/engine/harness.js';
import { createWorld, step, hashWorld } from '../src/engine/world.js';
import { encodeCommands, decodeCommands } from '../observatory/replay/codec.js';
import { Recorder, replay } from '../observatory/replay/replayer.js';
import { hushfallSim } from '../observatory/adapters/hushfall.js';

const base = { move: [0, 1], yaw: 0, pitch: 0, fire: false, aim: false, sprint: true, use: false, weapon: null, weaponStep: 0, map: false };

test('the codec carries jump, crouch and the crouch press, and an old-style command decodes as before', () => {
  const cmds = [
    { ...base, jump: true },
    { ...base, crouch: true, crouchEdge: true },
    { ...base, crouch: true },
    { ...base, jump: false, crouch: false, crouchEdge: false },
    { ...base },
  ];
  const back = decodeCommands(encodeCommands(cmds));
  assert.equal(back[0].jump, true);
  assert.equal(back[1].crouch, true);
  assert.equal(back[1].crouchEdge, true);
  assert.equal(back[2].crouch, true);
  assert.ok(!back[2].crouchEdge && !back[2].jump);
  for (const i of [3, 4]) assert.ok(!('jump' in back[i]) && !('crouch' in back[i]), 'no movement fields: the old shape');
  // a command without the kit costs exactly what it did before 1.0.1 (no extra byte)
  assert.equal(encodeCommands([{ ...base }]).length, encodeCommands([{ ...base, jump: false, crouch: false }]).length);
  assert.equal(encodeCommands([{ ...base, jump: true }]).length, encodeCommands([{ ...base }]).length + 1);
});

test('a run that hops, slides and crouches is recorded and replays to the same world, checkpoint by checkpoint', () => {
  const map = loadMapFile('maps/C1E1M01.json'),
    sim = hushfallSim(() => map),
    preamble = { game: 'hushfall', build: 'test', mapId: 'C1E1M01', mapHash: 'x', seed: 3, difficulty: 'normal', start: 'level-start', label: 'test' },
    w = createWorld(map, { seed: 3, difficulty: 'normal' }),
    rec = new Recorder(sim, preamble);
  for (let i = 0; i < 900; i++) {
    const c = { ...base, yaw: i % 120 < 60 ? 0.01 : -0.01, jump: i % 70 === 20, crouch: i % 90 > 60, crouchEdge: i % 90 === 61 };
    step(w, c);
    rec.tick(c, w);
  }
  const bytes = rec.finish({ world: w }),
    rep = replay(bytes, sim);
  assert.equal(rep.ok, true, JSON.stringify(rep.firstDivergence));
  assert.equal(rep.finalHash, hashWorld(w));
  assert.ok(rep.checkpointsChecked >= 15);
});
