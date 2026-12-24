// PT-081: a theme of the smart music (src/audio/score.js) rendered OFFLINE in node to a WAV, from the same score data the game plays: two calm
// phrases, the fight noticed (2 bars), fighting (8 bars),
// overwhelmed (8 bars), the room cleared, the tune back. The instruments are the score's own spectra; the envelopes, drums, bell and room are close
// to music.js but not the same code (WebAudio is not
// in node): it is for the owner's ears before a play, not a measurement. Node only.
//   node tools/dev/score-preview.mjs <theme> <out.wav>
import fs from 'node:fs';
import { THEMES, VOICES, SPECTRA, scoreBar, calmPhrase, battleBeat, battleBar, stinger, beatSeconds } from '../../src/audio/score.js';

// A third argument `long` plays the whole calm order once before the fight; a piece with phases plays each of them.
const [theme = 'harbour', out = theme + '.wav', long] = process.argv.slice(2),
  T = THEMES[theme];
if (!T) {
  console.error('no theme ' + theme);
  process.exit(2);
}
const SR = 44100,
  cb = beatSeconds(T.calm),
  bb = beatSeconds(T.battle),
  meter = T.battle.meter;
const calmLen = (i) => calmPhrase(theme, i).beats * cb,
  plan = [];
let t = 0.5;
const calmN = long ? (T.calm.order ?? T.calm.phrases).length : 2,
  PH = T.battle.phases,
  fightBars = PH ? 2 + PH.reduce((s, p) => s + p[1], 0) : long ? 2 + T.battle.roots.length + 8 : 18,
  hardBar = fightBars - 8;
for (let i = 0; i < calmN; i++) {
  plan.push(['calm', i, t]);
  t += calmLen(i);
}
const b0 = t;
for (let bar = 0; bar < fightBars; bar++) plan.push(['bar', bar, b0 + bar * meter * bb, bar < 2 ? 1 : bar < hardBar ? 2 : 3]);
const clear = b0 + fightBars * meter * bb;
plan.push(['clear', 0, clear]);
plan.push(['calm', 0, clear + 3.6]);
const LEN = clear + 3.6 + calmLen(0) + 3,
  N = Math.ceil(LEN * SR),
  L = new Float64Array(N),
  R = new Float64Array(N),
  LD = new Float64Array(N),
  RD = new Float64Array(N); // (what goes through the amplifier)
let seed = 7;
const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296,
  TAU = Math.PI * 2;
const pan = (p = 0) => [Math.cos(((p + 1) * Math.PI) / 4), Math.sin(((p + 1) * Math.PI) / 4)],
  add = (i, s, [gl, gr]) => {
    if (i >= 0 && i < N) {
      L[i] += s * gl;
      R[i] += s * gr;
    }
  };
