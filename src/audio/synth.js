// Procedural sound design. Every recipe is (ctx, out, t, o) => duration and runs on any BaseAudioContext (real-time or Offline),
// so the same code is played in-game and rendered for measurement. No samples, no external audio: oscillators, filtered noise, FM bells.
// o.r() is a [0,1) random source supplied by the caller (seeded offline, engine-seeded live) for per-play variation.
import { LAW } from '../engine/podbell.js';
import { BELL_PARTIALS } from './belldrop.js';
import { BELL_DROP } from '../render/feel.js';
import { makeSawVoice } from './sawvoice.js'; // the chainsaw voice's QA excerpt (saw_loop)
import { marketSfx } from './synth_market.js';
import { cellarSfx } from './synth_cellar.js';
import { reloadSfx } from './synth_reload.js';
import { madeSfx } from './made.js';
const EPS = 0.0001;

// ------------------------------------------------------------------ toolkit
const noiseBuffers = new WeakMap();
export function noiseBuffer(ctx) {
  let b = noiseBuffers.get(ctx);
  if (!b) {
    const len = Math.floor(ctx.sampleRate * 2);
    b = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = b.getChannelData(0);
    let s = 0x1234abcd;
    for (let i = 0; i < len; i++) {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      d[i] = (s / 4294967296) * 2 - 1;
    }
    noiseBuffers.set(ctx, b);
  }
  return b;
}
/** attack to `peak` then exponential decay over `d` seconds */
function env(g, t, a, peak, d) {
  g.gain.setValueAtTime(EPS, t);
  g.gain.exponentialRampToValueAtTime(Math.max(peak, EPS), t + Math.max(a, 0.001));
  g.gain.exponentialRampToValueAtTime(EPS, t + a + d);
}
function tone(ctx, out, t, { type = 'sine', f0, f1 = f0, a = 0.004, d = 0.2, gain = 0.3, detune = 0, lp = 0, vib = 0 }) {
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + a + d);
  o.detune.value = detune;
  let node = o;
  if (lp) {
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = lp;
    o.connect(f);
    node = f;
  }
  if (vib) {
    const l = ctx.createOscillator();
    l.frequency.value = 6.5;
    const lg = ctx.createGain();
    lg.gain.value = vib;
    l.connect(lg);
    lg.connect(o.frequency);
    l.start(t);
    l.stop(t + a + d + 0.05);
  }
  const g = ctx.createGain();
  env(g, t, a, gain, d);
  node.connect(g);
  g.connect(out);
  o.start(t);
  o.stop(t + a + d + 0.05);
}
function noise(ctx, out, t, { dur = 0.2, a = 0.002, gain = 0.3, type = 'lowpass', f0 = 2000, f1 = f0, q = 0.7, off = 0 }) {
  const s = ctx.createBufferSource();
  s.buffer = noiseBuffer(ctx);
  s.loop = true;
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.Q.value = q;
  f.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const g = ctx.createGain();
  env(g, t, a, gain, dur);
  s.connect(f);
  f.connect(g);
  g.connect(out);
  s.start(t, off % 1.5);
  s.stop(t + a + dur + 0.05);
}
/** two-operator FM bell: bronze, inharmonic, long decay. The Vael Bells and the pickup chimes are made of this. */
function bell(ctx, out, t, freq, { decay = 1.4, gain = 0.25, ratio = 3.5, index = 2.2, a = 0.003 } = {}) {
  const c = ctx.createOscillator(),
    m = ctx.createOscillator(),
    mg = ctx.createGain();
  c.frequency.value = freq;
  m.frequency.value = freq * ratio;
  mg.gain.setValueAtTime(freq * index, t);
  mg.gain.exponentialRampToValueAtTime(EPS + 1, t + decay * 0.7);
  m.connect(mg);
  mg.connect(c.frequency);
  const g = ctx.createGain();
  env(g, t, a, gain, decay);
  c.connect(g);
  g.connect(out);
  c.start(t);
  m.start(t);
  c.stop(t + decay + 0.1);
  m.stop(t + decay + 0.1);
}
const thump = (ctx, out, t, f0, f1, d, gain) => tone(ctx, out, t, { type: 'sine', f0, f1, a: 0.003, d, gain });
/** the front of a shot: a couple of milliseconds of everything */
const crack = (ctx, out, t, gain, off = 0) => noise(ctx, out, t, { dur: 0.004, a: 0.0005, gain, type: 'highpass', f0: 500, off });
/** the sound of the shot coming back off whatever is near */
const slap = (ctx, out, t, at, gain, f0, off = 0) => noise(ctx, out, t + at, { dur: 0.09, a: 0.004, gain, type: 'bandpass', f0, q: 0.8, off });
const DRIVE = new Map();
/** a soft clip the whole of a sound goes through: it grows heavier and louder without ever passing full scale */
function drive(ctx, out, k) {
  if (!DRIVE.has(k)) {
    const n = 1024,
      curve = new Float32Array(n);
    for (let i = 0; i < n; i++) curve[i] = Math.tanh(((i / (n - 1)) * 2 - 1) * k) / Math.tanh(k);
    DRIVE.set(k, curve);
  }
  const w = ctx.createWaveShaper();
  w.curve = DRIVE.get(k);
  w.connect(out);
  return w;
}

/** Marrow Quay's bell from over the water, once: a round strike and the hum after it, no edge. `k` = how high it speaks */
function titleToll(c, out, t, o, k) {
  tone(c, out, t, { f0: 116.5 * k, a: 0.008, d: 4.2, gain: 0.2, lp: 620 });
  tone(c, out, t, { f0: 139 * k, a: 0.012, d: 3, gain: 0.1, lp: 620 });
  tone(c, out, t, { f0: 58.3 * k, a: 0.02, d: 5, gain: 0.32 });
  tone(c, out, t + 0.05, { f0: 43.7 * k, a: 0.5, d: 4.6, gain: 0.2 });
  tone(c, out, t + 0.05, { f0: 44.5 * k, a: 0.7, d: 4.6, gain: 0.16 });
  noise(c, out, t, { dur: 0.2, a: 0.004, gain: 0.07, type: 'lowpass', f0: 520 * k, f1: 160, off: o.r() });
  return 5.5;
}

