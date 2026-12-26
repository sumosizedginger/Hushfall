// A secret is behind a panel: its cells must NOT be reachable on foot while the panel is shut. The Choir Loft's niche was open (2026-10-10, found by
// the owner while playing): the wedge widens by a cell at x 24 and its floor met the niche's
// edge there, so there was a way in beside the panel; no gate looked for it. This holds every shipped map to it.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { parseMap } from '../src/engine/mapformat.js';
import { findTraps } from '../src/engine/traps.js';

const ROOT = path.resolve(import.meta.dirname, '..');

test('every secret of every shipped map is sealed: none of its cells can be reached without opening its panel (a place that counts has none)', () => {
  let checked = 0;
  const open = [];
  for (const f of fs.readdirSync(path.join(ROOT, 'maps')).filter((x) => x.endsWith('.json'))) {
    const src = JSON.parse(fs.readFileSync(path.join(ROOT, 'maps', f), 'utf8'));
    if (!src.secrets?.length) continue;
    const m = parseMap(src);
    // a door that only somebody already inside can open is no way in (the drain under the fish market: the sea lets you in, a bolt lets you out)
    const inside = new Set(src.secrets.flatMap((s) => s.cells.map(String))),
      opens = (what) => (what.do ?? []).filter((d) => d.open).map((d) => String(d.open)),
      outer = new Set([...(src.triggers ?? []).filter((t) => !(t.when === 'enter' && inside.has(String(t.at)))), ...(src.switches ?? [])].flatMap(opens)),
      shut = (src.triggers ?? []).flatMap(opens).filter((d) => !outer.has(d)),
      pub = findTraps(m, { secrets: false, shut });
    for (const s of src.secrets) {
      if (s.place) continue; // (a place has no panel: one walks or drops into it, and it counts when one lands there; law 45 has the rest)
      checked++;
      const reachable = s.cells.filter(([x, z]) => pub.reach.has(pub.key(x, z)));
      if (reachable.length) open.push(`${f} ${s.id}: ${reachable.length}/${s.cells.length} cells reachable with the panel shut`);
    }
  }
  assert.ok(checked >= 19, 'the secrets of the shipped maps were found: ' + checked);
  assert.deepEqual(open, [], 'a secret with another way in is not a secret');
});
