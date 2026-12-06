// PROJECT OBSERVATORY, phase 3: the ingestion Worker, run in node against node:sqlite as a stand-in for D1 (same SQL, the schema the real database gets).
// These are the adversarial cases of design/observatory/SECURITY_AND_THREAT_MODEL.md. Nothing here touches the network or a Cloudflare account.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { handle, resetForTests, validateHeader } from '../observatory/worker/src/handler.js';
import { ACCEPTED_POLICIES } from '../observatory/contracts/version.js';

const ORIGIN = 'https://sumosizedginger.github.io',
  SCHEMA = fs.readFileSync('observatory/worker/schema.sql', 'utf8'),
  NOW = Date.UTC(2026, 11, 6, 12, 0, 0);
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
let seq = 0;
const uuid = () => `00000000-0000-4000-8000-${String(++seq).padStart(12, '0')}`;

function makeEnv({ sizeAfter = null, failing = false } = {}) {
  const db = new DatabaseSync(':memory:');
  db.exec(SCHEMA);
  const mk = (sql) => {
    const st = db.prepare(sql);
    const call = (args) => ({
      run: async () => {
        if (failing) throw new Error('D1_ERROR: internal secret detail');
        const r = st.run(...args);
        return { meta: { changes: Number(r.changes), size_after: sizeAfter ?? 4096 } };
      },
      first: async () => {
        if (failing) throw new Error('D1_ERROR: internal secret detail');
        return st.get(...args) ?? null;
      },
      all: async () => {
        if (failing) throw new Error('D1_ERROR: internal secret detail');
        return { results: st.all(...args) };
      },
    });
    return { bind: (...a) => call(a), ...call([]) };
  };
  return { raw: db, DB: { prepare: mk }, ALLOWED_ORIGINS: ORIGIN };
}
const changes = (env) => Number(env.raw.prepare('SELECT total_changes() AS n').get().n);
const count = (env, t = 'batches') => Number(env.raw.prepare(`SELECT COUNT(*) AS n FROM ${t}`).get().n);
const setCfg = (env, k, v) => env.raw.prepare('UPDATE config SET value = ? WHERE key = ?').run(v, k);

const goodHeader = (o = {}) => ({
  v: 1, game: 'hushfall', build: 'abc1234', kind: 'summary', tier: 'basic', policy: ACCEPTED_POLICIES[0],
  contributor: 'c_0123456789abcdef', session: 's_fedcba9876543210', seq: 0, label: 'test', partial: false, events: 3, ...o,
});
async function batch({ header = goodHeader(), payload = new Uint8Array([1, 2, 3, 4, 5]), raw = null, id = uuid(), tamper = {}, origin = ORIGIN, type = 'application/octet-stream', method = 'POST', path = '/v1/batch' } = {}) {
  const head = new TextEncoder().encode(JSON.stringify(header) + '\n'),
    body = raw ?? new Uint8Array([...head, ...payload]),
    sha = hex(await crypto.subtle.digest('SHA-256', body)),
    h = { 'content-type': type, 'x-obs-batch': id, 'x-obs-sha256': sha, 'x-obs-len': String(body.length), ...tamper };
  if (origin) h.origin = origin;
  return { body, id, req: new Request('https://obs.example' + path, { method, headers: h, body: method === 'POST' ? body : undefined }) };
}
const send = async (env, opts, now = NOW) => {
  const b = await batch(opts),
    res = await handle(b.req, env, now),
    json = res.status === 204 ? null : await res.json();
  return { res, json, id: b.id, body: b.body };
};
test.beforeEach(() => resetForTests());

