// PROJECT OBSERVATORY, the game's side (src/game/observatory.js): dormant by default, nothing before a Yes, a whitelist of anonymous numbers, honest words.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { GameObservatory, summaryOf, copy, loadObservatory, localQueueStorage, OBS_KEY, hasAgreed, saveAgreement, AGREE_KEY, TERMS_VERSION } from '../src/game/observatory.js';
import { decompress } from '../observatory/replay/codec.js';
import { handle, resetForTests } from '../observatory/worker/src/handler.js';

const ORIGIN = 'https://sumosizedginger.github.io',
  EP = 'https://obs.example';
const fakeStorage = () => {
  const m = new Map(),
    writes = [];
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => (writes.push(k), m.set(k, v)), removeItem: (k) => m.delete(k), m, writes };
};
function backend() {
  const db = new DatabaseSync(':memory:');
  db.exec(fs.readFileSync('observatory/worker/schema.sql', 'utf8'));
  const mk = (sql) => {
    const st = db.prepare(sql),
      c = (a) => ({ run: async () => ({ meta: { changes: Number(st.run(...a).changes), size_after: 4096 } }), first: async () => st.get(...a) ?? null, all: async () => ({ results: st.all(...a) }) });
    return { bind: (...a) => c(a), ...c([]) };
  };
  const env = { DB: { prepare: mk }, ALLOWED_ORIGINS: ORIGIN },
    calls = [];
  return { db, calls, fetchFn: async (url, init = {}) => (calls.push(url), handle(new Request(url, { ...init, headers: { ...(init.headers || {}), origin: ORIGIN } }), env)) };
}
const ATTEMPT = { map: 'C1M01', difficulty: 'hard', outcome: 'dead', seconds: 123.456, kills: 12, damageTaken: 80, secrets: 1, items: 4, attempt: 2, deathAt: [10, 20], frames: { p50: 8.5, p95: 16.5, p99: 30.5, width: 480 } };
test.beforeEach(() => resetForTests());

test('a build with no endpoint is DORMANT: no screen to ask, no storage write, no request, whatever is called', async () => {
  const st = fakeStorage();
  const o = new GameObservatory({ storage: st, endpoint: '', fetchFn: () => assert.fail('a request was made') });
  assert.equal(o.enabled, false);
  assert.equal(o.needsAsk, false);
  await o.answer(true);
  assert.equal(await o.attempt(ATTEMPT), false);
  o.flush();
  assert.equal(st.writes.length, 0);
});

test('with an endpoint the first run ASKS, and until the player answers nothing is queued, stored or sent', async () => {
  const st = fakeStorage(),
    b = backend();
  const o = new GameObservatory({ storage: st, endpoint: EP, fetchFn: b.fetchFn });
  assert.equal(o.needsAsk, true);
  assert.equal(o.sharing, false);
  assert.equal(await o.attempt(ATTEMPT), false);
  o.flush();
  assert.equal(st.writes.length, 0);
  assert.equal(b.calls.length, 0);
});

test('No: remembered (it does not ask again), sends nothing, ever, and holds no random id', async () => {
  const st = fakeStorage(),
    b = backend();
  const o = new GameObservatory({ storage: st, endpoint: EP, fetchFn: b.fetchFn });
  await o.answer(false);
  assert.equal(await o.attempt(ATTEMPT), false);
  assert.equal(b.calls.length, 0);
  const again = new GameObservatory({ storage: st, endpoint: EP, fetchFn: b.fetchFn });
  assert.equal(again.needsAsk, false);
  assert.equal(again.sharing, false);
  assert.equal(loadObservatory(st).consent.contributor, null);
});

test('Yes: the finished attempt reaches the server as a basic-tier summary of anonymous numbers only', async () => {
  const st = fakeStorage(),
    b = backend();
  const o = new GameObservatory({ storage: st, endpoint: EP, build: 'abc123', fetchFn: b.fetchFn });
  await o.answer(true);
  assert.equal(await o.attempt({ ...ATTEMPT, renderer: 'NVIDIA GeForce RTX', browser: 'Chrome 120', name: 'Joseph', email: 'a@b.c' }), true);
  await o.sdk.flush();
  const row = b.db.prepare('SELECT kind, tier, build, label FROM batches').get();
  assert.deepEqual({ ...row }, { kind: 'summary', tier: 'basic', build: 'abc123', label: 'human' });
  const stored = b.db.prepare('SELECT body FROM batches').get().body;
  const u8 = new Uint8Array(stored),
    nl = u8.indexOf(10);
  const payload = JSON.parse(new TextDecoder().decode(await decompress(u8.slice(nl + 1))));
  assert.equal(payload.map, 'C1M01');
  assert.equal(payload.seconds, 123.46);
  const blob = JSON.stringify(payload) + new TextDecoder().decode(u8.slice(0, nl));
  for (const bad of ['NVIDIA', 'Chrome', 'Joseph', 'a@b.c', 'renderer', 'email']) assert.ok(!blob.includes(bad), `${bad} must never leave the device`);
});

