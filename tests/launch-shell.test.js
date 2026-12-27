// The public shell a stranger meets on a phone (hostile review, 2026-12-27). These failed on the code
// as it stood: pause said "level 1 of 8" beside "0 of 2", the difficulty note argued with its own
// sentence, the results buttons sat on the form, a phone on its side could not reach Quit, the opening
// card had nowhere to go but through the gun, the journal tabs crushed together, and the map drew its
// name through the kill line.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './helpers.js';
import { placeInCampaign, pauseInfo, pauseWhereHtml } from '../src/game/pauseinfo.js';
import { difficultyCopy, difficultyNote } from '../src/game/difficulty.js';
import { drawAutomap } from '../src/game/automap.js';
import { parseMap } from '../src/engine/mapformat.js';
import { createWorld } from '../src/engine/world.js';

const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const manifest = JSON.parse(read('CAMPAIGN_MANIFEST.json'));

test('a public pause counts the levels a stranger can enter, and keeps the objective when the side panel is gone', () => {
  const out = (id) => id === 'C1E1M01' || id === 'C1E1M02';
  assert.equal(placeInCampaign(manifest, 'C1E1M01', out).place, 'Level 1 of 2');
  assert.equal(placeInCampaign(manifest, 'C1E1M02', out).place, 'Level 2 of 2');
  assert.equal(placeInCampaign(manifest, 'C1E1M02').place, 'Level 2 of 8', 'the full episode, when every level can be entered, still counts eight');
  const map = parseMap(JSON.parse(read('maps/C1E1M01.json')));
  const world = createWorld(map, { seed: 1, difficulty: 'easy' });
  world.objective = 'Reach the ferry';
  const where = pauseWhereHtml(pauseInfo({ world, map, manifest, mapId: 'C1E1M01', out }));
  assert.match(where, /Level 1 of 2/);
  assert.match(where, /class="pw-line pw-obj"/);
  assert.match(where, /Reach the ferry/);
});

test('the difficulty buttons say the sentence and not a percent spreadsheet', () => {
  for (const key of ['easy', 'normal', 'hard']) {
    const note = difficultyNote(key);
    assert.equal(note.includes('%'), false, note);
    const line = difficultyCopy(key).line.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    assert.match(note, new RegExp(line));
  }
});

test('a short phone can leave pause, scroll the results clear of the buttons, and open a journal whose words do not land on each other', () => {
  const css = read('src/game/menus.css');
  const html = read('index.html');
  assert.doesNotMatch(css, /max-height:800px\) and \(min-height:561px\)/);
  assert.match(css, /@media \(max-height:520px\)\{#screen-pause \.panel\{overflow-y:auto/);
  assert.match(css, /\.pw-obj\{display:none\}/);
  assert.match(css, /@media \(max-width:1000px\)\{\.pw-obj\{display:block\}/);
  assert.match(html, /class="form-body"/);
  assert.match(css, /#screen-complete \.form-body\{display:contents\}/);
  assert.match(css, /#screen-complete \.panel>\.form-body\{flex:1 1 auto;min-height:0;overflow-y:auto/);
  assert.match(css, /#screen-complete \.form-body>\*\{flex:none\}/, 'or the stamp is squeezed flat and printed over the scores (seen 2026-12-27)');
  assert.match(css, /#screen-complete \.form-foot\{position:static\}/);
  assert.match(css, /@media \(max-height:520px\)\{#card\{padding-bottom:18vh\}/);
  assert.match(css, /@media \(max-width:700px\)\{#journal-bar\{flex-wrap:wrap\}#journal-bar button\{min-width:max-content\}/);
});

test('the automap stacks its name above the kill line when the two would meet', () => {
  const model = {
    w: 8,
    h: 8,
    cell: 2,
    cells: [{ cx: 1, cz: 1, kind: 'floor' }],
    doors: [],
    exits: [],
    switches: [],
    player: { x: 2, z: 2, yaw: 0 },
    name: 'Marrow Quay',
    kills: 0,
    secrets: 0,
    totals: { enemies: 11, secrets: 4 },
  };
  const shot = (W) => {
    const texts = [];
    const ctx = new Proxy(
      {
        measureText: (t) => ({ width: String(t).length * 14 }),
        fillText: (text, x, y) => texts.push({ text, x, y }),
      },
      {
        get: (o, k) => (k in o ? o[k] : () => {}),
        set: (o, k, v) => {
          o[k] = v;
          return true;
        },
      },
    );
    globalThis.innerWidth = W;
    globalThis.innerHeight = 800;
    drawAutomap({ width: 0, height: 0, getContext: () => ctx }, model);
    return {
      name: texts.find((t) => t.text === 'MARROW QUAY'),
      kills: texts.find((t) => String(t.text).startsWith('KILLS')),
    };
  };
  try {
    const narrow = shot(390);
    assert.ok(narrow.name && narrow.kills, 'both lines are drawn');
    assert.ok(narrow.name.y < narrow.kills.y, `name y ${narrow.name.y} should sit above kills y ${narrow.kills.y}`);
    const wide = shot(1400);
    assert.equal(wide.name.y, wide.kills.y);
  } finally {
    delete globalThis.innerWidth;
    delete globalThis.innerHeight;
  }
});
