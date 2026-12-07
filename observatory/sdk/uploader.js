// PROJECT OBSERVATORY: the uploader. Rules, each attacked by tests/observatory-sdk.test.js:
//  - consent is re-checked AT SEND TIME for every queued entry: withdrawal, a new policy version, or a tier no longer held means the entry is dropped
//    unsent (a tier may only be DOWNGRADED on the way out, never upgraded);
//  - one batch is one request, never one tick; the batch id is made once at enqueue, so every retry is the same id (the server dedupes);
//  - no timers and no loops that can storm: flush() makes at most a few requests per call, a failure sets `nextTryAt` (exponential backoff with jitter),
//    and a call before that time sends nothing; a 429/503 pauses for the server's Retry-After and nothing more is sent that day; a 4xx other than
//    those is never retried; a daily attempt cap and a circuit breaker (5 failures in a row ends uploading for this page load) bound the worst case;
//  - it never throws into the game, whatever the network, the storage or the server does.
import { tierFor, POLICY } from './consent.js';
import { TIERS } from '../contracts/version.js';

const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const rank = (t) => TIERS.indexOf(t);

/** header JSON line + payload, and its SHA-256: the exact bytes the Worker hashes */
export async function batchBody(header, payload) {
  const head = new TextEncoder().encode(JSON.stringify(header) + '\n'),
    body = new Uint8Array(head.length + payload.length);
  body.set(head, 0);
  body.set(payload, head.length);
  return { body, sha: hex(await globalThis.crypto.subtle.digest('SHA-256', body)) };
}

export class Uploader {
  constructor({ endpoint, queue, getConsent, fetchFn = (...a) => globalThis.fetch(...a), now = () => Date.now(), random = Math.random, maxAttempts = 6, dailyAttempts = 60, perFlush = 3 }) {
    Object.assign(this, { endpoint, queue, getConsent, fetchFn, now, random, maxAttempts, dailyAttempts, perFlush });
    this.pausedUntil = 0;
    this.nextTryAt = 0;
    this.failures = 0;
    this.dead = false;
    this.attempts = { day: '', n: 0 };
    this.cfg = null;
  }
  today() {
    return new Date(this.now()).toISOString().slice(0, 10);
  }
  /** the server's live controls: the emergency stop, the sampling rate. Failure to read them changes nothing. */
  async refreshConfig() {
    try {
      if (this.dead) return null;
      const r = await this.fetchFn(`${this.endpoint}/v1/config`, { method: 'GET' });
      if (!r.ok) return null;
      this.cfg = await r.json();
      if (this.cfg.collection === false) this.pausedUntil = this.now() + 3600e3;
      return this.cfg;
    } catch {
      return null;
    }
  }
  /** -> { sent, dropped, state: 'idle' | 'paused' | 'backoff' | 'dead' | 'empty' } */
  async flush() {
    const out = { sent: 0, dropped: 0, state: 'idle' };
    try {
      await this.queue.init();
      for (let i = 0; i < this.perFlush; i++) {
        const t = this.now();
        if (this.dead) return { ...out, state: 'dead' };
        if (t < this.pausedUntil) return { ...out, state: 'paused' };
        if (t < this.nextTryAt) return { ...out, state: 'backoff' };
        const e = await this.queue.peek();
        if (!e) return { ...out, state: 'empty' };
        const consent = this.getConsent(),
          tier = tierFor(consent, e.header.kind);
        if (!tier || consent.policy !== POLICY || e.header.policy !== POLICY) {
          await this.queue.remove(e.id); // consent withdrawn, narrowed or out of date: this entry is not sent, ever
          out.dropped++;
          continue;
        }
        if (rank(tier) < rank(e.header.tier)) e.header.tier = tier; // downgrade only
        if (this.attempts.day !== this.today()) this.attempts = { day: this.today(), n: 0 };
        if (this.attempts.n >= this.dailyAttempts) return { ...out, state: 'paused' };
        this.attempts.n++;
        const { body, sha } = await batchBody(e.header, e.payload);
        let res;
        try {
          res = await this.fetchFn(`${this.endpoint}/v1/batch`, {
            method: 'POST',
            headers: { 'content-type': 'application/octet-stream', 'x-obs-batch': e.id, 'x-obs-sha256': sha, 'x-obs-len': String(body.length) },
            body,
          });
        } catch {
          res = null;
        }
        if (res && res.status === 200) {
          this.failures = 0;
          await this.queue.remove(e.id);
          out.sent++;
        } else if (res && (res.status === 429 || res.status === 503)) {
          const ra = Number(res.headers?.get?.('retry-after')) || 3600;
          this.pausedUntil = this.now() + Math.min(ra, 86400) * 1000;
          return { ...out, state: 'paused' };
        } else if (res && res.status >= 400 && res.status < 500) {
          await this.queue.remove(e.id); // the server said no and meant it: retrying cannot help
          out.dropped++;
        } else {
          this.failures++;
          await this.queue.bump(e.id);
          if (e.attempts + 1 >= this.maxAttempts) await this.queue.remove(e.id), out.dropped++;
          if (this.failures >= 5) this.dead = true;
          const base = Math.min(300e3, 2000 * 2 ** Math.min(this.failures, 10));
          this.nextTryAt = this.now() + base * (0.5 + this.random());
          return { ...out, state: this.dead ? 'dead' : 'backoff' };
        }
      }
    } catch {
      return { ...out, state: 'dead' };
    }
    return out;
  }
}
