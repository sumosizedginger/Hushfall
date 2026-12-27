// PROJECT OBSERVATORY, phase 2 (SDK core): consent, the bounded queue, the uploader, and the whole path client -> Worker -> D1 in node.
// The hard rules attacked here: no consent means no request and no storage; withdrawal and narrowing stop sending; failures never storm and never throw.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { emptyConsent, grant, withdraw, withdrawTier, tierFor, POLICY } from '../observatory/sdk/consent.js';
import { Queue, memoryStorage } from '../observatory/sdk/queue.js';
import { Uploader } from '../observatory/sdk/uploader.js';
import { Observatory } from '../observatory/sdk/index.js';
import { handle, resetForTests } from '../observatory/worker/src/handler.js';

const ORIGIN = 'https://sumosizedginger.github.io',
  EP = 'https://obs.example',
  SCHEMA = fs.readFileSync('observatory/worker/schema.sql', 'utf8');
const NOFETCH = () => {
  throw new Error('a request was made without consent');
};
const bytes = (n, v = 7) => new Uint8Array(n).fill(v);
const mk = (over = {}) => new Observatory({ game: 'hushfall', build: 'test123', endpoint: EP, storage: memoryStorage(), fetchFn: NOFETCH, ...over });
function workerFetch() {
  const db = new DatabaseSync(':memory:');
  db.exec(SCHEMA);
  const mkStmt = (sql) => {
    const st = db.prepare(sql),
      c = (a) => ({
        run: async () => ({ meta: { changes: Number(st.run(...a).changes), size_after: 4096 } }),
        first: async () => st.get(...a) ?? null,
        all: async () => ({ results: st.all(...a) }),
      });
    return { bind: (...a) => c(a), ...c([]) };
  };
  const env = { DB: { prepare: mkStmt }, ALLOWED_ORIGINS: ORIGIN };
  const calls = [];
  const fetchFn = async (url, init = {}) => {
    calls.push({ url, init });
    return handle(new Request(url, { ...init, headers: { ...(init.headers || {}), origin: ORIGIN } }), env);
  };
  return { db, env, fetchFn, calls };
}
test.beforeEach(() => resetForTests());

test('consent defaults to nothing, and nothing can be sent, queued or even asked of the network', async () => {
  const o = mk();
  assert.deepEqual(o.consent.tiers, { basic: false, research: false, commercial: false });
  for (const k of ['summary', 'recording', 'perf', 'error']) assert.equal(await o.record(k, bytes(10)), false);
  assert.equal(o.queue.size, 0);
  const r = await o.flush(); // NOFETCH throws if the SDK makes any request, config fetch included
  assert.equal(r.state, 'empty');
});

test('tiers: basic carries summaries only; research adds recordings; commercial is not grantable unless offered, and needs research', () => {
  const rnd = () => new Uint8Array(8).fill(171);
  let c = grant(emptyConsent(), ['basic'], { randomBytes: rnd });
  assert.equal(tierFor(c, 'summary'), 'basic');
  assert.equal(tierFor(c, 'recording'), null);
  assert.match(c.contributor, /^c_[0-9a-f]{16}$/);
  c = grant(c, ['research'], { randomBytes: rnd });
  assert.equal(tierFor(c, 'recording'), 'research');
  assert.throws(() => grant(c, ['commercial'], { randomBytes: rnd }), /not offered/);
  assert.throws(
    () => grant(grant(emptyConsent(), ['basic'], { randomBytes: rnd }), ['commercial'], { commercialOffered: true, randomBytes: rnd }),
    /needs research/,
  );
  const com = grant(c, ['commercial'], { commercialOffered: true, randomBytes: rnd });
  assert.equal(tierFor(com, 'recording'), 'commercial', 'the highest granted tier that may carry the kind');
  assert.equal(tierFor(withdrawTier(com, 'research'), 'recording'), null, 'withdrawing research also withdraws commercial');
});

test('withdrawal forgets the contributor id and a later grant makes a new, unlinked one', () => {
  let n = 0;
  const rnd = () => new Uint8Array(8).fill(++n);
  const a = grant(emptyConsent(), ['basic'], { randomBytes: rnd }),
    gone = withdraw(a),
    b = grant(gone, ['basic'], { randomBytes: rnd });
  assert.equal(gone.contributor, null);
  assert.notEqual(a.contributor, b.contributor);
});

test('a consent record from another policy version grants nothing', () => {
  const c = { ...grant(emptyConsent(), ['basic', 'research'], { randomBytes: () => new Uint8Array(8) }), policy: '1999-01-01.0' };
  assert.equal(tierFor(c, 'summary'), null);
});

