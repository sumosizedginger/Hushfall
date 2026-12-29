// THE FOUNDRY, the band: the same notes of the score (score.js), played by things that have a body. A string section is people who do not start together and
// do not agree on the pitch; brass gets brighter as it gets louder; a drum is a skin over a barrel; the choir is the throat of throat.js, four men of it.
import { knock, toll, push, blast, scatter, creak } from './matter.js';
import { voice, breathe } from './throat.js';

const TAU = Math.PI * 2;
/** a saw with its corners rounded so it does not fold back; every period a little unlike the last, which is most of what makes it sound alive */
function saw(K, sec, f, loose = 0.004) {
  const y = K.buf(sec);
  let p = K.r(),
    per = 1,
    amp = 1;
  for (let i = 0; i < y.length; i++) {
    const d = (f(i / K.sr) * per) / K.sr;
    p += d;
    if (p >= 1) {
      p -= 1;
      per = 1 + loose * (K.r() * 2 - 1);
      amp = 1 + loose * 14 * (K.r() * 2 - 1);
    }
    let v = 2 * p - 1;
    if (p < d) v -= (p / d) * 2 - (p / d) ** 2 - 1;
    else if (p > 1 - d) v -= ((p - 1) / d) ** 2 + (2 * (p - 1)) / d + 1;
    y[i] = v * amp;
  }
  return y;
}
const glideOf = (f, from) => (t) => (from > 20 ? f * (from / f) ** Math.exp(-t / 0.045) : f);
function even(y, want) {
  let s = 0,
    n = 0;
  for (const v of y) if (Math.abs(v) > 0.001) ((s += v * v), n++);
  const k = want / Math.sqrt(s / Math.max(1, n) + 1e-9);
  for (let i = 0; i < y.length; i++) y[i] *= k;
  return y;
}
/** people with bows. bite: how hard the bow takes hold; body: the box's own notes */
function bowed(
  K,
  f,
  dur,
  { n = 4, cents = 11, late = 0.035, vib = 14, att = 0.12, rel = 0.35, top = 2600, bite = 0.5, body, from = 0, swell = 0.75, wide = 0.6 },
) {
  const sec = dur + rel + 0.05,
    o = K.stereo(sec + late),
    base = glideOf(f, from);
  for (let q = 0; q < n; q++) {
    const off = 2 ** ((K.u(-1, 1) * cents) / 1200),
      rate = K.u(4.7, 5.9),
      ph = K.u(0, TAU),
      deep = vib * K.u(0.6, 1.2),
      dr = K.drift(sec, 0.35);
    const env = (t) =>
      Math.min(1, t / att) ** 0.8 * (swell + (1 - swell) * Math.sin((Math.PI * Math.min(t, dur)) / dur)) * (t < dur ? 1 : Math.exp((-4.6 * (t - dur)) / rel));
    const x = saw(
      K,
      sec,
      (t) =>
        base(t) *
        off *
        2 ** ((deep * Math.min(1, Math.max(0, t - 0.18) / 0.5) * Math.sin(TAU * rate * t + ph) + 5 * dr[Math.min(dr.length - 1, Math.floor(t * K.sr))]) / 1200),
      0.006,
    );
    const y = K.lp(x, (t) => Math.min(9000, f * 2 + top * env(t) ** 1.4 + bite * 2600 * Math.exp(-t * 14)), 0.6);
    // hair on wire: noise that rides on the string's own motion
    const hair = K.bp(K.white(sec), 2600, 0.5);
    for (let i = 0; i < y.length; i++) y[i] += hair[i] * (0.05 + 0.1 * Math.abs(x[i])) * (1 + 2 * bite * Math.exp((-i / K.sr) * 12));
    const z = K.buf(sec);
    K.add(z, y, 0, 0.35);
    for (const [bf, bq, bg] of body) K.add(z, K.bp(y, bf, bq), 0, bg);
    K.place(o, K.env(z, env), q ? K.u(0, late) : 0, n > 1 ? wide * ((2 * q) / (n - 1) - 1) : 0, 1 / Math.sqrt(n));
  }
  return o;
}
const CELLO = [
  [98, 3, 0.5],
  [190, 4, 0.8],
  [300, 4, 0.7],
  [470, 3, 0.7],
  [900, 2, 0.45],
  [2100, 1.5, 0.3],
];
const FIDDLES = [
  [280, 4, 0.5],
  [460, 3, 0.8],
  [900, 2.4, 0.6],
  [1500, 2, 0.45],
  [2700, 1.6, 0.5],
];
/** lips, a tube and a bell: the edge comes with the breath, a moment behind it */
function blown(K, f, dur, { n = 3, att = 0.05, rel = 0.14, top = 3000, soft = 1, from = 0 }) {
  const sec = dur + rel + 0.05,
    o = K.stereo(sec + 0.03),
    base = glideOf(f, from);
  for (let q = 0; q < n; q++) {
    const off = 2 ** (K.u(-7, 7) / 1200),
      dr = K.drift(sec, 0.25),
      grow = (t) => Math.min(1, t / att);
    const env = (t) => grow(t) * (0.78 + 0.22 * Math.exp(-t * 7) + 0.12 * Math.min(1, t / dur)) * (t < dur ? 1 : Math.exp((-4.6 * (t - dur)) / rel));
    const x = saw(
      K,
      sec,
      (t) => base(t) * off * 2 ** ((-45 * Math.exp(-t / 0.028) + 4 * dr[Math.min(dr.length - 1, Math.floor(t * K.sr))]) / 1200),
      0.007 / soft,
    );
    let y = K.lp(x, (t) => f * 1.3 + (top / soft) * env(Math.max(0, t - 0.015)) ** 2, 0.7);
    y = K.lp(y, 5200, 0.5);
    const z = K.buf(sec);
    K.add(z, y, 0, 0.5);
    K.add(z, K.bp(y, 520, 1.6), 0, 0.8);
    K.add(z, K.bp(y, 1250, 1.8), 0, 0.5 / soft);
    K.add(z, K.hit(K.bp(K.white(0.08), 1400, 0.6), 0.004, 0.05), 0, 0.1); // (the spit in it)
    K.place(o, K.env(z, env), K.u(0, 0.018), n > 1 ? 0.5 * ((2 * q) / (n - 1) - 1) : 0, 1 / Math.sqrt(n));
  }
  return o;
}
/** a wire that is struck or plucked and then left alone. stiff: how far its overtones run sharp; at: where along it you hit */
function wire(K, f, sec, { stiff = 0.0004, at = 0.14, T = 2.2, soft = 1, box, thump = 0.4, n = 26 }) {
  const m = [];
  for (let k = 1; k <= n && f * k < 9000; k++) {
    const F = f * k * Math.sqrt(1 + stiff * k * k);
    const a = Math.abs(Math.sin(Math.PI * k * at)) / k ** (0.55 + 0.35 * soft);
    m.push([F * K.u(0.9994, 1.0006), T / (1 + 0.16 * k * soft + F / 2600), a], [F * 1.0011, (T * 1.5) / (1 + 0.2 * k * soft + F / 2200), a * 0.4]);
  }
  const y = K.ring(K.tap(0.5 + 0.9 * soft, 1, 0.25), m, sec),
    z = K.buf(sec);
  K.add(z, y);
  for (const [bf, bq, bg] of box) K.add(z, K.bp(y, bf, bq), 0, bg);
  K.add(z, knock(K, 'oak', box[0][0], { ms: 1.6, sec: 0.12, long: 0.7 }), 0, thump * 0.4);
  return z;
}
/** a skin over something hollow: the circle's own notes, and the skin tighter for the instant it is hit */
function skin(K, f, sec, { T = 0.7, g = 1, stick = 1, bend = 0.35 }) {
  const y = K.buf(sec),
    part = [
      [1, 1, 1],
      [1.593, 0.55, 0.55],
      [2.136, 0.4, 0.4],
      [2.296, 0.35, 0.35],
      [2.653, 0.3, 0.25],
      [2.918, 0.25, 0.25],
      [3.5, 0.18, 0.15],
    ];
  for (const [k, t, a] of part) {
    const F = f * k * K.u(0.99, 1.01);
    K.add(
      y,
      K.hit(
        K.sine(Math.min(sec, T * t * 1.3), (u) => F * (1 + bend * Math.exp(-u / 0.03))),
        0.0012,
        T * t,
      ),
      0,
      a,
    );
  }
  K.add(y, K.hit(K.lp(K.white(0.06), 1500 + 2500 * stick), 0.0004, 0.022), 0, 1.1 * stick);
  K.add(y, K.hit(K.bp(K.pink(0.3), f * 3, 0.8), 0.002, 0.18), 0, 0.8); // the air inside
  for (let i = 0; i < y.length; i++) y[i] *= g;
  return y;
}
const cymbal = (K, sec, T, lo) => {
  const y = K.buf(sec),
    m = [];
  for (let i = 0; i < 70; i++) m.push([lo * (1 + 9 * K.r() ** 1.3), T * K.u(0.2, 1), K.u(0.2, 1) / 9]);
  K.add(y, K.ring(K.tap(0.6, 1, 0.8), m, sec));
  return K.add(y, K.hit(K.hp(K.white(sec), 3600), T > 0.5 ? 0.012 : 0.0005, T * 0.6), 0, T > 0.5 ? 0.5 : 0.35);
};
const sung = (K, f, dur, { n, path, size, att, rel, breath = 0.2, vib = 16, from = 0 }) => {
  const sec = dur + rel,
    o = K.stereo(sec + 0.09),
    base = glideOf(f, from);
  for (let q = 0; q < n; q++) {
    const off = 2 ** (K.u(-13, 13) / 1200),
      rate = K.u(4.6, 5.6),
      ph = K.u(0, TAU);
    const env = (t) =>
      Math.min(1, t / (att * 1)) * (0.7 + 0.3 * Math.sin((Math.PI * Math.min(t, dur)) / dur)) * (t < dur ? 1 : Math.exp((-4.6 * (t - dur)) / rel));
    const v = voice(K, sec, {
      f: (t) => base(t) * off * 2 ** ((vib * Math.min(1, t / 0.7) * Math.sin(TAU * rate * t + ph) - 30 * Math.exp(-t / 0.05)) / 1200),
      g: env,
      path,
      rough: 0.05,
      breath,
      size: size * K.u(0.95, 1.06),
      press: 0.45,
      drive: 1,
      spit: 0,
    });
    K.place(o, K.lp(v, 3600), K.u(0, 0.06), 0.8 * ((2 * q) / Math.max(1, n - 1) - 1), 1 / Math.sqrt(n));
  }
  return o;
};
const mono = (y) => [y, y.slice()];
const BASS_BOX = [
    [105, 3, 0.8],
    [230, 3, 0.5],
    [620, 2, 0.3],
  ],
  WOOD_BOX = [
    [190, 3, 0.7],
    [410, 3, 0.6],
    [1100, 2, 0.4],
  ];

