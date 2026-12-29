// THE FOUNDRY, what things are made of. Each material is a table of its own notes and how long it lets them live; each thing that happens to it (a
// blow, a break, a scrape, a pour) is built out of those. `K` is a Kit (dsp.js).
import { TAU } from './dsp.js';

/** the notes of a free bar, a thin plate, a tube; bells are listed one by one below */
const BAR = [1, 2.756, 5.404, 8.933, 13.34, 18.64];
const plate = (K, n, aspect = 0.72) => {
  const out = [];
  for (let a = 1; a < 9; a++) for (let b = 1; b < 9; b++) out.push((a * a + b * b * aspect) / (1 + aspect));
  return out.sort((p, q) => p - q).slice(0, n);
};
/** T: how long its lowest note lives (s); fc and p: above fc hertz the notes die faster and faster */
export const STUFF = {
  oak: { dirt: 0.7, T: 0.16, fc: 420, p: 0.9, set: 'plate', n: 14 },
  plank: { dirt: 1, T: 0.09, fc: 300, p: 1, set: 'plate', n: 12 },
  glass: { dirt: 0.12, T: 0.5, fc: 5200, p: 1.1, set: 'plate', n: 5 },
  iron: { dirt: 0.22, T: 1.1, fc: 900, p: 0.8, set: 'plate', n: 22 },
  sheet: { dirt: 0.25, T: 0.8, fc: 1500, p: 0.7, set: 'plate', n: 34 },
  steel: { dirt: 0.3, T: 0.35, fc: 3500, p: 0.9, set: 'bar', n: 6 },
  brass: { dirt: 0.2, T: 0.55, fc: 4200, p: 0.9, set: 'bar', n: 5 },
  bone: { dirt: 1, T: 0.05, fc: 1500, p: 1, set: 'bar', n: 4 },
  stone: { dirt: 1.6, T: 0.03, fc: 900, p: 1, set: 'plate', n: 10 },
};
/** however many notes a thing has, it is as loud as one */
const even = (m) => {
  const k = Math.hypot(...m.map((x) => x[2])) || 1;
  return m.map(([f, t, g]) => [f, t, g / k]);
};
export function modesOf(K, stuff, f0, { n, bright = 1, long = 1, loose = 0.03 } = {}) {
  const S = STUFF[stuff],
    set = S.set === 'bar' ? BAR : plate(K, n ?? S.n, K.u(0.55, 0.85));
  return even(
    set.slice(0, n ?? S.n).map((k, i) => {
      const f = f0 * k * (1 + (K.r() * 2 - 1) * loose);
      return [f, (long * S.T) / (1 + (f / S.fc) ** S.p), (K.u(0.45, 1) * bright ** (i ? Math.log2(k) : 0)) / (1 + i * 0.12)];
    }),
  );
}
/** one blow on one thing */
export function knock(K, stuff, f0, { ms = 1.2, g = 1, sec = 0.5, dirt = 1, ...o } = {}) {
  const S = STUFF[stuff],
    modes = modesOf(K, stuff, f0, o),
    y = K.ring(K.tap(ms, g, 0.5), modes, sec);
  // the two of them do not meet at one point: the same blow again, much weaker, a breath later
  K.add(
    y,
    K.ring(
      K.tap(ms * 0.6, g * 0.35, 0.8),
      modes.map(([f, t, a]) => [f, t, a * K.u(0.2, 1.4)]),
      Math.max(0.02, sec - 0.02),
    ),
    K.u(0.003, 0.012),
  );
  // and what is not a note at all: grain, dust, the skin of the thing. Without it wood is a xylophone
  const d = (S.dirt ?? 0.5) * dirt * g,
    long = Math.min(sec, Math.max(0.012, S.T * (o.long ?? 1) * 0.45));
  const lo = K.hit(K.bp(K.white(long), Math.min(9000, f0 * 2.4), 0.5), 0.0006, long),
    hi = K.hit(K.hp(K.white(long), Math.min(6000, f0 * 5 + 900)), 0.0003, long * 0.3);
  K.add(y, lo, 0, 1.5 * d);
  return K.add(y, hi, 0, (0.75 * d) / Math.max(1, ms * 0.7));
}

