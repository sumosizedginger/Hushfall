// THE MENUS AND THE LEVELS SAY THE SAME NUMBERS (the owner, 2026-12-25: "make sure the menus match the numbers and count things people will want to track").
// Every "1 of 2" is compared with the level's own file, on every page that shows one. A level that gets a third secret passes here without anybody touching a menu.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { parseMap } from '../src/engine/mapformat.js';
import { createWorld } from '../src/engine/world.js';
import { podCount, podsOf } from '../src/engine/podbell.js';
import { earn, newProgress } from '../src/engine/progress.js';
import { tally } from '../src/game/ending.js';
import { pauseInfo, pauseInfoHtml } from '../src/game/pauseinfo.js';
import { CHALLENGES, challengesOf, defaultProfile, finishedBefore, keepFinds, mapRow, recordFinish, sanitizeProfile } from '../src/game/profile.js';
import { isDocument, recordView } from '../src/game/record.js';
import { OUT, gate, shelf } from '../src/game/release.js';
import { resultRows, rowsHtml } from '../src/game/stats/page.js';
import { foundOf, holds, inPlay } from '../src/game/totals.js';
import { FINISHED, ROOT } from './helpers.js';

const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8'),
  M = JSON.parse(read('CAMPAIGN_MANIFEST.json')),
  files = Object.fromEntries(M.maps.map((m) => [m.id, JSON.parse(read(`maps/${m.id}.json`))])),
  out = gate(M),
  // counted here by hand, not with the code under test
  secretsIn = (id) => (files[id].secrets ?? []).length,
  docsIn = (id) => (files[id].messages ?? []).filter((m) => isDocument(m.speaker)).length,
  END = (id, more = {}) => ({ time: 200, kills: 9, secrets: 0, items: 9, damageTaken: 5, total: { enemies: 9, secrets: secretsIn(id), items: 12 }, ...more });

test('what a level holds is what its file says, and every secret and document has a name of its own to be remembered by', () => {
  for (const m of M.maps) {
    const h = holds(files[m.id]);
    assert.deepEqual([h.secrets, h.docs], [secretsIn(m.id), docsIn(m.id)], m.id);
    assert.equal(new Set(h.secretIds).size, h.secrets, m.id + ': two secrets share a name');
    assert.equal(new Set(h.docIds).size, h.docs, m.id + ': two documents share a name');
    assert.equal(parseMap(files[m.id]).counts('easy').secrets, h.secrets, m.id + ': the game counts otherwise');
  }
});

test('a document that is counted can be read: it lies somewhere, or something says it', () => {
  for (const id of FINISHED)
    for (const m of files[id].messages.filter((x) => isDocument(x.speaker)))
      assert.ok(m.at || JSON.stringify(files[id]).split(JSON.stringify(m.id)).length > 2, `${id}: ${m.id} is counted and nobody can find it`);
});

test('the levels page: each row, and the sum over them, is the levels’ own', () => {
  const [g] = shelf(M, files, defaultProfile(), isDocument, out),
    mains = OUT.filter((id) => M.maps.find((m) => m.id === id).kind === 'main'),
    add = (f) => mains.reduce((n, id) => n + f(id), 0);
  for (const r of g.rows.filter((x) => !x.soon)) {
    assert.deepEqual(r.secrets, { found: 0, total: secretsIn(r.id) }, r.id);
    assert.deepEqual(r.docs, { found: 0, total: docsIn(r.id) }, r.id);
  }
  assert.deepEqual(g.sum.levels, { found: 0, total: mains.length }, 'a locked level is not something left to finish');
  assert.equal(g.sum.secrets.total, add(secretsIn));
  assert.equal(g.sum.docs.total, add(docsIn));
  assert.equal(g.hidden, 0);
  assert.equal(
    shelf(M, files, defaultProfile(), isDocument, () => true)[0].hidden,
    1,
    'a secret level that is out and not found: that there is one, not which',
  );
  // one more secret in a file is one more on the page
  const more = { ...files, C1E1M01: { ...files.C1E1M01, secrets: [...files.C1E1M01.secrets, { id: 'new-one' }] } };
  assert.equal(shelf(M, more, defaultProfile(), isDocument, out)[0].sum.secrets.total, add(secretsIn) + 1);
});

test('found tonight and found tomorrow are two, a run that ends in death counts, and the page says it after the browser was closed', () => {
  const id = 'C1E1M01',
    [a, b] = holds(files[id]).secretIds;
  let p = keepFinds(defaultProfile(), id, { secrets: [a], docs: [] }); // died
  assert.ok(!finishedBefore(p, id), 'finding is not finishing');
  assert.equal(keepFinds(p, id, { secrets: [a], docs: [] }), p, 'nothing new, nothing written');
  p = recordFinish(p, id, 'easy', { end: END(id, { secrets: 1 }), rank: 'B', par: 300, secrets: [b], docs: [holds(files[id]).docIds[0]] });
  p = sanitizeProfile(JSON.parse(JSON.stringify(p)));
  assert.ok(finishedBefore(p, id));
  assert.deepEqual(foundOf(files[id], p.maps[id]), { secrets: { found: 2, total: secretsIn(id) }, docs: { found: 1, total: docsIn(id) } });
  assert.ok(!p.maps[id].byDiff.easy.done.allSecrets, 'the mark asks for all of them in one run');
  // a profile from before the names were kept, and a name the level no longer has
  assert.equal(foundOf(files[id], { byDiff: { hard: { secrets: 1 } }, docs: [] }).secrets.found, 1);
  assert.equal(foundOf(files[id], { byDiff: {}, docs: ['gone'], secrets: ['gone', 'gone too'] }).secrets.found, 0);
});

