// PROJECT OBSERVATORY, the game's side. Pure (no DOM, no sim): the shell (main.js) feeds it and draws the screens from `copy`.
// The promises, each held by tests/observatory-game.test.js:
//  - DORMANT unless the build was given an endpoint (VITE_OBSERVATORY_URL): with none there is no screen, no request, no storage write;
//  - NOTHING is queued or sent before the player has pressed "Yes" (a closed tab or a missing answer is "no");
//  - what is sent is a short list of numbers about how a map went. No name, no email, no address, no device id, nothing typed, no GPU or browser string;
//  - the id that groups a player's batches is random, made at the Yes, and thrown away at withdrawal.
import { Observatory } from '../../observatory/sdk/index.js';
import { emptyConsent, grant, withdraw, anyGranted, POLICY } from '../../observatory/sdk/consent.js';
import { compress } from '../../observatory/replay/codec.js';

export const OBS_KEY = 'hushfall.observatory';
export const AGREE_KEY = 'hushfall.agreement';
/** bump when the terms change: every player is asked again (the data choice is only re-asked if it is itself undecided or its policy changed) */
export const TERMS_VERSION = '2026-12-06.1';

/** the words the consent screen and the settings row show. One place, so the tests can hold them to the truth. */
export const copy = {
  termsTitle: 'BEFORE YOU PLAY',
  termsHead: 'TERMS OF PLAY',
  terms: [
    'HUSHFALL is free to play for yourself, in this browser.',
    'The code is open source (MIT). The game itself, its maps, art, sound and story, belong to their maker: do not sell or re-upload them as your own.',
    'It is provided as it is, with no promise it is free of bugs. Saves and settings stay on your device.',
    'There is no account, no advertising and nothing to buy.',
  ],
  termsNote: 'Your privacy: NO PERSONAL DATA IS COLLECTED. There is no account, and the game does not ask who you are.',
  declined: 'HUSHFALL cannot be played without agreeing to these terms. Change your mind any time: press Agree.',
  agree: 'Agree and play',
  decline: 'I do not agree',
  dataHead: 'ONE OPTIONAL CHOICE',
  title: 'HELP IMPROVE HUSHFALL',
  headline: 'NO PERSONAL DATA IS COLLECTED.',
  lead: 'Only anonymous numbers about how a map went, used for one thing: making the game better.',
  sent: [
    'which map, and which difficulty',
    'how it ended (finished, died, quit) and how long it took',
    'kills, damage taken, secrets found',
    'how smoothly the game ran (frame times)',
    'the game version',
  ],
  never: [
    'your name, email or any account (there is none)',
    'your IP address: our server does not read it or store it',
    'your location, device id, graphics card or browser details',
    'anything you type, your files, your microphone or camera',
  ],
  honest:
    'Like any website, the network that delivers a page can see that you connected. HUSHFALL itself does not record that, and the numbers above carry nothing that points to you. Choose either way and the game plays exactly the same.',
  yes: 'Agree and play, and share anonymous play data',
  no: 'Agree and play, without sharing',
  change: 'You can change your mind at any time in Settings > Gameplay. Turning it off deletes what was waiting to be sent and the random number that grouped your plays.',
};

/** has this player agreed to the CURRENT terms? (a missing, unreadable or older record means no) */
export function hasAgreed(storage) {
  try {
    return JSON.parse(storage?.getItem(AGREE_KEY) ?? 'null')?.version === TERMS_VERSION;
  } catch {
    return false;
  }
}
export function saveAgreement(storage, now = new Date().toISOString()) {
  try {
    storage?.setItem(AGREE_KEY, JSON.stringify({ version: TERMS_VERSION, at: now.slice(0, 10) }));
    return true;
  } catch {
    return false;
  }
}

/** a consent record in storage -> { consent, decided }. Anything unreadable is "not decided, nothing granted". */
export function loadObservatory(storage) {
  try {
    const t = storage?.getItem(OBS_KEY);
    if (t == null) return { consent: emptyConsent(), decided: false };
    const o = JSON.parse(t);
    if (!o || o.consent?.policy !== POLICY) return { consent: emptyConsent(), decided: false }; // a new policy asks again
    return { consent: o.consent, decided: o.decided === true };
  } catch {
    return { consent: emptyConsent(), decided: false };
  }
}
export function saveObservatory(storage, state) {
  try {
    storage?.setItem(OBS_KEY, JSON.stringify({ consent: state.consent, decided: state.decided }));
    return true;
  } catch {
    return false;
  }
}

/** the queue lives in the browser's local storage, entries as base64 text. Small on purpose: summaries only. */
const b64 = (u8) => {
  let s = '';
  for (const b of u8) s += String.fromCharCode(b);
  return btoa(s);
};
const unb64 = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));
export function localQueueStorage(storage, key = 'hushfall.observatory.queue') {
  return {
    load: async () => {
      const t = storage?.getItem(key);
      return t ? JSON.parse(t).map((e) => ({ ...e, payload: unb64(e.payload) })) : [];
    },
    save: async (entries) => {
      if (!entries.length) storage?.removeItem(key);
      else storage?.setItem(key, JSON.stringify(entries.map((e) => ({ ...e, payload: b64(e.payload) }))));
    },
  };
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
    map: String(a.map ?? '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 16),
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
  constructor({ storage, endpoint, build = 'web', fetchFn, observatoryFactory }) {
    this.storage = storage;
    this.endpoint = endpoint || '';
    const st = loadObservatory(storage);
    this.state = st;
    this.sdk = this.endpoint
      ? (observatoryFactory ?? ((o) => new Observatory(o)))({
          game: 'hushfall',
          build,
          endpoint: this.endpoint,
          storage: localQueueStorage(storage),
          consent: st.consent,
          fetchFn,
          queueLimits: { maxBytes: 150 * 1024, maxEntries: 60 },
        })
      : null;
  }
  /** the build has an endpoint at all (otherwise the whole feature is invisible) */
  get enabled() {
    return !!this.sdk;
  }
  /** show the first-run screen? only when enabled and the player has never answered this policy */
  get needsAsk() {
    return this.enabled && !this.state.decided;
  }
  get sharing() {
    return this.enabled && anyGranted(this.state.consent);
  }
  async answer(yes) {
    if (!this.enabled) return;
    try {
      this.state = { consent: yes ? grant(this.state.consent, ['basic']) : emptyConsent(), decided: true };
      saveObservatory(this.storage, this.state);
      if (yes) await this.sdk.setConsent(this.state.consent);
      else await this.sdk.withdraw();
    } catch {
      /* the choice is kept; telemetry never breaks play */
    }
  }
  /** "off": tiers off, the random id forgotten, the waiting queue deleted */
  async stop() {
    if (!this.enabled) return;
    this.state = { consent: withdraw(this.state.consent), decided: true };
    saveObservatory(this.storage, this.state);
    await this.sdk.withdraw();
  }
  /** one finished attempt. Returns true if it was queued. Without a Yes this does nothing at all. */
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
  /** try to send what is waiting (e.g. once at start-up) */
  flush() {
    if (this.sharing) this.sdk.flush();
  }
}