/**
 * a real bell: hum, prime, minor third, fifth, nominal and what lies above, each split into two that beat (no bell is perfectly round: that slow
 * throb is what the ear calls bronze). `crack` = a flawed bell: the split is wide and the upper notes die.
 */
export function bellModes(K, f, { T = 6, crack = 0, bright = 1, split = 0.0018 } = {}) {
  const P = [
    [0.5, 1, 0.55],
    [1, 0.62, 0.6],
    [1.19, 0.55, 0.85],
    [1.5, 0.3, 0.4],
    [2, 0.34, 1],
    [2.51, 0.2, 0.45],
    [2.66, 0.19, 0.4],
    [3.01, 0.2, 0.85],
    [3.62, 0.12, 0.3],
    [4.16, 0.14, 0.75],
    [5.43, 0.11, 0.65],
    [6.79, 0.085, 0.55],
    [8.21, 0.065, 0.45],
    [9.7, 0.05, 0.4],
    [11.3, 0.04, 0.34],
    [13.1, 0.032, 0.28],
    [15.2, 0.026, 0.24],
    [17.6, 0.02, 0.2],
  ];
  const out = [];
  for (const [k, t, g] of P) {
    const s = split * K.u(0.6, 1.5) * (1 + crack * 9),
      w = g * bright ** Math.log2(Math.max(0.5, k)),
      life = T * t * (crack ? 1 / (1 + crack * (1 + k)) : 1);
    out.push([f * k * (1 - s), life, w * 0.55], [f * k * (1 + s), life * K.u(0.85, 1.1), w * 0.45]);
  }
  return even(out);
}
/** a bell struck: ms = the clapper (6 = a wrapped iron ball on a great bell, 0.4 = a tack hammer) */
export function toll(K, f, { ms = 3, g = 1, sec = 4, clap = 0.25, ...o } = {}) {
  const y = K.ring(K.tap(ms, g, 0.25), bellModes(K, f, o), sec);
  if (clap) K.add(y, knock(K, 'iron', K.j(310, 0.1), { ms: 0.7, sec: 0.2, long: 0.25 }), 0, clap * g); // iron on bronze, before the note opens
  return y;
}

/** many pieces landing: `n` of them, spread by `when(u)`, each made by make(size 0..1). The sound of anything that breaks */
export function scatter(K, out, n, when, make, { spread = 0.8, g = 1 } = {}) {
  for (let i = 0; i < n; i++) {
    const size = K.r() ** 2.2,
      at = when(K.r(), size),
      y = make(size);
    K.place(out, y, at, K.u(-spread, spread), g * (0.25 + 0.75 * size));
  }
  return out;
}
/** something dropped: it bounces, each time sooner, softer and a little different */
export function bounce(K, out, make, { at = 0, first = 0.16, keep = 0.62, times = 6, pan = 0, g = 1 } = {}) {
  let t = at,
    gap = first,
    v = g;
  for (let i = 0; i < times; i++) {
    K.place(out, make(v), t, pan + i * 0.04, v);
    t += gap * K.u(0.85, 1.12);
    gap *= keep;
    v *= keep * K.u(0.8, 1.1);
  }
  return out;
}

