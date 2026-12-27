// PROJECT OBSERVATORY, the game's side (src/game/observatory.js). The owner, 2026-12-24: anonymous play data is ON by default, with a switch, and no screen stands
// before the title. What makes that fair is held here: nothing on the player's device, no id, nothing that links two runs, every number named, one switch that ends it.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { GameObservatory, summaryOf, copy, loadSharing, smallPrint, OBS_KEY } from '../src/game/observatory.js';
import { NOBODY } from '../observatory/sdk/consent.js';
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
      c = (a) => ({
        run: async () => ({ meta: { changes: Number(st.run(...a).changes), size_after: 4096 } }),
        first: async () => st.get(...a) ?? null,
        all: async () => ({ results: st.all(...a) }),
      });
    return { bind: (...a) => c(a), ...c([]) };
  };
  const env = { DB: { prepare: mk }, ALLOWED_ORIGINS: ORIGIN },
    calls = [];
  return {
    db,
    calls,
    fetchFn: async (url, init = {}) => (calls.push(url), handle(new Request(url, { ...init, headers: { ...(init.headers || {}), origin: ORIGIN } }), env)),
  };
}
const ATTEMPT = {
  map: 'C1M01',
  difficulty: 'hard',
  outcome: 'dead',
  seconds: 123.456,
  kills: 12,
  damageTaken: 80,
  secrets: 1,
  items: 4,
  attempt: 2,
  deathAt: [10, 20],
  frames: { p50: 8.5, p95: 16.5, p99: 30.5, width: 480 },
};
test.beforeEach(() => resetForTests());

/** a batch as the server holds it: its header line and what it unpacks to */
const opened = async (row) => {
  const u8 = new Uint8Array(row.body),
    nl = u8.indexOf(10);
  return { header: JSON.parse(new TextDecoder().decode(u8.slice(0, nl))), payload: JSON.parse(new TextDecoder().decode(await decompress(u8.slice(nl + 1)))) };
};

test('a build with no endpoint is DORMANT: no storage write, no request, whatever is called', async () => {
  const st = fakeStorage();
  const o = new GameObservatory({ storage: st, endpoint: '', fetchFn: () => assert.fail('a request was made') });
  assert.equal(o.enabled, false);
  assert.equal(o.sharing, false);
  await o.share(true);
  assert.equal(o.sharing, false);
  assert.equal(await o.attempt(ATTEMPT), false);
  assert.equal(st.writes.length, 0);
});

test('a new player shares by default: a finished run arrives, and NOTHING is written on their device or asked for before that run', async () => {
  const st = fakeStorage(),
    b = backend();
  const o = new GameObservatory({ storage: st, endpoint: EP, build: 'abc123', fetchFn: b.fetchFn });
  assert.equal(o.sharing, true);
  assert.equal(b.calls.length, 0, 'opening the page sends nothing');
  assert.equal(await o.attempt({ ...ATTEMPT, renderer: 'NVIDIA GeForce RTX', browser: 'Chrome 120', name: 'Ines', email: 'a@b.c' }), true);
  await o.sdk.flush();
  const row = b.db.prepare('SELECT * FROM batches').get();
  assert.deepEqual([row.kind, row.tier, row.build, row.label], ['summary', 'basic', 'abc123', 'human']);
  const { header, payload } = await opened(row);
  assert.equal(payload.map, 'C1M01');
  assert.equal(payload.seconds, 123.46);
  for (const bad of ['NVIDIA', 'Chrome', 'Ines', 'a@b.c', 'renderer', 'email'])
    assert.ok(!JSON.stringify([header, payload]).includes(bad), `${bad} must never leave the device`);
  assert.deepEqual(st.writes, []);
});

test('nobody is behind the numbers: two runs of one player share nothing that could link them', async () => {
  const b = backend(),
    o = new GameObservatory({ storage: fakeStorage(), endpoint: EP, fetchFn: b.fetchFn });
  for (let i = 0; i < 2; i++) (await o.attempt(ATTEMPT), await o.sdk.flush());
  const rows = b.db.prepare('SELECT * FROM batches').all();
  assert.equal(rows.length, 2);
  assert.deepEqual(
    rows.map((r) => [r.contributor, r.seq]),
    [
      [NOBODY, 0],
      [NOBODY, 0],
    ],
  );
  assert.notEqual(rows[0].session, rows[1].session);
});

test('the switch: off is remembered, throws away what was waiting, and nothing is sent again; on again works', async () => {
  const st = fakeStorage(),
    b = backend();
  let up = false;
  const fetchFn = (u, i) => (up ? b.fetchFn(u, i) : Promise.reject(new Error('no network')));
  const o = new GameObservatory({ storage: st, endpoint: EP, fetchFn });
  await o.attempt(ATTEMPT);
  await o.sdk.flush();
  assert.equal(o.sdk.queue.size, 1, 'a failed upload waits, in memory only');
  assert.deepEqual(st.writes, []);
  await o.share(false);
  up = true;
  assert.equal(o.sdk.queue.size, 0);
  assert.equal(await o.attempt(ATTEMPT), false);
  await o.sdk.flush();
  const again = new GameObservatory({ storage: st, endpoint: EP, fetchFn });
  assert.equal(again.sharing, false, 'remembered after a reload');
  assert.equal(await again.attempt(ATTEMPT), false);
  assert.equal(b.calls.length, 0);
  await again.share(true);
  assert.equal(await again.attempt(ATTEMPT), true);
});

