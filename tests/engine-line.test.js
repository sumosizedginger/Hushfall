// THE LINE BETWEEN THE ENGINE AND THE GAME (design/ENGINE_PROJECT.md, design/engine-map.json, tools/dev/engine-ties.mjs; 2026-12-30). "Other games I want to build will
// want this as well." Each level built ties the engine tighter to Hushfall unless something says no. Nothing is moved yet: the ties there are may stay, and only shrink.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { MAP, count, grown, sourceFiles, tiesOf } from '../tools/dev/engine-ties.mjs';

const map = JSON.parse(fs.readFileSync(MAP, 'utf8'));
test('every file of the source is sorted once: engine, kit, hushfall or mixed', () => {
  const listed = [...map.engine, ...map.kit, ...map.hushfall, ...map.mixed];
  assert.deepEqual([...listed].sort(), sourceFiles(), 'a new file goes on one list of design/engine-map.json (a file that is gone comes off it)');
  assert.deepEqual(map.mixed, ['src/engine/defs.js'], 'nothing new is mixed: two files');
});
test('no engine or kit file learns anything new about Hushfall, and what one has unlearned is written down', () => {
  const now = count(map);
  assert.deepEqual(grown(now, map.ties), [], 'let the level or the creature say it in its data, or put the code in a file of its own on the hushfall list');
  assert.deepEqual(now, map.ties, 'fewer ties than written down: `node tools/dev/engine-ties.mjs --write`, so that they cannot come back');
});
test('it notices: a creature by name, a level by its id, an import from the game; and lets ordinary code be', () => {
  const own = (f) => f === 'src/render/ines.js',
    ties = (s) => tiesOf('src/render/x.js', s, own).length;
  assert.equal(ties("if (e.kind === 'gaunt') run();"), 1);
  assert.equal(ties('const speed = { gaunt: 3, tollbearer: 1 };'), 2);
  assert.equal(ties("const first = map.id === 'C1E1M01';"), 1);
  assert.equal(ties("import { bare } from './ines.js';"), 1);
  assert.equal(ties("const m = await import('./ines.js');"), 1);
  assert.equal(ties("// the gaunt of C1E1M01\nimport { Kit } from './kit.js';\nconst seal = 1, s = 'a door';"), 0);
  assert.equal(grown({ a: 3 }, { a: 2 }).length, 1);
  assert.equal(grown({ a: 2 }, { a: 2 }).length, 0);
});