test('end to end: client -> Worker -> D1. The right rows arrive with the right tiers; a second flush sends nothing', async () => {
  const w = workerFetch(),
    o = mk({ fetchFn: w.fetchFn });
  await o.setConsent(grant(emptyConsent(), ['basic', 'research']));
  assert.equal(await o.record('summary', bytes(40), { events: 5 }), true);
  assert.equal(await o.record('recording', bytes(3000), { events: 1200 }), true);
  const r = await o.flush();
  assert.equal(r.sent, 2, JSON.stringify(r));
  const rows = w.db.prepare('SELECT kind, tier, label, game, build, events, len FROM batches ORDER BY kind').all();
  assert.deepEqual(
    rows.map((x) => [x.kind, x.tier, x.label, x.events, x.len]),
    [
      ['recording', 'research', 'human', 1200, 3000],
      ['summary', 'research', 'human', 5, 40],
    ],
  );
  const before = w.calls.length;
  assert.equal((await o.flush()).state, 'empty');
  assert.equal(w.calls.length, before, 'nothing more sent');
  assert.equal(o.queue.size, 0);
});

test('revoked consent: queued data is dropped, not sent, and the queue is emptied at once', async () => {
  let called = 0;
  const o = mk({ fetchFn: async () => (called++, new Response('{}', { status: 200 })) });
  await o.setConsent(grant(emptyConsent(), ['basic', 'research']));
  await o.record('summary', bytes(10));
  await o.record('recording', bytes(10));
  assert.equal(o.queue.size, 2);
  await o.withdraw();
  assert.equal(o.queue.size, 0);
  assert.equal((await o.flush()).state, 'empty');
  assert.equal(called, 0);
});

test('narrowed consent between queueing and sending: what the player no longer allows is dropped at send time', async () => {
  const w = workerFetch(),
    o = mk({ fetchFn: w.fetchFn });
  await o.setConsent(grant(emptyConsent(), ['basic', 'research']));
  await o.record('recording', bytes(100));
  await o.record('summary', bytes(10));
  await o.setConsent(withdrawTier(o.consent, 'research')); // basic stays
  const r = await o.flush();
  assert.equal(r.sent, 1);
  assert.equal(r.dropped, 1);
  const rows = w.db.prepare('SELECT kind, tier FROM batches').all();
  assert.deepEqual(
    rows.map((x) => [x.kind, x.tier]),
    [['summary', 'basic']],
    'the summary is relabelled down to the tier now held',
  );
});

test('the server says 503 + Retry-After: ONE request, then nothing for the whole pause, however often the game asks', async () => {
  let calls = 0;
  const q = new Queue(memoryStorage()),
    c = grant(emptyConsent(), ['basic']);
  const header = {
    v: 1,
    game: 'hushfall',
    build: 't',
    kind: 'summary',
    tier: 'basic',
    policy: POLICY,
    contributor: c.contributor,
    session: 's_0000000000000000',
    seq: 0,
    label: 'human',
    partial: false,
    events: 0,
  };
  await q.push({ id: '00000000-0000-4000-8000-000000000001', header, payload: bytes(5) });
  let t = 1e12;
  const up = new Uploader({
    endpoint: EP,
    queue: q,
    getConsent: () => c,
    now: () => t,
    fetchFn: async () => (calls++, new Response('{}', { status: 503, headers: { 'retry-after': '600' } })),
  });
  for (let i = 0; i < 200; i++) await up.flush();
  assert.equal(calls, 1, 'no retry storm');
  assert.equal(q.size, 1, 'the batch is kept for later');
  t += 601e3;
  await up.flush();
  assert.equal(calls, 2, 'after the pause it tries again');
});

test('network failures back off exponentially with jitter, reuse the SAME batch id, and end uploading after 5 in a row; nothing throws', async () => {
  const ids = [],
    times = [];
  let t = 1e12;
  const q = new Queue(memoryStorage()),
    c = grant(emptyConsent(), ['basic']);
  const header = {
    v: 1,
    game: 'hushfall',
    build: 't',
    kind: 'summary',
    tier: 'basic',
    policy: POLICY,
    contributor: c.contributor,
    session: 's_0000000000000000',
    seq: 0,
    label: 'human',
    partial: false,
    events: 0,
  };
  await q.push({ id: '00000000-0000-4000-8000-000000000002', header, payload: bytes(5) });
  const up = new Uploader({
    endpoint: EP,
    queue: q,
    getConsent: () => c,
    now: () => t,
    random: () => 0.5,
    maxAttempts: 99,
    fetchFn: async (u, init) => {
      ids.push(init.headers['x-obs-batch']);
      times.push(t);
      throw new TypeError('network down');
    },
  });
  for (let i = 0; i < 400; i++) {
    await up.flush();
    t += 1000;
  }
  assert.equal(ids.length, 5, 'five failures end it for this page load');
  assert.equal(new Set(ids).size, 1, 'the same batch id on every retry (the server dedupes)');
  const gaps = times.slice(1).map((x, i) => x - times[i]);
  assert.ok(
    gaps.every((g, i) => i === 0 || g > gaps[i - 1]),
    `gaps grow: ${gaps}`,
  );
  assert.equal((await up.flush()).state, 'dead');
});