test('summaryOf is a whitelist: unknown fields vanish, junk is clamped, strings are cut to a safe alphabet', () => {
  const s = summaryOf({ map: '<script>C1M01', difficulty: 'nightmare', outcome: 'cheated', seconds: -5, kills: NaN, secret: 'x', userAgent: 'Mozilla', frames: { p50: 1e9 } });
  assert.deepEqual(Object.keys(s).sort(), ['attempt', 'damageTaken', 'deathAt', 'difficulty', 'frames', 'items', 'kills', 'map', 'outcome', 'seconds', 'secrets', 't']);
  assert.equal(s.map, 'scriptC1M01');
  assert.equal(s.difficulty, 'normal');
  assert.equal(s.outcome, 'quit');
  assert.equal(s.seconds, 0);
  assert.equal(s.frames.p50, 1000);
});

test('turning it off later deletes the waiting queue and the random id, and nothing more is sent', async () => {
  const st = fakeStorage(),
    b = backend();
  const o = new GameObservatory({ storage: st, endpoint: EP, fetchFn: async () => new Response('', { status: 503, headers: { 'retry-after': '99999' } }) });
  await o.answer(true);
  await o.attempt(ATTEMPT);
  assert.ok(st.getItem('hushfall.observatory.queue'), 'a failed upload waits in the queue');
  await o.stop();
  assert.equal(st.getItem('hushfall.observatory.queue'), null);
  assert.equal(loadObservatory(st).consent.contributor, null);
  assert.equal(await o.attempt(ATTEMPT), false);
  assert.equal(b.calls.length, 0);
});

test('an unreadable or foreign consent record means "not decided, nothing granted"', () => {
  for (const bad of ['{nope', '{"consent":{"policy":"1999"},"decided":true}', 'null']) {
    const st = fakeStorage();
    st.m.set(OBS_KEY, bad);
    const r = loadObservatory(st);
    assert.equal(r.decided, false);
    assert.equal(r.consent.contributor, null);
  }
});

test('the local queue survives a reload (bytes round-trip through base64)', async () => {
  const st = fakeStorage(),
    q = localQueueStorage(st),
    payload = Uint8Array.from([0, 1, 2, 250, 255]);
  await q.save([{ id: 'a', header: { k: 1 }, payload }]);
  assert.deepEqual([...(await q.load())[0].payload], [...payload]);
});

test('the words: NO PERSONAL DATA IS COLLECTED is the headline, the lists are honest, Yes is the one-click primary, and the page carries them', () => {
  assert.equal(copy.headline, 'NO PERSONAL DATA IS COLLECTED.');
  assert.match(copy.never.join(' '), /IP address/);
  assert.match(copy.honest, /network that delivers a page can see/);
  assert.match(copy.change, /Settings/);
  const html = fs.readFileSync('index.html', 'utf8'),
    ui = fs.readFileSync('src/game/ui.js', 'utf8');
  for (const id of ['screen-observatory', 'obs-headline', 'obs-terms', 'btn-obs-yes', 'btn-obs-no', 'btn-obs-agree', 'btn-obs-decline', 'set-observatory']) assert.ok(html.includes(`id="${id}"`), id);
  assert.match(html, /class="obs-yes"/);
  assert.match(ui, /\$\(ask \? 'btn-obs-yes' : 'btn-obs-agree'\)\.focus\(\)/, 'the agreeing answer has the focus, so Enter is the one-click answer');
  assert.ok(html.indexOf('id="btn-obs-yes"') < html.indexOf('id="btn-obs-no"'));
});

test('main.js asks before the title, only when enabled, and shares only through observatory.attempt', () => {
  const m = fs.readFileSync('src/game/main.js', 'utf8');
  assert.match(m, /if \(!hasAgreed\(storage\) \|\| observatory\.needsAsk\) ui\.show\('observatory'/);
  assert.match(m, /if \(!observatory\.sharing/);
  assert.equal((m.match(/observatory\.attempt\(/g) || []).length, 1);
  assert.match(m, /VITE_OBSERVATORY_URL \|\| ''/, 'dormant unless the build names an endpoint');
});

test('the terms gate: not agreed means asked; agreeing is remembered per terms version; an older version asks again; junk means not agreed', () => {
  const st = fakeStorage();
  assert.equal(hasAgreed(st), false);
  saveAgreement(st, '2026-12-06T10:00:00Z');
  assert.equal(hasAgreed(st), true);
  assert.deepEqual(JSON.parse(st.getItem(AGREE_KEY)), { version: TERMS_VERSION, at: '2026-12-06' }, 'a version and a DAY, nothing else');
  st.setItem(AGREE_KEY, JSON.stringify({ version: 'old', at: '2020-01-01' }));
  assert.equal(hasAgreed(st), false);
  for (const bad of ['{nope', 'null', '5']) (st.m.set(AGREE_KEY, bad), assert.equal(hasAgreed(st), false));
});

test('the two parts are separate: the terms are required, the data choice is not tied to them (declining sharing still lets you play)', () => {
  const m = fs.readFileSync('src/game/main.js', 'utf8'),
    ui = fs.readFileSync('src/game/ui.js', 'utf8');
  assert.match(m, /obsAgree: async \(share\) =>[\s\S]*?saveAgreement\(storage\);[\s\S]*?ui\.show\('title'/, 'both buttons that agree go on to the title');
  assert.match(ui, /btn-obs-no'\)\.onclick = \(\) => this\.h\.obsAgree\(false\)/);
  assert.doesNotMatch(ui, /btn-obs-decline'\)\.onclick[^;]*obsAgree/, 'declining the terms never reaches the title');
  assert.match(copy.termsNote, /NO PERSONAL DATA IS COLLECTED/);
  assert.match(copy.no, /without sharing/);
});
