// Every monster comes out of a pod of its own (the owner, 2026-12-27), and design/PODS.md says which and on what levels. A new monster, or one moved to another level,
// has to be in it.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ENEMIES } from '../src/engine/defs.js';
import { MARK, PLAN, table } from '../tools/dev/pod-map.mjs';

const last = Object.keys(PLAN).at(-1);
const doc = fs.readFileSync(new URL('../design/PODS.md', import.meta.url), 'utf8').replaceAll('\r\n', '\n');

test('no monster without a pod, and no two with the same', () => {
  assert.deepEqual(
    Object.keys(ENEMIES).filter((k) => !PLAN[k]),
    [],
  );
  assert.equal(new Set(Object.values(PLAN)).size, Object.keys(PLAN).length);
  Object.values(PLAN).forEach((name, i) => assert.match(doc, new RegExp(`\\| ${i + 1} \\| [^|]+ \\| ${name} \\|`)));
});
test('the last boss is the bell in the tower, and not the Root Bell', () => {
  assert.equal(last, 'quaybell');
  assert.match(doc, /\| 29 \| \*\*The bell in the tower: THE LAST BOSS\*\*/);
  assert.match(doc, /\| C2M30 [^|]+\| \*\*29 The flower\*\* \|/);
});
test('the map of levels is the one the level files give', () => {
  assert.equal(doc.slice(doc.indexOf(MARK[0]) + MARK[0].length, doc.indexOf(MARK[1])).trim(), table());
});