// ------------------------------------------------------------------ recipes
export const SFX = {
  // --- weapons ---
  flare_fire(c, out, t, o) {
    // a fat brass pistol: the snap of the cap, a hard mid bark over a chest thump, the breech ringing, then the flare tearing away
    const d = drive(c, out, 2.6);
    crack(c, d, t, 0.7, o.r());
    noise(c, d, t, { dur: 0.07, gain: 0.75, type: 'bandpass', f0: 2100, f1: 900, q: 0.6, off: o.r() });
    noise(c, d, t, { dur: 0.24, gain: 0.55, type: 'lowpass', f0: 2600, f1: 240, q: 0.6, off: o.r() });
    thump(c, d, t, 170, 44, 0.2, 0.55);
    thump(c, d, t, 72, 34, 0.3, 0.3);
    tone(c, out, t + 0.012, { f0: 640, d: 0.11, gain: 0.06 });
    tone(c, out, t + 0.012, { f0: 1015, d: 0.08, gain: 0.04 });
    noise(c, out, t + 0.05, { dur: 0.6, a: 0.05, gain: 0.13, type: 'bandpass', f0: 3400, f1: 900, q: 0.8, off: o.r() });
    slap(c, out, t, 0.1, 0.12, 750, o.r());
    return 0.8;
  },
  flare_boom(c, out, t, o) {
    // it bursts: one hard front, the low push, a body of fire falling away, burning crumbs coming down
    const d = drive(c, out, 2);
    crack(c, d, t, 0.6, o.r());
    noise(c, d, t, { dur: 0.13, gain: 0.55, type: 'bandpass', f0: 1500, f1: 500, q: 0.5, off: o.r() });
    thump(c, d, t, 92, 28, 0.55, 0.55);
    noise(c, d, t, { dur: 0.8, gain: 0.5, type: 'lowpass', f0: 3400, f1: 150, q: 0.6, off: o.r() });
    for (let i = 0; i < 9; i++)
      noise(c, out, t + 0.08 + o.r() * 0.75, {
        dur: 0.03 + 0.03 * o.r(),
        gain: 0.13 * (1 - i * 0.07),
        type: 'bandpass',
        f0: 1800 + o.r() * 3200,
        q: 1.5,
        off: o.r(),
      });
    return 1.1;
  },
  scatter_fire(c, out, t, o) {
    // the heavy one: a crack, a wall of mid behind it, a chest-deep thump under it, a ring from the barrels, and the harbour giving it back twice
    const d = drive(c, out, 2.8);
    crack(c, d, t, 0.8, o.r());
    noise(c, d, t, { dur: 0.1, gain: 0.8, type: 'bandpass', f0: 1700, f1: 700, q: 0.45, off: o.r() });
    noise(c, d, t, { dur: 0.42, gain: 0.7, type: 'lowpass', f0: 5200, f1: 260, q: 0.5, off: o.r() });
    thump(c, d, t, 125, 38, 0.26, 0.6);
    thump(c, d, t, 58, 31, 0.45, 0.42);
    tone(c, out, t + 0.01, { f0: 910, d: 0.18, gain: 0.05 });
    tone(c, out, t + 0.01, { f0: 1373, d: 0.14, gain: 0.035 });
    slap(c, out, t, 0.11, 0.2, 800, o.r());
    slap(c, out, t, 0.27, 0.11, 480, o.r());
    return 0.75;
  },
  pump(c, out, t, o) {
    // fore-end slide: two clacks and a low thunk
    noise(c, out, t, { dur: 0.05, gain: 0.5, type: 'bandpass', f0: 1800, q: 2, off: o.r() });
    thump(c, out, t + 0.02, 210, 110, 0.1, 0.3);
    noise(c, out, t + 0.17, { dur: 0.06, gain: 0.55, type: 'bandpass', f0: 1500, q: 2, off: o.r() });
    thump(c, out, t + 0.19, 170, 90, 0.1, 0.35);
    return 0.35;
  },
  harpoon_fire(c, out, t, o) {
    // a long gun: a flat supersonic crack over a deep thump, the line zipping off its reel, a ring from the bolt leaving, the shot coming back
    const d = drive(c, out, 1.9);
    crack(c, d, t, 0.6, o.r());
    thump(c, d, t, 95, 30, 0.42, 0.6);
    noise(c, d, t, { dur: 0.07, gain: 0.36, type: 'highpass', f0: 2200, off: o.r() });
    noise(c, d, t, { dur: 0.5, gain: 0.28, type: 'lowpass', f0: 5200, f1: 240, q: 0.5, off: o.r() });
    tone(c, out, t, { type: 'triangle', f0: 2600, f1: 420, d: 0.14, gain: 0.12 });
    noise(c, out, t + 0.03, { dur: 0.36, a: 0.02, gain: 0.1, type: 'bandpass', f0: 1200, f1: 3200, q: 3, off: o.r() });
    bell(c, out, t + 0.01, 1180, { decay: 0.5, gain: 0.1, ratio: 3.1, index: 1.4 });
    slap(c, out, t, 0.14, 0.12, 1100, o.r());
    return 0.85;
  },
  harpoon_cycle(c, out, t, o) {
    // the action: the carriage slides back, the reel winds in, the next bolt seats with a heavy clack
    noise(c, out, t, { dur: 0.05, gain: 0.45, type: 'bandpass', f0: 1400, q: 2, off: o.r() });
    thump(c, out, t + 0.02, 190, 100, 0.1, 0.3);
    noise(c, out, t + 0.1, { dur: 0.22, a: 0.05, gain: 0.14, type: 'bandpass', f0: 700, f1: 1500, q: 3, off: o.r() });
    noise(c, out, t + 0.3, { dur: 0.06, gain: 0.6, type: 'bandpass', f0: 1700, q: 2, off: o.r() });
    thump(c, out, t + 0.31, 150, 70, 0.12, 0.4);
    return 0.5;
  },
  arc_fire(c, out, t, o) {
    // the lamp: a wet electric crackle, a buzz under a snap of noise and a falling zap; short, because it repeats six times a second
    tone(c, out, t, { type: 'sawtooth', f0: 110 + o.r() * 20, d: 0.14, gain: 0.16, lp: 900 });
    noise(c, out, t, { dur: 0.1, gain: 0.42, type: 'bandpass', f0: 3200 + o.r() * 1800, q: 1.5, off: o.r() });
    tone(c, out, t, { type: 'square', f0: 2400 + o.r() * 800, f1: 600, d: 0.09, gain: 0.1, lp: 4200 });
    return 0.18;
  },
  // the lamp's charge, melee, guard and parry, burning ground, the pinning bolt ---
  arc_bolt(c, out, t, o) {
    // a charged lamp: the held breath let go. A fat sawtooth crack that falls through the floor, a bright sweep of noise, forking crackle, the bulb's
    // glass ringing
    tone(c, out, t, { type: 'sawtooth', f0: 420 + o.r() * 40, f1: 55, d: 0.42, gain: 0.26, lp: 1400 });
    tone(c, out, t, { type: 'square', f0: 3100, f1: 700, d: 0.16, gain: 0.12, lp: 5200 });
    noise(c, out, t, { dur: 0.34, gain: 0.55, type: 'bandpass', f0: 5200, f1: 700, q: 1.1, off: o.r() });
    thump(c, out, t, 110, 34, 0.38, 0.7);
    for (let i = 0; i < 5; i++) noise(c, out, t + 0.04 + i * 0.045, { dur: 0.03, gain: 0.22, type: 'highpass', f0: 4000 + o.r() * 2500, off: o.r() });
    bell(c, out, t + 0.02, 1760, { decay: 0.55, gain: 0.1, ratio: 2.4, index: 1.1 });
    return 0.7;
  },
  arc_charge(c, out, t, o) {
    // the lamp charging (about 0.85 s, the length of a charge): a hum climbing, a thin whine over it, a hiss that brightens
    tone(c, out, t, { type: 'sawtooth', f0: 70, f1: 240, a: 0.2, d: 0.7, gain: 0.14, lp: 800, vib: 14 });
    tone(c, out, t, { type: 'sine', f0: 520, f1: 1500, a: 0.25, d: 0.6, gain: 0.07 });
    noise(c, out, t, { dur: 0.85, a: 0.3, gain: 0.12, type: 'bandpass', f0: 1800, f1: 4200, q: 2.5, off: o.r() });
    return 0.95;
  },
  charge_full(c, out, t, o) {
    // fully charged: a clean ring over a steady buzz, so the player knows to let go
    bell(c, out, t, 1318, { decay: 0.8, gain: 0.16, ratio: 2.01, index: 0.5 });
    tone(c, out, t, { type: 'sawtooth', f0: 240, d: 0.6, gain: 0.08, lp: 700, vib: 16 });
    return 0.9;
  },
  fist_charge(c, out, t, o) {
    // a fist drawn back: leather and knuckle creak, a low breath
    noise(c, out, t, { dur: 0.4, a: 0.1, gain: 0.22, type: 'bandpass', f0: 500, f1: 900, q: 3, off: o.r() });
    tone(c, out, t, { type: 'sine', f0: 62, f1: 80, a: 0.2, d: 0.3, gain: 0.2 });
    return 0.5;
  },
  swing(c, out, t, o) {
    noise(c, out, t, { dur: 0.2, a: 0.04, gain: 0.34, type: 'bandpass', f0: 600, f1: 2400, q: 1.2, off: o.r() });
    return 0.25;
  },
  swing_heavy(c, out, t, o) {
    noise(c, out, t, { dur: 0.34, a: 0.07, gain: 0.46, type: 'bandpass', f0: 300, f1: 1700, q: 1, off: o.r() });
    thump(c, out, t + 0.06, 90, 50, 0.2, 0.3);
    return 0.45;
  },
  melee_hit(c, out, t, o) {
    thump(c, out, t, 190, 58, 0.15, 0.85);
    noise(c, out, t, { dur: 0.1, gain: 0.5, type: 'bandpass', f0: 1100 + o.r() * 400, q: 1.2, off: o.r() });
    noise(c, out, t, { dur: 0.04, gain: 0.3, type: 'highpass', f0: 3500, off: o.r() });
    return 0.25;
  },
  melee_hit_heavy(c, out, t, o) {
    thump(c, out, t, 130, 34, 0.34, 1);
    noise(c, out, t, { dur: 0.22, gain: 0.6, type: 'lowpass', f0: 3200, f1: 240, off: o.r() });
    noise(c, out, t, { dur: 0.05, gain: 0.4, type: 'highpass', f0: 3000, off: o.r() });
    bell(c, out, t + 0.01, 420, { decay: 0.3, gain: 0.12, ratio: 3.2, index: 1.2 });
    return 0.5;
  },
  parry(c, out, t, o) {
    // a clean steel clash: a bright ring and its overtone, a snap, a body under it. The most satisfying sound of the melee set, on purpose: it is the
    // reward for a read.
    bell(c, out, t, 1480, { decay: 0.55, gain: 0.3, ratio: 2.76, index: 1.3 });
    bell(c, out, t + 0.005, 2217, { decay: 0.35, gain: 0.16, ratio: 3.1, index: 0.8 });
    noise(c, out, t, { dur: 0.05, gain: 0.55, type: 'highpass', f0: 3800, off: o.r() });
    thump(c, out, t, 170, 60, 0.14, 0.7);
    return 0.65;
  },
  guard_up(c, out, t, o) {
    noise(c, out, t, { dur: 0.09, a: 0.02, gain: 0.26, type: 'bandpass', f0: 700, f1: 1300, q: 1.5, off: o.r() });
    tone(c, out, t, { f0: 300, f1: 400, d: 0.05, gain: 0.06 });
    return 0.12;
  },
  block(c, out, t, o) {
    thump(c, out, t, 150, 70, 0.12, 0.8);
    noise(c, out, t, { dur: 0.1, gain: 0.4, type: 'bandpass', f0: 900, q: 1.5, off: o.r() });
    bell(c, out, t, 620, { decay: 0.18, gain: 0.1, ratio: 2.3, index: 0.8 });
    return 0.25;
  },
  guard_break(c, out, t, o) {
    thump(c, out, t, 100, 28, 0.45, 1);
    noise(c, out, t, { dur: 0.4, gain: 0.55, type: 'lowpass', f0: 2600, f1: 200, off: o.r() });
    bell(c, out, t, 311, { decay: 0.7, gain: 0.2, ratio: 2.9, index: 2 });
    return 0.8;
  },
  burn_start(c, out, t, o) {
    // a flare's burst settling into burning ground: the whoomph, then a field of crackle
    noise(c, out, t, { dur: 0.7, a: 0.04, gain: 0.5, type: 'lowpass', f0: 1400, f1: 200, off: o.r() });
    thump(c, out, t, 70, 28, 0.5, 0.6);
    for (let i = 0; i < 10; i++) noise(c, out, t + 0.1 + o.r() * 1.1, { dur: 0.04, gain: 0.12, type: 'highpass', f0: 2500 + o.r() * 3000, off: o.r() });
    return 1.4;
  },
  pin_thunk(c, out, t, o) {
    thump(c, out, t, 140, 40, 0.3, 0.9);
    noise(c, out, t, { dur: 0.05, gain: 0.5, type: 'highpass', f0: 3000, off: o.r() });
    noise(c, out, t, { dur: 0.15, gain: 0.3, type: 'bandpass', f0: 1200, q: 1.5, off: o.r() });
    bell(c, out, t, 900, { decay: 0.3, gain: 0.14, ratio: 3.3, index: 1.4 });
    return 0.45;
  },
  dry_click(c, out, t, o) {
    noise(c, out, t, { dur: 0.03, gain: 0.35, type: 'highpass', f0: 3000, off: o.r() });
    tone(c, out, t, { type: 'square', f0: 1700, d: 0.02, gain: 0.05 });
    return 0.1;
  },
  weapon_switch(c, out, t, o) {
    noise(c, out, t, { dur: 0.12, a: 0.03, gain: 0.25, type: 'bandpass', f0: 900, f1: 1800, q: 1.2, off: o.r() });
    thump(c, out, t + 0.1, 200, 130, 0.08, 0.25);
    return 0.25;
  },
  hit_tick(c, out, t, o) {
    tone(c, out, t, { type: 'triangle', f0: 1900 + o.r() * 120, f1: 1500, d: 0.035, gain: 0.16 });
    noise(c, out, t, { dur: 0.015, gain: 0.08, type: 'highpass', f0: 3500, off: o.r() });
    return 0.06;
  },
  kill_tick(c, out, t, o) {
    tone(c, out, t, { type: 'triangle', f0: 1250, f1: 900, d: 0.09, gain: 0.26 });
    tone(c, out, t + 0.03, { type: 'sine', f0: 620, f1: 420, d: 0.14, gain: 0.22 });
    noise(c, out, t, { dur: 0.03, gain: 0.1, type: 'highpass', f0: 2500, off: o.r() });
    return 0.2;
  },
  impact_wood(c, out, t, o) {
    noise(c, out, t, { dur: 0.05, gain: 0.26, type: 'bandpass', f0: 900 + o.r() * 300, q: 1.2, off: o.r() });
    tone(c, out, t, { type: 'triangle', f0: 420 + o.r() * 90, f1: 240, d: 0.05, gain: 0.14 });
    return 0.1;
  },
  impact_metal(c, out, t, o) {
    noise(c, out, t, { dur: 0.03, gain: 0.24, type: 'highpass', f0: 3200, off: o.r() });
    tone(c, out, t, { f0: 1900 + o.r() * 900, d: 0.11, gain: 0.08 });
    tone(c, out, t, { f0: 3050 + o.r() * 700, d: 0.07, gain: 0.05 });
    return 0.16;
  },
  impact_soft(c, out, t, o) {
    noise(c, out, t, { dur: 0.06, gain: 0.36, type: 'lowpass', f0: 800 + o.r() * 300, off: o.r() });
    return 0.1;
  },
  impact_wet(c, out, t, o) {
    noise(c, out, t, { dur: 0.08, gain: 0.24, type: 'lowpass', f0: 1500, f1: 400, off: o.r() });
    tone(c, out, t, { f0: 320, f1: 130, d: 0.07, gain: 0.1 });
    return 0.14;
  },
  impact_splash(c, out, t, o) {
    noise(c, out, t, { dur: 0.16, gain: 0.2, type: 'bandpass', f0: 2600, f1: 1100, q: 0.7, off: o.r() });
    tone(c, out, t + 0.02, { f0: 700, f1: 1500, d: 0.06, gain: 0.04 });
    return 0.2;
  },
  case_drop(c, out, t, o) {
    tone(c, out, t, { f0: 3400 + o.r() * 500, d: 0.03, gain: 0.1 });
    tone(c, out, t + 0.07, { f0: 3700 + o.r() * 500, d: 0.02, gain: 0.06 });
    return 0.12;
  },
  sprint_breath(c, out, t, o) {
    noise(c, out, t, { dur: 0.35, a: 0.08, gain: 0.13, type: 'bandpass', f0: 1200, f1: 700, q: 1, off: o.r() });
    noise(c, out, t + 0.55, { dur: 0.3, a: 0.08, gain: 0.09, type: 'bandpass', f0: 900, f1: 600, q: 1, off: o.r() });
    return 0.9;
  },
  land_thud(c, out, t, o) {
    thump(c, out, t, 110, 45, 0.14, 0.4);
    noise(c, out, t, { dur: 0.06, gain: 0.12, type: 'lowpass', f0: 900, off: o.r() });
    return 0.2;
  },
  step_stone(c, out, t, o) {
    noise(c, out, t, { dur: 0.05, gain: 0.14, type: 'bandpass', f0: 1500 + o.r() * 400, q: 0.9, off: o.r() });
    thump(c, out, t, 120, 70, 0.04, 0.12);
    return 0.1;
  },
  step_metal(c, out, t, o) {
    noise(c, out, t, { dur: 0.04, gain: 0.1, type: 'bandpass', f0: 2200 + o.r() * 500, q: 1.4, off: o.r() });
    thump(c, out, t, 150, 90, 0.05, 0.14);
    tone(c, out, t, { f0: 640 + o.r() * 80, d: 0.09, gain: 0.03 });
    tone(c, out, t, { f0: 1270 + o.r() * 120, d: 0.06, gain: 0.018 });
    return 0.14;
  },
  step_soft(c, out, t, o) {
    noise(c, out, t, { dur: 0.07, gain: 0.08, type: 'lowpass', f0: 700, off: o.r() });
    thump(c, out, t, 90, 60, 0.05, 0.08);
    return 0.1;
  },
  step_wet(c, out, t, o) {
    noise(c, out, t, { dur: 0.08, gain: 0.1, type: 'lowpass', f0: 1300, f1: 450, off: o.r() });
    tone(c, out, t + 0.01, { f0: 260 + o.r() * 60, f1: 130, d: 0.05, gain: 0.05 });
    return 0.12;
  },
  step_water(c, out, t, o) {
    noise(c, out, t, { dur: 0.14, a: 0.01, gain: 0.12, type: 'bandpass', f0: 1800 + o.r() * 500, f1: 800, q: 0.7, off: o.r() });
    return 0.18;
  },
  impact(c, out, t, o) {
    noise(c, out, t, { dur: 0.06, gain: 0.3, type: 'bandpass', f0: 2200 + o.r() * 800, q: 1.5, off: o.r() });
    tone(c, out, t, { f0: 600 + o.r() * 300, f1: 300, d: 0.05, gain: 0.08 });
    return 0.12;
  },
  // --- player ---
  hurt(c, out, t, o) {
    thump(c, out, t, 125, 48, 0.2, 0.8);
    noise(c, out, t, { dur: 0.22, gain: 0.35, type: 'lowpass', f0: 1200, f1: 400, off: o.r() });
    return 0.3;
  },
  player_die(c, out, t, o) {
    thump(c, out, t, 90, 30, 0.6, 0.9);
    tone(c, out, t, { type: 'sawtooth', f0: 300, f1: 38, d: 1.5, gain: 0.25, lp: 700 });
    noise(c, out, t, { dur: 1.2, a: 0.02, gain: 0.3, type: 'lowpass', f0: 1500, f1: 80, off: o.r() });
    return 1.8;
  },
  step_plank(c, out, t, o) {
    const v = 0.85 + o.r() * 0.3;
    noise(c, out, t, { dur: 0.07, gain: 0.3 * v, type: 'lowpass', f0: 650 + o.r() * 200, q: 0.8, off: o.r() });
    thump(c, out, t, 95 + o.r() * 20, 58, 0.07, 0.3 * v);
    return 0.12;
  },
  step_outdoor(c, out, t, o) {
    const v = 0.85 + o.r() * 0.3;
    noise(c, out, t, { dur: 0.09, gain: 0.3 * v, type: 'bandpass', f0: 1000 + o.r() * 300, q: 0.7, off: o.r() });
    thump(c, out, t, 80, 50, 0.08, 0.22 * v);
    return 0.14;
  },
  // --- pickups ---
  pickup_health(c, out, t, o) {
    // a cork, a swallow, warmth: a low fifth that swells and goes (no chime)
    noise(c, out, t, { dur: 0.02, gain: 0.3, type: 'bandpass', f0: 1300, q: 1.5, off: o.r() });
    tone(c, out, t, { f0: 420, f1: 190, d: 0.05, gain: 0.2 });
    for (const [at, f] of [
      [0.1, 210],
      [0.21, 180],
    ])
      tone(c, out, t + at, { f0: f, f1: f * 1.6, a: 0.015, d: 0.07, gain: 0.13 });
    for (const [f, g] of [
      [146.8, 0.11],
      [220, 0.09],
      [293.7, 0.03],
    ])
      tone(c, out, t + 0.16, { type: 'triangle', f0: f, a: 0.12, d: 0.5, gain: g, lp: 900 });
    return 0.8;
  },
  pickup_ammo(c, out, t, o) {
    // shells into a pouch: two clacks of brass and the weight of them
    noise(c, out, t, { dur: 0.04, gain: 0.8, type: 'bandpass', f0: 2000, q: 1.6, off: o.r() });
    noise(c, out, t + 0.08, { dur: 0.05, gain: 0.9, type: 'bandpass', f0: 1500, q: 1.4, off: o.r() });
    thump(c, out, t + 0.08, 190, 110, 0.07, 0.2);
    tone(c, out, t + 0.08, { f0: 2400, d: 0.1, gain: 0.04 });
    return 0.25;
  },
  pickup_armor(c, out, t, o) {
    noise(c, out, t, { dur: 0.3, a: 0.08, gain: 0.3, type: 'bandpass', f0: 900, f1: 500, q: 0.8, off: o.r() });
    thump(c, out, t + 0.12, 130, 80, 0.12, 0.3);
    return 0.45;
  },
  pickup_key(c, out, t, o) {
    // a heavy iron key and its ring: a clank, then it swings against itself. The dark end of a bell, not a chime
    noise(c, out, t, { dur: 0.03, gain: 0.3, type: 'bandpass', f0: 2400, q: 1.5, off: o.r() });
    for (const [at, k] of [
      [0, 1],
      [0.13, 0.6],
      [0.22, 0.4],
      [0.36, 0.22],
    ])
      for (const [f, g] of [
        [587, 0.13],
        [1543, 0.09],
        [2790, 0.05],
      ])
        tone(c, out, t + at, { f0: f * (1 + (o.r() - 0.5) * 0.03), a: 0.002, d: 0.3 * k + 0.1, gain: g * k });
    bell(c, out, t + 0.05, 146.8, { decay: 1.3, gain: 0.16, ratio: 2.76, index: 1.2 });
    return 1.5;
  },
  // --- doors ---
  door_open(c, out, t, o) {
    tone(c, out, t, { type: 'sawtooth', f0: 82, f1: 138, a: 0.1, d: 0.55, gain: 0.16, lp: 520, vib: 6 });
    tone(c, out, t + 0.5, { type: 'sawtooth', f0: 138, f1: 96, a: 0.05, d: 0.35, gain: 0.1, lp: 420, vib: 4 });
    noise(c, out, t, { dur: 0.9, a: 0.1, gain: 0.22, type: 'lowpass', f0: 380, f1: 200, off: o.r() });
    thump(c, out, t + 0.75, 110, 55, 0.14, 0.4);
    return 1.0;
  },
  door_close(c, out, t, o) {
    noise(c, out, t, { dur: 0.35, gain: 0.25, type: 'lowpass', f0: 420, off: o.r() });
    thump(c, out, t + 0.25, 100, 45, 0.18, 0.6);
    return 0.55;
  },
  door_locked(c, out, t, o) {
    thump(c, out, t, 150, 95, 0.09, 0.7);
    thump(c, out, t + 0.16, 140, 90, 0.09, 0.6);
    noise(c, out, t + 0.02, { dur: 0.18, gain: 0.25, type: 'bandpass', f0: 1500, q: 2, off: o.r() });
    return 0.4;
  },
  secret(c, out, t) {
    // the Hush, briefly audible: detuned pairs that beat, plus one high bell
    for (const f of [523.25, 528, 784, 790]) tone(c, out, t, { f0: f, a: 0.35, d: 1.7, gain: 0.07 });
    bell(c, out, t + 0.3, 1046.5, { decay: 1.6, gain: 0.14 });
    return 2.2;
  },
  // --- Tollbearers (bells) ---
  toll_alert(c, out, t, o) {
    bell(c, out, t, 92 + o.r() * 14, { decay: 2.4, gain: 0.55, ratio: 2.76, index: 1.6 });
    tone(c, out, t, { type: 'sawtooth', f0: 170, f1: 88, d: 0.65, gain: 0.16, lp: 420 });
    return 2.5;
  },
  toll_soft(c, out, t, o) {
    bell(c, out, t, 120 + o.r() * 90, { decay: 1.8, gain: 0.11, ratio: 2.76, index: 1.2 });
    return 1.9;
  },
  // Bellhand: a muted low strike on its own forearm bell (alert), a rising shimmer while it arms (charge), one bright toll when it fires, a dull ring
  // on impact
  bell_alert(c, out, t, o) {
    bell(c, out, t, 150 + o.r() * 10, { decay: 1.6, gain: 0.5, ratio: 2.4, index: 1.2 });
    tone(c, out, t, { type: 'sawtooth', f0: 210, f1: 120, d: 0.4, gain: 0.12, lp: 380 });
    return 1.7;
  },
  bell_charge(c, out, t, o) {
    tone(c, out, t, { f0: 330, f1: 660, a: 0.35, d: 0.25, gain: 0.16, vib: 6 });
    noise(c, out, t, { dur: 0.55, a: 0.3, gain: 0.12, type: 'bandpass', f0: 900, f1: 2600, q: 2, off: o.r() });
    return 0.65;
  },
  toll_shot(c, out, t, o) {
    bell(c, out, t, 262, { decay: 0.9, gain: 0.5, ratio: 3.1, index: 2.0 });
    thump(c, out, t, 120, 60, 0.18, 0.4);
    return 1;
  },
  shot_impact(c, out, t, o) {
    bell(c, out, t, 196, { decay: 0.35, gain: 0.3, ratio: 2.7, index: 1.0 });
    noise(c, out, t, { dur: 0.1, gain: 0.2, type: 'bandpass', f0: 1800, q: 1.2, off: o.r() });
    return 0.45;
  },
  rivet_fire(c, out, t, o) {
    // a hard pneumatic clack, the pin going home, a breath of air
    const f = 1500 + o.r() * 700;
    crack(c, out, t, 0.16, o.r());
    tone(c, out, t, { type: 'square', f0: f, f1: f * 0.4, d: 0.035, gain: 0.16, lp: 3600 });
    noise(c, out, t, { dur: 0.05, gain: 0.34, type: 'bandpass', f0: 2400 + o.r() * 800, q: 1.2, off: o.r() });
    thump(c, out, t, 210, 70, 0.06, 0.34);
    noise(c, out, t + 0.03, { dur: 0.04, gain: 0.05, type: 'highpass', f0: 5000, off: o.r() });
    return 0.12;
  },
  // Gate 2 roster: elites and the boss
  armor_ping(c, out, t, o) {
    bell(c, out, t, 1850 + o.r() * 300, { decay: 0.28, gain: 0.22, ratio: 2.4, index: 1.2 });
    noise(c, out, t, { dur: 0.04, gain: 0.2, type: 'highpass', f0: 4000, off: o.r() });
    return 0.35;
  },
  shield_ping(c, out, t, o) {
    bell(c, out, t, 1240, { decay: 0.6, gain: 0.2, ratio: 3.8, index: 1.6 });
    tone(c, out, t, { f0: 2480, f1: 1900, d: 0.15, gain: 0.08 });
    return 0.7;
  },
  node_sever(c, out, t, o) {
    bell(c, out, t, 220, { decay: 1.8, gain: 0.36, ratio: 2.7, index: 2 });
    bell(c, out, t + 0.06, 330, { decay: 1.4, gain: 0.25, ratio: 3.1, index: 1.8 });
    noise(c, out, t, { dur: 0.32, gain: 0.36, type: 'bandpass', f0: 1800, f1: 400, q: 0.8, off: o.r() });
    thump(c, out, t, 120, 40, 0.3, 0.7);
    return 2;
  },
  warden_crash(c, out, t, o) {
    thump(c, out, t, 95, 30, 0.55, 0.95);
    noise(c, out, t, { dur: 0.4, gain: 0.55, type: 'lowpass', f0: 900, f1: 200, q: 0.9, off: o.r() });
    bell(c, out, t + 0.02, 140, { decay: 1.1, gain: 0.35, ratio: 2.9, index: 1.8 });
    return 1.2;
  },
  sexton_channel(c, out, t, o) {
    tone(c, out, t, { type: 'sawtooth', f0: 300, f1: 900, a: 0.9, d: 1.3, gain: 0.12, lp: 2600, vib: 8 });
    bell(c, out, t + 0.4, 1180, { decay: 2, gain: 0.15, ratio: 3.5, index: 1.4 });
    noise(c, out, t, { dur: 2, a: 1.2, gain: 0.1, type: 'bandpass', f0: 1500, f1: 4000, q: 2, off: o.r() });
    return 2.3;
  },
  revive(c, out, t, o) {
    bell(c, out, t, 110, { decay: 2.4, gain: 0.5, ratio: 2.6, index: 1.6 });
    tone(c, out, t, { f0: 200, f1: 90, d: 0.6, gain: 0.2 });
    noise(c, out, t + 0.05, { dur: 0.5, gain: 0.25, type: 'highpass', f0: 2500, off: o.r() });
    return 2.5;
  },
  tone_pulse(c, out, t, o) {
    tone(c, out, t, { f0: 62, f1: 38, a: 0.05, d: 1.4, gain: 0.75 });
    bell(c, out, t, 73.4, { decay: 2.8, gain: 0.55, ratio: 2.5, index: 1.4 });
    noise(c, out, t, { dur: 1.1, a: 0.2, gain: 0.25, type: 'lowpass', f0: 240, q: 0.8, off: o.r() });
    return 3;
  },
  pulse_back(c, out, t, o) {
    tone(c, out, t, { f0: 38, f1: 66, a: 0.04, d: 1.2, gain: 0.6 });
    bell(c, out, t + 0.05, 87.3, { decay: 2.2, gain: 0.4, ratio: 2.5, index: 1.4 });
    noise(c, out, t, { dur: 0.9, a: 0.5, gain: 0.2, type: 'lowpass', f0: 160, f1: 420, q: 0.8, off: o.r() });
    return 2.4;
  }, // the ring has met the wall and is coming back: the same low tone, rising, with a bell that has been struck by the wall
  subcantor_alert(c, out, t, o) {
    // a conductor that has seen you: one note, held a little too long, and a breath that shakes (it does not speak)
    tone(c, out, t, { f0: 164, f1: 156, a: 0.25, d: 1.6, gain: 0.14, lp: 600, vib: 6 });
    bell(c, out, t + 0.1, 98, { decay: 2.4, gain: 0.22, ratio: 2.6, index: 1.2 });
    noise(c, out, t, { dur: 0.5, a: 0.15, gain: 0.08, type: 'bandpass', f0: 700, q: 2.5, off: o.r() });
    return 2.2;
  },
  subcantor_draw(c, out, t, o) {
    // the pulse gathering: the baton comes up and a single held note leans on the breath, rising a whole tone and no further
    tone(c, out, t, { f0: 130, f1: 146, a: 0.6, d: 1.3, gain: 0.16, lp: 520, vib: 5 });
    bell(c, out, t + 0.5, 196, { decay: 1.4, gain: 0.12, ratio: 2.8, index: 1.3 });
    return 1.5;
  },
  subcantor_die(c, out, t, o) {
    // a phrase stopped in the middle of a bar: the held note cuts off, four forks ring on without it, then one by one they stop
    tone(c, out, t, { f0: 164, f1: 150, a: 0.02, d: 0.5, gain: 0.2, lp: 700, vib: 6 });
    for (let i = 0; i < 4; i++) bell(c, out, t + 0.4 + i * 0.55, 440 * Math.pow(0.84, i), { decay: 1.4 - i * 0.18, gain: 0.09, ratio: 2.7, index: 1 });
    noise(c, out, t + 0.6, { dur: 1.8, a: 0.4, gain: 0.1, type: 'lowpass', f0: 900, f1: 80, off: o.r() });
    thump(c, out, t + 2.2, 60, 24, 0.7, 0.5);
    return 3.2;
  },
  // Acts C and D. The Hive beat, the Resonant, the Hive Cantor, the Root Bell ---
  hive_beat(c, out, t, o) {
    thump(c, out, t, 48, 36, 0.4, 0.34);
    noise(c, out, t, { dur: 0.3, a: 0.02, gain: 0.07, type: 'lowpass', f0: 160, f1: 70, q: 0.8, off: o.r() });
    return 0.6;
  },
  resonant_alert(c, out, t, o) {
    // three voices a little apart, a groan under them, a ring of small bells shaken awake
    for (const f of [92, 110, 123]) tone(c, out, t + o.r() * 0.06, { type: 'sawtooth', f0: f, f1: f * 0.9, a: 0.12, d: 0.9, gain: 0.07, lp: 380, vib: 4 });
    bell(c, out, t, 196, { decay: 1.5, gain: 0.2, ratio: 2.7, index: 1.4 });
    bell(c, out, t + 0.05, 233, { decay: 1.2, gain: 0.15, ratio: 3.1, index: 1.4 });
    noise(c, out, t, { dur: 0.7, a: 0.1, gain: 0.14, type: 'bandpass', f0: 420, f1: 260, q: 1.1, off: o.r() });
    return 1.6;
  },
  resonant_draw(c, out, t, o) {
    tone(c, out, t, { type: 'sawtooth', f0: 66, f1: 98, a: 0.35, d: 0.6, gain: 0.12, lp: 300 });
    bell(c, out, t + 0.3, 147, { decay: 0.9, gain: 0.14, ratio: 2.8, index: 1.2 });
    return 1;
  },
  resonant_ring(c, out, t, o) {
    for (const [f, g] of [
      [98, 0.3],
      [147, 0.2],
      [196, 0.16],
    ])
      bell(c, out, t, f, { decay: 1.1, gain: g, ratio: 2.6, index: 1.4 });
    thump(c, out, t, 74, 40, 0.35, 0.5);
    return 1.2;
  }, // the chord on the beat: heavy, brief, never a siren
  resonant_die(c, out, t, o) {
    for (let i = 0; i < 8; i++) bell(c, out, t + i * 0.11 + o.r() * 0.04, 330 * Math.pow(0.9, i), { decay: 1.2 - i * 0.08, gain: 0.11, ratio: 2.7, index: 1 });
    thump(c, out, t, 90, 30, 0.7, 0.55);
    noise(c, out, t + 0.1, { dur: 1.2, a: 0.2, gain: 0.12, type: 'lowpass', f0: 600, f1: 90, off: o.r() });
    return 2.4;
  },
  hivecantor_alert(c, out, t, o) {
    // a thin chord, three voices, one breath: the choir's own note held in one throat
    for (const f of [220, 277, 330]) tone(c, out, t, { f0: f, f1: f * 0.99, a: 0.4, d: 1.8, gain: 0.07, lp: 900, vib: 5 });
    bell(c, out, t + 0.1, 110, { decay: 2.6, gain: 0.2, ratio: 2.5, index: 1.2 });
    noise(c, out, t, { dur: 0.9, a: 0.3, gain: 0.06, type: 'bandpass', f0: 1400, q: 3, off: o.r() });
    return 2.4;
  },
  hivecantor_draw(c, out, t, o) {
    for (const f of [220, 277, 330]) tone(c, out, t, { f0: f * 0.9, f1: f * 1.12, a: 0.8, d: 0.9, gain: 0.07, lp: 1100, vib: 6 });
    thump(c, out, t + 1.2, 54, 36, 0.4, 0.4);
    return 1.8;
  },
  hivecantor_die(c, out, t, o) {
    for (let i = 0; i < 3; i++) tone(c, out, t + i * 0.5, { f0: [330, 277, 220][i], f1: [300, 250, 190][i], a: 0.02, d: 0.6, gain: 0.1, lp: 900, vib: 6 });
    thump(c, out, t + 1.6, 60, 22, 1.2, 0.7);
    noise(c, out, t + 1.2, { dur: 2.2, a: 0.5, gain: 0.1, type: 'lowpass', f0: 500, f1: 60, off: o.r() });
    return 3.6;
  },
  rootbell_alert(c, out, t, o) {
    tone(c, out, t, { type: 'sawtooth', f0: 40, f1: 31, a: 0.5, d: 1.8, gain: 0.26, lp: 130, vib: 3 });
    bell(c, out, t, 49, { decay: 4.5, gain: 0.5, ratio: 2.4, index: 1.1 });
    noise(c, out, t, { dur: 1.2, a: 0.4, gain: 0.14, type: 'lowpass', f0: 300, f1: 80, off: o.r() });
    return 4.5;
  },
  rootbell_draw(c, out, t, o) {
    tone(c, out, t, { type: 'sawtooth', f0: 34, f1: 60, a: 0.9, d: 0.5, gain: 0.22, lp: 150 });
    noise(c, out, t, { dur: 1.1, a: 0.6, gain: 0.16, type: 'bandpass', f0: 260, f1: 700, q: 1.6, off: o.r() });
    bell(c, out, t + 0.7, 98, { decay: 1.2, gain: 0.2, ratio: 2.5, index: 1.3 });
    return 1.5;
  },
  rootbell_die(c, out, t, o) {
    for (const [f, d, g, dl] of [
      [49, 7, 0.4, 0],
      [98, 6, 0.24, 0.05],
      [147, 5, 0.16, 0.1],
      [196, 4, 0.11, 0.15],
      [245, 3, 0.08, 0.2],
    ])
      bell(c, out, t + dl, f, { decay: d, gain: g, ratio: 2.4, index: 1 });
    tone(c, out, t, { f0: 40, f1: 24, a: 0.1, d: 5, gain: 0.24 });
    return 7.5;
  },
  // Marrow Quay's bell. The strike, then a hum an octave down that swells after it and beats against itself: the hum is what gets into the chest
  great_toll(c, out, t, o) {
    thump(c, out, t, 96, 30, 0.7, 0.75);
    noise(c, out, t, { dur: 0.12, gain: 0.22, type: 'bandpass', f0: 1500, f1: 500, q: 1.2, off: o.r() });
    bell(c, out, t, 58.3, { decay: 6.5, gain: 0.46, ratio: 2.4, index: 1.5 });
    bell(c, out, t, 116.5, { decay: 4.5, gain: 0.24, ratio: 2.76, index: 1.7 });
    bell(c, out, t + 0.01, 139, { decay: 3.4, gain: 0.15, ratio: 3.01, index: 1.2 });
    tone(c, out, t + 0.1, { f0: 43.7, a: 0.9, d: 5, gain: 0.3 });
    tone(c, out, t + 0.1, { f0: 44.6, a: 1.1, d: 5, gain: 0.24 });
    return 7;
  },
  // a difficulty is chosen on the title, and the bell answers once from over the water: higher for Easy, deep for Hard
  title_easy: (c, out, t, o) => titleToll(c, out, t, o, 1.26),
  title_normal: (c, out, t, o) => titleToll(c, out, t, o, 1),
  title_hard: (c, out, t, o) => titleToll(c, out, t, o, 0.75),
  // the same bell as it tolls every ten seconds: heard across water, no strike and no edge, only the hum of it and one round note on top
  far_toll(c, out, t, o) {
    tone(c, out, t, { f0: 58.3, a: 0.05, d: 3.6, gain: 0.2 });
    tone(c, out, t + 0.05, { f0: 43.7, a: 0.5, d: 3.4, gain: 0.12 });
    tone(c, out, t, { f0: 116.5, a: 0.03, d: 2.8, gain: 0.1, lp: 500 });
    tone(c, out, t, { f0: 139, a: 0.04, d: 2, gain: 0.045, lp: 500 });
    noise(c, out, t, { dur: 0.25, a: 0.03, gain: 0.03, type: 'lowpass', f0: 300, f1: 120, off: o.r() });
    return 4.4;
  },
  // a shot off it: a small dull clank a long way up
  great_clank(c, out, t, o) {
    bell(c, out, t, 233, { decay: 0.6, gain: 0.12, ratio: 1.41, index: 1.6 });
    thump(c, out, t, 150, 70, 0.12, 0.3);
    noise(c, out, t, { dur: 0.05, gain: 0.14, type: 'bandpass', f0: 1300, q: 1.2, off: o.r() });
    return 0.8;
  },
  bell_strike(c, out, t, o) {
    tone(c, out, t, { f0: 56, f1: 38, a: 0.02, d: 1.8, gain: 0.5 });
    bell(c, out, t, 65.4, { decay: 3.6, gain: 0.4, ratio: 2.4, index: 1.2 });
    bell(c, out, t, 98, { decay: 3, gain: 0.26, ratio: 2.6, index: 1.3 });
    bell(c, out, t + 0.02, 164, { decay: 2.2, gain: 0.13, ratio: 3, index: 1.5 });
    noise(c, out, t, { dur: 0.5, gain: 0.2, type: 'lowpass', f0: 500, f1: 120, off: o.r() });
    return 3.8;
  },
  bell_slam(c, out, t, o) {
    thump(c, out, t, 84, 26, 0.55, 0.7);
    noise(c, out, t, { dur: 0.7, gain: 0.36, type: 'lowpass', f0: 800, f1: 90, q: 0.9, off: o.r() });
    bell(c, out, t + 0.02, 55, { decay: 3, gain: 0.38, ratio: 2.5, index: 1.4 });
    return 3.2;
  },
  bell_crush(c, out, t, o) {
    thump(c, out, t, 110, 30, 0.4, 0.5);
    noise(c, out, t, { dur: 0.3, gain: 0.26, type: 'highpass', f0: 1800, f1: 700, off: o.r() });
    bell(c, out, t, 82, { decay: 1.4, gain: 0.2, ratio: 2.7, index: 1.6 });
    return 1.5;
  },
  bell_fall(c, out, t, o) {
    for (let i = 0; i < 9; i++) noise(c, out, t + i * 0.13, { dur: 0.1, gain: 0.12 + i * 0.03, type: 'bandpass', f0: 2200 - i * 150, q: 2.5, off: o.r() });
    tone(c, out, t, { type: 'sawtooth', f0: 120, f1: 36, a: 0.1, d: 1.3, gain: 0.2, lp: 260 });
    return 1.6;
  },
  bell_last(c, out, t, o) {
    noise(c, out, t, { dur: 0.4, gain: 0.36, type: 'highpass', f0: 2600, f1: 900, off: o.r() });
    thump(c, out, t, 70, 28, 0.6, 0.55);
    thump(c, out, t + 0.45, 60, 30, 0.6, 0.5);
    bell(c, out, t, 880, { decay: 0.5, gain: 0.1, ratio: 3.8, index: 2 });
    tone(c, out, t + 0.3, { type: 'sawtooth', f0: 44, f1: 66, a: 0.8, d: 1.8, gain: 0.16, lp: 160 });
    return 3;
  },
  spike_warn(c, out, t, o) {
    tone(c, out, t, { type: 'sawtooth', f0: 86, f1: 150, a: 0.15, d: 0.8, gain: 0.1, lp: 300 });
    noise(c, out, t, { dur: 0.8, a: 0.3, gain: 0.1, type: 'bandpass', f0: 500, f1: 1100, q: 2, off: o.r() });
    return 1;
  },
  spike_strike(c, out, t, o) {
    noise(c, out, t, { dur: 0.22, gain: 0.5, type: 'bandpass', f0: 1800, f1: 420, q: 1, off: o.r() });
    thump(c, out, t, 110, 40, 0.25, 0.7);
    return 0.4;
  },
  anchor_die(c, out, t, o) {
    noise(c, out, t, { dur: 0.35, gain: 0.55, type: 'bandpass', f0: 1400, f1: 300, q: 1.2, off: o.r() });
    thump(c, out, t, 100, 32, 0.5, 0.85);
    tone(c, out, t, { type: 'sawtooth', f0: 220, f1: 70, a: 0.01, d: 0.5, gain: 0.14, lp: 700 });
    bell(c, out, t + 0.1, 130, { decay: 1.2, gain: 0.22, ratio: 2.9, index: 1.6 });
    return 1.4;
  },
  tremor_rumble(c, out, t, o) {
    noise(c, out, t, { dur: 1.8, a: 0.3, gain: 0.45, type: 'lowpass', f0: 220, f1: 70, q: 1, off: o.r() });
    tone(c, out, t, { type: 'sawtooth', f0: 34, f1: 28, a: 0.3, d: 1.5, gain: 0.2, lp: 100 });
    return 2;
  },
  pulse_hit(c, out, t, o) {
    thump(c, out, t, 85, 36, 0.35, 0.85);
    bell(c, out, t, 196, { decay: 0.9, gain: 0.35, ratio: 3, index: 1.5 });
    return 1;
  },
  warden_roar(c, out, t, o) {
    tone(c, out, t, { type: 'sawtooth', f0: 92, f1: 66, a: 0.1, d: 0.9, gain: 0.26, lp: 320 });
    noise(c, out, t, { dur: 0.8, a: 0.1, gain: 0.3, type: 'bandpass', f0: 420, f1: 260, q: 1.1, off: o.r() });
    bell(c, out, t, 70, { decay: 1.6, gain: 0.3, ratio: 2.8, index: 1.6 });
    return 1.7;
  },
  cantor_call(c, out, t, o) {
    for (const [f, d] of [
      [73.4, 3.2],
      [110, 3],
      [146.8, 2.8],
      [220, 2.4],
    ])
      bell(c, out, t, f, { decay: d, gain: 0.3, ratio: 2.6, index: 1.3 });
    tone(c, out, t, { f0: 148, f1: 104, a: 0.2, d: 1.6, gain: 0.16, lp: 500, vib: 4 });
    return 3.4;
  },
  // Gate 2 mechanics: switches, moving floors, wading, alarms, gates
  switch_click(c, out, t, o) {
    tone(c, out, t, { type: 'square', f0: 1500, f1: 700, d: 0.03, gain: 0.12, lp: 3000 });
    thump(c, out, t + 0.03, 180, 70, 0.1, 0.35);
    noise(c, out, t + 0.05, { dur: 0.05, gain: 0.15, type: 'bandpass', f0: 2500, q: 2, off: o.r() });
    return 0.2;
  },
  switch_dead(c, out, t, o) {
    thump(c, out, t, 120, 60, 0.08, 0.25);
    return 0.12;
  },
  lift_rumble(c, out, t, o) {
    noise(c, out, t, { dur: 1.4, a: 0.25, gain: 0.32, type: 'lowpass', f0: 260, f1: 140, q: 1.2, off: o.r() });
    tone(c, out, t, { type: 'sawtooth', f0: 46, f1: 58, a: 0.2, d: 1.2, gain: 0.13, lp: 160 });
    return 1.5;
  },
  lift_thunk(c, out, t, o) {
    thump(c, out, t, 90, 34, 0.3, 0.7);
    noise(c, out, t, { dur: 0.18, gain: 0.3, type: 'lowpass', f0: 900, q: 0.8, off: o.r() });
    return 0.4;
  },
  splash(c, out, t, o) {
    noise(c, out, t, { dur: 0.28, a: 0.01, gain: 0.3, type: 'bandpass', f0: 1200 + o.r() * 500, f1: 500, q: 0.9, off: o.r() });
    noise(c, out, t + 0.05, { dur: 0.2, gain: 0.12, type: 'highpass', f0: 3000, off: o.r() });
    return 0.35;
  },
  alarm_bell(c, out, t, o) {
    for (let i = 0; i < 4; i++) bell(c, out, t + i * 0.42, 210, { decay: 0.7, gain: 0.32, ratio: 2.9, index: 1.4 });
    return 2;
  },
  gate_unlock(c, out, t, o) {
    bell(c, out, t, 330, { decay: 1.2, gain: 0.28, ratio: 3.5, index: 1.5 });
    bell(c, out, t + 0.16, 495, { decay: 1.4, gain: 0.22, ratio: 3.5, index: 1.5 });
    thump(c, out, t, 70, 36, 0.4, 0.5);
    return 1.7;
  },
  wheeze_windup(c, out, t, o) {
    noise(c, out, t, { dur: 0.7, a: 0.15, gain: 0.32, type: 'bandpass', f0: 500, f1: 1500, q: 1.4, off: o.r() });
    tone(c, out, t, { f0: 140, f1: 260, a: 0.2, d: 0.5, gain: 0.12 });
    return 0.8;
  },
  strike(c, out, t, o) {
    noise(c, out, t, { dur: 0.26, gain: 0.55, type: 'bandpass', f0: 900, f1: 320, q: 0.9, off: o.r() });
    thump(c, out, t + 0.06, 95, 38, 0.25, 0.85);
    return 0.4;
  },
  // a hit you can feel without looking: a slap of wet cloth, a heavy knock under it, then the give of it. No two are pitched alike
  enemy_hit(c, out, t, o) {
    const k = 0.88 + 0.26 * o.r(),
      d = drive(c, out, 1.5);
    noise(c, d, t, { dur: 0.035, a: 0.001, gain: 0.42, type: 'bandpass', f0: 1500 * k, f1: 700, q: 0.8, off: o.r() });
    thump(c, d, t, 190 * k, 52, 0.17, 0.8);
    noise(c, d, t + 0.012, { dur: 0.16, gain: 0.42, type: 'lowpass', f0: 820 * k, f1: 220, off: o.r() });
    return 0.25;
  },
  // --- Vael-grown (Gate 4 batch 2): the Drone-Gill, the Graft-Mother ---
  gill_chirp(c, out, t, o) {
    // a quick rising warble, twice: wet, high, alien
    for (const [dt, f] of [
      [0, 1500],
      [0.13, 1850],
    ])
      tone(c, out, t + dt, { type: 'sine', f0: f, f1: f * 1.7, a: 0.008, d: 0.12, gain: 0.2, vib: 55 });
    noise(c, out, t, { dur: 0.3, gain: 0.1, type: 'bandpass', f0: 4200, f1: 5200, q: 2, off: o.r() });
    return 0.5;
  },
  gill_spit(c, out, t, o) {
    // the sac pops: a wet thump and a short hiss
    thump(c, out, t, 420, 130, 0.12, 0.4);
    tone(c, out, t, { type: 'triangle', f0: 300, f1: 900, a: 0.004, d: 0.1, gain: 0.14 });
    noise(c, out, t, { dur: 0.25, gain: 0.3, type: 'bandpass', f0: 900, f1: 320, q: 1.2, off: o.r() });
    return 0.4;
  },
  gill_die(c, out, t, o) {
    // a dropping shriek, then it hits the floor
    tone(c, out, t, { type: 'sawtooth', f0: 1800, f1: 200, a: 0.01, d: 0.5, gain: 0.22, lp: 2400, vib: 30 });
    noise(c, out, t, { dur: 0.5, gain: 0.2, type: 'lowpass', f0: 1400, f1: 220, off: o.r() });
    thump(c, out, t + 0.42, 95, 40, 0.2, 0.45);
    return 0.9;
  },
  // Episode 3: the ship breathes ---
  gate_in(c, out, t, o) {
    // a breathing gate opening: a slow wet inhale, a swell under it
    noise(c, out, t, { dur: 0.75, a: 0.25, gain: 0.2, type: 'bandpass', f0: 280, f1: 900, q: 1.4, off: o.r() });
    tone(c, out, t, { type: 'sine', f0: 80, f1: 135, a: 0.3, d: 0.5, gain: 0.2 });
    noise(c, out, t + 0.1, { dur: 0.3, a: 0.1, gain: 0.07, type: 'highpass', f0: 2600, off: o.r() });
    return 0.8;
  },
  gate_out(c, out, t, o) {
    // it shuts: an exhale falling away, a soft wet seal at the end
    noise(c, out, t, { dur: 0.6, a: 0.05, gain: 0.2, type: 'bandpass', f0: 900, f1: 240, q: 1.4, off: o.r() });
    tone(c, out, t, { type: 'sine', f0: 130, f1: 70, a: 0.05, d: 0.45, gain: 0.18 });
    thump(c, out, t + 0.4, 70, 42, 0.18, 0.4);
    noise(c, out, t + 0.4, { dur: 0.14, gain: 0.12, type: 'lowpass', f0: 700, f1: 200, off: o.r() });
    return 0.7;
  },
  spore_swell(c, out, t, o) {
    // a spore bed filling: a thin airy hum that climbs, the warning
    tone(c, out, t, { type: 'sine', f0: 200, f1: 330, a: 0.7, d: 0.5, gain: 0.14, vib: 5 });
    noise(c, out, t, { dur: 1.1, a: 0.8, gain: 0.1, type: 'bandpass', f0: 1200, f1: 2600, q: 1.8, off: o.r() });
    return 1.2;
  },
  spore_puff(c, out, t, o) {
    // the bloom: a soft pop and a spray that thins out
    thump(c, out, t, 130, 55, 0.2, 0.4);
    noise(c, out, t, { dur: 0.9, a: 0.01, gain: 0.3, type: 'lowpass', f0: 2600, f1: 380, q: 0.6, off: o.r() });
    noise(c, out, t, { dur: 0.25, gain: 0.12, type: 'highpass', f0: 3200, off: o.r() });
    return 1;
  },
  // Episode 3: the Chorister, and the shots that go by ---
  chorister_alert(c, out, t, o) {
    // a held, hollow note that bends up: a throat tuned like a horn
    tone(c, out, t, { type: 'sawtooth', f0: 233, f1: 311, a: 0.05, d: 0.55, gain: 0.2, lp: 1400, vib: 6 });
    tone(c, out, t, { type: 'sine', f0: 466, f1: 622, a: 0.06, d: 0.5, gain: 0.12 });
    noise(c, out, t, { dur: 0.4, a: 0.05, gain: 0.08, type: 'bandpass', f0: 900, f1: 1400, q: 2, off: o.r() });
    return 0.7;
  },
  chorister_draw(c, out, t, o) {
    // the breath before the burst: a rising hiss through the horn
    noise(c, out, t, { dur: 0.4, a: 0.2, gain: 0.22, type: 'bandpass', f0: 500, f1: 1800, q: 2.2, off: o.r() });
    tone(c, out, t, { type: 'triangle', f0: 180, f1: 420, a: 0.2, d: 0.2, gain: 0.1 });
    return 0.45;
  },
  chorister_note(c, out, t, o) {
    // one sung round of a burst: a short bright pulse, a different pitch each time (the choir's notes)
    const f = 560 + Math.floor(o.r() * 5) * 62;
    tone(c, out, t, { type: 'sawtooth', f0: f, f1: f * 0.94, a: 0.002, d: 0.09, gain: 0.24, lp: 2600 });
    noise(c, out, t, { dur: 0.04, gain: 0.18, type: 'highpass', f0: 3200, off: o.r() });
    return 0.12;
  },
  chorister_die(c, out, t, o) {
    // the note goes flat and the horn is let down: a moan falling away, then the body
    tone(c, out, t, { type: 'sawtooth', f0: 330, f1: 90, a: 0.02, d: 0.65, gain: 0.22, lp: 1100, vib: 5 });
    noise(c, out, t, { dur: 0.45, gain: 0.16, type: 'lowpass', f0: 1100, f1: 200, off: o.r() });
    thump(c, out, t + 0.55, 90, 40, 0.2, 0.45);
    return 0.95;
  },
  // Episode 3, Batch C: the Bulwark Shell and the Weeping Mother ---
  bulwark_alert(c, out, t, o) {
    // a shell grinding on itself: a low creak with a hard clack as the plates seat
    tone(c, out, t, { type: 'sawtooth', f0: 96, f1: 70, a: 0.05, d: 0.7, gain: 0.2, lp: 520, vib: 4 });
    noise(c, out, t, { dur: 0.6, a: 0.04, gain: 0.14, type: 'bandpass', f0: 380, f1: 240, q: 3, off: o.r() });
    thump(c, out, t + 0.5, 150, 60, 0.12, 0.3);
    return 0.9;
  },
  bulwark_open(c, out, t, o) {
    // the carapace lifting to strike: a wet crack, a grinding rise, then the release
    noise(c, out, t, { dur: 0.34, a: 0.01, gain: 0.26, type: 'bandpass', f0: 500, f1: 2200, q: 1.8, off: o.r() });
    tone(c, out, t, { type: 'sawtooth', f0: 70, f1: 150, a: 0.12, d: 0.3, gain: 0.16, lp: 700 });
    thump(c, out, t + 0.02, 220, 80, 0.1, 0.34);
    return 0.5;
  },
  bulwark_die(c, out, t, o) {
    // the shell lets go: plates falling on plates, then the weight
    noise(c, out, t, { dur: 0.7, a: 0.004, gain: 0.3, type: 'highpass', f0: 1800, f1: 500, off: o.r() });
    tone(c, out, t + 0.05, { type: 'sawtooth', f0: 120, f1: 40, a: 0.03, d: 0.8, gain: 0.2, lp: 400 });
    thump(c, out, t + 0.3, 90, 32, 0.4, 0.5);
    return 1.2;
  },
  weeping_alert(c, out, t, o) {
    // a keening wail that never quite becomes a word
    tone(c, out, t, { type: 'sine', f0: 300, f1: 238, a: 0.12, d: 1.0, gain: 0.2, vib: 9 });
    tone(c, out, t, { type: 'triangle', f0: 452, f1: 360, a: 0.2, d: 0.9, gain: 0.09, vib: 7 });
    noise(c, out, t, { dur: 1.0, a: 0.15, gain: 0.07, type: 'bandpass', f0: 1100, f1: 700, q: 2, off: o.r() });
    return 1.3;
  },
  brood_swell(c, out, t, o) {
    // a sac filling: low wet pressure rising, a creak at the top
    noise(c, out, t, { dur: 1.7, a: 1.0, gain: 0.2, type: 'lowpass', f0: 160, f1: 700, q: 1.2, off: o.r() });
    tone(c, out, t, { type: 'sine', f0: 55, f1: 96, a: 1.0, d: 0.7, gain: 0.22 });
    noise(c, out, t + 1.1, { dur: 0.5, a: 0.2, gain: 0.07, type: 'bandpass', f0: 1800, f1: 3000, q: 4, off: o.r() });
    return 1.9;
  },
  brood_birth(c, out, t, o) {
    // the sac gives way: a wet burst, then two bodies hitting the floor
    thump(c, out, t, 180, 45, 0.26, 0.42);
    noise(c, out, t, { dur: 0.5, a: 0.004, gain: 0.3, type: 'lowpass', f0: 2400, f1: 300, q: 0.8, off: o.r() });
    thump(c, out, t + 0.3, 80, 36, 0.18, 0.28);
    return 0.7;
  },
  tear_windup(c, out, t, o) {
    // she draws a breath through a sob: a falling note and a wet intake
    tone(c, out, t, { type: 'sine', f0: 420, f1: 250, a: 0.06, d: 0.8, gain: 0.17, vib: 8 });
    noise(c, out, t, { dur: 0.8, a: 0.4, gain: 0.1, type: 'bandpass', f0: 700, f1: 1500, q: 2.5, off: o.r() });
    return 0.9;
  },
  tear_lob(c, out, t, o) {
    // the throw: a soft rushing arc
    noise(c, out, t, { dur: 0.45, a: 0.03, gain: 0.2, type: 'bandpass', f0: 500, f1: 1400, q: 1.4, off: o.r() });
    thump(c, out, t, 110, 60, 0.12, 0.2);
    return 0.5;
  },
  tear_land(c, out, t, o) {
    // a heavy drop into something that hisses: a plop, a spatter, a sizzle
    thump(c, out, t, 160, 50, 0.22, 0.4);
    noise(c, out, t, { dur: 0.45, a: 0.003, gain: 0.26, type: 'lowpass', f0: 3200, f1: 500, q: 0.7, off: o.r() });
    noise(c, out, t + 0.1, { dur: 0.8, a: 0.1, gain: 0.08, type: 'highpass', f0: 4200, off: o.r() });
    return 0.95;
  },
  weeping_die(c, out, t, o) {
    // the wail breaks upward and falls away; the sacs let go behind it
    tone(c, out, t, { type: 'sine', f0: 280, f1: 410, a: 0.08, d: 0.35, gain: 0.2, vib: 10 });
    tone(c, out, t + 0.4, { type: 'sine', f0: 410, f1: 60, a: 0.02, d: 1.3, gain: 0.2, vib: 6 });
    noise(c, out, t + 0.5, { dur: 1.1, gain: 0.16, type: 'lowpass', f0: 1400, f1: 120, off: o.r() });
    thump(c, out, t + 1.0, 80, 30, 0.5, 0.5);
    return 1.7;
  },
  // Episode 3, Batch D: the Cantor Acolyte ---
  acolyte_alert(c, out, t, o) {
    // a held three-note chord sung through bells: calm, wrong
    for (const [f, d] of [
      [261.6, 1.6],
      [329.6, 1.4],
      [392, 1.3],
    ])
      bell(c, out, t, f, { decay: d, gain: 0.1, ratio: 2.7, index: 0.9 });
    tone(c, out, t, { type: 'sine', f0: 196, f1: 190, a: 0.15, d: 1.3, gain: 0.14, vib: 5 });
    return 1.6;
  },
  acolyte_draw(c, out, t, o) {
    // the windup of its pulse: a shimmer of bells rising, a held note leaning up
    for (let i = 0; i < 6; i++) bell(c, out, t + i * 0.14, 392 * Math.pow(1.19, i), { decay: 0.7, gain: 0.07, ratio: 3, index: 1 });
    tone(c, out, t, { type: 'sine', f0: 180, f1: 360, a: 0.3, d: 0.7, gain: 0.12 });
    return 1.2;
  },
  acolyte_die(c, out, t, o) {
    // the bells let go in a falling run, then the weight of the robe
    for (let i = 0; i < 5; i++) bell(c, out, t + i * 0.09, 523 * Math.pow(0.84, i), { decay: 0.9, gain: 0.09, ratio: 2.8, index: 1.1 });
    noise(c, out, t + 0.1, { dur: 0.6, gain: 0.1, type: 'lowpass', f0: 1200, f1: 160, off: o.r() });
    thump(c, out, t + 0.45, 95, 38, 0.3, 0.4);
    return 1.4;
  },
  // Episode 4, Batch A: the vents and the air ---
  load_creak(c, out, t, o) {
    // a hoist taking a weight it should not: iron groaning, a cable singing up in pitch
    tone(c, out, t, { type: 'sawtooth', f0: 70, f1: 120, a: 0.3, d: 1.2, gain: 0.12, lp: 500, vib: 5 });
    noise(c, out, t + 0.2, { dur: 1.1, a: 0.5, gain: 0.1, type: 'bandpass', f0: 600, f1: 2400, q: 3, off: o.r() });
    return 1.5;
  },
  load_crash(c, out, t, o) {
    // a container on a deck: the whole floor rings, plate shearing, then the settling
    thump(c, out, t, 90, 30, 0.6, 0.7);
    noise(c, out, t, { dur: 0.7, a: 0.002, gain: 0.4, type: 'bandpass', f0: 900, f1: 220, q: 0.7, off: o.r() });
    tone(c, out, t, { type: 'square', f0: 140, f1: 55, a: 0.003, d: 0.5, gain: 0.12, lp: 900 });
    noise(c, out, t + 0.3, { dur: 1.0, a: 0.1, gain: 0.12, type: 'highpass', f0: 3000, off: o.r() });
    return 1.5;
  },
  vent_launch(c, out, t, o) {
    // a plate lets go: a rush of gas, a thump up through the floor, a long falling whistle as the body leaves it
    noise(c, out, t, { dur: 0.7, a: 0.01, gain: 0.3, type: 'bandpass', f0: 400, f1: 2600, q: 0.9, off: o.r() });
    thump(c, out, t, 90, 40, 0.3, 0.5);
    tone(c, out, t + 0.05, { type: 'sine', f0: 700, f1: 180, a: 0.02, d: 0.9, gain: 0.08 });
    return 1.2;
  },
  hop(c, out, t, o) {
    // a push off the floor: a short scuff and a breath of cloth
    noise(c, out, t, { dur: 0.12, a: 0.004, gain: 0.1, type: 'bandpass', f0: 700, f1: 1400, q: 0.8, off: o.r() });
    tone(c, out, t, { type: 'sine', f0: 190, f1: 260, a: 0.004, d: 0.1, gain: 0.05 });
    return 0.2;
  },
  slide_scrape(c, out, t, o) {
    // boots and a knee over the deck: a long dry rasp that falls away as the speed does
    noise(c, out, t, { dur: 0.75, a: 0.02, gain: 0.16, type: 'highpass', f0: 2400, f1: 900, off: o.r() });
    noise(c, out, t, { dur: 0.6, a: 0.01, gain: 0.1, type: 'bandpass', f0: 500, f1: 220, q: 0.7, off: o.r() });
    return 0.8;
  },
  air_land(c, out, t, o) {
    // boots on a deck after a long fall: a dull ring of plate, a scuff
    thump(c, out, t, 120, 45, 0.18, 0.5);
    noise(c, out, t, { dur: 0.3, a: 0.003, gain: 0.2, type: 'lowpass', f0: 1800, f1: 250, q: 0.7, off: o.r() });
    tone(c, out, t, { type: 'sine', f0: 210, f1: 150, a: 0.004, d: 0.35, gain: 0.07 });
    return 0.5;
  },
  void_fall(c, out, t, o) {
    // the sky takes you: a gasp of air that stops short, a thud of being set down again
    noise(c, out, t, { dur: 0.5, a: 0.02, gain: 0.2, type: 'highpass', f0: 1500, off: o.r() });
    tone(c, out, t, { type: 'sine', f0: 900, f1: 90, a: 0.01, d: 0.7, gain: 0.1 });
    thump(c, out, t + 0.55, 80, 36, 0.3, 0.45);
    return 1.0;
  },
  // Episode 4, Batch B: the Mirror Array ---
  mirror_turn(c, out, t, o) {
    // a quarter step on a brass pivot: a ratchet click, then a ring of glass
    thump(c, out, t, 200, 90, 0.08, 0.2);
    noise(c, out, t, { dur: 0.08, a: 0.001, gain: 0.25, type: 'highpass', f0: 2500, off: o.r() });
    tone(c, out, t + 0.04, { type: 'sine', f0: 1320, f1: 1290, a: 0.003, d: 0.5, gain: 0.07 });
    tone(c, out, t + 0.04, { type: 'sine', f0: 1980, f1: 1960, a: 0.003, d: 0.4, gain: 0.04 });
    return 0.7;
  },
  receiver_lit(c, out, t, o) {
    // light arrives: a rising three-note chime over a soft low hum
    tone(c, out, t, { type: 'sine', f0: 660, f1: 660, a: 0.01, d: 0.9, gain: 0.12 });
    tone(c, out, t + 0.12, { type: 'sine', f0: 990, f1: 990, a: 0.01, d: 1.1, gain: 0.1 });
    tone(c, out, t + 0.24, { type: 'sine', f0: 1320, f1: 1320, a: 0.01, d: 1.4, gain: 0.08 });
    tone(c, out, t, { type: 'triangle', f0: 110, f1: 110, a: 0.2, d: 1.2, gain: 0.05 });
    return 1.7;
  },
  receiver_dark(c, out, t, o) {
    // the light goes: a falling tone and a click
    tone(c, out, t, { type: 'sine', f0: 880, f1: 330, a: 0.005, d: 0.4, gain: 0.07 });
    noise(c, out, t + 0.3, { dur: 0.06, a: 0.001, gain: 0.1, type: 'highpass', f0: 3000, off: o.r() });
    return 0.5;
  },
  vacuum_rush(c, out, t, o) {
    // the air leaves: a hiss that falls away to nothing, a thud through the soles, a high tick of frost
    noise(c, out, t, { dur: 1.2, a: 0.01, gain: 0.3, type: 'highpass', f0: 4200, f1: 600, q: 0.8, off: o.r() });
    thump(c, out, t, 70, 30, 0.3, 0.5);
    tone(c, out, t + 0.1, { type: 'sine', f0: 3400, f1: 1200, a: 0.01, d: 0.8, gain: 0.04 });
    return 1.3;
  },
  air_return(c, out, t, o) {
    // the air comes back: a soft rush rising, a breath
    noise(c, out, t, { dur: 0.9, a: 0.25, gain: 0.2, type: 'lowpass', f0: 300, f1: 2200, q: 0.7, off: o.r() });
    tone(c, out, t + 0.1, { type: 'sine', f0: 220, f1: 330, a: 0.2, d: 0.6, gain: 0.05 });
    return 1.0;
  },
  // Episode 3, Batch E: the Brood Vat, the Reed, the Grand Cantor ---

  vat_swell(c, out, t, o) {
    // a lid straining: a low gurgle climbing, the groan of iron under pressure, a hiss at the top
    noise(c, out, t, { dur: 1.3, a: 0.9, gain: 0.2, type: 'lowpass', f0: 120, f1: 520, q: 1.4, off: o.r() });
    tone(c, out, t, { type: 'sawtooth', f0: 46, f1: 74, a: 0.7, d: 0.6, gain: 0.14, lp: 260, vib: 6 });
    tone(c, out, t + 0.2, { type: 'triangle', f0: 180, f1: 330, a: 0.6, d: 0.5, gain: 0.05 });
    noise(c, out, t + 0.95, { dur: 0.45, a: 0.1, gain: 0.07, type: 'highpass', f0: 3500, off: o.r() });
    return 1.5;
  },
  vat_birth(c, out, t, o) {
    // the dome splits: a thick wet pop, a gout, something heavy landing on the grating
    thump(c, out, t, 150, 40, 0.3, 0.46);
    noise(c, out, t, { dur: 0.55, a: 0.003, gain: 0.3, type: 'lowpass', f0: 2000, f1: 260, q: 0.8, off: o.r() });
    tone(c, out, t + 0.05, { type: 'sawtooth', f0: 220, f1: 70, a: 0.01, d: 0.35, gain: 0.1, lp: 600 });
    thump(c, out, t + 0.4, 70, 30, 0.2, 0.3);
    return 0.8;
  },
  vat_burst(c, out, t, o) {
    // the vat gives up: iron shearing, a flood of liquid, a long boiling fall to nothing
    noise(c, out, t, { dur: 0.35, a: 0.002, gain: 0.34, type: 'bandpass', f0: 1400, f1: 500, q: 1.2, off: o.r() });
    thump(c, out, t, 120, 34, 0.5, 0.55);
    noise(c, out, t + 0.1, { dur: 1.8, a: 0.05, gain: 0.22, type: 'lowpass', f0: 1800, f1: 140, q: 0.9, off: o.r() });
    tone(c, out, t + 0.2, { type: 'sine', f0: 90, f1: 28, a: 0.02, d: 1.4, gain: 0.2 });
    return 2.0;
  },
  reed_die(c, out, t, o) {
    // a reed pipe splits: the note rises, cracks into breath, and the pipe rings off the stone
    tone(c, out, t, { type: 'sawtooth', f0: 330, f1: 520, a: 0.02, d: 0.28, gain: 0.16, lp: 2200, vib: 7 });
    noise(c, out, t + 0.22, { dur: 0.6, a: 0.01, gain: 0.2, type: 'bandpass', f0: 900, f1: 2800, q: 1.1, off: o.r() });
    bell(c, out, t + 0.3, 262, { decay: 1.3, gain: 0.1, ratio: 2.4, index: 1.2 });
    thump(c, out, t + 0.45, 100, 36, 0.3, 0.36);
    return 1.7;
  },
  grandcantor_alert(c, out, t, o) {
    // a chord that is a building clearing its throat: three horns a fifth apart, far too low
    for (const [f, g] of [
      [55, 0.26],
      [82.4, 0.2],
      [110, 0.14],
    ])
      tone(c, out, t, { type: 'sawtooth', f0: f, f1: f * 0.97, a: 0.4, d: 2.0, gain: g, lp: 380, vib: 2.5 });
    bell(c, out, t + 0.2, 196, { decay: 2.0, gain: 0.1, ratio: 2.7, index: 0.9 });
    noise(c, out, t, { dur: 1.8, a: 0.5, gain: 0.07, type: 'lowpass', f0: 500, f1: 150, off: o.r() });
    return 2.4;
  },
  grandcantor_draw(c, out, t, o) {
    // the double pulse gathering: the horn takes a breath that climbs a whole octave
    tone(c, out, t, { type: 'sawtooth', f0: 70, f1: 140, a: 0.9, d: 0.5, gain: 0.22, lp: 600, vib: 4 });
    tone(c, out, t, { type: 'sine', f0: 140, f1: 280, a: 1.0, d: 0.3, gain: 0.12 });
    noise(c, out, t, { dur: 1.3, a: 1.0, gain: 0.1, type: 'bandpass', f0: 300, f1: 1800, q: 1.2, off: o.r() });
    return 1.5;
  },
  horn_blast(c, out, t, o) {
    // a fan of toll-shots out of a horn: one short, ugly brass note
    tone(c, out, t, { type: 'sawtooth', f0: 165, f1: 150, a: 0.01, d: 0.3, gain: 0.2, lp: 900 });
    tone(c, out, t, { type: 'square', f0: 330, f1: 300, a: 0.01, d: 0.18, gain: 0.07, lp: 1400 });
    noise(c, out, t, { dur: 0.3, a: 0.004, gain: 0.14, type: 'bandpass', f0: 600, f1: 1400, q: 1.5, off: o.r() });
    return 0.5;
  },
  grandcantor_die(c, out, t, o) {
    // the horn loses its breath: a fall through every note it ever held, bells failing behind it, then a building settling
    tone(c, out, t, { type: 'sawtooth', f0: 170, f1: 28, a: 0.03, d: 2.6, gain: 0.26, lp: 520, vib: 3.5 });
    for (let i = 0; i < 7; i++) bell(c, out, t + 0.2 + i * 0.22, 466 * Math.pow(0.8, i), { decay: 1.1, gain: 0.07, ratio: 2.8, index: 1 });
    noise(c, out, t + 0.6, { dur: 2.4, a: 0.2, gain: 0.18, type: 'lowpass', f0: 1800, f1: 90, off: o.r() });
    thump(c, out, t + 1.6, 70, 26, 0.9, 0.6);
    return 3.2;
  },
  gatewarden_alert(c, out, t, o) {
    // a gate noticing you: a hinge the size of a house, a boom from inside the arch, bells that stay shut
    tone(c, out, t, { type: 'sawtooth', f0: 38, f1: 31, a: 0.5, d: 2.2, gain: 0.24, lp: 260, vib: 1.5 });
    noise(c, out, t, { dur: 1.6, a: 0.3, gain: 0.12, type: 'bandpass', f0: 240, f1: 120, q: 3.5, off: o.r() });
    thump(c, out, t + 0.5, 90, 30, 0.5, 0.7);
    bell(c, out, t + 0.6, 131, { decay: 2.4, gain: 0.1, ratio: 2.5, index: 0.8 });
    return 2.8;
  },
  gatewarden_draw(c, out, t, o) {
    // the arch drawing wind through itself before a ring goes out or a fist comes down
    tone(c, out, t, { type: 'sine', f0: 60, f1: 180, a: 0.8, d: 0.4, gain: 0.2 });
    noise(c, out, t, { dur: 1.3, a: 0.9, gain: 0.14, type: 'bandpass', f0: 200, f1: 1600, q: 1.3, off: o.r() });
    bell(c, out, t + 0.2, 196, { decay: 1.4, gain: 0.07, ratio: 2.7, index: 0.9 });
    return 1.5;
  },
  gatewarden_die(c, out, t, o) {
    // the gate falls: stone cracking along its whole height, a ring of light going out as a long falling tone, then the keystone
    noise(c, out, t, { dur: 0.5, a: 0.002, gain: 0.34, type: 'bandpass', f0: 1100, f1: 300, q: 1.0, off: o.r() });
    tone(c, out, t, { type: 'sine', f0: 880, f1: 55, a: 0.02, d: 2.6, gain: 0.2 });
    for (let i = 0; i < 6; i++) bell(c, out, t + 0.25 + i * 0.3, 392 * Math.pow(0.78, i), { decay: 1.3, gain: 0.08, ratio: 2.7, index: 1 });
    noise(c, out, t + 0.5, { dur: 2.8, a: 0.3, gain: 0.2, type: 'lowpass', f0: 1600, f1: 70, off: o.r() });
    thump(c, out, t + 1.9, 60, 24, 1.0, 0.75);
    return 3.8;
  },
  gate_chord(c, out, t, o) {
    // the Gate stands open: one low bell struck, an open fifth blooming above it one bell at a time and left ringing, a long breath of air under all
    // of it
    bell(c, out, t, 73.4, { decay: 5.5, gain: 0.2, ratio: 2.76, index: 1.2 });
    bell(c, out, t + 0.9, 146.8, { decay: 5, gain: 0.15, ratio: 3.5, index: 1.3 });
    bell(c, out, t + 1.8, 220, { decay: 5, gain: 0.12, ratio: 3.5, index: 1.1 });
    bell(c, out, t + 2.8, 440, { decay: 4.5, gain: 0.07, ratio: 3.5, index: 0.9 });
    tone(c, out, t, { type: 'sine', f0: 36.7, f1: 36.7, a: 1.4, d: 5.5, gain: 0.1 });
    noise(c, out, t + 0.3, { dur: 4.5, a: 1.8, gain: 0.04, type: 'bandpass', f0: 700, f1: 1500, q: 0.8, off: o.r() });
    return 6.5;
  },
  resonator_ring(c, out, t, o) {
    // a standing fork struck by a noise nowhere near it: a clear ping, then a long pure ring that beats against its own octave
    tone(c, out, t, { type: 'sine', f0: 523, f1: 523, a: 0.002, d: 2.4, gain: 0.2 });
    tone(c, out, t, { type: 'sine', f0: 1046 * 1.003, f1: 1046 * 1.003, a: 0.002, d: 1.6, gain: 0.09 });
    bell(c, out, t, 523, { decay: 0.6, gain: 0.07, ratio: 5.4, index: 0.5 });
    noise(c, out, t, { dur: 0.05, gain: 0.08, type: 'highpass', f0: 4000, f1: 6000, q: 0.8, off: o.r() });
    return 2.6;
  },
  folk_fear(c, out, t, o) {
    // a Vael civilian startled: a thin glass note that jumps and breaks; they cannot sing, only startle
    tone(c, out, t, { type: 'sine', f0: 880, f1: 1480, a: 0.01, d: 0.22, gain: 0.16, vib: 9 });
    tone(c, out, t + 0.1, { type: 'triangle', f0: 1320, f1: 990, a: 0.008, d: 0.2, gain: 0.08, vib: 14 });
    noise(c, out, t, { dur: 0.18, gain: 0.05, type: 'bandpass', f0: 3600, f1: 5200, q: 2.4, off: o.r() });
    return 0.45;
  },
  folk_die(c, out, t, o) {
    // the glass note falls and stops, then the body
    tone(c, out, t, { type: 'sine', f0: 700, f1: 160, a: 0.01, d: 0.55, gain: 0.16, vib: 6 });
    tone(c, out, t, { type: 'triangle', f0: 1050, f1: 240, a: 0.01, d: 0.45, gain: 0.07 });
    noise(c, out, t + 0.05, { dur: 0.3, gain: 0.08, type: 'lowpass', f0: 1800, f1: 300, off: o.r() });
    thump(c, out, t + 0.42, 80, 40, 0.14, 0.4);
    return 0.9;
  },
  innocent_toll(c, out, t) {
    // one dull bell, after the body falls: the count of what was never an enemy
    bell(c, out, t, 123, { decay: 1.6, gain: 0.14, ratio: 2.76, index: 0.8 });
    return 2.0;
  },
  // Campaign 2, Act B: the Zealot ---
  zealot_alert(c, out, t, o) {
    // a Songkeeper sees you: one flat bell note, a breath, and a short rising call, like a sentry's challenge
    bell(c, out, t, 196, { decay: 0.9, gain: 0.12, ratio: 2.4, index: 0.6 });
    tone(c, out, t + 0.25, { type: 'sawtooth', f0: 260, f1: 392, a: 0.03, d: 0.4, gain: 0.14, lp: 1500, vib: 5 });
    noise(c, out, t + 0.2, { dur: 0.25, gain: 0.06, type: 'bandpass', f0: 1800, f1: 1200, q: 2, off: o.r() });
    return 1.1;
  },
  zealot_draw(c, out, t, o) {
    // the lance drawn back: a long hiss of cloth on bone and the small bell at its tip shaking once
    noise(c, out, t, { dur: 0.5, a: 0.18, gain: 0.14, type: 'bandpass', f0: 900, f1: 2400, q: 1.6, off: o.r() });
    bell(c, out, t + 0.1, 880, { decay: 0.25, gain: 0.07, ratio: 3.1, index: 0.4 });
    return 0.6;
  },
  graft_hit(c, out, t, o) {
    // the lance lands and the graft bites: a dull blow, a bronze sting that bends down, a thin drone that lasts as long as the slow
    thump(c, out, t, 140, 50, 0.3, 0.3);
    tone(c, out, t + 0.02, { type: 'sawtooth', f0: 1400, f1: 420, a: 0.004, d: 0.3, gain: 0.14, lp: 2400 });
    bell(c, out, t + 0.04, 311, { decay: 0.7, gain: 0.09, ratio: 2.76, index: 0.8 });
    tone(c, out, t + 0.3, { type: 'sine', f0: 118, f1: 100, a: 0.2, d: 1.8, gain: 0.07, vib: 4 });
    return 2.2;
  },
  zealot_die(c, out, t, o) {
    // plate on stone and the lance letting go: a clatter, a falling groan, the bell at the tip rolling out
    noise(c, out, t, { dur: 0.5, a: 0.004, gain: 0.26, type: 'highpass', f0: 1600, f1: 700, off: o.r() });
    tone(c, out, t + 0.04, { type: 'sawtooth', f0: 210, f1: 62, a: 0.03, d: 0.7, gain: 0.18, lp: 700, vib: 3 });
    thump(c, out, t + 0.3, 100, 36, 0.35, 0.45);
    bell(c, out, t + 0.5, 698, { decay: 0.5, gain: 0.07, ratio: 3.1, index: 0.4 });
    return 1.3;
  },
  // Campaign 2, Act B: the hand lantern ---
  lamp_on(c, out, t, o) {
    // a brass shutter slid and a wick catching: a dry click, a soft breath of flame
    thump(c, out, t, 900, 500, 0.05, 0.1);
    noise(c, out, t + 0.03, { dur: 0.22, a: 0.05, gain: 0.07, type: 'bandpass', f0: 700, f1: 1300, q: 1.2, off: o.r() });
    tone(c, out, t + 0.05, { type: 'sine', f0: 220, f1: 260, a: 0.06, d: 0.2, gain: 0.04 });
    return 0.35;
  },
  lamp_off(c, out, t, o) {
    // the shutter closing: a short click and the flame drawn in
    thump(c, out, t, 700, 380, 0.05, 0.09);
    noise(c, out, t + 0.01, { dur: 0.16, a: 0.002, gain: 0.05, type: 'lowpass', f0: 1800, f1: 400, off: o.r() });
    return 0.25;
  },
  // the Marksman and the Mender ---
  marksman_alert(c, out, t, o) {
    // a Songkeeper with a rifle sees you: a low reed note, a click of a cheek on a stock, a short breath
    tone(c, out, t, { type: 'triangle', f0: 147, f1: 139, a: 0.06, d: 0.7, gain: 0.16, lp: 900, vib: 3 });
    thump(c, out, t + 0.3, 1100, 700, 0.03, 0.1);
    noise(c, out, t + 0.1, { dur: 0.3, a: 0.05, gain: 0.05, type: 'bandpass', f0: 1200, f1: 800, q: 2, off: o.r() });
    return 0.9;
  },
  snipe_tell(c, out, t, o) {
    // the line of light: a thin reed whine that climbs for the whole of the tell (about 1.35 s) and cuts off at the freeze
    tone(c, out, t, { type: 'sine', f0: 520, f1: 1320, a: 0.5, d: 0.9, gain: 0.09, vib: 6 });
    tone(c, out, t + 0.85, { type: 'square', f0: 1320, f1: 1320, a: 0.01, d: 0.45, gain: 0.05, lp: 2600 });
    return 1.4;
  },
  snipe_shot(c, out, t, o) {
    // the shot: a flat crack, the reed ringing after it, a long thin echo
    noise(c, out, t, { dur: 0.09, a: 0.001, gain: 0.34, type: 'highpass', f0: 1800, f1: 1800, off: o.r() });
    thump(c, out, t, 220, 60, 0.14, 0.36);
    tone(c, out, t + 0.02, { type: 'sawtooth', f0: 1800, f1: 340, a: 0.002, d: 0.35, gain: 0.12, lp: 2400 });
    tone(c, out, t + 0.1, { type: 'sine', f0: 392, f1: 388, a: 0.01, d: 1.2, gain: 0.06, vib: 4 });
    return 1.4;
  },
  marksman_die(c, out, t, o) {
    // the rifle clattering on stone, a reed note that goes flat
    noise(c, out, t, { dur: 0.4, a: 0.004, gain: 0.22, type: 'highpass', f0: 1500, f1: 600, off: o.r() });
    tone(c, out, t + 0.05, { type: 'triangle', f0: 175, f1: 80, a: 0.03, d: 0.8, gain: 0.16, lp: 800, vib: 4 });
    thump(c, out, t + 0.25, 100, 40, 0.3, 0.4);
    return 1.2;
  },
  mender_alert(c, out, t, o) {
    // a small Vael sees you: two quick high notes, glass on glass
    bell(c, out, t, 1175, { decay: 0.25, gain: 0.07, ratio: 3.1, index: 0.3 });
    bell(c, out, t + 0.12, 1568, { decay: 0.3, gain: 0.06, ratio: 3.1, index: 0.3 });
    return 0.5;
  },
  mender_hum(c, out, t, o) {
    // the tether made: a soft warm hum that swells, with a faint shimmer of small bells
    tone(c, out, t, { type: 'sine', f0: 262, f1: 330, a: 0.3, d: 1.2, gain: 0.07, vib: 5 });
    tone(c, out, t + 0.1, { type: 'triangle', f0: 523, f1: 660, a: 0.4, d: 1.0, gain: 0.03, vib: 7 });
    bell(c, out, t + 0.4, 1568, { decay: 0.4, gain: 0.03, ratio: 3.1, index: 0.3 });
    return 1.5;
  },
  mender_die(c, out, t, o) {
    // a small glass chime breaking, the hum going out
    noise(c, out, t, { dur: 0.25, a: 0.002, gain: 0.16, type: 'highpass', f0: 3000, f1: 2000, off: o.r() });
    bell(c, out, t + 0.02, 988, { decay: 0.5, gain: 0.07, ratio: 3.1, index: 0.5 });
    tone(c, out, t + 0.05, { type: 'sine', f0: 330, f1: 110, a: 0.02, d: 0.5, gain: 0.08 });
    return 0.9;
  },
  // the chainsaw's voice, as a measurable excerpt (the game plays it sustained, from the saw's own state: sawvoice.js) ---
  saw_loop(c, out, t, o) {
    // idle putter, revs up, bites into something, kicks back into a stall, coughs: 7 seconds, exactly the voice the game runs
    const v = makeSawVoice(c, out);
    for (let i = 0; i <= 56; i++) {
      const tt = i / 8,
        spin = tt < 0.6 ? 0.18 : tt < 2 ? 0.18 + 0.82 * Math.min(1, (tt - 0.6) / 1.2) : tt < 5 ? 1 : tt < 5.5 ? 0.5 : 0.2 + 0.1 * Math.sin(tt * 3);
      v.set({ spin, load: tt >= 3 && tt < 4.6 ? 1 : 0, stall: tt >= 5 && tt < 6.2 ? 1 : 0, t: tt, at: t + tt }, 0.05);
    }
    v.stop(t + 7);
    return 7.4;
  },
  // ammunition loads ---
  load_click(c, out, t, o) {
    // the gun turned to another load: two dry ratchet ticks of a brass collar
    thump(c, out, t, 1500, 900, 0.025, 0.08);
    thump(c, out, t + 0.07, 1900, 1100, 0.02, 0.07);
    noise(c, out, t, { dur: 0.1, a: 0.002, gain: 0.03, type: 'highpass', f0: 3000, f1: 3000, off: o.r() });
    return 0.2;
  },
  ignite_hiss(c, out, t, o) {
    // a creature catching: a short whoosh and a seethe of crackle
    noise(c, out, t, { dur: 0.35, a: 0.01, gain: 0.09, type: 'bandpass', f0: 900, f1: 2400, q: 0.9, off: o.r() });
    noise(c, out, t + 0.08, { dur: 0.4, a: 0.05, gain: 0.05, type: 'highpass', f0: 3500, f1: 2500, off: o.r() });
    tone(c, out, t, { type: 'sawtooth', f0: 140, f1: 90, a: 0.01, d: 0.25, gain: 0.05, lp: 500 });
    return 0.6;
  },
  chill_crack(c, out, t, o) {
    // frost taking hold: a glassy crack, a thin falling ring
    thump(c, out, t, 2600, 700, 0.03, 0.09);
    tone(c, out, t + 0.01, { type: 'sine', f0: 2400, f1: 1500, a: 0.004, d: 0.3, gain: 0.05 });
    tone(c, out, t + 0.02, { type: 'triangle', f0: 3300, f1: 2100, a: 0.004, d: 0.18, gain: 0.03 });
    noise(c, out, t, { dur: 0.12, a: 0.002, gain: 0.05, type: 'highpass', f0: 4500, f1: 4500, off: o.r() });
    return 0.5;
  },
  quench_hiss(c, out, t, o) {
    // a fire meeting water or frost: a long steam hiss, going down
    noise(c, out, t, { dur: 0.6, a: 0.02, gain: 0.08, type: 'bandpass', f0: 3200, f1: 900, q: 0.8, off: o.r() });
    thump(c, out, t, 300, 120, 0.04, 0.05);
    return 0.7;
  },
  lamp_out(c, out, t, o) {
    // the oil gone: the flame gutters, a cough of smoke, a last tick of hot brass
    noise(c, out, t, { dur: 0.5, a: 0.02, gain: 0.1, type: 'bandpass', f0: 500, f1: 180, q: 1.4, off: o.r() });
    tone(c, out, t, { type: 'sawtooth', f0: 190, f1: 90, a: 0.02, d: 0.35, gain: 0.07, lp: 600, vib: 12 });
    thump(c, out, t + 0.55, 1200, 900, 0.03, 0.06);
    return 0.8;
  },
  lamp_dry(c, out, t) {
    // pressed with no oil: the shutter clicks and nothing happens
    thump(c, out, t, 520, 360, 0.04, 0.08);
    return 0.15;
  },
  // Campaign 2, Act B: the chimes (a pentatonic: five notes that cannot clash) ---
  chime_0(c, out, t) {
    // a glass-and-brass bell, note 0
    bell(c, out, t, 392, { decay: 1.5, gain: 0.16, ratio: 2.76, index: 0.5 });
    tone(c, out, t, { type: 'sine', f0: 784, f1: 784, a: 0.004, d: 1.1, gain: 0.07 });
    return 1.8;
  },
  chime_1(c, out, t) {
    // a glass-and-brass bell, note 1
    bell(c, out, t, 440, { decay: 1.5, gain: 0.16, ratio: 2.76, index: 0.5 });
    tone(c, out, t, { type: 'sine', f0: 880, f1: 880, a: 0.004, d: 1.1, gain: 0.07 });
    return 1.8;
  },
  chime_2(c, out, t) {
    // a glass-and-brass bell, note 2
    bell(c, out, t, 523, { decay: 1.5, gain: 0.16, ratio: 2.76, index: 0.5 });
    tone(c, out, t, { type: 'sine', f0: 1046, f1: 1046, a: 0.004, d: 1.1, gain: 0.07 });
    return 1.8;
  },
  chime_3(c, out, t) {
    // a glass-and-brass bell, note 3
    bell(c, out, t, 587, { decay: 1.5, gain: 0.16, ratio: 2.76, index: 0.5 });
    tone(c, out, t, { type: 'sine', f0: 1174, f1: 1174, a: 0.004, d: 1.1, gain: 0.07 });
    return 1.8;
  },
  chime_4(c, out, t) {
    // a glass-and-brass bell, note 4
    bell(c, out, t, 659, { decay: 1.5, gain: 0.16, ratio: 2.76, index: 0.5 });
    tone(c, out, t, { type: 'sine', f0: 1318, f1: 1318, a: 0.004, d: 1.1, gain: 0.07 });
    return 1.8;
  },
  chime_ok(c, out, t) {
    // a phrase answered: the five notes run up and a low note settles under them
    [392, 523, 659, 784, 1046].forEach((f, i) => bell(c, out, t + i * 0.09, f, { decay: 1.2, gain: 0.1, ratio: 2.76, index: 0.4 }));
    tone(c, out, t, { type: 'sine', f0: 196, f1: 196, a: 0.05, d: 1.6, gain: 0.08 });
    return 2.0;
  },
  chime_play(c, out, t) {
    // the tree gathers itself before it plays: a low breath of wood and a small shiver of glass
    tone(c, out, t, { type: 'sine', f0: 98, f1: 130, a: 0.25, d: 0.5, gain: 0.07 });
    bell(c, out, t + 0.2, 1568, { decay: 0.3, gain: 0.03, ratio: 3.1, index: 0.3 });
    return 0.8;
  },
  sweep_tell(c, out, t, o) {
    // the eye opening: one pure tone climbing for the whole of the tell, shimmering, and a bright edge arriving last
    tone(c, out, t, { type: 'sine', f0: 220, f1: 1760, a: 0.4, d: 2.1, gain: 0.16, vib: 18 });
    tone(c, out, t + 0.3, { type: 'triangle', f0: 330, f1: 2640, a: 0.4, d: 1.9, gain: 0.07 });
    noise(c, out, t + 1.4, { dur: 1.0, a: 0.9, gain: 0.09, type: 'highpass', f0: 3000, f1: 6000, q: 0.8, off: o.r() });
    return 2.5;
  },
  sweep_hit(c, out, t, o) {
    // the beam crossing you: a hot crackle and a falling whine
    noise(c, out, t, { dur: 0.22, a: 0.002, gain: 0.3, type: 'bandpass', f0: 3200, f1: 900, q: 1.1, off: o.r() });
    tone(c, out, t, { type: 'sawtooth', f0: 1400, f1: 180, a: 0.004, d: 0.3, gain: 0.14, lp: 3000 });
    thump(c, out, t, 110, 40, 0.25, 0.3);
    return 0.5;
  },
  seal_shatter(c, out, t, o) {
    // a seal breaking under the reflected light: glass in a stone hall, then the bells the glass was holding
    noise(c, out, t, { dur: 0.3, a: 0.001, gain: 0.34, type: 'highpass', f0: 2400, f1: 7000, q: 0.9, off: o.r() });
    for (let i = 0; i < 5; i++) bell(c, out, t + 0.04 + i * 0.07, 1318 * (1 + 0.21 * i), { decay: 0.7, gain: 0.07, ratio: 3.3, index: 0.7 });
    thump(c, out, t, 140, 44, 0.3, 0.4);
    bell(c, out, t + 0.1, 262, { decay: 1.6, gain: 0.1, ratio: 2.5, index: 1 });
    return 1.8;
  },
  seal_die(c, out, t, o) {
    // the crack of the cage: short and dry (the shatter is its own sound)
    noise(c, out, t, { dur: 0.18, a: 0.001, gain: 0.26, type: 'bandpass', f0: 1800, f1: 600, q: 1.2, off: o.r() });
    return 0.3;
  },
  ward_ping(c, out, t, o) {
    // a hit that something sang away: a small glassy ding
    bell(c, out, t, 880, { decay: 0.35, gain: 0.12, ratio: 3.5, index: 0.7 });
    return 0.4;
  },
  shot_whiz(c, out, t, o) {
    // a round going by close: a thin, fast crack of air
    noise(c, out, t, { dur: 0.16, a: 0.004, gain: 0.24, type: 'bandpass', f0: 2600, f1: 5400, q: 1.6, off: o.r() });
    tone(c, out, t, { type: 'sine', f0: 3200, f1: 1500, a: 0.002, d: 0.1, gain: 0.05 });
    return 0.2;
  },
  mother_roar(c, out, t, o) {
    // very low and very long: a pod the size of a room breathing out
    tone(c, out, t, { type: 'sawtooth', f0: 58, f1: 38, a: 0.25, d: 1.7, gain: 0.3, lp: 240, vib: 3 });
    tone(c, out, t, { type: 'sine', f0: 29, f1: 24, a: 0.3, d: 1.7, gain: 0.45 });
    noise(c, out, t, { dur: 1.5, a: 0.2, gain: 0.28, type: 'bandpass', f0: 190, f1: 90, q: 0.8, off: o.r() });
    return 2.1;
  },
  mother_spit(c, out, t, o) {
    // a fan of spores: a deep wet blast
    thump(c, out, t, 170, 55, 0.3, 0.7);
    noise(c, out, t, { dur: 0.5, gain: 0.4, type: 'bandpass', f0: 700, f1: 200, q: 1.0, off: o.r() });
    tone(c, out, t + 0.02, { type: 'sawtooth', f0: 120, f1: 60, a: 0.01, d: 0.3, gain: 0.18, lp: 500 });
    return 0.7;
  },
  mother_hatch(c, out, t, o) {
    // a Gill tears out of its sac
    noise(c, out, t, { dur: 0.3, gain: 0.35, type: 'bandpass', f0: 1800, f1: 500, q: 1.4, off: o.r() });
    tone(c, out, t, { f0: 220, f1: 90, a: 0.005, d: 0.25, gain: 0.4 });
    tone(c, out, t + 0.12, { type: 'sine', f0: 1400, f1: 2400, a: 0.01, d: 0.12, gain: 0.14, vib: 50 });
    return 0.55;
  },
  mother_die(c, out, t, o) {
    // the long fall of the whole line: a growl that never finds the floor
    tone(c, out, t, { type: 'sawtooth', f0: 90, f1: 22, a: 0.1, d: 3.2, gain: 0.32, lp: 300, vib: 4 });
    noise(c, out, t, { dur: 2.6, a: 0.1, gain: 0.3, type: 'lowpass', f0: 900, f1: 80, off: o.r() });
    for (const [dt, f] of [
      [0.3, 130],
      [1.1, 98],
      [2.0, 73],
    ])
      bell(c, out, t + dt, f, { decay: 1.8, gain: 0.2, ratio: 2.6, index: 1.4 });
    thump(c, out, t + 0.1, 70, 28, 0.9, 0.7);
    return 3.6;
  },
  enemy_die(c, out, t, o) {
    tone(c, out, t, { type: 'sawtooth', f0: 200, f1: 58, a: 0.02, d: 0.85, gain: 0.32, lp: 520, vib: 8 });
    noise(c, out, t, { dur: 0.6, gain: 0.3, type: 'lowpass', f0: 1100, f1: 150, off: o.r() });
    thump(c, out, t + 0.6, 90, 34, 0.25, 0.85);
    bell(c, out, t + 0.05, 78, { decay: 1.6, gain: 0.3, ratio: 2.76, index: 1.4 });
    return 1.5;
  },
  // a ringer goes down: a breath let out and the weight of him. (No bell here: his bell has its own sound, bell_drop)
  ringer_die(c, out, t, o) {
    const k = 0.86 + 0.3 * o.r();
    tone(c, out, t, { type: 'sawtooth', f0: 175 * k, f1: 62, a: 0.02, d: 0.42, gain: 0.22, lp: 480, vib: 6 });
    noise(c, out, t, { dur: 0.34, gain: 0.22, type: 'lowpass', f0: 1000 * k, f1: 180, off: o.r() });
    thump(c, out, t + 0.42, 88 * k, 34, 0.24, 0.8);
    noise(c, out, t + 0.42, { dur: 0.12, gain: 0.24, type: 'lowpass', f0: 420, off: o.r() });
    return 0.75;
  },
  // his bell on the floor (belldrop.js decides whether and how it rings): the knock of bronze on wood, the warm ring, two smaller knocks
  bell_drop(c, out, t, o) {
    const B = o.bell ?? null,
      knock = (at, g) => {
        thump(c, out, t + at, 150, 70, 0.07, 0.42 * g);
        noise(c, out, t + at, { dur: 0.05, gain: 0.16 * g, type: 'bandpass', f0: 620, q: 1.1, off: o.r() });
      };
    knock(0, 1);
    knock(BELL_DROP.hops[0], 0.5);
    knock(BELL_DROP.hops[0] + BELL_DROP.hops[1], 0.28);
    if (!B) return 0.5;
    for (const [at, g] of [
      [0, 1],
      [BELL_DROP.hops[0], 0.34],
    ])
      for (const [mul, amp, len] of BELL_PARTIALS)
        tone(c, out, t + at, { f0: B.note * mul, a: 0.006, d: B.decay * len * (at ? 0.6 : 1), gain: B.gain * amp * g });
    return Math.max(0.5, B.decay + 0.05);
  },
  // a pod wakes: wet skin creaking, a heartbeat that hurries
  pod_stir(c, out, t, o) {
    // it kicks on the beat it will open on (LAW, engine/podbell.js)
    for (let i = 0; i < LAW.tremble; i++) {
      thump(c, out, t + i * LAW.beat, 92, 46, 0.14, 0.42 + 0.14 * i);
      thump(c, out, t + (i + 0.5) * LAW.beat, 80, 44, 0.09, 0.16 + 0.1 * i);
    }
    const len = LAW.tremble * LAW.beat;
    noise(c, out, t, { dur: len, a: 0.4, gain: 0.2, type: 'bandpass', f0: 420, f1: 1100, q: 3, off: o.r() });
    return len + 0.1;
  },
  // the amber one hums before it opens: his bell, from inside
  pod_hum(c, out, t) {
    const len = LAW.tremble * LAW.beat;
    tone(c, out, t, { f0: 147, f1: 165, a: len * 0.7, d: len * 0.35, gain: 0.13, vib: 5 });
    tone(c, out, t, { f0: 220, f1: 247, a: len * 0.8, d: len * 0.25, gain: 0.06, vib: 7 });
    return len + 0.2;
  },
  // your own body steps out: one held breath, and the first two notes of the harbour's tune, wrong
  kept_rise(c, out, t, o) {
    noise(c, out, t, { dur: 0.7, a: 0.45, gain: 0.16, type: 'bandpass', f0: 500, f1: 1500, q: 1.4, off: o.r() });
    tone(c, out, t + 0.35, { type: 'triangle', f0: 146.8, a: 0.05, d: 1.4, gain: 0.16, vib: 4 });
    tone(c, out, t + 0.35, { type: 'triangle', f0: 155.6, a: 0.25, d: 1.3, gain: 0.1, vib: 3 });
    tone(c, out, t + 0.35, { f0: 73.4, a: 0.05, d: 1.6, gain: 0.26 });
    return 2;
  },
  // oil that has waited all night takes the flame: a cough, and then it burns
  lamp_catch(c, out, t, o) {
    noise(c, out, t, { dur: 0.16, gain: 0.3, type: 'bandpass', f0: 500, f1: 1900, q: 0.8, off: o.r() });
    thump(c, out, t, 120, 55, 0.18, 0.4);
    noise(c, out, t + 0.12, { dur: 0.9, a: 0.1, gain: 0.16, type: 'lowpass', f0: 1200, f1: 350, off: o.r() });
    return 1.3;
  },
  // a long way off, across the water: one soft note for each window, up the same scale the whole way (nine of them make a tune of it)
  far_window(c, out, t, o) {
    const step = [0, 3, 5, 7, 10, 12, 15, 17, 19][Math.max(0, Math.min(8, (o.n ?? 1) - 1))],
      f = 293.66 * 2 ** (step / 12);
    tone(c, out, t, { type: 'triangle', f0: f, a: 0.06, d: 2.2, gain: 0.13 });
    tone(c, out, t + 0.01, { f0: f * 2, a: 0.05, d: 1.4, gain: 0.05 });
    tone(c, out, t + 0.34, { type: 'triangle', f0: f, a: 0.1, d: 1.8, gain: 0.045 }); // (it comes back off the hill)
    return 2.9;
  },
  // the beacon: the drum takes, the roar goes up, and what the windows have been building to is a whole chord at last
  beacon_roar(c, out, t, o) {
    thump(c, out, t, 90, 28, 0.9, 1.0);
    noise(c, out, t, { dur: 2.6, a: 0.7, gain: 0.5, type: 'lowpass', f0: 300, f1: 1500, off: o.r() });
    noise(c, out, t + 0.6, { dur: 3.4, a: 0.5, gain: 0.22, type: 'bandpass', f0: 900, f1: 420, q: 0.7, off: o.r() });
    [146.83, 220, 293.66, 369.99, 440, 587.33].forEach((f, i) =>
      tone(c, out, t + 0.75 + i * 0.09, { type: i < 2 ? 'sawtooth' : 'triangle', f0: f, a: 0.5, d: 3.6, gain: i < 2 ? 0.07 : 0.1, vib: 3 }),
    );
    tone(c, out, t + 0.7, { f0: 73.42, a: 0.3, d: 4, gain: 0.3 });
    return 5.2;
  },
  // a body off a height: the slap of it on stone, what is inside it, and the echo between the walls
  body_land(c, out, t, o) {
    const k = o.k ?? 0.5,
      low = o.big ? 0.7 : 1;
    noise(c, out, t, { dur: 0.07, gain: 0.5 + 0.3 * k, type: 'lowpass', f0: 2600 * low, f1: 500, off: o.r() });
    thump(c, out, t, 130 * low, 34 * low, o.big ? 0.6 : 0.26, 0.62 + 0.26 * k);
    noise(c, out, t + 0.03, { dur: 0.22 + 0.2 * k, gain: 0.3, type: 'bandpass', f0: 900, f1: 260, q: 1.1, off: o.r() });
    noise(c, out, t + 0.21, { dur: 0.3, a: 0.03, gain: 0.07 + 0.08 * k, type: 'lowpass', f0: 700, f1: 180, off: o.r() });
    return 0.9;
  },
  kept_fell(c, out, t) {
    tone(c, out, t, { type: 'triangle', f0: 220, a: 0.04, d: 0.7, gain: 0.12 });
    tone(c, out, t + 0.22, { type: 'triangle', f0: 146.8, a: 0.04, d: 1.2, gain: 0.14 });
    return 1.5;
  },
  // and splits: a wet tear, the slop on the floor
  pod_burst(c, out, t, o) {
    noise(c, out, t, { dur: 0.26, gain: 0.5, type: 'bandpass', f0: 1700, f1: 380, q: 0.9, off: o.r() });
    thump(c, out, t, 160, 45, 0.3, 0.75);
    noise(c, out, t + 0.22, { dur: 0.4, a: 0.02, gain: 0.3, type: 'lowpass', f0: 900, f1: 200, off: o.r() });
    return 0.7;
  },
  // the light of a room runs together: a low bell played backwards, climbing, and every beat of it nearer (never shrill: it tops out at 300 Hz)
  room_charge(c, out, t, o) {
    const d = o.dur ?? 1.9;
    for (const [f, g] of [
      [73.4, 0.3],
      [110, 0.16],
      [147, 0.1],
    ])
      tone(c, out, t, { type: 'triangle', f0: f, f1: f * 2, a: d * 0.92, d: 0.08, gain: g, lp: 900 });
    noise(c, out, t, { dur: d, a: d * 0.95, gain: 0.3, type: 'bandpass', f0: 180, f1: 1100, q: 1.2, off: o.r() });
    for (let i = 0; i < 4; i++) thump(c, out, t + (i * d) / 4, 90 + 12 * i, 40, 0.16, 0.3 + 0.14 * i);
    return d + 0.1;
  },
  // and goes off: a door as big as the house, and the bell under it
  room_flash(c, out, t, o) {
    thump(c, out, t, 150, 27, 0.9, 1);
    noise(c, out, t, { dur: 0.5, gain: 0.55, type: 'lowpass', f0: 3200, f1: 160, off: o.r() });
    for (const [f, g, d] of [
      [73.4, 0.34, 2.6],
      [147, 0.18, 2],
      [175, 0.12, 1.5],
      [220, 0.09, 1.1],
    ])
      tone(c, out, t, { type: 'triangle', f0: f, a: 0.004, d, gain: g });
    return 2.8;
  },
  // a gull shot down: one cry that breaks off, and the soft thump of it
  gull_shot(c, out, t, o) {
    const k = 0.95 + 0.15 * o.r();
    tone(c, out, t, { type: 'sawtooth', f0: 1500 * k, f1: 620 * k, a: 0.004, d: 0.13, gain: 0.16, lp: 3400, vib: 40 });
    tone(c, out, t, { type: 'triangle', f0: 2300 * k, f1: 900 * k, a: 0.004, d: 0.1, gain: 0.08 });
    thump(c, out, t + 0.05, 150, 60, 0.12, 0.35);
    return 0.5;
  },
  // a gull put up: three falling cries, each shorter
  gull_cry(c, out, t, o) {
    const k = 0.92 + 0.2 * o.r();
    for (const [d, L, g] of [
      [0, 0.34, 0.12],
      [0.36, 0.26, 0.1],
      [0.62, 0.2, 0.07],
    ]) {
      tone(c, out, t + d, { type: 'sawtooth', f0: 1350 * k, f1: 820 * k, a: 0.03, d: L, gain: g, lp: 3600, vib: 24 });
      tone(c, out, t + d, { type: 'triangle', f0: 2050 * k, f1: 1250 * k, a: 0.03, d: L * 0.8, gain: g * 0.5 });
    }
    return 1;
  },
  // the ferry's mooring lines part one after another and the hull groans as the tide takes her
  lines_part(c, out, t, o) {
    for (const [d, f, g] of [
      [0, 210, 0.6],
      [0.34, 170, 0.75],
      [0.95, 140, 0.9],
    ]) {
      crack(c, out, t + d, 0.34 * g, o.r());
      tone(c, out, t + d, { type: 'triangle', f0: f * 2.4, f1: f * 0.5, a: 0.002, d: 0.34, gain: 0.3 * g, vib: 28 });
      thump(c, out, t + d + 0.02, 120, 44, 0.2, 0.5 * g);
    }
    for (const [d, f, g] of [
      [1.2, 58, 0.24],
      [2.3, 47, 0.2],
    ]) {
      tone(c, out, t + d, { type: 'sawtooth', f0: f, f1: f * 1.4, a: 0.35, d: 1.3, gain: g, lp: 420, vib: 5 });
      noise(c, out, t + d, { dur: 1.3, a: 0.3, gain: g * 0.7, type: 'bandpass', f0: 260, f1: 480, q: 6, off: o.r() });
    }
    noise(c, out, t + 1.1, { dur: 2.6, a: 0.8, gain: 0.16, type: 'lowpass', f0: 700, f1: 260, off: o.r() });
    return 4;
  },
  // the bell flings a pod: the swing of it, and a wet whistle going over
  pod_hurl(c, out, t, o) {
    noise(c, out, t, { dur: 0.5, a: 0.08, gain: 0.3, type: 'bandpass', f0: 260, f1: 900, q: 1.4, off: o.r() });
    tone(c, out, t + 0.15, { type: 'triangle', f0: 620 + 90 * o.r(), f1: 240, a: 0.25, d: 1.5, gain: 0.1, vib: 11 });
    return 1.8;
  },
  pod_land(c, out, t, o) {
    thump(c, out, t, 130, 34, 0.42, 1);
    noise(c, out, t, { dur: 0.3, gain: 0.55, type: 'lowpass', f0: 1600, f1: 240, off: o.r() });
    noise(c, out, t + 0.05, { dur: 0.42, a: 0.02, gain: 0.34, type: 'bandpass', f0: 1300, f1: 340, q: 0.9, off: o.r() });
    return 0.8;
  },
  // one shot out of the sky: a wet crack and a small bright chord, the sound of having got it
  sky_pop(c, out, t, o) {
    crack(c, out, t, 0.4, o.r());
    noise(c, out, t, { dur: 0.34, gain: 0.5, type: 'bandpass', f0: 2100, f1: 420, q: 0.8, off: o.r() });
    thump(c, out, t, 190, 60, 0.2, 0.6);
    for (const [d, f] of [
      [0.03, 523],
      [0.09, 784],
    ])
      bell(c, out, t + d, f, { decay: 0.8, gain: 0.09, ratio: 2, index: 0.8 });
    return 1;
  },
  gaunt_screech(c, out, t, o) {
    tone(c, out, t, { type: 'sawtooth', f0: 700, f1: 1500, a: 0.04, d: 0.42, gain: 0.26, lp: 3200, vib: 40 });
    noise(c, out, t, { dur: 0.4, gain: 0.18, type: 'highpass', f0: 2200, off: o.r() });
    return 0.5;
  },
  gaunt_lunge(c, out, t, o) {
    noise(c, out, t, { dur: 0.32, a: 0.02, gain: 0.5, type: 'bandpass', f0: 1500, f1: 450, q: 0.8, off: o.r() });
    tone(c, out, t, { f0: 400, f1: 150, d: 0.25, gain: 0.15 });
    return 0.4;
  },
  creak(c, out, t, o) {
    tone(c, out, t, { type: 'sawtooth', f0: 58 + o.r() * 20, f1: 84 + o.r() * 30, a: 0.15, d: 0.9, gain: 0.07, lp: 300, vib: 3 });
    return 1.2;
  },
  heartbeat(c, out, t) {
    thump(c, out, t, 66, 44, 0.14, 0.7);
    thump(c, out, t + 0.19, 58, 40, 0.16, 0.5);
    return 0.4;
  },
  radio(c, out, t, o) {
    // a transmission: squelch, two beeps, a little static
    noise(c, out, t, { dur: 0.16, gain: 0.32, type: 'bandpass', f0: 2400, q: 0.9, off: o.r() });
    tone(c, out, t + 0.14, { type: 'square', f0: 1046, d: 0.07, gain: 0.05, lp: 2600 });
    tone(c, out, t + 0.24, { type: 'square', f0: 784, d: 0.09, gain: 0.05, lp: 2600 });
    noise(c, out, t + 0.36, { dur: 0.22, a: 0.02, gain: 0.08, type: 'highpass', f0: 3200, off: o.r() });
    return 0.6;
  },
  // --- ui / meta ---
  ui_click(c, out, t) {
    tone(c, out, t, { type: 'square', f0: 920, d: 0.03, gain: 0.09 });
    tone(c, out, t + 0.02, { f0: 1380, d: 0.06, gain: 0.09 });
    return 0.12;
  },
  // the rank's rubber stamp: the arm comes down on paper with a desk under it, and lets go
  ui_stamp(c, out, t, o) {
    thump(c, out, t, 170, 46, 0.16, 0.8);
    noise(c, out, t, { dur: 0.045, gain: 0.5, type: 'bandpass', f0: 900, f1: 380, q: 0.9, off: o.r() });
    noise(c, out, t + 0.002, { dur: 0.16, gain: 0.16, type: 'lowpass', f0: 420, f1: 120, off: o.r() });
    noise(c, out, t + 0.17, { dur: 0.05, a: 0.01, gain: 0.05, type: 'highpass', f0: 2600, off: o.r() });
    return 0.4;
  },
  level_complete(c, out, t) {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => bell(c, out, t + i * 0.16, f, { decay: 1.8, gain: 0.2, ratio: 2, index: 0.8 }));
    return 3.0;
  },
};

