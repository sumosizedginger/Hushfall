// WHEN IS BAKED LIGHT OUT OF DATE? When something the light touches has changed, and not when a monster has (2026-12-23: three monsters cost a ten-minute
// bake that gave the same picture). Both halves matter: a check that never says "stale" would pass the first test too.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { lightHash } from '../tools/bake-light.mjs';
import { FINISHED } from './helpers.js';

const read = (id) => JSON.parse(fs.readFileSync(`maps/${id}.json`, 'utf8'));
const after = (id, change) => {
  const map = read(id);
  change(map);
  return lightHash(id, map);
};
for (const id of FINISHED) {
  const monsters = (m) => m.entities.filter((e) => e.type === 'enemy');
  test(`${id}: monsters added, moved, changed or gone do not make the light stale`, () => {
    const now = lightHash(id);
    assert.equal(
      after(id, (m) => (m.entities = m.entities.filter((e) => e.type !== 'enemy'))),
      now,
    );
    assert.equal(
      after(id, (m) => (monsters(m)[0].at = [1, 1])),
      now,
    );
    assert.equal(
      after(id, (m) => m.entities.unshift({ ...monsters(m)[0], kind: 'gaunt' })),
      now,
    );
    assert.equal(
      after(id, (m) => m.version++),
      now,
    );
  });
  test(`${id}: a line of the story, an objective or what sets a thing off does not make it stale (it was twenty minutes of work for one sentence)`, () => {
    const now = lightHash(id);
    for (const change of [
      (m) => (m.messages[0].text += '!'),
      (m) => (m.bell = null),
      (m) => (m.entities.find((e) => e.hatch).waits = 'gate'),
      (m) => m.triggers.pop(),
      (m) => (m.intro.title = 'X'),
      (m) => (m.outro = 'X'),
      (m) => (m.par = {}),
    ])
      assert.equal(after(id, change), now, String(change));
  });
  test(`${id}: a crate, a lamp, a wall or a height that changes DOES make it stale`, () => {
    const now = lightHash(id),
      prop = (m, kind) => m.entities.find((e) => e.type === 'prop' && e.kind === kind);
    assert.notEqual(
      after(id, (m) => prop(m, 'crate').at[0]++),
      now,
    );
    assert.notEqual(
      after(id, (m) => (prop(m, 'lamp').tint = 'other')),
      now,
    );
    assert.notEqual(
      after(id, (m) => (m.grid[5] = '#' + m.grid[5].slice(1) + ' ')),
      now,
    );
    assert.notEqual(
      after(id, (m) => m.scenery.pop()),
      now,
    );
  });
}