test('a valid summary is accepted, stored exactly as received, and costs two rows written', async () => {
  const env = makeEnv(),
    before = changes(env),
    r = await send(env, {});
  assert.equal(r.res.status, 200);
  assert.deepEqual(r.json, { ok: true });
  assert.equal(changes(env) - before, 2, 'one batch row + one budget row: the unit the zero-budget policy is built on');
  const row = env.raw.prepare('SELECT * FROM batches').get();
  assert.deepEqual(new Uint8Array(row.body), r.body);
  assert.equal(row.tier, 'basic');
  assert.equal(row.received_day, '2026-12-06');
  assert.equal(r.res.headers.get('access-control-allow-origin'), ORIGIN);
});

test('a retried upload is idempotent: same id twice stores one row and counts once', async () => {
  const env = makeEnv(),
    id = uuid(),
    a = await send(env, { id }),
    b = await send(env, { id });
  assert.equal(a.res.status, 200);
  assert.deepEqual(b.json, { ok: true, dup: true });
  assert.equal(count(env), 1);
  assert.equal(env.raw.prepare('SELECT batches FROM budget').get().batches, 1);
});

test('a reused batch id with a different body never overwrites the first', async () => {
  const env = makeEnv(),
    id = uuid();
  await send(env, { id, payload: new Uint8Array([9, 9, 9]) });
  const second = await send(env, { id, payload: new Uint8Array([7, 7, 7, 7]) });
  assert.equal(second.json.dup, true);
  const row = env.raw.prepare('SELECT len FROM batches').get();
  assert.equal(row.len, 3);
});

test('a wrong checksum or length is refused and nothing is stored', async () => {
  const env = makeEnv();
  const sha = await send(env, { tamper: { 'x-obs-sha256': '0'.repeat(64) } }),
    len = await send(env, { tamper: { 'x-obs-len': '3' } }),
    junk = await send(env, { tamper: { 'x-obs-sha256': 'zz' } });
  assert.equal(sha.json.error, 'checksum');
  assert.equal(len.json.error, 'length_mismatch');
  assert.equal(junk.json.error, 'checksum');
  assert.equal(count(env), 0);
  assert.equal(count(env, 'budget'), 0, 'a refused request spends no budget');
});

test('an oversized body is refused: by Content-Length, and when the length is a lie or absent', async () => {
  const env = makeEnv(),
    big = new Uint8Array(300 * 1024),
    r1 = await send(env, { payload: big });
  assert.equal(r1.res.status, 413);
  // a stream with no Content-Length that runs past the cap: it is cut off while reading, never held whole
  let sent = 0;
  const stream = new ReadableStream({
    pull(c) {
      c.enqueue(new Uint8Array(64 * 1024));
      if (++sent > 40) c.close();
    },
  });
  const req = new Request('https://obs.example/v1/batch', { method: 'POST', body: stream, duplex: 'half', headers: { 'content-type': 'application/octet-stream', origin: ORIGIN, 'x-obs-batch': uuid(), 'x-obs-sha256': '0'.repeat(64), 'x-obs-len': '1' } });
  const res = await handle(req, env, NOW);
  assert.equal(res.status, 413);
  assert.ok(sent < 10, `the reader stopped early (${sent} chunks), it did not drain 2.5 MB`);
  assert.equal(count(env), 0);
});

test('malformed headers are refused: missing newline, not JSON, too large, not an object, unknown field', async () => {
  const env = makeEnv(),
    enc = (s) => new TextEncoder().encode(s),
    cases = {
      no_newline: enc('{"v":1}'),
      not_json: enc('{nope\nxx'),
      big_header: enc(JSON.stringify({ ...goodHeader(), build: 'a'.repeat(5000) }) + '\npayload'),
      array: enc('[1,2,3]\npayload'),
      extra: enc(JSON.stringify({ ...goodHeader(), ip: '1.2.3.4' }) + '\npayload'),
    };
  for (const [name, raw] of Object.entries(cases)) {
    const r = await send(env, { raw });
    assert.equal(r.res.status, 400, name);
    assert.equal(r.json.ok, false, name);
  }
  assert.equal(count(env), 0);
});