/** wood or rope or a hinge that sticks and slips: every slip is a tiny blow on the thing itself. rate(t) = slips a second */
export function creak(K, sec, rate, stuff = 'oak', f0 = 180, { g = 1, rough = 0.35, ...o } = {}) {
  // three places take the load in turn, each with its own notes; a grip that holds longer lets go harder; and it catches, and it runs
  const spots = [K.buf(sec), K.buf(sec), K.buf(sec)],
    mood = K.drift(sec, 0.055),
    load = K.drift(sec, 0.13);
  let t = 0.004,
    held = 1;
  while (t < sec) {
    const i = Math.min(mood.length - 1, Math.floor(t * K.sr)),
      r = rate(t) * (1 + 0.55 * mood[i]);
    if (r > 0.5) {
      const v = held * K.u(0.35, 1) * (0.35 + 0.65 * Math.max(0, 0.5 + load[i]));
      K.add(spots[Math.floor(K.r() * 3)], K.tap(K.u(0.12, 0.6), v, 0.5), t);
      if (K.r() < 0.4) K.add(spots[0], K.tap(0.1, v * 0.5), t + K.u(0.001, 0.004));
    }
    held = 1 + (K.r() * 2 - 1) * (0.35 + rough);
    if (K.r() < 0.05) held *= 2.6;
    t += r > 0.5 ? held / r : 0.02;
  }
  const y = K.buf(sec);
  for (const [k, x] of spots.entries()) K.add(y, K.ring(x, modesOf(K, stuff, f0 * [1, 1.37, 1.81][k], { loose: 0.09, bright: 1.12, ...o }), sec));
  K.add(y, K.hp(spots[0], 1600), 0, 0.35);
  const rub = K.env(K.bp(K.pink(sec), f0 * 6, 0.8), (u) => 0.12 * Math.min(1, rate(u) / 60)); // (the two faces rubbing)
  K.add(y, rub);
  for (let i = 0; i < y.length; i++) y[i] *= g;
  return K.env(y, (u) => Math.min(1, u / 0.01, (sec - u) / 0.05));
}
/** stretched wood letting go: fibres, not a bang. dens = fibres a second, falling away */
export function splinter(K, sec, dens = 900, f0 = 700) {
  const x = K.dust(sec, (t) => dens * Math.exp((-4.5 * t) / sec), 0.05),
    y = K.ring(x, modesOf(K, 'plank', f0, { n: 10, loose: 0.2, long: 0.5 }), sec);
  K.add(y, K.hp(x, 1800), 0, 0.5);
  return y;
}
/** one bubble closing in water: its note rises as it shrinks (Minnaert). r = its size in mm */
export function bubble(K, mm, g = 1) {
  const f = 3000 / mm,
    T = Math.min(0.16, 0.045 * Math.sqrt(mm)),
    up = K.r() < 0.12 ? K.u(0.3, 0.8) : K.u(0, 0.16); // (few of them chirp; a wet thing is not a cartoon)
  const x = K.sine(T, (t) => f * (1 + (up * t) / T));
  return K.hit(x, 0.0015, T, g);
}
/** water: bubbles by the hundred over a body of moving noise. when(u) places them, [lo, hi] mm their sizes */
export function water(K, out, n, when, [lo, hi], g = 1, spread = 0.8) {
  let last = 0;
  for (let i = 0; i < n; i++) {
    const at = when(K.r());
    last = Math.max(last, at);
    K.place(out, K.lp(bubble(K, lo * (hi / lo) ** (K.r() ** 1.6), 1), 2600), at, K.u(-spread, spread), 0.42 * g * K.u(0.1, 1) ** 1.5);
  }
  // the spray and the sheet of it: most of water is not bubbles
  const sec = last + 0.15;
  for (const p of [-spread, spread]) {
    const m = K.drift(sec, 0.03),
      x = K.bp(K.pink(sec), (t) => 2300 * Math.exp((-1.6 * t) / sec), 0.6);
    for (let i = 0; i < x.length; i++) x[i] *= Math.max(0, 0.35 + m[i]);
    K.place(
      out,
      K.env(x, (t) => Math.sin(Math.PI * Math.min(1, t / sec) ** 0.6)),
      0,
      p,
      0.9 * g,
    );
  }
  return out;
}
/** flesh: a slap with no note, then what is wet lets go of itself */
export function wet(K, sec = 0.3, g = 1, size = 1) {
  const y = K.buf(sec),
    slap = K.lp(K.white(0.09), (t) => (2600 / size) * Math.exp(-t * 28) + 260, 0.8);
  K.add(y, K.hit(slap, 0.001, 0.09), 0, 1.6 * g);
  K.add(
    y,
    K.hit(
      K.sine(0.12, (t) => (125 / size) * Math.exp(-t * 7) + 38),
      0.002,
      0.13,
    ),
    0,
    0.9 * g,
  );
  const n = Math.round(26 * sec * 3);
  for (let i = 0; i < n; i++) {
    const u = K.r() ** 1.7;
    K.add(y, bubble(K, K.u(2.2, 9) * size), 0.01 + u * sec * 0.75, 0.15 * g * (1 - u));
  }
  // skin parting from skin: tiny tears of noise, close together at first
  const tear = K.bp(
    K.dust(sec, (t) => 1400 * Math.exp((-6 * t) / sec), 0.1),
    1700 / Math.sqrt(size),
    0.7,
  );
  K.add(y, tear, 0.004, 2.2 * g);
  return y;
}
/**
 * the front of an explosion: pressure jumps in no time, falls through nothing, and comes back (Friedlander's curve), and behind it air that is torn
 * instead of pushed. T = how long the push lasts: 0.6 ms a pistol, 3 ms a scattergun, 20 ms a barrel of tar
 */
