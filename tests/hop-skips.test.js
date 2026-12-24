// Movement kit: can a hop get past a gate built for walking? Static reach over every shipped map (tools/dev/skip-hunt.mjs).
// A new key skip is a design decision: list it in KNOWN there, do not just loosen this test.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { loadMapFile } from '../src/engine/harness.js';
import { huntMap, KNOWN, HOP } from '../tools/dev/skip-hunt.mjs';
import { STEP, MOVE } from '../src/engine/defs.js';

const root = path.resolve(import.meta.dirname, '..');
const ids = fs.readdirSync(path.join(root, 'maps')).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5));

test('a hop climbs exactly STEP + climb, and no more, in the reach analysis', () => {
  assert.ok(Math.abs(HOP - (STEP + MOVE.jump.climb)) < 1e-12);
  assert.ok(HOP < 1.5 + 1e-9, 'a hop never mounts more than a metre and a half');
});

test('no shipped map lets a hop skip a key gate (unless listed as known)', () => {
  const found = [];
  for (const id of ids) {
    const r = huntMap(loadMapFile(path.join(root, 'maps', id + '.json')), id);
    for (const k of r.skips) if (!(KNOWN[id] || []).includes(k)) found.push(id + ':' + k);
  }
  assert.deepEqual(found, [], 'hop skips: ' + found.join(', '));
});

test('maps with void or vents refuse the hop, so their reach is never widened by it', () => {
  for (const id of ids) {
    const map = loadMapFile(path.join(root, 'maps', id + '.json'));
    const r = huntMap(map, id);
    assert.equal(!!r.skipped, !!(map.hasVoid || map.vents.length), id);
  }
});
