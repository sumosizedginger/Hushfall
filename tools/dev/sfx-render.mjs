// A SOUND WITHOUT A BROWSER: runs a recipe of src/audio/synth.js on a small offline copy of the WebAudio nodes the recipes use (oscillator, gain,
// biquad, wave shaper, noise buffer, a delay without feedback) and writes a WAV, with the numbers that tell a thin sound from a heavy one: peak and
// loudness, and the share of its energy under 150 Hz (weight), 150-1200 (body), 1200-5000 (bite) and over 5000 (hiss). For the owner's ears and for
// comparing two versions; the game's own room, limiter and distance are NOT in it. Node only.
//   node tools/dev/sfx-render.mjs <out folder> <id,id,...> [--src=<another synth.js>]
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const SR = 44100,
  SECONDS = 3.2,
  N = Math.floor(SR * SECONDS);

class Param {
  constructor(v) {
    this.value = v;
    this.ev = [];
    this.mod = [];
  }
  push(k, v, t, c) {
    this.ev.push({ k, v, t, c });
    return this;
  }
  setValueAtTime(v, t) {
    return this.push('set', v, t);
  }
  linearRampToValueAtTime(v, t) {
    return this.push('lin', v, t);
  }
  exponentialRampToValueAtTime(v, t) {
    return this.push('exp', v, t);
  }
  setTargetAtTime(v, t, c) {
    return this.push('tgt', v, t, c);
  }
  cancelScheduledValues() {
    return this;
  }
  render() {
    const out = new Float32Array(N).fill(this.value),
      ev = [...this.ev].sort((a, b) => a.t - b.t);
    let v = this.value,
      t0 = 0;
    for (let i = 0; i <= ev.length; i++) {
      const e = ev[i],
        t1 = e ? e.t : SECONDS,
        prev = ev[i - 1],
        a = Math.max(0, Math.ceil(t0 * SR)),
        b = Math.min(N, Math.ceil(t1 * SR)),
        from = v;
      for (let s = a; s < b; s++) {
        const k = (s / SR - t0) / Math.max(1e-9, t1 - t0);
        if (e?.k === 'lin') v = from + (e.v - from) * k;
        else if (e?.k === 'exp') v = from * (e.v / from) ** k;
        else if (prev?.k === 'tgt') v = prev.v + (from - prev.v) * Math.exp(-(s / SR - t0) / prev.c);
        out[s] = v;
      }
      if (e && e.k !== 'tgt') v = e.v;
      t0 = Math.max(t0, t1);
    }
    for (const m of this.mod) m.render().forEach((x, s) => (out[s] += x));
    return out;
  }
}
class Node {
  constructor(run, params = {}) {
    this.run = run;
    this.inputs = [];
    this.from = 0;
    this.to = Infinity;
    for (const [k, v] of Object.entries(params)) this[k] = new Param(v);
  }
  connect(d) {
    (d instanceof Param ? d.mod : d.inputs).push(this);
    return d;
  }
  disconnect() {}
  start(t = 0, off = 0) {
    this.from = t;
    this.off = off;
  }
  stop(t) {
    this.to = t;
  }
  render() {
    if (!this.buf) {
      const x = new Float32Array(N);
      for (const i of this.inputs) i.render().forEach((v, s) => (x[s] += v));
      this.buf = this.run(this, x);
    }
    return this.buf;
  }
}
const WAVE = {
  sine: (p) => Math.sin(2 * Math.PI * p),
  square: (p) => (p % 1 < 0.5 ? 1 : -1),
  sawtooth: (p) => 2 * (p % 1) - 1,
  triangle: (p) => 1 - 4 * Math.abs((p % 1) - 0.5),
};
const live = (n, s) => s / SR >= n.from && s / SR < n.to;
const osc = (n, x) => {
  const f = n.frequency.render(),
    d = n.detune.render();
  let p = 0;
  for (let s = 0; s < N; s++)
    if (live(n, s)) {
      x[s] = WAVE[n.type](p);
      p = (((p + (f[s] * 2 ** (d[s] / 1200)) / SR) % 1) + 1) % 1;
    }
  return x;
};
const source = (n, x) => {
  const d = n.buffer.getChannelData(0),
    r = n.playbackRate.render();
  let p = (n.off || 0) * SR;
  for (let s = 0; s < N; s++)
    if (live(n, s) && (n.loop || p < d.length)) {
      x[s] = d[Math.floor(p) % d.length];
      p += r[s];
    }
  return x;
};
const biquad = (n, x) => {
  const f = n.frequency.render(),
    q = n.Q.render(),
    out = new Float32Array(N);
  let x1 = 0,
    x2 = 0,
    y1 = 0,
    y2 = 0;
  for (let s = 0; s < N; s++) {
    const w = (2 * Math.PI * Math.min(SR * 0.49, Math.max(1, f[s]))) / SR,
      c = Math.cos(w),
      // a band's Q is a ratio; a low or high pass takes its Q in decibels (the WebAudio rule)
      al = Math.sin(w) / (2 * (n.type === 'bandpass' ? Math.max(1e-4, q[s]) : 10 ** (q[s] / 20))),
      [b0, b1, b2] =
        n.type === 'lowpass' ? [(1 - c) / 2, 1 - c, (1 - c) / 2] : n.type === 'highpass' ? [(1 + c) / 2, -1 - c, (1 + c) / 2] : [al, 0, -al],
      y = (b0 * x[s] + b1 * x1 + b2 * x2 + 2 * c * y1 - (1 - al) * y2) / (1 + al);
    [x2, x1, y2, y1] = [x1, x[s], y1, y];
    out[s] = y;
  }
  return out;
};
const shaper = (n, x) =>
  x.map((v) => {
    const p = ((Math.max(-1, Math.min(1, v)) + 1) / 2) * (n.curve.length - 1),
      i = Math.min(n.curve.length - 2, Math.floor(p));
    return n.curve[i] + (n.curve[i + 1] - n.curve[i]) * (p - i);
  });
