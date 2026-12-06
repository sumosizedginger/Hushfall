// PROJECT OBSERVATORY: the recorder and the deterministic replayer. Game-independent: the game gives a `sim` adapter
//   sim = { create(preamble) -> world, step(world, cmd), hash(world) -> string }
// and the recorder / replayer drive it exactly as the game's own loop does. Pure: no DOM, no node imports.
import { encodeCommands, decodeCommands, packRecording, unpackRecording } from './codec.js';
import { LIMITS } from '../contracts/version.js';

/** Collects one command per tick and a world hash every `every` ticks. Call tick(cmd, world) AFTER the sim stepped with `cmd`. */
export class Recorder {
  constructor(sim, preamble, { every = LIMITS.ticksPerCheckpoint } = {}) {
    this.sim = sim;
    this.preamble = preamble;
    this.every = every;
    this.cmds = [];
    this.checkpoints = [];
  }
  tick(cmd, world) {
    // the command is copied: the game may reuse or mutate its object after the step
    this.cmds.push({ ...cmd, move: [...cmd.move] });
    if (this.cmds.length % this.every === 0) this.checkpoints.push({ tick: this.cmds.length, hash: this.sim.hash(world) });
  }
  /** the recording as bytes (uncompressed container; compress() it before sending). `partial` marks a session cut short. */
  finish({ partial = false, world = null } = {}) {
    // a final checkpoint at the last tick, so even a short run has an end hash to check
    if (world && this.cmds.length % this.every !== 0) this.checkpoints.push({ tick: this.cmds.length, hash: this.sim.hash(world) });
    return packRecording({ preamble: this.preamble, checkpoints: this.checkpoints, commands: encodeCommands(this.cmds), partial, ticks: this.cmds.length });
  }
}

/**
 * Replays recording bytes on a fresh world and compares every checkpoint.
 * -> { ok, ticks, partial, checkpointsChecked, firstDivergence: null | { tick, expected, got, window: [lastGoodTick, tick] }, finalHash }
 * `window` says the divergence happened between the last matching checkpoint and this one: the exact tick is not known, only where to look.
 */
export function replay(bytes, sim) {
  const rec = unpackRecording(bytes);
  let cmds;
  try {
    cmds = decodeCommands(rec.commands);
  } catch (e) {
    // a cut or corrupt command stream is a failed replay, never a crash of the tool that validates thousands of recordings
    return { ok: false, ticks: 0, partial: true, checkpointsChecked: 0, firstDivergence: { tick: 0, expected: `${rec.ticks} ticks`, got: String(e.message), window: [0, 0] }, finalHash: null };
  }
  if (cmds.length !== rec.ticks) {
    return { ok: false, ticks: cmds.length, partial: true, checkpointsChecked: 0, firstDivergence: { tick: 0, expected: `${rec.ticks} ticks`, got: `${cmds.length}`, window: [0, 0] }, finalHash: null };
  }
  const w = sim.create(rec.preamble),
    cps = new Map(rec.checkpoints.map((c) => [c.tick, c.hash]));
  let lastGood = 0,
    checked = 0,
    bad = null;
  for (let i = 0; i < cmds.length; i++) {
    sim.step(w, cmds[i]);
    const t = i + 1;
    if (cps.has(t)) {
      checked++;
      const got = sim.hash(w);
      if (got !== cps.get(t)) {
        bad = { tick: t, expected: cps.get(t), got, window: [lastGood, t] };
        break;
      }
      lastGood = t;
    }
  }
  return { ok: !bad, ticks: cmds.length, partial: rec.partial, checkpointsChecked: checked, firstDivergence: bad, finalHash: bad ? null : sim.hash(w) };
}
