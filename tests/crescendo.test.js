// DOES THE MUSIC EVER REACH ITS TOP? (the owner, 2026-12-23: "I don't think I ever hit crescendo": on Easy nobody could.) Easy is the measure: the robot
// walks a level, and the full band must arrive in nearly every run, and stay rare enough to mean something.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadMapFile, loadRouteFile, runRoute } from '../src/engine/harness.js';
import { IntensityTracker } from '../src/audio/intensity.js';
import { FINISHED } from './helpers.js';

const RUNS = 6;
export function listen(id, difficulty) {
  const map = loadMapFile(`maps/${id}.json`),
    route = loadRouteFile(`routes/${id}.main.route.json`);
  let reached = 0,
    top = 0,
    all = 0;
  for (let seed = 1; seed <= RUNS; seed++) {
    const k = new IntensityTracker();
    let hp = null,
      any = false;
    const onTick = (w) => {
      if (hp !== null && w.player.hp < hp) k.hurt(hp - w.player.hp);
      hp = w.player.hp;
      if (hp > 0 && hp < 45) hp = w.player.hp = 100;
      const level = k.update(w, 1 / 60);
      all++;
      if (level === 3) {
        top++;
        any = true;
      }
    };
    runRoute(map, route, { seed, difficulty, weave: 2, onTick });
    if (any) reached++;
  }
  return { reached, share: top / all };
}
for (const id of new Set([...FINISHED, ...(process.env.LAW_LEVEL ? [] : ['C1E1M05', 'C1E1M07'])]))
  test(`${id} on Easy: the crescendo comes in nearly every run, and is not the usual state`, () => {
    const r = listen(id, 'easy');
    assert.ok(r.reached >= RUNS - 1, `${r.reached} of ${RUNS} runs reached it`);
    assert.ok(r.share < 0.3, `it plays ${(r.share * 100).toFixed(0)}% of the time`);
  });