test('an answer given to the old first screen still stands: a No stays off, a Yes stays on and loses its id; what cannot be read may have been a No', () => {
  const old = (decided, basic) =>
    JSON.stringify({ consent: { policy: '2026-12-05.1', tiers: { basic }, contributor: basic ? 'c_0123456789abcdef' : null }, decided });
  const start = (v) => {
    const st = fakeStorage();
    st.m.set(OBS_KEY, v).set('hushfall.agreement', '{}').set('hushfall.observatory.queue', '[]');
    return [new GameObservatory({ storage: st, endpoint: EP, fetchFn: () => assert.fail('a request was made') }), st];
  };
  assert.equal(start(old(true, false))[0].sharing, false);
  assert.equal(start(old(true, false).replace('2026-12-05.1', '1999'))[0].sharing, false, 'a No under any older policy is a No');
  const [yes, st] = start(old(true, true));
  assert.equal(yes.sharing, true);
  assert.deepEqual([...st.m], [[OBS_KEY, '{"share":true}']], 'the random id, the old agreement and the old queue are gone from the device');
  for (const bad of ['{nope', 'null', '5', '{}']) assert.equal(start(bad)[0].sharing, false, bad);
  assert.equal(
    loadSharing({
      getItem: () => {
        throw new Error('blocked');
      },
    }),
    false,
  );
});

test('summaryOf is a whitelist: unknown fields vanish, junk is clamped, strings are cut to a safe alphabet', () => {
  const s = summaryOf({
    map: '<script>C1M01',
    difficulty: 'nightmare',
    outcome: 'cheated',
    seconds: -5,
    kills: NaN,
    secret: 'x',
    userAgent: 'Mozilla',
    frames: { p50: 1e9 },
  });
  assert.deepEqual(Object.keys(s).sort(), [
    'attempt',
    'damageTaken',
    'deathAt',
    'difficulty',
    'frames',
    'items',
    'kills',
    'map',
    'outcome',
    'seconds',
    'secrets',
    't',
  ]);
  assert.equal(s.map, 'scriptC1M01');
  assert.equal(s.difficulty, 'normal');
  assert.equal(s.outcome, 'quit');
  assert.equal(s.seconds, 0);
  assert.equal(s.frames.p50, 1000);
});

test('every number that is sent is named on the page, and the promises are there', () => {
  const said = copy.sent.join(' | ');
  const named = {
    map: /which level/,
    difficulty: /difficulty/,
    attempt: /which try/,
    outcome: /how it ended/,
    seconds: /how long/,
    deathAt: /where on the map you died/,
    kills: /kills/,
    damageTaken: /damage taken/,
    secrets: /secrets/,
    items: /supplies/,
    frames: /frame times and picture width/,
  };
  const fields = Object.keys(summaryOf(ATTEMPT)).filter((k) => k !== 't');
  assert.deepEqual(fields.sort(), Object.keys(named).sort(), 'a new field needs its words here first');
  for (const [k, re] of Object.entries(named)) assert.match(said, re, k);
  assert.match(said, /the web version of the game, and when it arrived/);
  assert.equal(copy.headline, 'NO PERSONAL DATA IS COLLECTED.');
  assert.match(copy.never.join(' '), /IP address.*links one run/);
  assert.match(copy.honest, /network that delivers a page can see/);
  assert.match(copy.lead, /on unless you switch it off/);
});

test('no wall: the title is the first screen, and it says plainly that data is shared, right where a game is started', () => {
  const main = fs.readFileSync('src/game/main.js', 'utf8'),
    html = fs.readFileSync('index.html', 'utf8'),
    title = html.slice(html.indexOf('id="screen-title"'), html.indexOf('id="testers-box"'));
  assert.match(main, /resize\(\);\r?\nui\.show\('title'/);
  assert.doesNotMatch(main + html, /hasAgreed|needsAsk|do not agree/);
  assert.ok(title.indexOf('id="btn-hard"') < title.indexOf('id="small-print"') && title.indexOf('id="small-print"') < title.indexOf('id="btn-record-title"'));
  assert.match(smallPrint(true, true), /accept the terms.*sends anonymous play data/);
  assert.match(smallPrint(true, false), /accept the terms.*off/);
  assert.doesNotMatch(smallPrint(false, false), /data/, 'a build that sends nothing does not talk about it');
  for (const id of ['screen-terms', 'terms-list', 'terms-sent', 'terms-never', 'terms-share', 'btn-terms', 'btn-terms-back', 'set-observatory'])
    assert.ok(html.includes(`id="${id}"`), id);
});

test('main.js shares only through observatory.attempt, and only in a build that names an endpoint', () => {
  const m = fs.readFileSync('src/game/main.js', 'utf8');
  assert.match(m, /if \(!observatory\.sharing/);
  assert.equal((m.match(/observatory\.attempt\(/g) || []).length, 1);
  assert.match(m, /VITE_OBSERVATORY_URL \|\| ''/);
});
