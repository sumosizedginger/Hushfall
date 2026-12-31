// A friend's build opens the levels it is asked to, and the public list stays the owner's.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { openIn, openLevels } from '../tools/dev/open-levels.mjs';
const file = new URL('../src/game/release.js', import.meta.url),
  source = fs.readFileSync(file, 'utf8');
const load = (code) => import('data:text/javascript,' + encodeURIComponent(code.replace(/^import .*$/gm, '')));
test('the friend build lets in the levels asked for and no other', async () => {
  const manifest = JSON.parse(fs.readFileSync(new URL('../CAMPAIGN_MANIFEST.json', import.meta.url), 'utf8'));
  const may = (await load(openIn(source, ['C1E1M01', 'C1E1M06']))).gate(manifest),
    before = (await load(source)).gate(manifest);
  assert.equal(before('C1E1M06'), false, 'the public build keeps it shut');
  assert.equal(may('C1E1M06'), true);
  assert.equal(may('C1E1M07'), false);
  assert.equal(fs.readFileSync(file, 'utf8'), source);
});
test('it fails loudly instead of building the wrong levels', () => {
  assert.throws(() => openIn('export const OUT = [];', ['C1E1M01']), /no OUT line/);
  assert.throws(() => openIn(source, ['level 6']), /not a list/);
  assert.throws(() => openLevels(['C1E1M01']).buildEnd(), /never read/);
});