test('a 4xx the server means (400, 403, 413) is dropped and never retried', async () => {
  for (const status of [400, 403, 413]) {
    let calls = 0;
    const q = new Queue(memoryStorage()),
      c = grant(emptyConsent(), ['basic']),
      header = {
        v: 1,
        game: 'hushfall',
        build: 't',
        kind: 'summary',
        tier: 'basic',
        policy: POLICY,
        contributor: c.contributor,
        session: 's_0000000000000000',
        seq: 0,
        label: 'human',
        partial: false,
        events: 0,
      };
    await q.push({ id: '00000000-0000-4000-8000-000000000003', header, payload: bytes(5) });
    const up = new Uploader({ endpoint: EP, queue: q, getConsent: () => c, fetchFn: async () => (calls++, new Response('{}', { status })) });
    for (let i = 0; i < 5; i++) await up.flush();
    assert.equal(calls, 1, `status ${status}`);
    assert.equal(q.size, 0);
  }
});

test('the server kill switch is obeyed: /v1/config says collection false, so nothing is sent', async () => {
  const w = workerFetch();
  w.db.prepare("UPDATE config SET value = 'off' WHERE key = 'collection'").run();
  const o = mk({ fetchFn: w.fetchFn });
  await o.setConsent(grant(emptyConsent(), ['basic']));
  await o.record('summary', bytes(10));
  const r = await o.flush();
  assert.equal(r.state, 'paused');
  assert.equal(w.db.prepare('SELECT COUNT(*) AS n FROM batches').get().n, 0);
  assert.equal(w.calls.filter((c) => c.url.endsWith('/v1/batch')).length, 0, 'no batch request after the stop');
});

test('server sampling: recordingSample 0 means recordings are not even queued; summaries still are', async () => {
  const o = mk({ fetchFn: async () => new Response(JSON.stringify({ collection: true, recordingSample: 0 }), { status: 200 }) });
  await o.setConsent(grant(emptyConsent(), ['basic', 'research']));
  await o.uploader.refreshConfig();
  assert.equal(await o.record('recording', bytes(10)), false);
  assert.equal(await o.record('summary', bytes(10)), true);
});

test('the queue is bounded in count and bytes (oldest evicted), refuses a single oversize entry, and survives a storage that throws', async () => {
  const q = new Queue(memoryStorage(), { maxEntries: 3, maxBytes: 100 });
  for (let i = 0; i < 6; i++) await q.push({ id: String(i), header: {}, payload: bytes(20) });
  assert.deepEqual(
    q.entries.map((e) => e.id),
    ['3', '4', '5'],
  );
  assert.equal(await q.push({ id: 'big', header: {}, payload: bytes(500) }), false);
  const bad = new Queue({
    load: async () => {
      throw new Error('boom');
    },
    save: async () => {
      throw new Error('quota');
    },
  });
  assert.equal(await bad.push({ id: 'x', header: {}, payload: bytes(5) }), true, 'no throw into the game');
});

test('overhead: recording with no consent is nearly free, and with consent stays well under a millisecond a call (printed)', async () => {
  const off = mk(),
    on = mk();
  await on.setConsent(grant(emptyConsent(), ['basic']));
  let t0 = performance.now();
  for (let i = 0; i < 20000; i++) await off.record('summary', bytes(8));
  const msOff = (performance.now() - t0) / 20000;
  t0 = performance.now();
  for (let i = 0; i < 2000; i++) await on.record('summary', bytes(64));
  const msOn = (performance.now() - t0) / 2000;
  console.log(`  record() per call: no consent ${(msOff * 1000).toFixed(2)} us, with consent (memory queue) ${(msOn * 1000).toFixed(1)} us`);
  assert.ok(msOff < 0.05, `no-consent path ${msOff} ms`);
  assert.ok(msOn < 1, `consented path ${msOn} ms`);
});