test('every header field is checked; strings that look like SQL are rejected by the field rules, and the tables survive', async () => {
  const env = makeEnv(),
    evil = ["x'; DROP TABLE batches;--", '../../etc/passwd', '<script>', 'a'.repeat(300)];
  for (const f of ['game', 'build', 'contributor', 'session']) for (const v of evil) assert.ok(validateHeader(goodHeader({ [f]: v })), `${f}=${v.slice(0, 12)}`);
  assert.ok(validateHeader(goodHeader({ kind: 'recording; DROP' })));
  assert.ok(validateHeader(goodHeader({ seq: -1 })));
  assert.ok(validateHeader(goodHeader({ seq: 1.5 })));
  assert.ok(validateHeader(goodHeader({ partial: 'yes' })));
  assert.ok(validateHeader(goodHeader({ label: 'person' })));
  assert.equal(validateHeader(goodHeader()), null);
  const r = await send(env, { header: goodHeader({ build: "x'; DROP TABLE batches;--" }) });
  assert.equal(r.res.status, 400);
  assert.equal(count(env, 'config') > 0, true);
  assert.equal(env.raw.prepare("SELECT name FROM sqlite_master WHERE name = 'batches'").all().length, 1);
});

test('consent tiers: a recording needs research or commercial; commercial is refused until the owner enables it', async () => {
  const env = makeEnv();
  assert.equal((await send(env, { header: goodHeader({ kind: 'recording', tier: 'basic' }) })).json.error, 'tier_not_allowed_for_kind');
  assert.equal((await send(env, { header: goodHeader({ kind: 'recording', tier: 'research' }) })).res.status, 200);
  const off = await send(env, { header: goodHeader({ tier: 'commercial' }) });
  assert.equal(off.res.status, 403);
  assert.equal(off.json.error, 'tier_disabled');
  setCfg(env, 'commercialEnabled', '1');
  const on = await send(env, { header: goodHeader({ tier: 'commercial' }) }, NOW + 20000); // past the 15 s config cache
  assert.equal(on.res.status, 200);
  assert.equal((await send(env, { header: goodHeader({ tier: 'everything' }) })).json.error, 'bad_tier');
  assert.equal((await send(env, { header: goodHeader({ policy: '1999-01-01.0' }) })).json.error, 'policy_not_accepted');
});

test('origin: a wrong or missing Origin is refused, a preflight answers only for the allowed site', async () => {
  const env = makeEnv();
  assert.equal((await send(env, { origin: 'https://evil.example' })).res.status, 403);
  assert.equal((await send(env, { origin: null })).res.status, 403);
  env.ALLOW_NO_ORIGIN = '1';
  assert.equal((await send(env, { origin: null })).res.status, 200, 'the test switch, off by default');
  const ok = await handle(new Request('https://obs.example/v1/batch', { method: 'OPTIONS', headers: { origin: ORIGIN } }), env, NOW),
    no = await handle(new Request('https://obs.example/v1/batch', { method: 'OPTIONS', headers: { origin: 'https://evil.example' } }), env, NOW);
  assert.equal(ok.status, 204);
  assert.equal(ok.headers.get('access-control-allow-origin'), ORIGIN);
  assert.equal(no.status, 403);
  assert.equal(no.headers.get('access-control-allow-origin'), null);
});

test('the kill switch: collection off refuses every batch with 503 and Retry-After, /v1/config says so, and turning it back on works', async () => {
  const env = makeEnv();
  assert.equal((await send(env, {})).res.status, 200);
  setCfg(env, 'collection', 'off');
  const r = await send(env, {}, NOW + 20000);
  assert.equal(r.res.status, 503);
  assert.equal(r.json.error, 'collection_off');
  assert.ok(Number(r.res.headers.get('retry-after')) >= 60);
  const cfg = await (await handle(new Request('https://obs.example/v1/config', { headers: { origin: ORIGIN } }), env, NOW + 20000)).json();
  assert.equal(cfg.collection, false);
  assert.equal(cfg.recordingSample, 0);
  setCfg(env, 'collection', 'on');
  assert.equal((await send(env, {}, NOW + 40000)).res.status, 200);
});

