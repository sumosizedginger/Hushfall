// THE CARD COMES BEFORE THE BAKE (tools/dev/card-stamp.mjs, 2026-12-30): twice a level was changed after 25 minutes of baking, because the card was asked too late.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { levelPrint, stamp, whyNoBake } from '../tools/dev/card-stamp.mjs';
import { ROOT } from './helpers.js';

const ID = 'C1E1M01';
test('no bake without a card, none after a change, none after a fault; stale light alone is what a bake is for', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cards-'));
  try {
    assert.match(whyNoBake(ID, 'a', dir), /no level card/);
    assert.equal(stamp(ID, [24], 'a', dir), true);
    assert.equal(whyNoBake(ID, 'a', dir), null);
    assert.match(whyNoBake(ID, 'b', dir), /changed since/);
    assert.equal(stamp(ID, [6, 24], 'a', dir), false);
    assert.match(whyNoBake(ID, 'a', dir), /no level card/, 'a fault takes the old stamp away');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
  assert.equal(levelPrint(ID), levelPrint(ID));
  assert.notEqual(levelPrint(ID), levelPrint('C1E1M02'));
});
test('the light tool itself sends a full bake through the check', () => {
  const r = spawnSync(process.execPath, ['tools/bake-light.mjs', ID], { cwd: ROOT, encoding: 'utf8', env: { ...process.env, CARD_SEEN: '' }, timeout: 60000 });
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /bake-box/);
});
