// SKIP HUNT (movement kit): can a HOP get past something that was built for walking? Static, node only, no sim step.
// For every map, asks the reach analysis two questions:
//   1. WALK  (rise STEP):          without key K, is the exit reachable?   (should be NO for every key a door asks for)
//   2. HOP   (rise STEP + climb):  without key K, is the exit reachable?   (YES = a skip: the hop climbed over the gate)
// plus: cells and pickups a hop reaches that a walk cannot (a hop-only ledge is a secret you did not draw).
// Maps with void or vents refuse the hop (player.js noHop), so they are skipped, and listed.
//   node tools/dev/skip-hunt.mjs [ID ...]      (no ids = every map in maps/)   exit 1 if a skip is found that is not on the known list
import fs from 'node:fs';
import path from 'node:path';
import { loadMapFile } from '../../src/engine/harness.js';
import { analyseReach } from '../../src/engine/reach.js';
import { STEP, MOVE, PICKUPS } from '../../src/engine/defs.js';

const root = path.resolve(import.meta.dirname, '../..');
export const HOP = STEP + MOVE.jump.climb;

/** @returns {{id, skipped?:string, keys:string[], skips:string[], extraCells:number, extraThings:object[], walkExit:boolean, hopExit:boolean}} */
export function huntMap(map, id = map.id) {
  if (map.hasVoid || map.vents.length > 0)
    return { id, skipped: map.hasVoid ? 'void' : 'vents', keys: [], skips: [], extraCells: 0, extraThings: [], walkExit: true, hopExit: true };
  const keys = [...new Set(map.entities.filter((e) => e.type === 'pickup' && PICKUPS[e.kind]?.key).map((e) => PICKUPS[e.kind].key))];
  const walk = analyseReach(map),
    hop = analyseReach(map, { step: HOP, hopProps: true });
  const skips = [];
  for (const k of keys) {
    const w = analyseReach(map, { deny: new Set([k]) }),
      h = analyseReach(map, { step: HOP, hopProps: true, deny: new Set([k]) });
    if (!w.exitReachable && h.exitReachable) skips.push(k);
  }
  const extraThings =
    hop.unreachable.length < walk.unreachable.length
      ? walk.unreachable.filter((u) => !hop.unreachable.some((v) => v.at + '' === u.at + '' && v.type === u.type))
      : [];
  return { id, keys, skips, extraCells: hop.reachableCells - walk.reachableCells, extraThings, walkExit: walk.exitReachable, hopExit: hop.exitReachable };
}

/** skips known and accepted (id -> keys); the test fails on anything NOT listed here, so a new skip is a decision, not an accident */
export const KNOWN = {};

if (import.meta.url === 'file:///' + process.argv[1].replace(/\\/g, '/')) {
  const ids =
    process.argv.length > 2
      ? process.argv.slice(2)
      : fs
          .readdirSync(path.join(root, 'maps'))
          .filter((f) => f.endsWith('.json'))
          .map((f) => f.slice(0, -5));
  let bad = 0;
  for (const id of ids) {
    const r = huntMap(loadMapFile(path.join(root, 'maps', id + '.json')), id);
    if (r.skipped) {
      console.log(id.padEnd(10), 'hop refused here (' + r.skipped + ')');
      continue;
    }
    const flag = r.skips.length ? 'SKIP via ' + r.skips.join(',') : r.extraCells || r.extraThings.length ? 'hop-only ground' : 'clean';
    console.log(
      id.padEnd(10),
      flag.padEnd(24),
      'keys',
      r.keys.join(',') || '-',
      '| +cells',
      r.extraCells,
      '| +things',
      r.extraThings.length,
      r.hopExit ? '' : '| EXIT NOT REACHABLE?',
    );
    if (r.skips.length && !(KNOWN[id] && r.skips.every((k) => KNOWN[id].includes(k)))) bad++;
  }
  console.log(bad ? bad + ' map(s) with an unlisted skip' : 'no unlisted skips');
  process.exit(bad ? 1 : 0);
}
