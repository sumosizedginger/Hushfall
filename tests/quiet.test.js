// NOBODY WALKS THROUGH AN EMPTY LEVEL (the owner's second play of level 6, 2026-12-29: 145 of 363 seconds with nobody to shoot, and every test green). A robot walks
// the main way of every rebuilt level six times on Easy, and tools/dev/beat-sheet.mjs writes down how long nobody dies and nobody who is awake is within 25 metres.
// One long breath is good; a long one in run after run is a walk through a museum. (A robot is quicker than a person: 15 of its seconds are about 40 of theirs.)
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadMapFile } from '../src/engine/harness.js';
import { beatSheet } from '../tools/dev/beat-sheet.mjs';
import { FINISHED } from './helpers.js';

const LONGEST = 15,
  RUNS = 6;
const worst = (r) => Math.max(0, ...r.quiet.map(([a, b]) => b - a));
/** the longest breath of the second-worst run: one run in six may lose its way */
const breath = (runs) => runs.map(worst).sort((a, b) => b - a)[1];

for (const id of new Set([...FINISHED, ...(process.env.LAW_LEVEL ? [] : ['C1E1M06'])]))
  test(`${id}: on Easy no stretch of more than ${LONGEST} seconds with nobody to shoot`, () => {
    const runs = Array.from({ length: RUNS }, (_, i) => beatSheet(id, 'easy', i + 1));
    assert.ok(breath(runs) <= LONGEST, runs.map((r) => r.quiet.map(([a, b, c, d]) => `${(b - a).toFixed(0)} s (${c} to ${d})`).join(', ')).join(' | '));
  });

test('level 6 as it was: without the ones who wait for the key, the way from the shed to the ship is empty again, and this says so', () => {
  const map = loadMapFile('maps/C1E1M06.json');
  map.props = map.props.filter((p) => p.waits !== 'iron');
  const runs = Array.from({ length: 3 }, (_, i) => beatSheet('C1E1M06', 'easy', i + 1, 'main', map));
  assert.ok(breath(runs) > LONGEST, String(runs.map(worst)));
});