/** the pitched ones: (K, hertz, seconds held, where the last note was) -> two channels, about as loud as each other */
export const PLAY = {
  cello: (K, f, d, from) =>
    bowed(K, f, d, { n: 2, cents: 5, late: 0.012, vib: 17, att: 0.1, rel: 0.4, top: 1900, bite: 0.6, body: CELLO, from, swell: 0.7, wide: 0.22 }),
  strings: (K, f, d, from) => bowed(K, f, d, { n: 6, att: 0.16, rel: 0.5, top: 2300, bite: 0.3, body: FIDDLES, from }),
  spicc: (K, f) => bowed(K, f, 0.07, { n: 5, late: 0.014, vib: 0, att: 0.006, rel: 0.16, top: 2600, bite: 1.3, body: FIDDLES }),
  fiddle: (K, f, d, from) => bowed(K, f, d, { n: 1, vib: 20, att: 0.06, rel: 0.2, top: 2800, bite: 0.8, body: FIDDLES, from }),
  harmonium(K, f, d) {
    // a pump organ: two reeds that beat, and somebody's foot
    const rel = 0.5,
      sec = d + rel,
      m = K.drift(sec, 0.45),
      env = (t) => Math.min(1, t / 0.18) * (t < d ? 1 : Math.exp((-4.6 * (t - d)) / rel)) * (0.88 + 0.12 * m[Math.min(m.length - 1, Math.floor(t * K.sr))]);
    const o = K.stereo(sec);
    for (const [c, p, g] of [
      [-3, -0.4, 1],
      [4, 0.4, 0.9],
    ]) {
      const x = saw(K, sec, () => f * 2 ** (c / 1200), 0.002),
        y = K.buf(sec);
      K.add(y, K.lp(x, 700, 0.6), 0, 0.7);
      K.add(y, K.bp(x, 1050, 1.2), 0, 0.5);
      K.add(y, K.bp(K.white(sec), 1700, 0.5), 0, 0.03);
      K.place(o, K.env(y, env), 0, p, g);
    }
    K.place(o, knock(K, 'oak', 330, { ms: 2, sec: 0.08, long: 0.4 }), 0, 0, 0.06);
    return o;
  },
  brass: (K, f, d, from) => blown(K, f, d, { n: 3, from, top: 3600 }),
  chordBrass: (K, f, d) => blown(K, f, d, { n: 2, att: 0.07, top: 2300 }),
  horn: (K, f, d, from) => blown(K, f, d, { n: 2, att: 0.14, rel: 0.4, top: 1500, soft: 1.8, from }),
  choir: (K, f, d, from) =>
    sung(K, f, d, {
      n: 4,
      path: [
        [0, 'o'],
        [0.3, 'a'],
        [d + 0.4, 'o'],
      ],
      size: f < 220 ? 1.1 : 0.98,
      att: 0.22,
      rel: 0.35,
      from,
    }),
  monks: (K, f, d, from) =>
    sung(K, f, d, {
      n: 5,
      path: [
        [0, 'u'],
        [0.35, 'o'],
        [d + 0.4, 'u'],
      ],
      size: 1.16,
      att: 0.16,
      rel: 0.5,
      from,
    }),
  bass: (K, f, d) =>
    mono(
      K.sat(
        K.env(wire(K, f, d + 0.25, { T: 1.6, soft: 0.9, at: 0.11, box: BASS_BOX, thump: 1 }), (t) => (t < d ? 1 : Math.exp(-(t - d) * 26))),
        1.7,
      ),
    ),
  rust: (K, f, d) =>
    mono(
      K.lp(
        K.sat(
          K.env(wire(K, f, d + 0.3, { T: 2.6, soft: 0.5, at: 0.09, box: WOOD_BOX }), (t) => (t < d ? 1 : Math.exp(-(t - d) * 18))),
          5,
        ),
        4200,
      ),
    ),
  pluck: (K, f) => mono(wire(K, f, 1.1, { T: 1, soft: 1.3, at: 0.2, box: WOOD_BOX, thump: 0.6 })),
  piano: (K, f, d) =>
    K.wide(
      K.env(wire(K, f, d + 0.6, { T: 3.4, soft: 1.2, stiff: 0.0007, at: 0.12, box: WOOD_BOX, thump: 1 }), (t) => (t < d ? 1 : Math.exp(-(t - d) * 9))),
      0.3,
      11,
    ),
  musicbox: (K, f) =>
    K.wide(
      K.ring(
        K.tap(0.4, 1, 0.3),
        [
          [f, 1.4, 1],
          [f * 1.002, 1.1, 0.4],
          [f * 6.27, 0.25, 0.22],
          [f * 17.5, 0.06, 0.08],
        ],
        1.8,
      ),
      0.4,
      13,
    ),
};
const pop = (K, y, g = 1) => {
  let m = 1e-6;
  for (const c of y) for (const v of c) m = Math.max(m, Math.abs(v));
  for (const c of y) for (let i = 0; i < c.length; i++) c[i] *= g / m;
  return y;
};
/** the struck ones: (K, hertz if it has one) -> two channels, their top at 1 */
export const STRIKE = {
  kick: (K) => mono(K.add(skin(K, 50, 0.6, { T: 0.38, stick: 0.8, bend: 1 }), knock(K, 'plank', 95, { ms: 3, sec: 0.3, long: 1.6 }), 0, 0.8)),
  taiko: (K) => mono(K.add(skin(K, 64, 1.6, { T: 0.95, stick: 1, bend: 0.5 }), knock(K, 'oak', 210, { ms: 1.2, sec: 0.2, long: 0.8 }), 0, 0.7)),
  boom: (K) =>
    mono(
      K.add(
        K.add(skin(K, 36, 3, { T: 1.9, stick: 0.3, bend: 0.7 }), push(K, 70, 26, 1.2, 0.7)),
        K.env(K.lp(K.pink(2.6), 170), (t) => Math.exp(-t * 2)),
        0,
        1.3,
      ),
    ),
  tomH: (K) => mono(skin(K, 112, 0.8, { T: 0.45, stick: 0.9 })),
  tomL: (K) => mono(skin(K, 74, 1, { T: 0.6, stick: 0.9 })),
  snare(K) {
    // wires against the lower skin: they answer a hair late and go on rattling
    const y = skin(K, 178, 0.4, { T: 0.16, stick: 1.3, g: 0.8 });
    K.add(
      y,
      K.hit(
        K.bp(
          K.dust(0.3, (t) => 9000 * Math.exp(-t * 9) + 300, 0.3),
          3300,
          0.5,
        ),
        0.003,
        0.17,
      ),
      0.004,
      2.6,
    );
    return K.wide(y, 0.15, 7);
  },
  snap: (K) => mono(K.add(knock(K, 'sheet', 230, { ms: 0.6, sec: 0.3, long: 0.1, n: 24 }), K.hit(K.bp(K.white(0.12), 1500, 0.5), 0.0004, 0.07), 0, 1.3)),
  hat: (K) => mono(cymbal(K, 0.12, 0.06, 3400)),
  crash: (K) => K.wide(cymbal(K, 3, 2.2, 340), 0.5, 17),
  anvil: (K) =>
    K.wide(K.add(knock(K, 'iron', 940, { ms: 0.25, sec: 1.1, long: 0.7 }), knock(K, 'steel', 2300, { ms: 0.2, sec: 0.6, long: 0.8 }), 0, 0.4), 0.2, 9),
  clank: (K) => mono(K.add(knock(K, 'iron', 310, { ms: 0.7, sec: 1.2, long: 0.5 }), knock(K, 'sheet', 520, { ms: 0.5, sec: 0.6, long: 0.25 }), 0.006, 0.8)),
  stamp: (K) => mono(K.add(knock(K, 'oak', 128, { ms: 3, sec: 0.3, long: 1.1 }), push(K, 110, 55, 0.1, 0.8))),
  bell: (K, f) => K.wide(toll(K, f, { ms: 2.5, sec: 7, T: 9, clap: 0.3 }), 0.4, 15),
  grind(K) {
    const o = K.stereo(1.2);
    K.place(
      o,
      creak(K, 1.1, (t) => 30 + 60 * Math.sin((Math.PI * t) / 1.1), 'iron', 150, { long: 0.5 }),
      0,
      -0.2,
    );
    scatter(
      K,
      o,
      12,
      (u) => u,
      () => knock(K, 'steel', K.u(500, 1100), { ms: 0.5, sec: 0.1, long: 0.2 }),
      { g: 0.5 },
    );
    return o;
  },
  breath: (K) =>
    mono(
      breathe(K, 0.55, {
        path: [
          [0, 'er'],
          [0.5, 'a'],
        ],
        g: (t) => (t < 0.45 ? (t / 0.45) ** 1.5 : Math.max(0, (0.52 - t) / 0.07)),
        size: 1.1,
      }),
    ),
  static: (K) => mono(blast(K, 0.12, { T: 1, body: 0.02 })),
};
/**
 * a slow-speaking player who listens to the drums breathes in BEFORE the beat. Measured 2026-12-28: horn, monks and strings reached half their loudness
 * 80 to 280 ms after the beat, each note differently, while the drums were on it: the tune stumbled behind its own band. So the front of a note is cut
 * until it speaks `by` seconds after the beat, whatever its length.
 */
