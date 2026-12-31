// Which levels are out (src/game/release.js). The owner, 2026-12-24: the levels that are not done say "Being refined and reworked, to be released soon", one opens
// a week, five links stand where you choose a level, and the end of the last open level carries a Follow / Notify me button "right on that screen".
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { LINKS, OUT, SOON, gate, linksHtml, shelf, soonHtml } from '../src/game/release.js';
import { defaultProfile, recordFinish } from '../src/game/profile.js';
import { nextMapId } from '../src/game/campaign.js';
import { loadMapFile } from '../src/engine/harness.js';
import { parseMap } from '../src/engine/mapformat.js';
import { createWorld } from '../src/engine/world.js';
import { loadWorld, makeSave } from '../src/engine/save.js';
import { FINISHED, ROOT } from './helpers.js';

const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8'),
  CAMPAIGN = JSON.parse(read('CAMPAIGN_MANIFEST.json')),
  files = Object.fromEntries(CAMPAIGN.maps.map((m) => [m.id, JSON.parse(read(`maps/${m.id}.json`))])),
  out = gate(CAMPAIGN),
  list = (p = defaultProfile(), o = out) => shelf(CAMPAIGN, files, p, () => false, o);

test('only a rebuilt level can be out, they open in the order of the story, and the first is always out', () => {
  const mains = CAMPAIGN.maps.filter((m) => m.kind === 'main').map((m) => m.id);
  assert.ok(OUT.length > 0 && OUT.every((id) => FINISHED.includes(id)), 'a level that nobody finished is out');
  assert.ok(!FINISHED.includes('C1E1M08') || !JSON.parse(read('design/level-sheets.json')).C1E1M08?.draft, 'a draft counts as finished');
  const open = OUT.filter((id) => mains.includes(id));
  assert.deepEqual(open, mains.slice(0, open.length), 'no gap: Next would lead a player into a locked one');
  assert.ok(out('TRAINING') && out('C1E1M01') && !out('C2M30'));
  assert.ok(gate(CAMPAIGN, true)('C2M30'), 'on this computer all are open');
});

test('what a stranger reads before playing says how many levels are open, never the number that is planned', () => {
  const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'],
    said = `${WORDS[OUT.length]} levels are open`,
    front = [read('README.md').split('## Run it yourself')[0], ...read('index.html').match(/HUSHFALL is a free old-school[^"<]*/g)];
  assert.ok(front.length >= 5, 'the descriptions for search, links, structured data and no-script');
  for (const text of front) {
    assert.ok(text.toLowerCase().includes(said), `"${said}" is missing in: ${text.slice(0, 160)}`);
    assert.doesNotMatch(text, /\b68\b(?! is the plan)/, 'the plan sold as if it could be played');
  }
});

test('the levels page shows the locked ones as coming, gives them no button, and does not give a secret level away', () => {
  const [first, ...rest] = list();
  assert.equal(first.rows.length, CAMPAIGN.maps.filter((m) => m.episode === 1 && m.campaign === 1 && m.kind === 'main').length);
  for (const r of first.rows) assert.equal(!!r.soon, !OUT.includes(r.id), r.id);
  assert.ok(first.rows[0].diffs && !first.rows.at(-1).diffs, 'a locked one carries nothing that could start it');
  assert.ok(rest.length > 0 && rest.every((g) => !g.open && g.rows.length === 0 && g.count > 0), 'an episode with none out is one line');
  assert.ok(!JSON.stringify(list()).includes(files.C1E1S01.name));
  const p = recordFinish(defaultProfile(), 'C1E1S01', 'easy', { end: { time: 1, kills: 0, secrets: 0, damageTaken: 0, total: { enemies: 0, secrets: 0 } }, rank: 'A', par: 0 }); // prettier-ignore
  assert.ok(JSON.stringify(list(p, () => true)).includes(files.C1E1S01.name), 'found, it is on the list');
});

test('what a player carries out of the last open level is there the day the next one opens, even if that level was rebuilt meanwhile', () => {
  const last = OUT.at(-1),
    next = nextMapId(CAMPAIGN, last, 'next', () => true);
  assert.ok(next && !out(next));
  const w = createWorld(loadMapFile(`maps/${next}.json`), { seed: 4, difficulty: 'easy', carry: { hp: 71, armor: 13, weapons: ['flare', 'scattergun'], ammo: { flare: 5, shell: 9 } } }), // prettier-ignore
    save = JSON.parse(JSON.stringify(makeSave(w, 'level-start', { now: 1 }))),
    rebuilt = parseMap({ ...files[next], version: files[next].version + 7 });
  const r = loadWorld(save, (id) => (id === next ? rebuilt : null));
  assert.ok(r.ok, r.detail);
  assert.equal(r.world.player.armor, 13);
  assert.deepEqual(r.world.player.weapons.slice().sort(), w.player.weapons.slice().sort());
  assert.deepEqual(r.world.player.ammo, w.player.ammo);
});

test('the links: five, https, each in its own tab; where you choose a level, and a big Follow button on the end screen itself', () => {
  assert.deepEqual(
    LINKS.map(([, u]) => new URL(u).host),
    ['x.com', 'github.com', 'sumosizedginger.com', 'www.threads.com', 'www.youtube.com'],
  );
  for (const html of [linksHtml(), soonHtml('A <b> & "c"', true)]) {
    const as = html.match(/<a [^>]+>/g);
    assert.equal(as.length, 5);
    for (const a of as) assert.match(a, /href="https:\/\/[^"]+" target="_blank" rel="noopener noreferrer"/);
  }
  const end = soonHtml('The Drowned Chandlery', true);
  assert.ok(end.includes(SOON) && /class="follow"[^>]*>Follow \/ Notify me/.test(end) && end.includes('Continue on the title'));
  assert.ok(!soonHtml('A', false).includes('Continue on the title') && !soonHtml('A <b>', false).includes('A <b>'));
  const page = read('index.html'),
    screen = (id) => page.slice(page.indexOf(`<div id="screen-${id}"`), page.indexOf('<div id="screen-', page.indexOf(`<div id="screen-${id}"`) + 9));
  for (const id of ['title', 'maps']) assert.match(screen(id), /<nav class="links"/, id);
  const done = screen('complete');
  assert.ok(done.indexOf('complete-soon') > 0 && done.indexOf('complete-soon') < done.indexOf('stat-rows'), 'before the numbers, not under them');
});
