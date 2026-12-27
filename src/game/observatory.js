// PROJECT OBSERVATORY, the game's side. Pure (no DOM, no sim): the shell (main.js) feeds it and draws the page and the title's small print from `copy`.
// Anonymous play data is ON by default, with a switch (the owner, 2026-12-24). What makes that fair, each held by tests/observatory-game.test.js:
//  - DORMANT unless the build was given an endpoint (VITE_OBSERVATORY_URL): with none there is no request and no storage write;
//  - what is sent is a short list of numbers about how a run went, every one of them named in `copy.sent`. No name, no email, nothing typed, no GPU or browser string;
//  - nobody is behind them: no id is made, nothing is kept on the player's device, and nothing links one run to the next;
//  - the title says so before a run can start; the switch is on that page and in the settings, and off throws away what was waiting to be sent.
import { Observatory } from '../../observatory/sdk/index.js';
import { anonymous, emptyConsent } from '../../observatory/sdk/consent.js';
import { memoryStorage } from '../../observatory/sdk/queue.js';
import { compress } from '../../observatory/replay/codec.js';

export const OBS_KEY = 'hushfall.observatory';
/** what versions with a first screen kept on the device: an agreement and a waiting queue */
const OLD_KEYS = ['hushfall.agreement', 'hushfall.observatory.queue'];

/** the words of the page behind the title's small print, and of the settings row. One place, so the tests can hold them to the truth. */
export const copy = {
  title: 'TERMS AND DATA',
  termsHead: 'TERMS OF PLAY',
  terms: [
    'HUSHFALL is free to play for yourself, in this browser. Playing it means you accept these terms.',
    'The code is open source (MIT). The game itself, its maps, art, sound and story, belong to their maker: do not sell or re-upload them as your own.',
    'It is provided as it is, with no promise it is free of bugs. Saves and settings stay on your device.',
    'There is no account, no advertising and nothing to buy.',
  ],
  headline: 'NO PERSONAL DATA IS COLLECTED.',
  lead: 'When a run ends, the game sends a few anonymous numbers about how it went. They are used for one thing: making the game better. It is on unless you switch it off.',
  sent: [
    'which level, which difficulty, and which try it was',
    'how it ended (finished, died, quit), how long it took, and where on the map you died',
    'kills, damage taken, secrets and supplies found',
    'how smoothly it ran (frame times and picture width)',
    'that it came from the web version of the game, and when it arrived',
  ],
  never: [
    'your name, email or any account (there is none)',
    'your IP address: our server does not read it or store it',
    'your location, device, graphics card or browser details',
    'anything you type, your files, your microphone or camera',
    'anything that links one run to another',
  ],
  honest:
    'Like any website, the network that delivers a page can see that you connected. HUSHFALL itself does not record that. Switched off, nothing is sent and the game plays the same.',
  change: 'You can switch it off at any time, here or in Settings > Gameplay.',
};
/** the one line under the difficulty buttons, before anything can be sent */
export const smallPrint = (enabled, sharing) =>
  'By playing you accept the terms.' +
  (!enabled ? '' : sharing ? ' The game sends anonymous play data, to help improve it.' : ' Sharing anonymous play data is off.');

/** the switch as this player left it: never touched = on. A record that cannot be read may have been a No, so it is one. */
export function loadSharing(storage) {
  try {
    const t = storage?.getItem(OBS_KEY);
    if (t == null) return true;
    const o = JSON.parse(t);
    if (typeof o?.share === 'boolean') return o.share;
    return o?.decided === true && o.consent?.tiers?.basic === true; // the answer given to the screen older versions opened with
  } catch {
    return false;
  }
}

const n = (x, lo, hi) => (Number.isFinite(x) ? Math.min(hi, Math.max(lo, Math.round(x * 100) / 100)) : 0);
const OUTCOMES = ['complete', 'dead', 'quit', 'restart'];
/**
 * The ONLY place that decides what leaves the device. A whitelist: a field not named here cannot be sent, whatever the caller passes.
 * `a` is one finished attempt (as main.js knows it).
 */
export function summaryOf(a) {
  const f = a.frames ?? {};
  return {
    t: 'attempt',
    map: String(a.map ?? '')
      .replace(/[^A-Za-z0-9_-]/g, '')
      .slice(0, 16),
    difficulty: ['easy', 'normal', 'hard'].includes(a.difficulty) ? a.difficulty : 'normal',
    outcome: OUTCOMES.includes(a.outcome) ? a.outcome : 'quit',
    seconds: n(a.seconds, 0, 86400),
    kills: n(a.kills, 0, 9999),
    damageTaken: n(a.damageTaken, 0, 99999),
    secrets: n(a.secrets, 0, 99),
    items: n(a.items, 0, 999),
    attempt: n(a.attempt, 0, 9999),
    deathAt: Array.isArray(a.deathAt) ? [n(a.deathAt[0], 0, 999), n(a.deathAt[1], 0, 999)] : null,
    frames: { p50: n(f.p50, 0, 1000), p95: n(f.p95, 0, 1000), p99: n(f.p99, 0, 1000), width: n(f.width, 0, 4096) },
  };
}

/** The game's handle on the Observatory. Every method is safe to call at any time and never throws. */
export class GameObservatory {
  constructor({ storage, endpoint, build = 'web', fetchFn = undefined }) {
    this.storage = storage;
    this.on = loadSharing(storage);
    this.sdk = null;
    if (!endpoint) return;
    // (the queue is in memory: what could not be sent while the page was open is gone)
    this.sdk = new Observatory({
      game: 'hushfall',
      build,
      endpoint,
      storage: memoryStorage(),
      consent: this.on ? anonymous() : emptyConsent(),
      fetchFn,
      queueLimits: { maxBytes: 150 * 1024, maxEntries: 60 },
    });
    this.tidy();
  }
  /** an old answer becomes the switch, and the random id it held is forgotten */
  tidy() {
    try {
      if (this.storage?.getItem(OBS_KEY)?.includes('consent')) this.keep();
      for (const k of OLD_KEYS) if (this.storage?.getItem(k) != null) this.storage.removeItem(k);
    } catch {
      /* a blocked storage: nothing to tidy */
    }
  }
  keep() {
    try {
      this.storage?.setItem(OBS_KEY, JSON.stringify({ share: this.on }));
    } catch {
      /* the choice holds for this visit */
    }
  }
  /** the build has an endpoint at all (otherwise the whole feature is invisible) */
  get enabled() {
    return !!this.sdk;
  }
  get sharing() {
    return this.enabled && this.on;
  }
  /** the switch. Off empties what was waiting to be sent. */
  async share(yes) {
    if (!this.enabled) return;
    this.on = yes === true;
    this.keep();
    await this.sdk.setConsent(this.on ? anonymous() : emptyConsent());
  }
  /** one finished attempt. Returns true if it was queued. Switched off, this does nothing at all. */
  async attempt(a) {
    try {
      if (!this.sharing) return false;
      const body = new TextEncoder().encode(JSON.stringify(summaryOf(a)));
      const ok = await this.sdk.record('summary', await compress(body), { events: 1 });
      if (ok) this.sdk.flush(); // fire and forget: a slow network never holds the game
      return ok;
    } catch {
      return false;
    }
  }
}
