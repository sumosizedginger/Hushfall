// PROJECT OBSERVATORY: the ingestion Worker's logic, written against plain Request/Response and a D1-shaped `env.DB`, so node tests can run it
// on node:sqlite. The Worker validates only the ENVELOPE (a small header, size, checksum, the consent tier) and stores the batch exactly as it
// arrived. It never unpacks a recording (10 ms of CPU on the free plan), never reads or stores an IP address or user agent, and never logs a request.
// Assume every request is forged: the Origin check below filters honest mistakes, it is not authentication (design/observatory/SECURITY_AND_THREAT_MODEL.md).
import { ACCEPTED_POLICIES, TIERS, KINDS, LABELS, TIERS_FOR_KIND, LIMITS, CONTRACT_VERSION } from '../../contracts/version.js';

const MAX_BODY = LIMITS.batchBytes + LIMITS.headerBytes + 16;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const HEADER_KEYS = new Set(['v', 'game', 'build', 'kind', 'tier', 'policy', 'contributor', 'session', 'seq', 'label', 'partial', 'events']);
const dec = new TextDecoder('utf-8', { fatal: true });

// best-effort, per isolate: a session that sends far more than a real one is cut off. Real limits are the daily budget in D1.
const sessions = new Map();
let configCache = { at: 0, db: null, value: null },
  fullUntil = 0;

const retryAfter = (now) => Math.max(60, 86400 - (Math.floor(now / 1000) % 86400));
const day = (now) => new Date(now).toISOString().slice(0, 10);

function reply(request, env, status, body, extra = {}) {
  const origin = request.headers.get('origin'),
    allowed = (env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean),
    h = { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...extra };
  if (origin && allowed.includes(origin)) {
    h['access-control-allow-origin'] = origin;
    h['vary'] = 'Origin';
  }
  return new Response(body == null ? null : JSON.stringify(body), { status, headers: h });
}
const fail = (request, env, status, error, extra) => reply(request, env, status, { ok: false, error }, extra);

async function config(env, now) {
  if (configCache.db === env.DB && now - configCache.at < 15000) return configCache.value;
  const rows = (await env.DB.prepare('SELECT key, value FROM config').all()).results,
    value = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  configCache = { at: now, db: env.DB, value };
  return value;
}

async function readCapped(request, cap) {
  const len = request.headers.get('content-length');
  if (len != null && (!/^\d+$/.test(len) || Number(len) > cap)) return null;
  const reader = request.body?.getReader();
  if (!reader) return new Uint8Array(0);
  const chunks = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.length;
    if (total > cap) {
      await reader.cancel();
      return null; // a Content-Length that lies, or none: cut off at the cap
    }
    chunks.push(value);
  }
  const out = new Uint8Array(total);
  let p = 0;
  for (const c of chunks) (out.set(c, p), (p += c.length));
  return out;
}

const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');

/** the header line of a batch -> the validated header, or an error string (no partial acceptance: any unknown or wrongly typed field fails) */
export function validateHeader(h, cfg = {}) {
  if (!h || typeof h !== 'object' || Array.isArray(h)) return 'header_not_object';
  for (const k of Object.keys(h)) if (!HEADER_KEYS.has(k)) return 'header_unknown_field';
  if (h.v !== CONTRACT_VERSION) return 'unknown_version';
  if (typeof h.game !== 'string' || !/^[a-z0-9_-]{1,32}$/.test(h.game)) return 'bad_game';
  if (typeof h.build !== 'string' || !/^[0-9A-Za-z._-]{1,40}$/.test(h.build)) return 'bad_build';
  if (!KINDS.includes(h.kind)) return 'bad_kind';
  if (!TIERS.includes(h.tier)) return 'bad_tier';
  if (!TIERS_FOR_KIND[h.kind].includes(h.tier)) return 'tier_not_allowed_for_kind';
  if (!ACCEPTED_POLICIES.includes(h.policy)) return 'policy_not_accepted';
  if (typeof h.contributor !== 'string' || !/^c_[0-9a-f]{16}$/.test(h.contributor)) return 'bad_contributor';
  if (typeof h.session !== 'string' || !/^s_[0-9a-f]{16}$/.test(h.session)) return 'bad_session';
  if (!Number.isInteger(h.seq) || h.seq < 0 || h.seq > 100000) return 'bad_seq';
  if (!LABELS.includes(h.label)) return 'bad_label';
  if (typeof h.partial !== 'boolean') return 'bad_partial';
  if (!Number.isInteger(h.events) || h.events < 0 || h.events > 1e8) return 'bad_events';
  if (h.tier === 'commercial' && cfg.commercialEnabled !== '1') return 'tier_disabled';
  return null;
}