// the carbine, the line-thrower, the tuning-fork, the chainsaw (first guesses: not yet heard, not yet measured by audio-qa)
Object.assign(SFX, {
  carbine_fire(c, out, t, o) {
    // a rifle: a short sharp crack over a small thump, the bolt going home; it repeats about eight times a second
    const d = drive(c, out, 1.5);
    crack(c, d, t, 0.32, o.r());
    thump(c, d, t, 170, 55, 0.1, 0.42);
    noise(c, d, t, { dur: 0.05, gain: 0.38, type: 'highpass', f0: 2600, off: o.r() });
    noise(c, d, t, { dur: 0.16, gain: 0.28, type: 'lowpass', f0: 5200, f1: 420, q: 0.5, off: o.r() });
    tone(c, out, t, { type: 'triangle', f0: 2100, f1: 520, d: 0.06, gain: 0.07 });
    tone(c, out, t + 0.04, { type: 'square', f0: 2900, f1: 2200, d: 0.012, gain: 0.03, lp: 5000 });
    return 0.2;
  },
  rocket_fire(c, out, t, o) {
    // the line-thrower: a deep thump, a long rising whoosh, the line hissing out behind it
    const d = drive(c, out, 1.5);
    crack(c, d, t, 0.25, o.r());
    thump(c, d, t, 90, 30, 0.4, 0.6);
    noise(c, d, t, { dur: 0.7, a: 0.03, gain: 0.4, type: 'bandpass', f0: 500, f1: 3200, q: 0.8, off: o.r() });
    noise(c, out, t + 0.02, { dur: 1.0, a: 0.1, gain: 0.16, type: 'highpass', f0: 2500, f1: 1800, off: o.r() });
    tone(c, out, t, { type: 'sawtooth', f0: 140, f1: 380, d: 0.5, gain: 0.09, lp: 900 });
    return 1.1;
  },
  mortar_fire(c, out, t, o) {
    // the bell-breaker: a deep cough out of a bell-mouthed tube, a ring of brass, the bomb whistling up and over
    const d = drive(c, out, 1.4);
    thump(c, d, t, 70, 24, 0.5, 0.55);
    noise(c, d, t, { dur: 0.22, gain: 0.3, type: 'lowpass', f0: 2200, f1: 260, q: 0.6, off: o.r() });
    bell(c, out, t + 0.01, 233, { decay: 0.9, gain: 0.16, ratio: 2.4, index: 1.3 });
    tone(c, out, t + 0.1, { type: 'sine', f0: 700, f1: 1400, a: 0.05, d: 0.9, gain: 0.05, vib: 4 });
    noise(c, out, t + 0.12, { dur: 0.9, a: 0.3, gain: 0.07, type: 'bandpass', f0: 1800, f1: 900, q: 1.6, off: o.r() });
    return 1.1;
  },
  rocket_boom(c, out, t, o) {
    // the big blast: two low thumps, a long falling roar, a crack on top, debris (levels set so the sum peaks under 1.0: audio-qa measured 1.305 at
    // the first levels)
    thump(c, out, t, 64, 20, 1.0, 0.46);
    thump(c, out, t + 0.02, 110, 34, 0.5, 0.27);
    noise(c, out, t, { dur: 1.3, gain: 0.37, type: 'lowpass', f0: 3800, f1: 90, q: 0.6, off: o.r() });
    noise(c, out, t + 0.02, { dur: 0.25, gain: 0.19, type: 'highpass', f0: 2200, off: o.r() });
    for (let i = 0; i < 8; i++) noise(c, out, t + 0.1 + o.r() * 0.9, { dur: 0.06, gain: 0.09, type: 'highpass', f0: 2500 + o.r() * 3500, off: o.r() });
    return 1.5;
  },
  head_tick(c, out, t) {
    bell(c, out, t, 2400, { decay: 0.12, gain: 0.14, ratio: 2.76, index: 0.9 });
    tone(c, out, t, { type: 'square', f0: 3300, f1: 1800, d: 0.03, gain: 0.05, lp: 4800 });
    return 0.2;
  }, // a round in the head: a bright tick over the hit
  grav_grab(c, out, t) {
    tone(c, out, t, { type: 'sine', f0: 140, f1: 420, a: 0.02, d: 0.22, gain: 0.2 });
    tone(c, out, t, { type: 'triangle', f0: 900, f1: 1600, d: 0.18, gain: 0.06 });
    thump(c, out, t + 0.05, 180, 80, 0.1, 0.25);
    return 0.4;
  }, // the beam takes hold: a hum climbing, a soft thunk
  grav_drop(c, out, t, o) {
    tone(c, out, t, { type: 'sine', f0: 400, f1: 110, d: 0.25, gain: 0.14 });
    noise(c, out, t, { dur: 0.2, gain: 0.12, type: 'lowpass', f0: 1200, f1: 200, off: o.r() });
    return 0.3;
  },
  grav_throw(c, out, t, o) {
    thump(c, out, t, 120, 40, 0.3, 0.55);
    noise(c, out, t, { dur: 0.25, gain: 0.32, type: 'bandpass', f0: 400, f1: 2600, q: 0.9, off: o.r() });
    tone(c, out, t, { type: 'sine', f0: 300, f1: 90, d: 0.3, gain: 0.14 });
    return 0.4;
  },
  grav_punt(c, out, t, o) {
    // the shock: a low boom, a falling rush, a ring from the tines
    thump(c, out, t, 80, 26, 0.5, 0.65);
    noise(c, out, t, { dur: 0.45, gain: 0.45, type: 'lowpass', f0: 3000, f1: 200, q: 0.6, off: o.r() });
    tone(c, out, t, { type: 'triangle', f0: 1500, f1: 260, d: 0.35, gain: 0.11 });
    bell(c, out, t + 0.01, 960, { decay: 0.5, gain: 0.1, ratio: 2.1, index: 0.9 });
    return 0.6;
  },
  grav_catch(c, out, t, o) {
    thump(c, out, t, 150, 70, 0.12, 0.38);
    noise(c, out, t, { dur: 0.08, gain: 0.28, type: 'bandpass', f0: 900, q: 1.2, off: o.r() });
    return 0.2;
  },
  shot_reflect(c, out, t, o) {
    tone(c, out, t, { type: 'square', f0: 1400, f1: 3200, d: 0.08, gain: 0.09, lp: 4800 });
    bell(c, out, t, 1900, { decay: 0.4, gain: 0.13, ratio: 2.2, index: 1.0 });
    noise(c, out, t, { dur: 0.06, gain: 0.2, type: 'highpass', f0: 3200, off: o.r() });
    return 0.5;
  },
  shove_impact(c, out, t, o) {
    thump(c, out, t, 90, 35, 0.3, 0.65);
    noise(c, out, t, { dur: 0.25, gain: 0.42, type: 'lowpass', f0: 1800, f1: 200, off: o.r() });
    noise(c, out, t, { dur: 0.1, gain: 0.28, type: 'bandpass', f0: 700, q: 1, off: o.r() });
    return 0.4;
  },
  phys_hit(c, out, t, o) {
    thump(c, out, t, 110, 50, 0.18, 0.5);
    noise(c, out, t, { dur: 0.2, gain: 0.42, type: 'bandpass', f0: 900, f1: 300, q: 0.8, off: o.r() });
    return 0.3;
  }, // wood on a body
  wall_fall(c, out, t, o) {
    // a stone wall gives way: the crack, the weight of it landing, blocks knocking over one another, grit running after them
    const d = drive(c, out, 2);
    crack(c, d, t, 0.5, o.r());
    noise(c, d, t, { dur: 0.16, gain: 0.55, type: 'bandpass', f0: 900, f1: 300, q: 0.5, off: o.r() });
    thump(c, d, t + 0.03, 105, 32, 0.5, 0.6);
    noise(c, d, t, { dur: 1.1, a: 0.03, gain: 0.45, type: 'lowpass', f0: 700, f1: 110, q: 0.6, off: o.r() });
    for (let i = 0; i < 13; i++) {
      const at = t + 0.1 + 1.15 * (i / 13) ** 1.3 + o.r() * 0.07,
        k = 1 - i * 0.06,
        f = 85 + o.r() * 120;
      thump(c, d, at, f, f * 0.55, 0.09, 0.32 * k);
      noise(c, d, at, { dur: 0.045, gain: 0.3 * k, type: 'bandpass', f0: 500 + o.r() * 900, q: 1.1, off: o.r() });
    }
    noise(c, out, t + 0.25, { dur: 1.5, a: 0.2, gain: 0.07, type: 'bandpass', f0: 3000, f1: 1500, q: 0.6, off: o.r() });
    return 1.9;
  },
  knock_hollow(c, out, t, o) {
    // knuckles on a wall that has a room behind it: a dull tap, and the empty space answers low, a moment late
    noise(c, out, t, { dur: 0.03, gain: 0.3, type: 'bandpass', f0: 900, f1: 500, q: 1, off: o.r() });
    tone(c, out, t, { type: 'triangle', f0: 178, f1: 150, d: 0.16, gain: 0.5, lp: 700 });
    tone(c, out, t + 0.012, { type: 'sine', f0: 92, f1: 84, a: 0.01, d: 0.42, gain: 0.55 });
    tone(c, out, t + 0.13, { type: 'sine', f0: 141, f1: 132, a: 0.02, d: 0.3, gain: 0.16 });
    for (let i = 0; i < 5; i++) noise(c, out, t + 0.12 + 0.35 * o.r(), { dur: 0.02, gain: 0.05, type: 'bandpass', f0: 2600 + o.r() * 1500, q: 2, off: o.r() }); // grit
    return 0.7;
  },
  tar_fizz(c, out, t, o) {
    // it catches: a soft whump, then pitch spitting, faster and faster until it goes
    noise(c, out, t, { dur: 0.3, a: 0.05, gain: 0.4, type: 'lowpass', f0: 300, f1: 900, q: 0.7, off: o.r() });
    noise(c, out, t + 0.05, { dur: 1.5, a: 0.5, gain: 0.16, type: 'bandpass', f0: 2600, f1: 5200, q: 0.7, off: o.r() });
    noise(c, out, t + 0.1, { dur: 1.45, a: 0.9, gain: 0.2, type: 'bandpass', f0: 260, f1: 760, q: 0.8, off: o.r() });
    for (let i = 0; i < 18; i++)
      noise(c, out, t + 0.1 + 1.45 * (i / 18) ** 0.7, { dur: 0.012, gain: 0.1 + 0.2 * o.r(), type: 'bandpass', f0: 1200 + 2600 * o.r(), q: 2.5, off: o.r() });
    return 1.7;
  },
  wire_snap(c, out, t, o) {
    // steel under load lets go: a crack, and the end of it whipping away
    crack(c, out, t, 0.6, o.r());
    for (const [f, d, g] of [
      [1460, 0.32, 0.16],
      [2210, 0.22, 0.1],
      [640, 0.4, 0.14],
    ])
      tone(c, out, t, { type: 'triangle', f0: f, f1: f * 0.52, d, gain: g, vib: 18 });
    noise(c, out, t + 0.03, { dur: 0.34, a: 0.08, gain: 0.2, type: 'bandpass', f0: 1500, f1: 4600, q: 1.6, off: o.r() });
    return 0.6;
  },
  cargo_crash(c, out, t, o) {
    // a ton of cases meets the stones: the ground feels it first, then every board at once, then what was in them
    const d = drive(c, out, 2.2);
    thump(c, d, t, 92, 26, 0.6, 0.85);
    crack(c, d, t, 0.5, o.r());
    noise(c, d, t, { dur: 0.24, gain: 0.6, type: 'bandpass', f0: 900, f1: 260, q: 0.5, off: o.r() });
    for (let i = 0; i < 30; i++) {
      const at = t + 0.004 + 0.42 * o.r() ** 1.7,
        f = 380 + o.r() * 1500;
      noise(c, d, at, { dur: 0.014 + o.r() * 0.025, a: 0.0008, gain: 0.25 + 0.3 * o.r(), type: 'bandpass', f0: f, f1: f * 0.7, q: 2, off: o.r() });
    }
    for (let i = 0; i < 11; i++) {
      const f = 150 + o.r() * 300;
      tone(c, out, t + 0.35 + i * 0.09 + o.r() * 0.08, { type: 'triangle', f0: f, f1: f * 0.8, d: 0.07, gain: 0.17 * (1 - i * 0.07), lp: 1800 });
    }
    for (let i = 0; i < 6; i++) tone(c, out, t + 0.5 + i * 0.13, { type: 'sine', f0: 960 + 90 * (i % 2), d: 0.1, gain: 0.05 * (1 - i * 0.12) }); // a shackle, rolling
    noise(c, out, t + 0.1, { dur: 1.3, a: 0.2, gain: 0.1, type: 'lowpass', f0: 700, f1: 200, q: 0.6, off: o.r() });
    return 1.8;
  },
  drum_boom(c, out, t, o) {
    // an iron wheel taller than a man comes down on a floor and rolls on: the blow, the rim ringing low, and the rumble of it going away
    const d = drive(c, out, 1.8);
    thump(c, d, t, 74, 24, 0.75, 0.9);
    noise(c, d, t, { dur: 0.09, gain: 0.5, type: 'bandpass', f0: 620, f1: 200, q: 0.8, off: o.r() });
    for (const [f, g] of [[131, 0.2], [212, 0.13], [347, 0.07]]) tone(c, out, t, { type: 'triangle', f0: f, f1: f * 0.985, d: 1.1, gain: g, lp: 1400 }); // prettier-ignore
    for (let i = 0; i < 9; i++) thump(c, out, t + 0.22 + i * 0.13 + o.r() * 0.03, 58 + 12 * o.r(), 30, 0.12, 0.3 * (1 - i * 0.09));
    noise(c, out, t + 0.1, { dur: 1.5, a: 0.25, gain: 0.22, type: 'lowpass', f0: 260, f1: 110, q: 0.7, off: o.r() });
    return 1.8;
  },
  counter_click(c, out, t, o) {
    // a counting wheel goes over: the lever, the pawl, the wheel home on its stop, and a small bell inside that nobody asked for
    noise(c, out, t, { dur: 0.02, gain: 0.25, type: 'bandpass', f0: 1800, q: 2, off: o.r() });
    for (let i = 0; i < 4; i++) noise(c, out, t + 0.12 + i * 0.1, { dur: 0.012, gain: 0.12, type: 'bandpass', f0: 2600 - i * 200, q: 3, off: o.r() });
    noise(c, out, t + 0.55, { dur: 0.03, gain: 0.55, type: 'bandpass', f0: 1100, q: 1.4, off: o.r() });
    thump(c, out, t + 0.55, 210, 120, 0.07, 0.5);
    tone(c, out, t + 0.57, { type: 'sine', f0: 2349, d: 1.1, gain: 0.13 });
    tone(c, out, t + 0.57, { type: 'sine', f0: 2349 * 2.76, d: 0.4, gain: 0.04 });
    return 1.8;
  },
  bell_shiver(c, out, t, o) {
    // the ring goes through the quay: panes tremble in their putty, a chain or two, dust. Under the bell, never over it
    noise(c, out, t, { dur: 1.1, a: 0.3, gain: 0.035, type: 'bandpass', f0: 5200, f1: 3800, q: 1.2, off: o.r() });
    for (let i = 0; i < 26; i++) {
      const k = i / 26;
      tone(c, out, t + 0.1 + k * 1.15 + 0.02 * o.r(), {
        type: 'triangle',
        f0: 1500 + 420 * (i % 3) + 160 * o.r(),
        d: 0.03,
        gain: 0.05 * Math.sin(Math.PI * Math.min(1, k * 1.05)),
      });
    }
    for (let i = 0; i < 7; i++) tone(c, out, t + 0.35 + 0.8 * o.r(), { type: 'triangle', f0: 620 + 380 * o.r(), d: 0.07, gain: 0.05 });
    return 1.5;
  },
  water_lap(c, out, t, o) {
    // one slap of water against the stones, and it runs off them
    const f = 260 + o.r() * 160;
    noise(c, out, t, { dur: 0.35, a: 0.09, gain: 0.3, type: 'bandpass', f0: f, f1: f * 2.1, q: 1.1, off: o.r() });
    noise(c, out, t + 0.22, { dur: 0.7, a: 0.12, gain: 0.12, type: 'bandpass', f0: f * 3, f1: f * 1.4, q: 0.9, off: o.r() });
    for (let i = 0; i < 4; i++) {
      const g = 380 + o.r() * 420;
      tone(c, out, t + 0.3 + o.r() * 0.5, { f0: g, f1: g * 1.5, a: 0.01, d: 0.05, gain: 0.035 });
    }
    return 1.2;
  },
  small_bell(c, out, t, o) {
    // one of the bells under the roof of Customs Hall comes down: struck once, dull, and it does not ring on; its rope, its fall
    const f = 392 + 90 * o.r();
    bell(c, out, t, f, { decay: 0.7, gain: 0.14, ratio: 2.7, index: 1.1 });
    noise(c, out, t, { dur: 0.05, gain: 0.16, type: 'bandpass', f0: 1500, q: 1, off: o.r() });
    bell(c, out, t + 0.62, f * 0.94, { decay: 0.3, gain: 0.1, ratio: 2.3, index: 1.6 });
    thump(c, out, t + 0.62, 130, 62, 0.09, 0.4);
    return 1.4;
  },
  crate_burst(c, out, t, o) {
    // the blow, the planks CRUNCHING (dozens of tiny breaks, thickest at the start), one long board tearing, and the pieces knocking down
    const d = drive(c, out, 1.7);
    thump(c, d, t, 150, 58, 0.13, 0.5);
    noise(c, d, t, { dur: 0.12, gain: 0.5, type: 'bandpass', f0: 1100, f1: 420, q: 0.6, off: o.r() });
    for (let i = 0; i < 16; i++) {
      const at = t + 0.004 + 0.24 * o.r() ** 1.8,
        f = 480 + o.r() * 1500;
      noise(c, d, at, { dur: 0.012 + o.r() * 0.02, a: 0.0008, gain: 0.3 + 0.3 * o.r(), type: 'bandpass', f0: f, f1: f * 0.7, q: 2.2, off: o.r() });
    }
    tone(c, d, t + 0.05, { type: 'sawtooth', f0: 190 + o.r() * 60, f1: 90, d: 0.17, gain: 0.1, lp: 1400, vib: 30 });
    for (let i = 0; i < 6; i++) {
      const at = t + 0.3 + i * 0.085 + o.r() * 0.07,
        f = 190 + o.r() * 260;
      tone(c, out, at, { type: 'triangle', f0: f, f1: f * 0.8, d: 0.06, gain: 0.15 * (1 - i * 0.1), lp: 1800 });
      noise(c, out, at, { dur: 0.03, gain: 0.14 * (1 - i * 0.1), type: 'bandpass', f0: f * 3, q: 1.6, off: o.r() });
    }
    return 1.05;
  },
  cask_burst(c, out, t, o) {
    // hollow: a drum note, the staves, a hoop ringing round on the stones
    thump(c, out, t, 170, 62, 0.3, 0.55);
    tone(c, out, t, { type: 'triangle', f0: 210, f1: 120, d: 0.22, gain: 0.22, lp: 900 });
    noise(c, out, t, { dur: 0.14, gain: 0.36, type: 'bandpass', f0: 1200, f1: 420, q: 0.8, off: o.r() });
    for (let i = 0; i < 6; i++) {
      const f = 320 + o.r() * 380;
      tone(c, out, t + 0.24 + i * 0.07 + o.r() * 0.06, { type: 'triangle', f0: f, f1: f * 0.8, d: 0.06, gain: 0.12, lp: 2400 });
    }
    for (let i = 0; i < 6; i++)
      tone(c, out, t + 0.34 + 0.12 * i * (1 - i * 0.06), { type: 'sine', f0: 1130 + 40 * (i % 2), d: 0.09, gain: 0.05 * (1 - i * 0.12) });
    return 1.05;
  },
  glass_burst(c, out, t, o) {
    // a pop, the pane going, and the splinters ringing down one by one
    noise(c, out, t, { dur: 0.05, gain: 0.34, type: 'highpass', f0: 2400, off: o.r() });
    noise(c, out, t, { dur: 0.22, gain: 0.16, type: 'highpass', f0: 5200, off: o.r() });
    for (let i = 0; i < 9; i++) {
      const at = t + 0.03 + i * 0.045 + o.r() * 0.05;
      tone(c, out, at, { type: 'sine', f0: 2300 + o.r() * 3200, d: 0.05 + 0.06 * o.r(), gain: 0.055 * (1 - i * 0.08) });
    }
    return 0.7;
  },
  hull_sink(c, out, t, o) {
    // the blow, her timbers groaning as she heels, and the water coming in, slower and slower
    thump(c, out, t, 120, 36, 0.4, 0.6);
    noise(c, out, t, { dur: 0.3, gain: 0.4, type: 'bandpass', f0: 1300, f1: 300, q: 0.7, off: o.r() });
    for (const [d, f0, f1, len] of [
      [0.5, 92, 61, 1.3],
      [2.3, 74, 88, 1.1],
      [4.4, 80, 47, 1.7],
    ])
      tone(c, out, t + d, { type: 'sawtooth', f0, f1, a: 0.25, d: len, gain: 0.1, lp: 420, vib: 7 });
    noise(c, out, t + 0.3, { dur: 6.5, a: 0.8, gain: 0.15, type: 'lowpass', f0: 900, f1: 260, off: o.r() });
    for (let i = 0; i < 16; i++) {
      const at = t + 0.8 + i * 0.33 + o.r() * 0.25,
        f = 150 + o.r() * 190;
      tone(c, out, at, { type: 'sine', f0: f, f1: f * 1.9, d: 0.11, gain: 0.11 * (1 - i * 0.045) });
    }
    return 7;
  },
  phys_break(c, out, t, o) {
    thump(c, out, t, 100, 40, 0.3, 0.5);
    noise(c, out, t, { dur: 0.3, gain: 0.38, type: 'highpass', f0: 1800, off: o.r() });
    for (let i = 0; i < 6; i++) noise(c, out, t + 0.03 + o.r() * 0.25, { dur: 0.04, gain: 0.2, type: 'bandpass', f0: 1200 + o.r() * 1800, q: 2, off: o.r() });
    return 0.5;
  },
  saw_start(c, out, t, o) {
    // a pull and the engine catching: a cough, a climbing roar
    noise(c, out, t, { dur: 0.3, a: 0.1, gain: 0.2, type: 'bandpass', f0: 200, f1: 900, q: 1.2, off: o.r() });
    tone(c, out, t, { type: 'sawtooth', f0: 40, f1: 110, a: 0.02, d: 0.5, gain: 0.17, lp: 700, vib: 20 });
    thump(c, out, t + 0.1, 90, 50, 0.1, 0.3);
    thump(c, out, t + 0.24, 100, 55, 0.1, 0.3);
    return 0.65;
  },
  saw_rev(c, out, t, o) {
    // the engine at speed (it repeats every 0.4 s while the saw runs, so it overlaps into a steady roar)
    tone(c, out, t, { type: 'sawtooth', f0: 95, d: 0.5, a: 0.05, gain: 0.13, lp: 650, vib: 28 });
    tone(c, out, t, { type: 'square', f0: 190, d: 0.5, a: 0.05, gain: 0.045, lp: 900, vib: 30 });
    noise(c, out, t, { dur: 0.5, a: 0.05, gain: 0.1, type: 'bandpass', f0: 1500, q: 1, off: o.r() });
    return 0.55;
  },
  saw_stop(c, out, t) {
    tone(c, out, t, { type: 'sawtooth', f0: 100, f1: 40, d: 0.5, gain: 0.12, lp: 600 });
    return 0.6;
  },
  saw_hit(c, out, t, o) {
    noise(c, out, t, { dur: 0.09, gain: 0.34, type: 'bandpass', f0: 2200 + o.r() * 900, q: 1.5, off: o.r() });
    tone(c, out, t, { type: 'sawtooth', f0: 160 + o.r() * 40, d: 0.09, gain: 0.11, lp: 1200 });
    return 0.12;
  }, // the chain in a body: a burst of grinding, ten times a second
  saw_kick(c, out, t, o) {
    noise(c, out, t, { dur: 0.12, gain: 0.45, type: 'bandpass', f0: 3500, q: 2, off: o.r() });
    tone(c, out, t, { type: 'square', f0: 2800, f1: 900, d: 0.15, gain: 0.1, lp: 5000 });
    bell(c, out, t, 1500, { decay: 0.3, gain: 0.11, ratio: 3.7, index: 1.2 });
    return 0.4;
  }, // plate: the chain skids off the steel
  saw_stall(c, out, t, o) {
    // the engine dies: the roar sinks, sputters, stops
    tone(c, out, t, { type: 'sawtooth', f0: 120, f1: 30, d: 0.8, gain: 0.19, lp: 600, vib: 12 });
    noise(c, out, t, { dur: 0.6, gain: 0.28, type: 'lowpass', f0: 900, f1: 120, off: o.r() });
    for (const dt of [0.25, 0.5, 0.72]) thump(c, out, t + dt, 80, 45, 0.1, 0.3);
    return 1.0;
  },
  saw_restart(c, out, t, o) {
    noise(c, out, t, { dur: 0.25, gain: 0.25, type: 'bandpass', f0: 600, q: 1.5, off: o.r() });
    tone(c, out, t + 0.1, { type: 'sawtooth', f0: 50, f1: 90, d: 0.3, gain: 0.12, lp: 600 });
    thump(c, out, t + 0.2, 90, 50, 0.1, 0.28);
    return 0.5;
  },
});