export function blast(K, sec, { T = 1.5, body = 0.25, top = 9000, low = 260, hot = 1, k = 3 } = {}) {
  const y = K.white(sec),
    a = T / 1000;
  const air = K.lp(y, (t) => low + (top - low) * Math.exp(-t / (body * 0.22)), 0.6);
  // torn, not hissing: the air's own loudness is ragged
  const rag = K.drift(sec, 0.004);
  for (let i = 0; i < air.length; i++) {
    const t = i / K.sr;
    air[i] = air[i] * (0.65 + 0.35 * rag[i]) * hot * (Math.exp(-t / (body * 0.16)) + 0.22 * Math.exp((-6.9 * t) / (body * 3)));
    air[i] += t < a * 8 ? 2.4 * (1 - t / a) * Math.exp((-1.4 * t) / a) : 0;
  }
  return K.sat(air, k);
}
/** the push you feel: low air that falls away. Half a note, half a gust, or it is a drum machine */
export function push(K, f0, f1, sec, g = 1) {
  const m = K.drift(sec, 0.018),
    line = (t) => f1 + (f0 - f1) * Math.exp((-9 * t) / sec),
    y = K.hit(
      K.sine(sec, (t) => line(t) * (1 + 0.1 * m[Math.min(m.length - 1, Math.floor(t * K.sr))])),
      0.0015,
      sec,
      0.72 * g,
    );
  return K.add(
    y,
    K.hit(
      K.lp(
        K.lp(K.white(sec), (t) => line(t) * 1.7, 1.3),
        500,
      ),
      0.002,
      sec * 0.8,
    ),
    0,
    4.4 * g * Math.sqrt(60 / f0),
  );
}

/** cloth, leather, a sleeve: soft noise that comes in handfuls */
export function cloth(K, sec, f = 1500, g = 1) {
  const x = K.bp(K.pink(sec), f, 0.7),
    m = K.drift(sec, 0.022);
  return K.env(x, (t) => g * 2.2 * Math.sin(Math.PI * Math.min(1, t / sec)) ** 1.4 * (0.35 + 0.65 * Math.abs(m[Math.min(m.length - 1, Math.floor(t * K.sr))])));
}
/** a flame's own noise: a low flutter, a hiss that comes in tongues, and what spits */
export function fire(K, sec, size = 1, spit = 24) {
  const lo = K.lp(K.pink(sec), 260 * (1 + 0.4 / size), 0.7),
    m = K.drift(sec, 0.07),
    hi = K.bp(K.white(sec), 2400, 0.5),
    h = K.drift(sec, 0.03),
    y = K.buf(sec);
  for (let i = 0; i < y.length; i++) y[i] = lo[i] * (1.5 + 1.4 * m[i]) * size + hi[i] * 0.09 * Math.max(0, h[i]) ** 2;
  K.add(
    y,
    K.ring(
      K.dust(sec, spit, 0.08),
      [
        [K.u(900, 1500), 0.012, 1],
        [K.u(2200, 3800), 0.007, 1],
        [K.u(400, 700), 0.02, 0.6],
      ],
      sec,
    ),
    0,
    0.55,
  );
  return y;
}
export { TAU };