const tables = new Map();
const table = (voice, f) => {
  const k = voice + f.toFixed(2);
  if (tables.has(k)) return tables.get(k);
  const spec = SPECTRA[VOICES[voice].spectrum ?? voice],
    n = 2048,
    tb = new Float64Array(n);
  let pk = 0;
  for (let h = 1; h * f < 6000; h++) {
    const a = spec(h * f, h);
    for (let i = 0; i < n; i++) tb[i] += a * Math.sin((TAU * h * i) / n);
  }
  for (const x of tb) pk = Math.max(pk, Math.abs(x));
  for (let i = 0; i < n; i++) tb[i] /= pk || 1;
  tables.set(k, tb);
  return tb;
};
function note(ev, t0, beat) {
  const V = VOICES[ev.voice],
    f = ev.f,
    dur = Math.max(0.05, (ev.dur ?? 1) * beat),
    att = Math.min(V.att, dur / 2),
    rel = ev.rel ?? V.rel,
    tb = table(ev.voice, f),
    drive = V.bus === 'drive',
    ens = V.ens ?? [[0, 0]],
    each = ev.gain / Math.sqrt(ens.length);
  for (const [cents, side] of ens) {
    const g = pan(Math.max(-1, Math.min(1, (ev.pan ?? 0) + side * 0.7))),
      k = 2 ** (cents / 1200),
      wob = rnd() * 6,
      rate = 4.9 + rnd() * 0.6;
    let ph = rnd() * 2048;
    for (let i = Math.floor(t0 * SR); i < Math.min(N, Math.floor((t0 + dur + rel) * SR)); i++) {
      const tt = i / SR - t0,
        gl = ev.glide > 20 ? (ev.glide / f) ** Math.exp(-tt / 0.04) : 1,
        vib = ev.vib ? 2 ** ((ev.vib * Math.min(1, tt / 0.6) * Math.sin(TAU * rate * tt + (V.ens ? wob : 0))) / 1200) : 1;
      ph = (ph + (f * k * gl * vib * 2048) / SR) % 2048;
      const j = Math.floor(ph);
      let s = tb[j] + (tb[(j + 1) % 2048] - tb[j]) * (ph - j);
      const env =
        Math.min(1, tt / att) *
        (V.swell ? V.swell + (1 - V.swell) * Math.min(1, Math.max(0, (tt - att) / ((dur - att) * 0.6))) : 1) *
        (tt < dur ? 1 : V.decay ? 1 : Math.max(0, 1 - (tt - dur) / rel)) *
        (V.decay && tt > att ? Math.exp(-(tt - att) / V.decay) : 1);
      if (drive) {
        LD[i] += s * env * each * g[0];
        RD[i] += s * env * each * g[1];
      } else add(i, s * env * each, g);
    }
  }
}
const BELL = [
  [0.5, 7, 0.5],
  [1, 5, 1],
  [1.191, 4.2, 0.8],
  [1.505, 3.6, 0.55],
  [2, 3.2, 0.7],
  [2.514, 2.4, 0.35],
  [2.662, 2.1, 0.3],
  [3.011, 1.7, 0.22],
  [4.03, 1.3, 0.15],
];
function drum(ev, t0) {
  const g = pan(ev.pan),
    k = ev.voice;
  let ph = 0,
    b1 = 0,
    b2 = 0;
  const len =
    {
      kick: 0.5,
      boom: 2.6,
      snare: 0.3,
      hat: 0.06,
      tomH: 0.5,
      tomL: 0.6,
      anvil: 0.7,
      crash: 2.8,
      bell: 7,
      stamp: 0.2,
      static: 0.25,
      breath: 0.5,
      snap: 0.35,
      taiko: 1.4,
      clank: 1.2,
      grind: 1.2,
    }[k] ?? 0.5;
  for (let i = Math.floor(t0 * SR); i < Math.min(N, Math.floor((t0 + len) * SR)); i++) {
    const tt = i / SR - t0,
      x = rnd() * 2 - 1;
    let s = 0;
    if (k === 'kick') {
      ph += (TAU * (45 + 95 * Math.exp(-tt / 0.035))) / SR;
      s = Math.sin(ph) * Math.exp(-tt / 0.16);
    } else if (k === 'boom') {
      ph += (TAU * (30 + 40 * Math.exp(-tt / 0.25))) / SR;
      s = Math.tanh(1.8 * Math.sin(ph)) * Math.exp(-tt / 0.7) * 1.6;
    } else if (k === 'snare') {
      b1 += 0.55 * (x - b1);
      b2 += 0.12 * (b1 - b2);
      ph += (TAU * 185) / SR;
      s = (b1 - b2) * 1.4 * Math.exp(-tt / 0.09) + Math.sin(ph) * 0.5 * Math.exp(-tt / 0.05);
    } else if (k === 'hat') {
      b1 += 0.95 * (x - b1);
      s = (x - b1) * Math.exp(-tt / 0.018);
    } else if (k === 'tomH' || k === 'tomL') {
      const b = k === 'tomL' ? 72 : 108;
      ph += (TAU * (b + b * 0.6 * Math.exp(-tt / 0.06))) / SR;
      s = Math.sin(ph) * Math.exp(-tt / 0.22);
    } else if (k === 'anvil') {
      for (const [r, a, d] of [
        [1, 1, 0.35],
        [2.76, 0.6, 0.18],
        [5.4, 0.35, 0.09],
        [8.9, 0.2, 0.05],
      ])
        s += a * Math.sin(TAU * 1180 * r * tt) * Math.exp(-tt / d);
      s *= 0.5;
    } else if (k === 'crash') {
      b1 += 0.9 * (x - b1);
      b2 += 0.5 * (b1 - b2);
      s = (b1 - b2) * Math.exp(-tt / 0.8);
    } else if (k === 'stamp') {
      ph += (TAU * (90 + 100 * Math.exp(-tt / 0.02))) / SR;
      b1 += 0.3 * (x - b1);
      s = Math.sin(ph) * Math.exp(-tt / 0.035) + b1 * 1.2 * Math.exp(-tt / 0.014) + (tt > 0.09 ? (x - b1) * 0.2 * Math.exp(-(tt - 0.09) / 0.006) : 0);
    } else if (k === 'static') {
      b1 += 0.25 * (x - b1);
      s = (Math.floor(tt / 0.045) * 7) % 3 ? b1 * 2 * Math.exp(-(tt % 0.045) / 0.012) : 0;
    } else if (k === 'breath') {
      b1 += (0.07 + 0.2 * tt) * (x - b1);
      b2 += 0.03 * (b1 - b2);
      s = (b1 - b2) * 3 * Math.min(tt / 0.42, Math.max(0, (0.5 - tt) / 0.08));
    } else if (k === 'snap') {
      b1 += 0.35 * (x - b1);
      b2 += 0.1 * (b1 - b2);
      ph += (TAU * (170 + 70 * Math.exp(-tt / 0.02))) / SR;
      s = (b1 - b2) * 1.6 * Math.exp(-tt / 0.05) + b2 * 1.5 * Math.exp(-tt / 0.07) + 0.7 * Math.sin(ph) * Math.exp(-tt / 0.045);
    } else if (k === 'taiko') {
      ph += (TAU * (52 + 68 * Math.exp(-tt / 0.05))) / SR;
      b1 += 0.1 * (x - b1);
      s = Math.sin(ph) * Math.exp(-tt / 0.28) + 0.35 * Math.sin(ph * 1.85) * Math.exp(-tt / 0.12) + b1 * Math.exp(-tt / 0.012);
    } else if (k === 'clank') {
      for (const [r, a, d] of [
        [1, 1, 0.22],
        [1.47, 0.8, 0.3],
        [2.09, 0.6, 0.16],
        [3.33, 0.35, 0.1],
      ])
        s += a * 0.6 * Math.sin(TAU * 392 * r * tt) * Math.exp(-tt / d);
      s += x * 0.5 * Math.exp(-tt / 0.01);
    } else if (k === 'grind') {
      const step = Math.floor(tt / 0.075);
      const fc = 420 + 330 * ((step * 0.618) % 1);
      b1 += ((TAU * fc) / SR) * (x - b1);
      b2 += ((TAU * fc * 0.5) / SR) * (b1 - b2);
      s = (b1 - b2) * 3 * Math.exp(-(tt % 0.075) / 0.03) * Math.max(0, Math.sin((Math.PI * tt) / 1.1));
    } else if (k === 'bell') {
      for (const [r, d, a] of BELL) s += a * 0.3 * Math.exp((-6.91 * tt) / d) * Math.sin(TAU * ev.f * r * tt);
    }
    add(i, s * ev.gain, g);
  }
}
// STEMS=1 prints how loud every voice is by itself, calm and fighting, before the room (is the tune over the band?)
const stems = {};
const play = (ev, t0, beat) => {
  if (process.env.STEMS) {
    const k = (t0 < b0 ? 'calm ' : 'fight ') + ev.voice;
    stems[k] = (stems[k] ?? 0) + ev.gain ** 2 * Math.min((ev.dur ?? 0.3) * beat, VOICES[ev.voice]?.decay ?? (VOICES[ev.voice] ? 99 : 0.25));
  }
  return VOICES[ev.voice] ? note(ev, t0, beat) : drum(ev, t0);
};
let lastF = 0;
for (const [k, i, t0, lv] of plan) {
  if (k === 'calm') {
    for (const ev of calmPhrase(theme, i).events) play(ev, t0 + ev.at * cb, cb);
  } else if (k === 'clear') {
    for (const ev of stinger(theme, 'clear')) play(ev, t0 + ev.at * bb, bb);
  } else {
    if (i === 0) for (const ev of stinger(theme, 'start')) play(ev, t0, bb);
    if (i === 2) for (const ev of stinger(theme, 'up2')) play(ev, t0, bb);
    if (i === hardBar) for (const ev of stinger(theme, 'up3')) play(ev, t0, bb);
    // (the bars of the score from the first real bar of the fight on; the phases of a boss one after another)
    let sb = Math.max(0, i - 2);
    if (PH) {
      let k = sb,
        ph = 0;
      while (k >= PH[ph][1] && ph < PH.length - 1) k -= PH[ph++][1];
      sb = scoreBar(theme, k, ph);
    }
    for (let q = 0; q < meter; q++) for (const ev of battleBeat(theme, sb, q, lv)) play(ev, t0 + (q + ev.at) * bb, bb);
    const r = battleBar(theme, sb, lv, lastF);
    lastF = r.lastF;
    for (const ev of r.events) play(ev, t0 + ev.at * bb, bb);
  }
}
// the amplifier (one for everything that goes through it, as in music.js), then the game's own stone room: 2.6 s of darkening noise, convolved
const DRIVE = 2.2;
for (let n = 0; n < N; n++) {
  L[n] += Math.tanh(LD[n] * DRIVE) / Math.tanh(DRIVE);
  R[n] += Math.tanh(RD[n] * DRIVE) / Math.tanh(DRIVE);
}
function fft(re, im, inv) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let b = n >> 1;
    for (; j & b; b >>= 1) j ^= b;
    j ^= b;
    if (i < j) [re[i], re[j], im[i], im[j]] = [re[j], re[i], im[j], im[i]];
  }
  for (let len = 2; len <= n; len <<= 1) {
    const h = len >> 1,
      a = ((inv ? 1 : -1) * TAU) / len,
      c = new Float64Array(h),
      d = new Float64Array(h);
    for (let k = 0; k < h; k++) [c[k], d[k]] = [Math.cos(a * k), Math.sin(a * k)];
    for (let i = 0; i < n; i += len)
      for (let k = 0; k < h; k++) {
        const p = i + k,
          q = p + h,
          x = re[q] * c[k] - im[q] * d[k],
          y = re[q] * d[k] + im[q] * c[k];
        re[q] = re[p] - x;
        im[q] = im[p] - y;
        re[p] += x;
        im[p] += y;
      }
  }
  if (inv) for (let i = 0; i < n; i++) ((re[i] /= n), (im[i] /= n));
}
const IR = Math.floor(SR * 2.6),
  room = [0, 1].map(() => {
    const d = new Float64Array(IR);
    let lp = 0;
    for (let i = 0; i < IR; i++) {
      lp += (0.25 + 0.7 * (1 - i / IR)) * (rnd() * 2 - 1 - lp);
      d[i] = lp * (1 - i / IR) ** 2.2;
    }
    return d;
  }),
  power = Math.sqrt(room.reduce((s, d) => s + d.reduce((a, v) => a + v * v, 0), 0) / (2 * IR)),
  wet = (0.00125 / power) * 0.35; // (a ConvolverNode evens out its room's loudness this way)
