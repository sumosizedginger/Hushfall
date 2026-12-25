// PROJECT OBSERVATORY: the client SDK facade a game uses. Four calls: setConsent / withdraw, record(kind, payload), flush(). Nothing here can throw into
// the game and nothing here sends or even stores anything unless consent allows that KIND of batch at the moment it is recorded (and again when it is sent).
import { tierFor, anyGranted, emptyConsent, withdraw as consentWithdraw, NOBODY, POLICY } from './consent.js';
import { Queue } from './queue.js';
import { Uploader } from './uploader.js';

const rbytes = (n) => globalThis.crypto.getRandomValues(new Uint8Array(n));
const hex16 = () => Array.from(rbytes(8), (b) => b.toString(16).padStart(2, '0')).join('');
const uuid = () => {
  const b = rbytes(16);
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
};

export class Observatory {
  /** @param {{ game: string, build: string, endpoint: string, storage: any, label?: string, consent?: any, fetchFn?: any, random?: () => number }} o */
  constructor({ game, build, endpoint, storage, label = 'human', consent = null, fetchFn, random = Math.random, queueLimits }) {
    this.game = game;
    this.build = build;
    this.label = label;
    this.consent = consent && consent.policy === POLICY ? consent : emptyConsent();
    this.random = random;
    this.queue = new Queue(storage, queueLimits);
    this.uploader = new Uploader({ endpoint, queue: this.queue, getConsent: () => this.consent, fetchFn, random });
    this.session = null;
    this.seq = 0;
    this.sampled = null; // decided once per session from the server's recordingSample
  }
  /** replace the consent record (the game calls this after the player's choice). Narrowing it empties what the new record no longer allows. */
  async setConsent(consent) {
    try {
      this.consent = consent;
      if (!anyGranted(consent)) {
        await this.queue.clear();
        this.session = null;
      }
    } catch {
      /* telemetry never breaks play */
    }
  }
  async withdraw() {
    await this.setConsent(consentWithdraw(this.consent));
  }
  /** a batch of this kind -> queued, or false (no consent for it, sampled out, or any failure). `payload` is bytes, already compressed. */
  async record(kind, payload, { events = 0, partial = false } = {}) {
    try {
      const tier = tierFor(this.consent, kind);
      if (!tier) return false;
      if (kind === 'recording') {
        this.sampled ??= this.random() < (this.uploader.cfg?.recordingSample ?? 1);
        if (!this.sampled) return false;
      }
      if (this.consent.contributor === NOBODY) (this.session = null), (this.seq = 0); // nothing may link two batches of an anonymous player
      this.session ??= `s_${hex16()}`;
      const header = { v: 1, game: this.game, build: this.build, kind, tier, policy: POLICY, contributor: this.consent.contributor, session: this.session,
        seq: this.seq++, label: this.label, partial, events };
      return await this.queue.push({ id: uuid(), header, payload });
    } catch {
      return false;
    }
  }
  async flush() {
    try {
      if (!this.uploader.cfg && anyGranted(this.consent)) await this.uploader.refreshConfig();
      return await this.uploader.flush();
    } catch {
      return { sent: 0, dropped: 0, state: 'dead' };
    }
  }
}
