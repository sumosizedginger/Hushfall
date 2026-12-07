// PROJECT OBSERVATORY, phase 1: the recording codec and the deterministic replayer (design/observatory/ARCHITECTURE.md).
// What is proven here: a recorded command stream, replayed on a fresh world, reproduces the world exactly (every 60-tick checkpoint and the final
// hash), a tampered stream is caught and located, and the codec is lossless. What is NOT proven here: that a recording made in a BROWSER replays
// in node (phase 2's first test needs a Chrome job and the owner's yes).
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadMapFile, loadRouteFile } from '../src/engine/harness.js';
import { encodeCommands, decodeCommands, packRecording, unpackRecording, compress, decompress } from '../observatory/replay/codec.js';
import { replay } from '../observatory/replay/replayer.js';
import { hushfallSim, recordBotRun } from '../observatory/adapters/hushfall.js';

const MAPS = ['C1E1M01', 'C1E3M04', 'C2M21'];
const load = (id) => ({ map: loadMapFile(`maps/${id}.json`), route: loadRouteFile(`routes/${id}.main.route.json`) });
const rnd = (a) => () => ((a = (a + 0x6d2b79f5) | 0), (((Math.imul(a ^ (a >>> 15), 1 | a) >>> 0) ^ 0) / 4294967296));

test('the codec is lossless over seeded random commands, including analog sticks and absent weapons', () => {
  const r = rnd(42),
    cmds = [];
  for (let i = 0; i < 5000; i++) {
    const analog = r() < 0.3;
    cmds.push({
      move: analog ? [r() * 2 - 1, r() * 2 - 1] : [Math.floor(r() * 3) - 1, Math.floor(r() * 3) - 1],
      yaw: r() < 0.5 ? 0 : (r() - 0.5) * 0.3,
      pitch: r() < 0.7 ? 0 : (r() - 0.5) * 0.2,
      fire: r() < 0.3, aim: r() < 0.2, sprint: r() < 0.2, use: r() < 0.05, melee: r() < 0.03, lamp: r() < 0.02, load: r() < 0.02, weaponLast: r() < 0.02,
      pause: r() < 0.01, map: r() < 0.01,
      weapon: r() < 0.1 ? Math.floor(r() * 10) : null,
      weaponStep: r() < 0.05 ? (r() < 0.5 ? -1 : 1) : 0,
    });
  }
  assert.deepEqual(decodeCommands(encodeCommands(cmds)), cmds);
});

test('a command field the codec does not know is refused, not silently dropped', () => {
  const c = { move: [0, 0], yaw: 0, pitch: 0, fire: false, aim: false, sprint: false, use: false, melee: false, lamp: false, load: false, weaponLast: false,
    pause: false, map: false, weapon: null, weaponStep: 0, dash: true };
  assert.throws(() => encodeCommands([c]), /unknown command field "dash"/);
});

test('a bad or truncated container is rejected', () => {
  assert.throws(() => unpackRecording(new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8, 9])), /bad magic/);
  const good = packRecording({ preamble: {}, checkpoints: [], commands: new Uint8Array(0), ticks: 0 });
  assert.throws(() => unpackRecording(good.subarray(0, 6)), /bad magic|truncated/);
  assert.throws(() => unpackRecording(good.subarray(0, 10)), /truncated/);
});

for (const id of MAPS) {
  test(`${id}: a bot run replays to the same world, checkpoint by checkpoint and at the end`, async () => {
    const { map, route } = load(id),
      run = recordBotRun(map, route, { mapId: id, seed: 7 }),
      sim = hushfallSim(() => map);
    assert.equal(run.result, 'complete');
    const rep = replay(run.bytes, sim);
    assert.equal(rep.ok, true, JSON.stringify(rep.firstDivergence));
    assert.equal(rep.finalHash, run.hash);
    assert.ok(rep.checkpointsChecked >= Math.floor(run.ticks / 60));
    // the compressed size is the number the cost model rests on; it is printed, and bounded loosely so a codec regression is noticed
    const packed = await compress(run.bytes),
      back = await decompress(packed);
    assert.deepEqual(back, run.bytes);
    console.log(`  ${id}: ${run.ticks} ticks, container ${run.bytes.length} B, compressed ${packed.length} B (${(run.bytes.length / packed.length).toFixed(1)}x)`);
    assert.ok(packed.length < 200 * 1024, 'a bot run must fit one 256 KB batch after compression');
  });
}

test('a tampered command is caught, and located between the last good checkpoint and the first bad one', () => {
  const { map, route } = load('C1E1M01'),
    run = recordBotRun(map, route, { mapId: 'C1E1M01', seed: 7 }),
    sim = hushfallSim(() => map),
    rec = unpackRecording(run.bytes),
    cmds = decodeCommands(rec.commands),
    at = 1500;
  cmds[at].move = [-cmds[at].move[0] || 1, 1]; // a different step at tick 1501
  cmds[at].yaw += 0.7;
  const forged = packRecording({ preamble: rec.preamble, checkpoints: rec.checkpoints, commands: encodeCommands(cmds), ticks: rec.ticks });
  const rep = replay(forged, sim);
  assert.equal(rep.ok, false);
  assert.ok(rep.firstDivergence.window[1] > at, 'the divergence cannot be reported before the tampered tick');
  assert.ok(rep.firstDivergence.window[0] <= at, 'the last good checkpoint is at or before the tampered tick');
  assert.ok(rep.firstDivergence.window[1] - rep.firstDivergence.window[0] <= 60, 'located within one checkpoint interval');
});

test('a recording whose tick count disagrees with its commands is not trusted', () => {
  const { map, route } = load('C1E1M01'),
    run = recordBotRun(map, route, { mapId: 'C1E1M01', seed: 7, maxTicks: 300 }),
    rec = unpackRecording(run.bytes),
    cut = packRecording({ preamble: rec.preamble, checkpoints: rec.checkpoints, commands: rec.commands.subarray(0, rec.commands.length - 20), ticks: rec.ticks });
  assert.equal(replay(cut, hushfallSim(() => map)).ok, false);
});

test('a partial recording (a session cut short) replays its prefix and says it is partial', () => {
  const { map, route } = load('C1E1M01'),
    run = recordBotRun(map, route, { mapId: 'C1E1M01', seed: 7, maxTicks: 500 }),
    rec = unpackRecording(run.bytes),
    marked = packRecording({ preamble: rec.preamble, checkpoints: rec.checkpoints, commands: rec.commands, ticks: rec.ticks, partial: true }),
    rep = replay(marked, hushfallSim(() => map));
  assert.equal(rep.ok, true);
  assert.equal(rep.partial, true);
  assert.equal(rep.ticks, 500);
});
