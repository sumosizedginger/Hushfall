// PROJECT OBSERVATORY: the only file that knows HUSHFALL's simulation. It turns the game's engine into the `sim` shape the replayer wants,
// and records a bot run (label 'bot') through the same hook the game's loop uses. Node and browser safe (imports engine modules only).
import { createWorld, step, hashWorld } from '../../src/engine/world.js';
import { runRoute } from '../../src/engine/harness.js';
import { Recorder } from '../replay/replayer.js';

/** `maps` = (id) => parsed map object. The map's CONTENT hash goes in the preamble so a replay refuses a map that changed. */
export const hushfallSim = (maps) => ({
  create: (p) => createWorld(maps(p.mapId), { seed: p.seed, difficulty: p.difficulty }),
  step,
  hash: hashWorld,
});

/** FNV-1a over the map's JSON: enough to tell "same level" from "edited level" (not a security hash) */
export function contentHash(obj) {
  const s = JSON.stringify(obj);
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) (h ^= s.charCodeAt(i)), (h = Math.imul(h, 0x01000193) >>> 0);
  return h.toString(16).padStart(8, '0');
}

/** play a route with the bot and return { bytes, result, hash }: the recording of that run, labelled bot */
export function recordBotRun(map, route, { mapId, seed = 1, difficulty = 'normal', build = 'dev', maxTicks } = {}) {
  const sim = hushfallSim(() => map),
    preamble = { game: 'hushfall', build, mapId, mapHash: contentHash(map), seed, difficulty, start: 'level-start', label: 'bot' },
    rec = new Recorder(sim, preamble);
  const run = runRoute(map, route, {
    seed,
    difficulty,
    maxTicks,
    stepper: (w, cmd) => {
      step(w, cmd);
      rec.tick(cmd, w);
    },
  });
  return { bytes: rec.finish({ world: run.world }), result: run.result, hash: run.hash, ticks: run.ticks };
}