function onTheBeat(K, o, by = 0.022) {
  const w = Math.round(K.sr * 0.005),
    e = [];
  for (let i = 0; i + w < o[0].length; i += w) {
    let v = 0;
    for (const c of o) for (let k = 0; k < w; k++) v += c[i + k] ** 2;
    e.push(Math.sqrt(v));
  }
  const soft = e.map((v, i) => (v + (e[i - 1] ?? 0) + (e[i + 1] ?? 0)) / 3),
    top = Math.max(...soft.slice(0, 200)),
    cut = Math.max(0, soft.findIndex((v) => v > top * 0.62) * w - K.n(by)),
    fade = K.n(0.012);
  if (!cut) return o;
  return o.map((c) => {
    const y = c.slice(cut);
    for (let i = 0; i < fade && i < y.length; i++) y[i] *= i / fade;
    return y;
  });
}
/** one event of the score, played: two channels at the event's own gain. tight: everybody on the beat */
export function perform(K, ev, seconds, tight = false) {
  const strike = STRIKE[ev.voice];
  if (strike) return pop(K, strike(K, ev.f), ev.gain * K.u(0.86, 1.06));
  const o = (PLAY[ev.voice] ?? PLAY.strings)(K, ev.f, Math.max(0.06, seconds), ev.glide ?? 0),
    k = 0.3 * ev.gain * K.u(0.92, 1.05);
  even(o[0], k);
  even(o[1], k);
  return tight ? onTheBeat(K, o) : o;
}
