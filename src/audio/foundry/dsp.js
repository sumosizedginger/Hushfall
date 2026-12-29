// THE FOUNDRY, its tools. Sounds worked out sample by sample instead of being switched together from oscillators: struck things ring in their own
// modes, a voice is a throat with a shape, a breakage is every piece of it landing. Pure functions on plain arrays (no WebAudio, no DOM), so what node
// writes to a file is exactly what the game would play. No samples: everything starts from arithmetic and a seeded random source.
export const TAU = Math.PI * 2;
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
export const lerp = (a, b, k) => a + (b - a) * k;

/** a line through [time, value] points; `exp` bends it the way loudness and pitch are heard */
export function curve(points, exp = false) {
  return (t) => {
    if (t <= points[0][0]) return points[0][1];
    for (let i = 1; i < points.length; i++) {
      const [t1, v1] = points[i],
        [t0, v0] = points[i - 1];
      if (t <= t1) {
        const k = (t - t0) / Math.max(1e-9, t1 - t0);
        return exp ? v0 * (v1 / v0) ** k : v0 + (v1 - v0) * k;
      }
    }
    return points[points.length - 1][1];
  };
}

export class Kit {
  constructor(sr = 44100, seed = 1) {
    this.sr = sr;
    this.s = seed * 2654435761 || 1;
    for (let i = 0; i < 4; i++) this.r();
  }
  /** 0..1 */
  r() {
    this.s = (this.s + 0x6d2b79f5) | 0;
    let t = Math.imul(this.s ^ (this.s >>> 15), 1 | this.s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  /** a..b */
  u(a, b) {
    return a + (b - a) * this.r();
  }
  /** x, give or take the share k */
  j(x, k = 0.05) {
    return x * (1 + (this.r() * 2 - 1) * k);
  }
  pick(a) {
    return a[Math.floor(this.r() * a.length)];
  }
  buf(sec) {
    return new Float32Array(Math.max(1, Math.ceil(sec * this.sr)));
  }
  n(sec) {
    return Math.max(1, Math.round(sec * this.sr));
  }

  // ---------------------------------------------------------------------------------------------------------------- sources
  white(sec) {
    const x = this.buf(sec);
    for (let i = 0; i < x.length; i++) x[i] = this.r() * 2 - 1;
    return x;
  }
  /** equal weight in every octave: the noise of water, wind and rooms */
  pink(sec) {
    const x = this.buf(sec);
    let a = 0,
      b = 0,
      c = 0,
      d = 0;
    for (let i = 0; i < x.length; i++) {
      const w = this.r() * 2 - 1;
      a = 0.99765 * a + w * 0.099046;
      b = 0.963 * b + w * 0.2965164;
      c = 0.57 * c + w * 1.0526913;
      d = a + b + c + w * 0.1848;
      x[i] = d * 0.22;
    }
    return x;
  }
  /** lone clicks at random moments, `rate(t)` a second, each of a random size: crackle, grit, rust, drips */
  dust(sec, rate, lo = 0.1) {
    const x = this.buf(sec),
      f = typeof rate === 'function' ? rate : () => rate;
    for (let i = 0; i < x.length; i++) if (this.r() < f(i / this.sr) / this.sr) x[i] = (this.r() < 0.5 ? -1 : 1) * lerp(lo, 1, this.r() ** 3);
    return x;
  }
  /** a wandering value between -1 and 1 that takes about `sec` to change its mind */
  drift(sec, slow) {
    const x = this.buf(sec),
      step = Math.max(2, this.n(slow));
    let a = this.r() * 2 - 1,
      b = this.r() * 2 - 1;
    for (let i = 0; i < x.length; i++) {
      const k = (i % step) / step;
      if (i && i % step === 0) {
        a = b;
        b = this.r() * 2 - 1;
      }
      x[i] = a + (b - a) * (0.5 - 0.5 * Math.cos(Math.PI * k));
    }
    return x;
  }
  sine(sec, f, phase = 0) {
    const x = this.buf(sec),
      g = typeof f === 'function' ? f : null;
    let p = phase;
    for (let i = 0; i < x.length; i++) {
      x[i] = Math.sin(TAU * p);
      p += (g ? g(i / this.sr) : f) / this.sr;
      if (p > 1) p -= 1;
    }
    return x;
  }

  // ---------------------------------------------------------------------------------------------------------------- shaping
  /** multiplies in place by g(t) */
  env(x, g) {
    let v = g(0);
    for (let i = 0; i < x.length; i += 16) {
      const w = g((i + 16) / this.sr),
        e = Math.min(16, x.length - i);
      for (let k = 0; k < e; k++) x[i + k] *= v + ((w - v) * k) / 16;
      v = w;
    }
    return x;
  }
  /** rises in `a` seconds, falls to a thousandth in `d` */
  hit(x, a, d, g = 1) {
    return this.env(x, (t) => g * (t < a ? t / a : Math.exp((-6.9 * (t - a)) / d)));
  }
  /** a filter that may move (Zavalishin's, stable while it is swept). type: lp hp bp; f in Hz, number or f(t); q */
  svf(x, type, f, q = 0.7) {
    const y = new Float32Array(x.length),
      F = typeof f === 'function' ? f : null,
      m = type === 'lp' ? 0 : type === 'hp' ? 1 : 2;
    let s1 = 0,
      s2 = 0,
      g = 0,
      a1 = 0,
      a2 = 0,
      a3 = 0;
    const k = 1 / q;
    for (let i = 0; i < x.length; i++) {
      if (i === 0 || (F && (i & 15) === 0)) {
        g = Math.tan((Math.PI * clamp(F ? F(i / this.sr) : f, 8, this.sr * 0.46)) / this.sr);
        a1 = 1 / (1 + g * (g + k));
        a2 = g * a1;
        a3 = g * a2;
      }
      const v3 = x[i] - s2,
        v1 = a1 * s1 + a2 * v3,
        v2 = s2 + a2 * s1 + a3 * v3;
      s1 = 2 * v1 - s1;
      s2 = 2 * v2 - s2;
      y[i] = m === 0 ? v2 : m === 1 ? x[i] - k * v1 - v2 : v1 * k;
    }
    return y;
  }
  lp(x, f, q) {
    return this.svf(x, 'lp', f, q);
  }
  hp(x, f, q) {
    return this.svf(x, 'hp', f, q);
  }
  bp(x, f, q) {
    return this.svf(x, 'bp', f, q);
  }
  /** a soft clip: k = how hard it is driven; keeps the level where it was */
  sat(x, k = 2, bias = 0) {
    const n = 1 / Math.tanh(k),
      o = Math.tanh(bias * k);
    for (let i = 0; i < x.length; i++) x[i] = (Math.tanh((x[i] + bias) * k) - o) * n;
    return x;
  }
  /** pulls the loud down so the rest can come up: what makes a gun fill a speaker instead of clicking in it */
  squash(x, { thr = 0.25, ratio = 4, att = 0.004, rel = 0.12, make = 1 } = {}) {
    let e = 0;
    const a = Math.exp(-1 / (att * this.sr)),
      b = Math.exp(-1 / (rel * this.sr));
    for (let i = 0; i < x.length; i++) {
      const v = Math.abs(x[i]);
      e = v > e ? a * e + (1 - a) * v : b * e + (1 - b) * v;
      x[i] *= make * (e > thr ? (e / thr) ** (1 / ratio - 1) : 1);
    }
    return x;
  }

  // ---------------------------------------------------------------------------------------------------------------- things that ring
  /**
   * a struck body: `x` (the blow) goes into a bank of its own notes. modes: [hertz, seconds to die, loudness]. This is what separates a plate from a
   * plank from a pane: not the noise of the blow, but which notes it lets out and how long each is allowed to live.
   */
  ring(x, modes, sec = x.length / this.sr) {
    const y = this.buf(sec),
      n = y.length;
    for (const [f, t60, g] of modes) {
      if (f > this.sr * 0.45 || f < 15) continue;
      const w = (TAU * f) / this.sr,
        r = Math.exp(-6.9 / (Math.max(0.002, t60) * this.sr)),
        b1 = 2 * r * Math.cos(w),
        b2 = -r * r,
        a = g * Math.sin(w),
        stop = Math.min(n, x.length + Math.ceil(t60 * 1.3 * this.sr));
      let y1 = 0,
        y2 = 0;
      for (let i = 0; i < stop; i++) {
        const v = (i < x.length ? a * x[i] : 0) + b1 * y1 + b2 * y2;
        y2 = y1;
        y1 = v;
        y[i] += v;
      }
    }
    return y;
  }
  /** a blow: a half wave `ms` long (short = hard steel, long = a boot), with some grit in it */
  tap(ms, g = 1, grit = 0.15) {
    const x = this.buf(ms / 1000 + 0.001),
      n = Math.max(2, Math.round((ms / 1000) * this.sr));
    // (the same weight of blow whatever its hardness: a hard one is short and tall)
    const k = (g * 1.57) / n;
    for (let i = 0; i < n && i < x.length; i++) x[i] = k * Math.sin((Math.PI * i) / n) * (1 + grit * (this.r() * 2 - 1) * 2);
    return x;
  }

  // ---------------------------------------------------------------------------------------------------------------- putting together
  /** adds y into x at `at` seconds */
  add(x, y, at = 0, g = 1) {
    const o = Math.max(0, Math.round(at * this.sr)),
      e = Math.min(y.length, x.length - o);
    for (let i = 0; i < e; i++) x[o + i] += y[i] * g;
    return x;
  }
  /** a mono sound becomes two ears wide: each ear hears it through its own few late, tiny copies */
  wide(x, amount = 0.35, ms = 14) {
    const L = Float32Array.from(x),
      R = Float32Array.from(x);
    for (let k = 0; k < 5; k++) {
      const d = this.n((ms * (0.25 + this.r() * 0.75)) / 1000),
        e = this.n((ms * (0.25 + this.r() * 0.75)) / 1000),
        g = (amount * (k % 2 ? -1 : 1)) / (1 + k * 0.4);
      for (let i = 0; i < x.length; i++) {
        if (i >= d) L[i] += x[i - d] * g;
        if (i >= e) R[i] -= x[i - e] * g;
      }
    }
    return [L, R];
  }
  /** places a mono piece into a pair of ears, -1 left .. 1 right (a little late in the far ear, as a head does it) */
  place([L, R], x, at, pan = 0, g = 1) {
    const a = ((pan + 1) * Math.PI) / 4,
      late = Math.abs(pan) * 0.0006;
    this.add(L, x, at + (pan > 0 ? late : 0), g * Math.cos(a) * 1.41);
    this.add(R, x, at + (pan < 0 ? late : 0), g * Math.sin(a) * 1.41);
  }
  stereo(sec) {
    return [this.buf(sec), this.buf(sec)];
  }
}

export const peakOf = (x) => {
  let p = 0;
  for (const c of Array.isArray(x) ? x : [x]) for (let i = 0; i < c.length; i++) p = Math.max(p, Math.abs(c[i]));
  return p;
};
/** the loudest it gets over a tenth of a second, with the ear's own weighting roughly in (deep and very high count for less) */
export function loudOf(x, sr) {
  const cs = Array.isArray(x) ? x : [x],
    w = Math.floor(sr * 0.1),
    hk = 1 - Math.exp((-TAU * 110) / sr),
    lk = 1 - Math.exp((-TAU * 9000) / sr);
  let best = 0;
  const e = new Float64Array(Math.ceil(cs[0].length / (w / 2)) + 2);
  for (const c of cs) {
    let h = 0,
      l = 0;
    for (let i = 0; i < c.length; i++) {
      h += hk * (c[i] - h);
      l += lk * (c[i] - h - l);
      const b = Math.floor(i / (w / 2)),
        v = l * l;
      e[b] += v;
      e[b + 1] += v;
    }
  }
  for (const v of e) best = Math.max(best, v);
  return Math.sqrt(best / w / cs.length);
}
/** brings a sound to a loudness without letting any peak through `ceil`: what sticks out is rounded off, not the whole pulled down */
export function level(x, sr, loud, ceil = 0.97) {
  const cs = Array.isArray(x) ? x : [x];
  for (let pass = 0; pass < 3; pass++) {
    const g = loud / (loudOf(cs, sr) || 1);
    for (const c of cs) for (let i = 0; i < c.length; i++) c[i] *= g;
    const p = peakOf(cs);
    if (p <= ceil) break;
    const knee = ceil * 0.6;
    for (const c of cs)
      for (let i = 0; i < c.length; i++) {
        const a = Math.abs(c[i]);
        if (a > knee) c[i] = Math.sign(c[i]) * (knee + (ceil - knee) * Math.tanh((a - knee) / (ceil - knee)));
      }
  }
  return x;
}
/** silence at the end is cut off, and the last hundredth faded, so nothing ever clicks */
export function trim(x, sr, floor = 0.00012) {
  const cs = Array.isArray(x) ? x : [x];
  let end = 0;
  const p = peakOf(cs) * floor;
  for (const c of cs) for (let i = c.length - 1; i > end; i--) if (Math.abs(c[i]) > p) end = i;
  end = Math.min(cs[0].length, end + 1);
  const f = Math.min(end, Math.floor(sr * 0.012));
  const out = cs.map((c) => {
    const y = c.slice(0, end);
    for (let i = 0; i < f; i++) y[end - 1 - i] *= i / f;
    return y;
  });
  return Array.isArray(x) ? out : out[0];
}