const verb = (x, d) => {
  const M = 1 << 18,
    B = M - IR,
    o = new Float64Array(N),
    hr = new Float64Array(M),
    hi = new Float64Array(M);
  hr.set(d);
  fft(hr, hi);
  for (let a = 0; a < N; a += B) {
    const re = new Float64Array(M),
      im = new Float64Array(M);
    re.set(x.subarray(a, Math.min(N, a + B)));
    fft(re, im);
    for (let i = 0; i < M; i++) [re[i], im[i]] = [re[i] * hr[i] - im[i] * hi[i], re[i] * hi[i] + im[i] * hr[i]];
    fft(re, im, true);
    for (let i = 0; i < M && a + i < N; i++) o[a + i] += re[i] * wet;
  }
  return o;
};
const wl = verb(L, room[0]),
  wr = verb(R, room[1]);
for (let n = 0; n < N; n++) {
  L[n] += wl[n];
  R[n] += wr[n];
}
let ss = 0,
  c = 0;
for (let n = Math.floor((b0 + 2 * meter * bb) * SR); n < Math.floor((b0 + 10 * meter * bb) * SR); n++) {
  ss += L[n] ** 2 + R[n] ** 2;
  c += 2;
}
const gain = 0.126 / Math.sqrt(ss / c),
  lim = (y) => {
    const a = Math.abs(y);
    return a < 0.7 ? y : Math.sign(y) * (0.7 + 0.29 * Math.tanh((a - 0.7) / 0.29));
  },
  buf = Buffer.alloc(44 + N * 4);