test('the daily cap is enforced in the statement: the cap+1th batch is refused and the counter stops at the cap', async () => {
  const env = makeEnv();
  setCfg(env, 'dailyBatchCap', '3');
  for (let i = 0; i < 3; i++) assert.equal((await send(env, {})).res.status, 200);
  const over = await send(env, {});
  assert.equal(over.res.status, 503);
  assert.equal(over.json.error, 'daily_budget');
  assert.equal(env.raw.prepare('SELECT batches FROM budget').get().batches, 3);
  assert.equal(count(env), 3);
  // the next UTC day starts a fresh row
  assert.equal((await send(env, {}, NOW + 86400e3)).res.status, 200);
});

test('degradation: recordings stop at 80% of the cap while summaries continue; /v1/config sampling falls as the day fills', async () => {
  const env = makeEnv();
  setCfg(env, 'dailyBatchCap', '10');
  const cfgAt = async () => (await (await handle(new Request('https://obs.example/v1/config', { headers: { origin: ORIGIN } }), env, NOW)).json()).recordingSample;
  assert.equal(await cfgAt(), 1);
  for (let i = 0; i < 6; i++) await send(env, {});
  const mid = await cfgAt();
  assert.ok(mid < 1 && mid >= 0.1, `sampling reduced at 60%: ${mid}`);
  for (let i = 0; i < 2; i++) await send(env, {});
  assert.equal(await cfgAt(), 0);
  const rec = await send(env, { header: goodHeader({ kind: 'recording', tier: 'research' }) });
  assert.equal(rec.res.status, 503);
  assert.equal(rec.json.error, 'recordings_paused');
  assert.equal((await send(env, {})).res.status, 200, 'summaries still go through');
});

test('a full database refuses everything for an hour and then recovers', async () => {
  const env = makeEnv({ sizeAfter: 5e9 });
  assert.equal((await send(env, {})).res.status, 200);
  const r = await send(env, {});
  assert.equal(r.res.status, 503);
  assert.equal(r.json.error, 'storage_full');
  const later = await send(env, {}, NOW + 3601e3);
  assert.equal(later.res.status, 200);
});

test('a database failure is a plain 503: no internal text leaks, nothing is half-written', async () => {
  const env = makeEnv({ failing: true }),
    r = await send(env, {});
  assert.equal(r.res.status, 503);
  assert.ok(!JSON.stringify(r.json).includes('secret'), 'no database detail in the response');
});

test('wrong methods, paths and content types are refused', async () => {
  const env = makeEnv();
  assert.equal((await send(env, { method: 'POST', path: '/v1/other' })).res.status, 404);
  assert.equal((await send(env, { type: 'text/plain' })).res.status, 415);
  const get = await handle(new Request('https://obs.example/v1/batch', { headers: { origin: ORIGIN } }), env, NOW);
  assert.equal(get.status, 404);
});

test('a session that floods one isolate is cut off at 400 batches (best effort; the real limit is the daily cap)', async () => {
  const env = makeEnv();
  let last;
  for (let i = 0; i < 401; i++) last = await send(env, {});
  assert.equal(last.res.status, 429);
});

test('privacy by construction: the schema has no address, user-agent or location column, and the handler never reads those headers', () => {
  const cols = env0().raw.prepare("SELECT name FROM pragma_table_info('batches')").all().map((c) => c.name);
  for (const bad of ['ip', 'addr', 'ua', 'agent', 'country', 'city', 'lat', 'lon']) assert.ok(!cols.some((c) => c.includes(bad)), `column like ${bad}`);
  const src = fs.readFileSync('observatory/worker/src/handler.js', 'utf8');
  assert.ok(!/cf-connecting-ip|x-forwarded-for|user-agent|request\.cf|console\./i.test(src), 'no IP, user agent, geolocation or logging in the handler');
});
const env0 = () => makeEnv();