export async function handle(request, env, now = Date.now()) {
  const url = new URL(request.url),
    origin = request.headers.get('origin'),
    allowed = (env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
  if (request.method === 'OPTIONS') {
    if (!origin || !allowed.includes(origin)) return fail(request, env, 403, 'origin');
    return reply(request, env, 204, null, {
      'access-control-allow-methods': 'GET, POST, OPTIONS',
      'access-control-allow-headers': 'content-type, x-obs-batch, x-obs-sha256, x-obs-len',
      'access-control-max-age': '600',
    });
  }
  if (origin ? !allowed.includes(origin) : env.ALLOW_NO_ORIGIN !== '1') return fail(request, env, 403, 'origin');

  let cfg;
  try {
    cfg = await config(env, now);
  } catch {
    return fail(request, env, 503, 'storage_unavailable', { 'retry-after': '300' });
  }
  const cap = Math.max(0, Number(cfg.dailyBatchCap) || 0),
    stopRatio = Math.min(1, Math.max(0, Number(cfg.recordingStopRatio) || 0.8));

  if (request.method === 'GET' && url.pathname === '/v1/config') {
    let used = 0;
    try {
      used = (await env.DB.prepare('SELECT batches FROM budget WHERE day = ?').bind(day(now)).first())?.batches ?? 0;
    } catch {
      /* the config answer degrades to "unknown usage": the client treats a missing number as no sampling change */
    }
    const ratio = cap ? used / cap : 1,
      sample = cfg.collection !== 'on' ? 0 : ratio >= stopRatio ? 0 : ratio <= 0.5 ? 1 : Math.max(0.1, 1 - ((ratio - 0.5) / (stopRatio - 0.5)) * 0.9);
    return reply(request, env, 200, {
      v: CONTRACT_VERSION,
      collection: cfg.collection === 'on' && ratio < 1,
      recordingSample: Math.round(sample * 100) / 100,
      policies: ACCEPTED_POLICIES,
      commercialEnabled: cfg.commercialEnabled === '1',
    });
  }

  if (request.method !== 'POST' || url.pathname !== '/v1/batch') return fail(request, env, 404, 'not_found');
  if (cfg.collection !== 'on') return fail(request, env, 503, 'collection_off', { 'retry-after': String(retryAfter(now)) });
  if (now < fullUntil) return fail(request, env, 503, 'storage_full', { 'retry-after': '3600' });
  if (request.headers.get('content-type') !== 'application/octet-stream') return fail(request, env, 415, 'content_type');

  const body = await readCapped(request, MAX_BODY);
  if (!body) return fail(request, env, 413, 'too_large');
  const batchId = request.headers.get('x-obs-batch') || '',
    sha = (request.headers.get('x-obs-sha256') || '').toLowerCase(),
    len = request.headers.get('x-obs-len') || '';
  if (!UUID.test(batchId)) return fail(request, env, 400, 'bad_batch_id');
  if (len !== String(body.length)) return fail(request, env, 400, 'length_mismatch');
  if (!/^[0-9a-f]{64}$/.test(sha) || hex(await crypto.subtle.digest('SHA-256', body)) !== sha) return fail(request, env, 400, 'checksum');

  const nl = body.subarray(0, LIMITS.headerBytes + 1).indexOf(10);
  if (nl < 1) return fail(request, env, 400, 'header_missing_or_too_large');
  let header;
  try {
    header = JSON.parse(dec.decode(body.subarray(0, nl)));
  } catch {
    return fail(request, env, 400, 'header_not_json');
  }
  const bad = validateHeader(header, cfg);
  if (bad) return fail(request, env, bad === 'tier_disabled' ? 403 : 400, bad);
  const payload = body.length - nl - 1;
  if (payload > LIMITS.batchBytes) return fail(request, env, 413, 'too_large');

  const n = (sessions.get(header.session) || 0) + 1;
  if (sessions.size > 5000) sessions.clear();
  sessions.set(header.session, n);
  if (n > 400) return fail(request, env, 429, 'session_budget', { 'retry-after': '3600' });

  try {
    if (await env.DB.prepare('SELECT 1 AS x FROM batches WHERE batch_id = ?').bind(batchId).first()) return reply(request, env, 200, { ok: true, dup: true });
    if (header.kind === 'recording') {
      const used = (await env.DB.prepare('SELECT batches FROM budget WHERE day = ?').bind(day(now)).first())?.batches ?? 0;
      if (cap && used / cap >= stopRatio) return fail(request, env, 503, 'recordings_paused', { 'retry-after': String(retryAfter(now)) });
    }
    // the cap is enforced IN the statement: the row is bumped only while batches < cap, so concurrent isolates cannot overshoot it together
    const bumped = cap
      ? await env.DB.prepare(
          'INSERT INTO budget (day, batches, bytes) VALUES (?1, 1, ?2) ON CONFLICT(day) DO UPDATE SET batches = batches + 1, bytes = bytes + ?2 WHERE batches < ?3 RETURNING batches',
        )
          .bind(day(now), body.length, cap)
          .first()
      : null;
    if (!bumped) return fail(request, env, 503, 'daily_budget', { 'retry-after': String(retryAfter(now)) });
    const r = await env.DB.prepare(
      'INSERT INTO batches (batch_id, received_day, received_at, game, build, kind, tier, policy, contributor, session, seq, label, partial, events, len, sha256, body) ' +
        'VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17) ON CONFLICT(batch_id) DO NOTHING',
    )
      .bind(batchId, day(now), Math.floor(now / 1000), header.game, header.build, header.kind, header.tier, header.policy, header.contributor, header.session, header.seq,
        header.label, header.partial ? 1 : 0, header.events, payload, sha, body)
      .run();
    const size = r?.meta?.size_after;
    if (Number.isFinite(size) && size > (Number(cfg.dbBytesCap) || 4e9)) fullUntil = now + 3600e3;
  } catch {
    return fail(request, env, 503, 'storage_unavailable', { 'retry-after': '300' });
  }
  return reply(request, env, 200, { ok: true });
}

/** test hook: forget per-isolate memory (the config cache, the session counters, the "full" flag) */
export function resetForTests() {
  sessions.clear();
  configCache = { at: 0, db: null, value: null };
  fullUntil = 0;
}
