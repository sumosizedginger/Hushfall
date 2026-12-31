// WHEN IS BAKED LIGHT OUT OF DATE? When something the light touches has changed, and not when a monster has (2026-12-23: three monsters cost a ten-minute
// bake that gave the same picture), nor when ANOTHER level got its set pieces (2026-12-24: the fingerprint is of the triangles and the lamps themselves). Both
// halves matter: a check that never says "stale" would pass the first test too.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { lightHash } from '../tools/bake-light.mjs';
import { parseMap } from '../src/engine/mapformat.js';
import { WORKS } from '../src/render/quayworks.js';
import { FINISHED } from './helpers.js';

const read = (id) => JSON.parse(fs.readFileSync(`maps/${id}.json`, 'utf8'));
for (const id of FINISHED) {
  const now = lightHash(id),
    after = (change) => {
      const map = read(id);
      change(map);
      return lightHash(id, map);
    };
  test(`${id}: monsters, words, objectives and what sets a thing off do not make the light stale (it was twenty minutes of work for one sentence)`, () => {
    const same = after((m) => {
      // two change places, one is somebody else, and one is not there
      const who = m.entities.filter((e) => e.type === 'enemy' && !e.group && e.kind !== 'bellnode'); // (his bells on level 8 are hung in fixed places)
      [who[0].at, who[1].at] = [who[1].at, who[0].at];
      who[0].kind = 'gaunt';
      m.entities.splice(m.entities.indexOf(who[2]), 1);
      m.version++;
      m.messages[0].text += '!';
      m.objective = m.outro = m.intro.title = 'X';
      m.par = {};
      Object.assign(
        m.entities.find((e) => e.hatch === 'gaunt'),
        { n: 2 },
      );
      m.triggers = m.triggers.filter((t) => t.id === 'start' || t.do.some((d) => d.open || d.exit)); // (a door or a way out that nothing opens is refused)
    });
    assert.equal(same, now);
  });
  test(`${id}: a crate, a lamp, a wall, a height or a roof that changes DOES make it stale`, () => {
    const prop = (m, kind) => m.entities.find((e) => e.type === 'prop' && e.kind === kind),
      wall = (m) => {
        // a wall two cells deep loses its face: no hole to fall through, and a corner more (and not the wall a secret panel is set in)
        const q = parseMap(m),
          panel = (x, z) => m.secrets.some((s) => s.panel && Math.abs(s.panel[0] - x) < 3 && Math.abs(s.panel[1] - z) < 3),
          deep = (x, z) => q.kind(x, z) === 'floor' && q.kind(x + 1, z) === 'wall' && q.kind(x + 2, z) === 'wall' && !panel(x, z),
          z = m.grid.findIndex((r, i) => [...r].some((_, x) => deep(x, i))),
          x = [...m.grid[z]].findIndex((_, i) => deep(i, z));
        m.grid[z] = m.grid[z].slice(0, x + 1) + m.grid[z][x] + m.grid[z].slice(x + 2);
      };
    assert.ok(prop(read(id), 'lamp') || prop(read(id), 'lantern'), id + ': no lamp to change');
    for (const change of [
      (m) => (prop(m, 'crate').at[0] += 0.5),
      // (every lamp: one that hangs on a fuse is dark as the level begins and not in the baked light, level 7)
      ...(prop(read(id), 'lamp') ? [(m) => m.entities.forEach((e) => e.kind === 'lamp' && (e.tint = e.tint === 'cool' ? 'warm' : 'cool'))] : []),
      ...(prop(read(id), 'lantern') ? [(m) => (prop(m, 'lantern').at[0] += 0.5)] : []),
      wall,
      ...(read(id).scenery?.length ? [(m) => m.scenery.pop()] : []),
    ])
      assert.notEqual(after(change), now, String(change));
    // of its own set pieces: a roof (level 4 has none: it is all under the town), and a light that is only in the picture
    const { roofs, glows = [] } = WORKS[id],
      own = [...roofs.slice(0, 1).map((r) => [r, 'y', 0.2]), ...glows.slice(0, 1).map((g) => [g, 'power', 5])];
    assert.ok(own.length, id + ': nothing of its own to change');
    for (const [piece, key, by] of own) {
      piece[key] += by;
      try {
        assert.notEqual(lightHash(id), now, `a ${key} of its own set pieces`);
      } finally {
        piece[key] -= by;
      }
    }
  });
}
