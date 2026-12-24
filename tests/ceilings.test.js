// CEILINGS BY PLACE (2026-11-18, the visual pass): every roofed cell takes a family from the walls round it; the families have their own ceiling
// and overhead structure; nothing hangs lower than CEIL.clear over its floor (drawn only: the sim never sees it).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parseMap } from '../src/engine/mapformat.js';
import { BAY, CEIL, familyOfTex, ceilingFamilies, buildCeilingStructure, lanternBays } from '../src/render/ceilings.js';

const roofed = (m) => (cx, cz) => ['floor', 'door', 'secret'].includes(m.kind(cx, cz));
const load = (id) => parseMap(JSON.parse(fs.readFileSync(`maps/${id}.json`, 'utf8')));

test('a wall texture names its family', () => {
  assert.equal(familyOfTex('wall_timber_a'), 'timber');
  assert.equal(familyOfTex('wall_iron_a'), 'iron');
  assert.equal(familyOfTex('wall_rib_a'), 'organic');
  assert.equal(familyOfTex('wall_deeprock_a'), 'cave');
  assert.equal(familyOfTex('wall_gate_a'), 'pale');
  assert.equal(familyOfTex('wall_mourning_a'), 'stone');
  assert.equal(familyOfTex('wall_glasscrust_a'), 'cave', 'glass crust is rock, not the Gate');
  for (const f of Object.values(CEIL.families)) assert.ok(fs.existsSync(`assets/baked/${f.tex}.png`), f.tex + ' is baked');
});

test('the campaign is no longer roofed with one ceiling: every family is used, and no family roofs most of it', () => {
  const total = {};
  for (const f of fs.readdirSync('maps').filter((f) => /^C\d.*\.json$/.test(f))) {
    const m = load(f.slice(0, -5));
    for (const fam of ceilingFamilies(m, roofed(m)).values()) total[fam] = (total[fam] ?? 0) + 1;
  }
  const all = Object.values(total).reduce((a, b) => a + b, 0);
  assert.deepEqual(Object.keys(total).sort(), Object.keys(CEIL.families).sort());
  for (const [fam, n] of Object.entries(total)) assert.ok(n / all < 0.45, `${fam} roofs ${Math.round((100 * n) / all)}%`);
});

test('a room has one ceiling: no small patch of another one, brought in by the wall of the room next door (113 rooms had one, with pipes that ended in the air)', () => {
  const bad = [];
  for (const f of fs.readdirSync('maps').filter((f) => /^C\d.*\.json$/.test(f))) {
    const m = load(f.slice(0, -5)),
      fams = ceilingFamilies(m, roofed(m)),
      flood = (from, same) => {
        const seen = new Set([from]),
          todo = [from];
        while (todo.length) {
          const [x, z] = todo.pop().split(',').map(Number);
          for (const [i, j] of [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ]) {
            // prettier-ignore
            const k = x + i + ',' + (z + j);
            if (seen.has(k) || m.kind(x + i, z + j) !== 'floor' || !fams.has(k) || m.ceilingAt(x + i, z + j) !== m.ceilingAt(x, z) || !same(k)) continue;
            seen.add(k);
            todo.push(k);
          }
        }
        return seen;
      },
      done = new Set();
    for (const k of fams.keys()) {
      if (done.has(k) || m.kind(...k.split(',').map(Number)) !== 'floor') continue;
      const patch = flood(k, (q) => fams.get(q) === fams.get(k)),
        room = flood(k, () => true);
      for (const q of patch) done.add(q);
      if (patch.size <= 16 && patch.size < room.size / 4) bad.push(`${m.id}: ${patch.size} of ${room.size} cells at ${k}, ${fams.get(k)}`);
    }
  }
  assert.deepEqual(bad, []);
});

test('a stone tooth hangs from the roof over it, also where the roof is raised', () => {
  let teeth = 0,
    raised = 0;
  for (const f of fs.readdirSync('maps').filter((f) => /^C\d.*\.json$/.test(f))) {
    const m = load(f.slice(0, -5)),
      S = m.cell,
      at = { ce: (x, z) => m.ceilingAt(x, z), fl: (x, z) => m.floor(x, z) },
      fams = ceilingFamilies(m, roofed(m)),
      bays = lanternBays(m, fams, at),
      cave = buildCeilingStructure(m, fams, { ...at, S, bays }).find((p) => p.part === 'tooth');
    if (!cave) continue;
    const a = cave.geometry.attributes.position.array,
      one = 6 * 2 * 3 * 3; // a cone of six sides: its side and its base, with the empty triangles at the tip
    assert.equal(a.length % one, 0);
    for (let i = 0; i < a.length; i += one) {
      let x = 0,
        z = 0,
        top = -Infinity;
      for (let j = i; j < i + one; j += 3) {
        x += (a[j] * 3) / one;
        z += (a[j + 2] * 3) / one;
        top = Math.max(top, a[j + 1]);
      }
      const cx = Math.floor(x / S),
        cz = Math.floor(z / S),
        bay = bays.find((b) => cx >= b.x0 && cx < b.x1 && cz >= b.z0 && cz < b.z1),
        roof = m.ceilingAt(cx, cz) + (bay ? BAY.rise : 0);
      teeth++;
      if (bay) raised++;
      assert.ok(Math.abs(top - roof) < 0.01, `${m.id}: a tooth at ${cx * S},${cz * S} ends at ${top.toFixed(2)}, its roof is at ${roof.toFixed(2)}`);
    }
  }
  assert.ok(teeth > 100 && raised > 0, `${teeth} teeth, ${raised} of them under a raised roof`);
});

test('nothing overhead hangs lower than the clearance over its floor', () => {
  for (const id of ['C1E1M02', 'C1E2M06', 'C1E3M04', 'C1E4M08', 'C2M09', 'C2M13', 'C2M26']) {
    const m = load(id),
      S = m.cell,
      fams = ceilingFamilies(m, roofed(m)),
      parts = buildCeilingStructure(m, fams, { ce: (x, z) => m.ceilingAt(x, z), fl: (x, z) => m.floor(x, z), S });
    assert.ok(parts.length > 0, id + ' has a structure');
    for (const p of parts) {
      const a = p.geometry.attributes.position.array;
      for (let i = 0; i < a.length; i += 3) {
        const cx = Math.floor(a[i] / S),
          cz = Math.floor(a[i + 2] / S);
        if (m.kind(cx, cz) === 'wall') continue; // a beam's end inside the wall it rests on
        assert.ok(a[i + 1] >= m.floor(cx, cz) + CEIL.clear - 0.05, `${id} ${p.family} ${p.part} at ${cx},${cz} hangs to ${a[i + 1].toFixed(2)}`);
      }
    }
  }
});