test('the marks: gold and lean are remembered, "every creature" is not given while a pod hangs shut, "every secret" goes when the level gets one more', () => {
  const id = 'C1E1M01',
    slot = M.maps.find((m) => m.id === id),
    all = END(id, { time: 149, secrets: secretsIn(id), damageTaken: 0, items: 2 }),
    on = (p, file = files[id]) =>
      mapRow(slot, file, p.maps[id], isDocument)
        .marks.filter((k) => k.on)
        .map((k) => k.key);
  assert.deepEqual(Object.keys(challengesOf(all, 300)), Object.keys(CHALLENGES), 'a perfect run earns them all');
  assert.ok(!challengesOf(all, 300, 2).allKills && challengesOf(all, 300, 0).allKills);
  assert.ok(challengesOf({ ...all, time: 209 }, 300).gold && !challengesOf({ ...all, time: 211 }, 300).gold && challengesOf({ ...all, time: 211 }, 300).underPar);
  const p = recordFinish(defaultProfile(), id, 'hard', { end: all, rank: 'S', par: 300 });
  assert.deepEqual(on(p), Object.keys(CHALLENGES));
  assert.equal(mapRow(slot, files[id], p.maps[id], isDocument).marks[0].on, 'hard', 'the hardest it was earned on');
  assert.ok(!on(p, { ...files[id], secrets: [...files[id].secrets, { id: 'new-one' }] }).includes('allSecrets'));
});

test('pods: as many as the level hangs, one fewer left for each that opens, none on a level without', () => {
  for (const id of FINISHED) {
    const w = createWorld(parseMap(files[id]), { seed: 1, difficulty: 'easy' }),
      n = files[id].entities.filter((e) => e.type === 'prop' && e.kind === 'pod' && e.hatch).length;
    assert.deepEqual(podCount(w), { of: n, left: n }, id);
    if (!n) continue;
    w.pods = { [podsOf(w)[0].key]: { stir: 0, due: 0, open: 1, out: 1 } };
    assert.deepEqual(podCount(w), { of: n, left: n - 1 }, id);
  }
  assert.deepEqual(podCount(createWorld(parseMap(files.C1E2M01), { seed: 1 })), { of: 0, left: 0 });
});

test('the pause page and the campaign tally count what can be reached today, out of what there is', () => {
  let p = earn(newProgress(), 'C1E1M01', END('C1E1M01', { secrets: 1 }), 300).progress;
  p = { ...p, record: { C1E1M01: [holds(files.C1E1M01).docIds[0], 'some-voice'] } };
  const here = inPlay({ maps: M.maps.filter((m) => m.campaign === 1) }, out, () => false).map((m) => m.id),
    t = tally(M, p, 1, { out, files });
  assert.deepEqual([t.cleared, t.total], [1, OUT.filter((id) => !/S\d/.test(id)).length]);
  assert.deepEqual(t.secretsOf, { found: 1, total: here.reduce((n, id) => n + secretsIn(id), 0) });
  assert.deepEqual(t.docsOf, { found: 1, total: here.reduce((n, id) => n + docsIn(id), 0) });
  const map = parseMap(files.C1E1M01),
    world = createWorld(map, { seed: 1, difficulty: 'easy' }),
    i = pauseInfo({ world, map, manifest: M, mapId: 'C1E1M01', progress: p, files, out }),
    html = pauseInfoHtml(i);
  assert.deepEqual(i.run.docs, { have: 0, of: docsIn('C1E1M01') });
  assert.equal(i.run.secrets.of, secretsIn('C1E1M01'));
  for (const s of ['Pods opened', 'Documents', 'Supplies taken', 'Secrets found', 'Levels finished']) assert.ok(html.includes(s), s);
  assert.ok(!/Creatures|Items|[Mm]aps cleared|Secret maps|Time played/.test(html), 'one thing has one name, and a sum of best times is not time played');
});

test('the results: the documents, the pods left, and the best time before this one', () => {
  const page = {
      stats: END('C1E1M01', { drops: 2 }),
      par: 300,
      difficulty: 'easy',
      pods: { of: 16, left: 1 },
      docs: { found: 2, total: 3 },
      best: 212,
      card: null,
    },
    rows = Object.fromEntries(resultRows(page, 0.5));
  assert.equal(rows.Kills, '9 / 9 · 1 pod left shut');
  assert.equal(rows.Documents, '2 / 3');
  assert.equal(rows['Your best time'], 'this one, by 0:12');
  assert.equal(Object.fromEntries(resultRows({ ...page, best: 100, pods: { of: 16, left: 0 } }, 0.5))['Your best time'], '1:40');
  const first = resultRows({ ...page, best: 0, docs: { found: 0, total: 0 }, pods: null }, 0.5).map((r) => r[0]);
  assert.ok(!first.includes('Your best time') && !first.includes('Documents'));
  assert.ok(!/undefined|NaN/.test(rowsHtml(resultRows(page, 0.5))));
});

test('the Record names a level by its name, never by its code, and says how many of its documents are still out there', () => {
  const v = recordView(M, files, { record: { C1E1M02: [holds(files.C1E1M02).docIds[0]] } });
  assert.deepEqual(v[0].docs, { found: 1, total: docsIn('C1E1M02') });
  assert.ok(!read('src/game/ui.js').includes('<small>${esc(gr.mapId)}'));
});