Object.assign(SFX, marketSfx({ tone, noise, bell, thump, crack, drive })); // Fishmarket Rows (synth_market.js)
Object.assign(SFX, cellarSfx({ tone, noise, bell, thump, crack, drive })); // the Drowned Chandlery (synth_cellar.js)
Object.assign(SFX, reloadSfx({ tone, noise, bell, thump })); // every step of every reload (synth_reload.js)
Object.assign(SFX, madeSfx(SFX)); // the ones made in the foundry and approved (made.js); the recipes above play until those are ready

// ------------------------------------------------------------------ helpers shared with the engine
/** deterministic [0,1) source for offline renders */
/*
 * level a recipe down by `k` (a gain stage in front of its output): the first offline render of the sounds measured peaks above full scale for these
 * five (audio QA: arc_bolt 1.03, melee_hit_heavy 1.13, parry 1.28, guard_break 1.05, pin_thunk 1.16), so they are scaled to peak near 0.9 like the
 * rest; melee_hit peaked at 0.994, too close, and is scaled as well
 */
const scaled = (fn, k) => (c, out, t, o) => {
  const g = c.createGain();
  g.gain.value = k;
  g.connect(out);
  return fn(c, g, t, o);
};
SFX.arc_bolt = scaled(SFX.arc_bolt, 0.85);
SFX.melee_hit = scaled(SFX.melee_hit, 0.88);
SFX.melee_hit_heavy = scaled(SFX.melee_hit_heavy, 0.78);
SFX.parry = scaled(SFX.parry, 0.68);
SFX.guard_break = scaled(SFX.guard_break, 0.84);
SFX.pin_thunk = scaled(SFX.pin_thunk, 0.76);
export function seededRandom(seed = 1) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Render one recipe on an OfflineAudioContext (browser only). Returns {rate, samples:Float32Array, duration}. */
export async function renderSfx(id, { seconds = 3, rate = 44100, seed = 7 } = {}) {
  const ctx = new OfflineAudioContext(1, Math.ceil(seconds * rate), rate);
  const bus = ctx.createGain();
  bus.gain.value = 0.9;
  bus.connect(ctx.destination);
  const duration = SFX[id](ctx, bus, 0.02, { r: seededRandom(seed) });
  const buf = await ctx.startRendering();
  return { rate, samples: buf.getChannelData(0), duration };
}
