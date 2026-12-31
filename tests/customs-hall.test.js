// CUSTOMS HALL VERSION 5: the counting board tells the truth, the load on the hoist can be shot down, and a tall room is lit to its roof.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadMapFile } from '../src/engine/harness.js';
import { createWorld } from '../src/engine/world.js';
import { TALLY, hangTally, wheelsOf } from '../src/render/tally.js';
import { fieldLayout, FIELD } from '../src/render/lightfield.js';
import { E1_THEMES } from '../src/audio/themes_e1.js';
import { battleBar, battleBeat, calmPhrase } from '../src/audio/score.js';

const map = loadMapFile('maps/C1E1M02.json');

test('the board: 213 received and one for each doorway, 424 processed and one less for each of them killed; a loaded save finds the numbers there', () => {
  const w = createWorld(map, { seed: 1, difficulty: 'easy' }),
    T = hangTally(map),
    C = TALLY.C1E1M02;
  assert.deepEqual(T.read(w), [C.received, C.processed]);
  const doors = map.triggers.filter((t) => t.id.startsWith(C.by));
  assert.ok(doors.length >= 6);
  T.update(w, 1 / 60);
  w.triggerState[doors[0].id] = { ...w.triggerState[doors[0].id], fired: true };
  w.stats.kills = 3;
  assert.deepEqual(T.read(w), [C.received + 1, C.processed - 3]);
  for (let i = 0; i < 120; i++) T.update(w, 1 / 60);
  assert.deepEqual(T.now, [C.received + 1, C.processed - 3], 'the wheels come to rest on the numbers');
  const late = hangTally(map);
  late.update(w, 1 / 60);
  assert.deepEqual(late.now, T.now);
});

test('the wheels: whole numbers stand square, the tens go over only as the units pass nine', () => {
  assert.deepEqual(wheelsOf(213), [2, 1, 3]);
  const [h, t, u] = wheelsOf(219.95);
  assert.ok(Math.abs(u - 9.95) < 1e-6 && Math.abs(t - 1.95) < 1e-6 && h === 2);
  assert.deepEqual(wheelsOf(220), [2, 2, 0]);
});

test('the Long Room is lit up to its nine metres, and Marrow Quay keeps the layers it had', () => {
  assert.equal(fieldLayout(map).ny, 20);
  assert.equal(fieldLayout(loadMapFile('maps/C1E1M01.json')).ny, FIELD.ny);
});

test('things break here, some crates always give, Easy has every creature Normal has, and Hard has more', () => {
  assert.equal(map.smash, true);
  assert.ok(map.props.filter((p) => p.supply).length >= 6);
  const n = (d) => createWorld(map, { seed: 1, difficulty: d }).enemies.length;
  assert.ok(n('easy') === n('normal') && n('normal') < n('hard'));
  assert.ok(JSON.parse(fs.readFileSync('maps/C1E1M02.json', 'utf8')).scenery.some((s) => s.kind === 'hoist' && s.load));
});

test("a piece with a band of its own never falls back on the harbour's: its patterns are a bar long and no two pieces share a drum line", () => {
  const seen = new Set();
  for (const id of ['count', 'signal', 'chant', 'goahead', 'rope']) {
    const { calm, battle } = E1_THEMES[id];
    const rows = [
      ...calm.phrases.flatMap((P) => [...Object.values(P.drums ?? {}), P.bass, P.arp?.[1]]),
      ...battle.band.flatMap((P) => [...Object.values(P.drums), P.bass, P.arp?.[1], P.stabs]),
    ];
    for (const r of rows.filter(Boolean)) assert.equal(r.length, 16, `${id}: ${r}`);
    assert.ok(battle.band.length * 8 <= battle.lead.length, id);
    const line = JSON.stringify(battle.band[0].drums);
    assert.ok(!seen.has(line));
    seen.add(line);
    for (const [i, P] of calm.phrases.entries()) for (const l of P.lines ?? []) assert.equal(l.mel.reduce((s, [, b]) => s + b, 0), P.chords.length * calm.meter, `${id} phrase ${i}: ${l.voice}`); // prettier-ignore
    const said = [...battleBeat(id, 0, 0, 3), ...battleBar(id, 0, 3).events, ...calmPhrase(id, 0).events].map((e) => e.voice);
    assert.ok(!said.includes('anvil') && !said.includes('harmonium'), id);
  }
});