buf.write('RIFF', 0);
buf.writeUInt32LE(36 + N * 4, 4);
buf.write('WAVEfmt ', 8);
buf.writeUInt32LE(16, 16);
buf.writeUInt16LE(1, 20);
buf.writeUInt16LE(2, 22);
buf.writeUInt32LE(SR, 24);
buf.writeUInt32LE(SR * 4, 28);
buf.writeUInt16LE(4, 32);
buf.writeUInt16LE(16, 34);
buf.write('data', 36);
buf.writeUInt32LE(N * 4, 40);
for (let n = 0; n < N; n++) {
  const f = Math.min(1, (N - n) / (SR * 1.5));
  buf.writeInt16LE(Math.round(lim(L[n] * gain) * f * 32767), 44 + n * 4);
  buf.writeInt16LE(Math.round(lim(R[n] * gain) * f * 32767), 46 + n * 4);
}
fs.writeFileSync(out, buf);
for (const [k, v] of Object.entries(stems).sort((a, b) => b[1] - a[1])) console.log(k.padEnd(20), (10 * Math.log10(v / (k[0] === 'c' ? b0 : clear - b0))).toFixed(1), 'dB');
console.log(
  `wrote ${out}: ${LEN.toFixed(0)} s. calm 0 to ${b0.toFixed(0)} s, noticed ${b0.toFixed(0)}, fighting ${(b0 + 2 * meter * bb).toFixed(0)}, overwhelmed ${(b0 + hardBar * meter * bb).toFixed(0)}, cleared ${clear.toFixed(0)}, the tune back ${(clear + 3.6).toFixed(0)}`,
);