function offline() {
  const set = (n, o) => Object.assign(n, o);
  return {
    sampleRate: SR,
    currentTime: 0,
    createOscillator: () => set(new Node(osc, { frequency: 440, detune: 0 }), { type: 'sine' }),
    createGain: () =>
      new Node(
        (n, x) => {
          const g = n.gain.render();
          return x.map((v, s) => v * g[s]);
        },
        { gain: 1 },
      ),
    createBiquadFilter: () => set(new Node(biquad, { frequency: 350, Q: 1, gain: 0, detune: 0 }), { type: 'lowpass' }),
    createWaveShaper: () => new Node(shaper),
    createBufferSource: () => new Node(source, { playbackRate: 1 }),
    createDelay: () => new Node((n, x) => x.map((_, s) => x[s - Math.round(n.delayTime.value * SR)] ?? 0), { delayTime: 0 }),
    createStereoPanner: () => new Node((n, x) => x, { pan: 0 }),
    createBuffer: (c, len) => {
      const d = new Float32Array(len);
      return { getChannelData: () => d, length: len };
    },
  };
}
/** the recipe's samples */
export function renderSfx(SFX, id, seed = 3) {
  const ctx = offline(),
    out = ctx.createGain();
  let s = seed;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 5; i++) r();
  const len = SFX[id](ctx, out, 0, { r });
  return { len, x: out.render() };
}
/** peak, loudness of the loudest 50 ms, and the share of the energy in four bands */
export function measure(x) {
  const band = (lo, hi) => {
      let y = x;
      for (const [type, f] of [
        ['highpass', lo],
        ['lowpass', hi],
      ])
        for (let k = 0; f && k < 2; k++) {
          const n = new Node(biquad, { frequency: f, Q: 0 });
          y = Object.assign(n, { type }).run(n, y);
        }
      return y.reduce((a, v) => a + v * v, 0);
    },
    e = [band(0, 150), band(150, 1200), band(1200, 5000), band(5000, 0)],
    all = e.reduce((a, b) => a + b, 0) || 1,
    w = Math.floor(SR * 0.05);
  let peak = 0,
    loud = 0;
  for (let i = 0; i + w <= N; i += w) {
    let sum = 0;
    for (let k = i; k < i + w; k++) {
      peak = Math.max(peak, Math.abs(x[k]));
      sum += x[k] * x[k];
    }
    loud = Math.max(loud, Math.sqrt(sum / w));
  }
  return { peak, loud, bands: e.map((v) => Math.round((100 * v) / all)) };
}
function wav(x) {
  const b = Buffer.alloc(44 + x.length * 2);
  b.write('RIFF', 0);
  b.writeUInt32LE(36 + x.length * 2, 4);
  b.write('WAVEfmt ', 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(1, 22);
  b.writeUInt32LE(SR, 24);
  b.writeUInt32LE(SR * 2, 28);
  b.writeUInt16LE(2, 32);
  b.writeUInt16LE(16, 34);
  b.write('data', 36);
  b.writeUInt32LE(x.length * 2, 40);
  x.forEach((v, i) => b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), 44 + i * 2));
  return b;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [dir, ids] = process.argv.slice(2),
    src = process.argv.find((a) => a.startsWith('--src='))?.slice(6) ?? path.resolve(import.meta.dirname, '../../src/audio/synth.js'),
    { SFX } = await import(pathToFileURL(src).href);
  fs.mkdirSync(dir, { recursive: true });
  console.log('sound            peak  loud  | weight body bite hiss (% of its energy)');
  for (const id of ids.split(',')) {
    const { len, x } = renderSfx(SFX, id),
      m = measure(x);
    fs.writeFileSync(path.join(dir, id + '.wav'), wav(x.subarray(0, Math.min(N, Math.ceil((len + 0.1) * SR)))));
    console.log(id.padEnd(16), m.peak.toFixed(2), ' ' + m.loud.toFixed(3), '|', m.bands.map((b) => String(b).padStart(4)).join(' '), ` ${len.toFixed(2)} s`);
  }
}
