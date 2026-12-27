// design/GUNS_AND_UPGRADES.md is the write-up of clips, reloads, salvage and the Locker (the owner, 2026-12-27: "WE need a full write up for that system").
// Its tables must say what the game does. A number changed in the code and not in the document fails here and prints the row to paste.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { AMMO_LOADS, AMMO_MAX, DIFFICULTY, MODS, MOD_ORDER, PLAYER, WEAPONS } from '../src/engine/defs.js';
import { CLIPS, GUN_UPS, reloadTime } from '../src/engine/clips.js';
import { RANK, TRACKS } from '../src/engine/progress.js';
import { ROOT, shippedMap } from './helpers.js';

const doc = fs.readFileSync(path.join(ROOT, 'design/GUNS_AND_UPGRADES.md'), 'utf8').replace(/\r/g, ''),
  row = (...c) => '| ' + c.join(' | ') + ' |',
  sum = (a) => a.reduce((x, y) => x + y, 0),
  s = (v) => v.toFixed(1) + ' s',
  CAMPAIGN = JSON.parse(fs.readFileSync(path.join(ROOT, 'CAMPAIGN_MANIFEST.json'), 'utf8')).maps.map((m) => m.id);

test('the write-up of guns and upgrades says what the game does', () => {
  const want = [];
  for (const [g, c] of Object.entries(CLIPS))
    want.push(row(WEAPONS[g].name, c.size, c.sizes ? c.sizes.join(', ') : 'none', s(reloadTime(g, true, c.size)), AMMO_MAX[WEAPONS[g].ammo]));
  for (const [d, q] of Object.entries(DIFFICULTY)) want.push(row(d[0].toUpperCase() + d.slice(1), 'x ' + (q.reload ?? 1)));
  for (const r of ['S', 'A', 'B', 'C']) want.push(row(r, RANK.thresholds.find((t) => t[0] === r)?.[1] ?? 'less', RANK.salvage[r]));
  want.push(row('Bigger clip', GUN_UPS.clip.costs.join(', '), 'see the table of guns'));
  want.push(row('Quicker reload', GUN_UPS.hands.costs.join(', '), GUN_UPS.hands.k.map((k) => Math.round((1 - k) * 100) + '%').join(', then ')));
  want.push(
    row(
      'Plate carrier',
      TRACKS.armor.costs.join(', '),
      `armour ${PLAYER.maxArmor} to ${PLAYER.maxArmor + 5 * TRACKS.armor.step}, ${TRACKS.armor.step} at a time`,
    ),
  );
  for (const id of MOD_ORDER) {
    const at = CAMPAIGN.find((m) => shippedMap(m).entities.some((e) => (e.kind ?? e.type) === 'mod_' + id || JSON.stringify(e).includes('"mod_' + id + '"')));
    want.push(row(MODS[id].name, WEAPONS[MODS[id].gun].name, at, MODS[id].line, MODS[id].tier2.line, MODS[id].tier2.cost));
  }
  for (const L of Object.values(AMMO_LOADS)) want.push(L.name);
  const all =
    sum(Object.values(CLIPS).map((c) => (c.sizes ? sum(GUN_UPS.clip.costs) : 0) + sum(GUN_UPS.hands.costs))) +
    sum(TRACKS.armor.costs) +
    sum(MOD_ORDER.map((id) => MODS[id].tier2.cost));
  want.push(`Everything in the Locker costs ${all} salvage.`);
  assert.deepEqual(
    want.filter((w) => !doc.includes(w)),
    [],
    'the document lacks these rows',
  );
});
