// THE FOUNDRY, second round. The owner heard the first and threw out its creatures, its bells and its pods (2026-12-28). What the first round got wrong: a
// throat modelled on ours is a person doing a funny voice; a pod that stirs off the beat it opens on tells you nothing; long things hissed. So here every
// sound has two takes. `a` keeps the gesture and the timing of the sound the game already has and gives it a body. `b` is another idea.
import { curve } from './dsp.js';
import { knock, toll, bellModes, push, blast, cloth, modesOf } from './matter.js';
import { LAW } from '../../engine/podbell.js';

const TAU = Math.PI * 2;
const ad = (a, d) => (t) => (t < a ? t / a : Math.exp((-4.6 * (t - a)) / d));
const hump =
  (n, p = 1.5) =>
  (t) =>
    Math.sin(Math.PI * Math.min(1, Math.max(0, t / n))) ** p;
const sum = (K, sec, ...parts) => {
  const y = K.buf(sec);
  for (const [x, at = 0, g = 1] of parts) K.add(y, x, at, g);
  return y;
};
/** a tone that falls or climbs, soft-edged: the plain gesture the first sounds of this game were made of */
function tone(K, { f0, f1 = f0, a = 0.005, d, saw = 0, lp = 9000, vib = 0 }) {
  const n = a + d,
    y = K.buf(n);
  let p = 0;
  for (let i = 0; i < y.length; i++) {
    const t = i / K.sr;
    p += (f0 * (f1 / f0) ** (t / n) + vib * Math.sin(TAU * 6 * t)) / K.sr;
    let v = Math.sin(TAU * p);
    if (saw) for (let h = 2; h < 9; h++) v += (saw * Math.sin(TAU * p * h)) / h;
    y[i] = v;
  }
  return K.env(K.lp(y, lp), ad(a, d));
}
/** noise with a place and a movement */
const air = (K, d, f0, f1 = f0, { a = 0.002, q = 0.7, pink = 0 } = {}) =>
  K.env(
    K.bp(pink ? K.pink(a + d) : K.white(a + d), (t) => f0 * (f1 / f0) ** (t / (a + d)), q),
    ad(a, d),
  );
const low = (K, d, f0, f1 = f0, a = 0.001) =>
  K.env(
    K.lp(K.white(a + d), (t) => f0 * (f1 / f0) ** (t / (a + d))),
    ad(a, d),
  );

/**
 * something that is not a man: no vowels. A slow rattle of the chest (`beat` a second) that the breath is chopped by, pushed through a big cavity and driven
 * until it tears, with the same thing an octave under it. f(t): pitch; hollow: [hertz, q, loudness] of the cavity, the pitch of them moved by open(t)
 */
function beast(
  K,
  sec,
  {
    f,
    g,
    beat = 27,
    rasp = 0.5,
    dirt = 3,
    hollow = [
      [240, 2.2, 1],
      [560, 2.4, 0.8],
      [1250, 2, 0.35],
    ],
    open = () => 1,
    sub = 0.7,
  },
) {
  const x = K.buf(sec),
    u = K.buf(sec),
    wob = K.drift(sec, 0.045),
    b = typeof beat === 'function' ? beat : () => beat;
  let p = 0,
    q = 0,
    c = 0,
    per = 1,
    hit = 1;
  for (let i = 0; i < x.length; i++) {
    const t = i / K.sr,
      F = f(t) * (1 + 0.05 * wob[i]) * per;
    p += F / K.sr;
    q += F / 2 / K.sr;
    c += (b(t) * (1 + 0.35 * wob[i])) / K.sr;
    if (p >= 1) {
      p -= 1;
      per = 1 + 0.09 * (K.r() * 2 - 1);
    }
    if (c >= 1) {
      c -= 1;
      hit = K.u(0.55, 1);
    }
    const flap = hit * (0.25 + 0.75 * Math.exp(-3.2 * c)),
      n = K.r() * 2 - 1;
    x[i] = ((1 - 2 * p) * (1 - rasp * 0.6) + n * rasp * (0.3 + 0.7 * (1 - p))) * flap;
    u[i] = Math.sin(TAU * q) * (0.6 + 0.4 * flap);
  }
  const y = K.buf(sec);
  for (const [hf, hq, hg] of hollow)
    K.add(
      y,
      K.bp(x, (t) => hf * open(t), hq),
      0,
      hg,
    );
  K.add(y, K.lp(x, 170), 0, 0.5);
  K.env(y, g);
  K.sat(y, dirt);
  K.add(y, K.env(u, g), 0, sub * 0.45);
  return K.lp(y, 5200);
}
/** a cry: what makes a scream alarming is not its height but that it shakes seventy times a second */
function cry(K, sec, { f, g, shake = 72, tear = 0.6, top = 3000 }) {
  const y = K.buf(sec),
    w = K.drift(sec, 0.02),
    nz = K.lp(K.white(sec), 900);
  let p = 0,
    p2 = 0;
  for (let i = 0; i < y.length; i++) {
    const t = i / K.sr,
      F = f(t) * (1 + 0.03 * w[i] + tear * 0.5 * nz[i]);
    p += F / K.sr;
    p2 += (F * 1.414) / K.sr;
    const am = 0.45 + 0.55 * Math.abs(Math.sin(Math.PI * shake * t));
    y[i] = (Math.tanh(2.2 * Math.sin(TAU * p)) + 0.5 * Math.sin(TAU * p2)) * am;
  }
  return K.env(K.sat(K.lp(K.hp(y, 260), top), 1.8), g);
}
/** a torn scream: the pitch is thrown about by noise until there is no note left to hum, and an iron ring runs through it */
function scream(K, n, f, sub) {
  const y = K.buf(n),
    nz = K.lp(K.white(n), 1400),
    line = curve(
      [
        [0, f * 0.6],
        [0.05, f * 1.35],
        [n * 0.6, f * 1.2],
        [n, f * 0.55],
      ],
      true,
    );
  let p = 0,
    q = 0;
  for (let i = 0; i < y.length; i++) {
    const t = i / K.sr,
      F = line(t);
    p += (F * (1 + 2.6 * nz[i])) / K.sr;
    q += (F * 0.707) / K.sr;
    y[i] = (Math.sin(TAU * p) + 0.6 * nz[i]) * (0.55 + 0.45 * Math.sin(TAU * q));
  }
  const g = curve([
    [0, 0],
    [0.02, 1],
    [n * 0.6, 0.8],
    [n, 0],
  ]);
  return sum(
    K,
    n + 0.02,
    [K.env(K.sat(K.lp(K.hp(y, 300), 3800), 2.5), g), 0, 0.8],
    [
      beast(K, n, {
        f: () => 120,
        g,
        beat: 55,
        rasp: 1,
        dirt: 5,
        hollow: [
          [700, 2, 1],
          [1500, 2, 0.8],
        ],
        sub: 0.3,
      }),
      0,
      0.7 * sub,
    ],
  );
}
/** wood or iron or hemp that sticks and slips: every slip a small dry tear in the thing itself, badly spaced; it catches, holds, and lets go harder */
function groan(K, sec, rate, body, g, loose = 0.45) {
  const x = K.buf(sec),
    mood = K.drift(sec, 0.07);
  let t = 0;
  while (t < sec) {
    const i = Math.min(mood.length - 1, Math.floor(t * K.sr)),
      gap = ((1 + loose * (K.r() * 2 - 1)) / Math.max(4, rate(t))) * (K.r() < 0.07 ? 2.8 : 1),
      n = K.u(0.002, 0.007);
    K.add(x, K.hit(K.white(n * 1.5), 0.0002, n), t, g(t) * K.u(0.3, 1) * (0.6 + 0.6 * Math.max(0, mood[i])) * Math.min(2, gap * 40) * 0.5);
    t += gap;
  }
  return sum(K, sec, [K.ring(x, body, sec), 0, 0.12], [K.bp(x, 1100, 0.4), 0, 1.6], [K.bp(x, 380, 0.7), 0, 1.4]);
}
/**
 * a bell you could hold, struck hard on its lip. Its third note is a tritone over the first (a true bell has a fifth there, and it sounded cheerful).
 * What makes it bronze and not a block of wood is that its HIGH notes live nearly as long as the low ones
 * (over half a second between 1500 and 5000 Hz, held by tests/foundry.test.js); each is two that beat, and the flaw in it buzzes while it is loud
 */
function cracked(K, f0, g = 1, sec = 1.1) {
  const f = f0 * K.u(0.985, 1.015),
    m = [];
  [1, 1.17, 1.414, 2.07, 2.83, 3.61, 4.37, 5.76, 7.3, 9.1].forEach((k, i) => {
    const t = Math.min(2.2, sec * 1.6) / (1 + 0.11 * i),
      w = [0.5, 0.7, 0.4, 1, 0.7, 0.6, 0.55, 0.45, 0.35, 0.25][i] * K.u(0.7, 1.1);
    m.push([f * k, t, w * 0.2], [f * k * K.u(1.003, 1.007), t * 0.8, w * 0.13]);
  });
  const y = K.ring(K.tap(0.35, g, 0.4), m, sec),
    z = K.buf(sec);
  for (let i = 0; i < y.length; i++) z[i] = Math.max(0, Math.abs(y[i]) - 0.12 * g) * Math.sin((TAU * 71 * i) / K.sr);
  K.add(y, K.hp(z, 900), 0, 0.5);
  K.add(y, K.hit(K.hp(K.white(0.02), 3000), 0.0001, 0.008), 0, 0.25 * g);
  return K.env(y, (t) => Math.max(0, Math.min(1, (sec - t) / (sec * 0.35))));
}
const HEMP = [
    [210, 0.05, 1],
    [395, 0.04, 0.8],
    [720, 0.03, 0.6],
    [1310, 0.018, 0.4],
  ],
  OLD_IRON = [
    [92, 0.22, 1],
    [148, 0.2, 0.9],
    [233, 0.16, 0.7],
    [377, 0.12, 0.6],
    [610, 0.08, 0.4],
    [1010, 0.05, 0.25],
  ];
/** a lump of something landing: dull, short, no note. s 0 small .. 1 big */
const lump = (K, s = 0.5, bright = 1) =>
  sum(K, 0.35, [low(K, 0.05 + 0.13 * s, (2600 - 1700 * s) * bright, 180), 0, 1], [push(K, 190 - 110 * s, 70 - 35 * s, 0.06 + 0.12 * s, 0.9)]);
/** a piece of rubble: a short clatter of grains, never one clean knock. s 0 crumb .. 1 block; hard 0 plaster .. 1 ice and iron */
function rubble(K, s, hard = 0.4) {
  const y = K.buf(0.32),
    f = 420 + 2600 * (1 - s) ** 2 + 1200 * hard;
  for (let i = 0, t = 0; i < 2 + 3 * s; i++, t += K.u(0.006, 0.035)) {
    const d = K.u(0.012, 0.03) + 0.05 * s;
    K.add(y, K.hit(K.bp(K.white(d * 1.3), f * K.u(0.6, 1.5), 0.45), 0.0008, d), t, K.u(0.4, 1) * 0.8 ** i);
  }
  if (s > 0.6) K.add(y, K.hit(K.lp(K.white(0.16), 260), 0.002, 0.12), 0, 2.2 * s);
  return y;
}
/** a heap coming down for `sec` seconds: many crumbs, a few blocks, thinning out */
function heap(K, sec, n, hard, g = 1) {
  const o = K.stereo(sec + 0.4);
  for (let i = 0; i < n; i++) {
    const u = K.r() ** 1.7,
      s = K.r() ** 2.4;
    K.place(o, rubble(K, s, hard), u * sec, K.u(-0.9, 0.9), g * (0.16 + 0.8 * s) * (1 - 0.6 * u));
  }
  return o;
}
/** fibre tearing: the ticks crowd together and run out */
const rip = (K, sec, f = 1500, g = 1) =>
  K.env(
    K.bp(
      K.dust(sec, (t) => 500 + 3800 * hump(sec)(t), 0.3),
      f,
      0.5,
    ),
    (t) => 2.6 * g * hump(sec, 0.7)(t),
  );
/** thick wet stuff: slaps, not bubbles */
function slop(K, sec, n, g = 1) {
  const y = K.buf(sec + 0.3);
  for (let i = 0; i < n; i++) {
    const u = K.r() ** 1.5,
      s = K.r();
    K.add(
      y,
      K.env(
        K.lp(K.pink(0.16), (t) => (700 + 1500 * (1 - s)) * Math.exp(-t * 18) + 160),
        ad(0.004, 0.05 + 0.08 * s),
      ),
      u * sec,
      g * (0.5 + s) * (1 - 0.6 * u) * 2,
    );
  }
  return y;
}
/** the great bell's own voice: warm, no hiss on it, each ear with its own slow throb. soft = how wrapped the clapper is */
function bronze(K, f, sec, { T = 12, ms = 5, top = 2600, strike = 0.5, split = 0.0022 } = {}) {
  const o = K.stereo(sec);
  for (const c of [0, 1]) {
    const y = K.lp(K.ring(K.tap(ms, 1, 0.1), bellModes(K, f, { T, split, bright: 0.86 }), sec), (t) => 700 + top * Math.exp(-t * 1.1), 0.6);
    o[c].set(y);
  }
  K.place(o, sum(K, 0.5, [knock(K, 'iron', 170, { ms: 3, sec: 0.4, long: 0.2 }), 0, 0.8], [low(K, 0.07, 1800, 300), 0, 0.8]), 0, 0, strike);
  return o;
}
/** the bell the game already had, two sines one inside the other */
function fm(K, f, { decay, ratio, index }) {
  const y = K.buf(decay);
  for (let i = 0; i < y.length; i++) {
    const t = i / K.sr;
    y[i] = Math.sin(TAU * f * t + index * Math.exp((-4 * t) / decay) * Math.sin(TAU * f * ratio * t));
  }
  return K.env(y, ad(0.002, decay));
}
const mixTo = (K, sec, ...parts) => {
  const o = K.stereo(sec);
  for (const [x, at = 0, g = 1, pan = 0] of parts)
    if (Array.isArray(x)) for (const c of [0, 1]) K.add(o[c], x[c], at, g);
    else K.place(o, x, at, pan, g);
  return o;
};
const every = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
const fall = (a, b, n) => (t) => a * (b / a) ** Math.min(1, t / n);
const body = (K, big = 1) =>
  sum(
    K,
    0.8,
    [lump(K, 1), 0, 1.3],
    [push(K, 95 / big, 34, 0.24 * big, 1.2)],
    [lump(K, 0.6), 0.11, 0.6],
    [cloth(K, 0.2, 700, 0.6), 0.02],
    [lump(K, 0.3), 0.21, 0.35],
  );
const die = (K, f, n) =>
  sum(
    K,
    n + 0.9,
    [beast(K, n, { f: fall(f * 1.5, f * 0.55, n), g: ad(0.012, n), beat: (t) => 34 - 20 * (t / n), rasp: 0.55, dirt: 2.6, open: (t) => 1.25 - 0.5 * (t / n) })],
    [lump(K, 0.4), 0, 0.7],
    [body(K), n * 0.72, 0.9],
  );
const steel = (K, f, g = 1) =>
  sum(
    K,
    0.2,
    [low(K, 0.02, 6000, 1500), 0, 0.9 * g],
    [knock(K, 'sheet', f, { ms: 0.4, sec: 0.15, long: 0.05, n: 20 }), 0, 1.2 * g],
    [push(K, 260, 120, 0.03, 0.5 * g)],
  );
const shot = (K, t, { bark = 900, deep = 60, crack = 1 }) =>
  K.squash(
    K.sat(
      sum(
        K,
        t,
        [K.hit(K.hp(K.white(0.02), 2000), 0.0001, 0.012), 0, crack],
        [low(K, 0.16, bark * 4, 260), 0, 1.5],
        [air(K, 0.1, bark, bark * 0.5, { q: 0.6 }), 0, 1.5],
        [push(K, 170, deep * 0.7, 0.24, 1.4)],
      ),
      2,
    ),
    { thr: 0.3, ratio: 3, make: 1.4 },
  );

/** the stir: it kicks on the beat it will open on, and the last kick is the hardest */
const kicks = (K, make, off) =>
  every(LAW.tremble, (i) => [make(i, 1), i * LAW.beat, 0.55 + 0.2 * i]).concat(
    every(LAW.tremble, (i) => [make(i, 0.5), (i + off) * LAW.beat, 0.25 + 0.12 * i]),
  );
const STIR = LAW.tremble * LAW.beat;

export const SECOND = {
  // ------------------------------------------------------------------------------------------------------------- the monsters
  toll_alert: {
    a: (K) =>
      sum(
        K,
        2.4,
        [cracked(K, 196, 1, 2.2), 0, 0.9],
        [cracked(K, 98, 1, 2.4), 0, 0.7],
        [
          beast(K, 1.1, {
            f: curve(
              [
                [0, 46],
                [0.2, 80],
                [1.1, 44],
              ],
              true,
            ),
            g: curve([
              [0, 0],
              [0.08, 1],
              [0.6, 0.8],
              [1.1, 0],
            ]),
            beat: 22,
            rasp: 0.65,
            dirt: 4,
          }),
          0.04,
          0.8,
        ],
      ),
    b: (K) =>
      sum(
        K,
        2,
        [
          beast(K, 1.3, {
            f: curve(
              [
                [0, 48],
                [0.2, 86],
                [0.7, 74],
                [1.3, 40],
              ],
              true,
            ),
            g: curve([
              [0, 0],
              [0.08, 1],
              [0.7, 0.85],
              [1.3, 0],
            ]),
            beat: (t) => 18 + 16 * hump(1.3)(t),
            rasp: 0.65,
            dirt: 4,
            open: (t) => 0.75 + 0.75 * hump(1.1)(t),
          }),
          0,
          1.2,
        ],
        [push(K, 70, 40, 0.5, 0.8)],
      ),
  },
  toll_soft: {
    a: (K) =>
      sum(
        K,
        1.2,
        [cracked(K, K.u(230, 270), 0.6, 0.9), 0, 0.5],
        [cracked(K, K.u(230, 270), 0.4, 0.8), K.u(0.22, 0.32), 0.35],
        [cloth(K, 0.3, 600, 0.8), 0.05, 0.6],
      ),
    b: (K) => sum(K, 1.3, [beast(K, 1.1, { f: () => 38, g: (t) => 0.7 * hump(1.1)(t), beat: 15, rasp: 0.75, dirt: 1.6, open: () => 0.7, sub: 0.4 })]),
  },
  wheeze_windup: {
    a: (K) =>
      sum(
        K,
        0.85,
        [air(K, 0.5, 420, 1500, { a: 0.3, q: 1.2, pink: 1 }), 0, 2.2],
        [beast(K, 0.72, { f: fall(62, 118, 0.7), g: (t) => (t / 0.72) ** 1.4, beat: (t) => 22 + 45 * t, rasp: 0.5 }), 0, 0.8],
      ),
    b: (K) =>
      sum(
        K,
        0.85,
        [
          groan(
            K,
            0.72,
            (t) => 22 + 110 * t,
            HEMP,
            (t) => 0.4 + t,
          ),
          0,
          1.4,
        ],
        [beast(K, 0.75, { f: () => 44, g: (t) => (t / 0.75) ** 2, beat: 30, rasp: 0.8, dirt: 4, open: (t) => 0.7 + 1.1 * t }), 0, 1],
      ),
  },
  strike: {
    a: (K) => sum(K, 0.6, [air(K, 0.2, 1000, 300, { a: 0.03, q: 0.8, pink: 1 }), 0, 2.4], [lump(K, 0.9), 0.06, 1.4], [push(K, 105, 36, 0.24, 1.2), 0.06]),
    b: (K) =>
      sum(
        K,
        0.6,
        [air(K, 0.09, 500, 1700, { a: 0.05, q: 0.9 }), 0, 0.9],
        [
          K.sat(
            sum(K, 0.4, [low(K, 0.05, 5000, 400), 0, 1.5], [knock(K, 'plank', 130, { ms: 2, sec: 0.3, long: 1.2 }), 0, 1.3], [push(K, 120, 40, 0.2, 1.1)]),
            2,
          ),
          0.07,
        ],
      ),
  },
  gaunt_screech: {
    a: (K) => scream(K, 0.62, 640, 1),
    b: (K) =>
      sum(
        K,
        0.95,
        [
          beast(K, 0.75, {
            f: curve(
              [
                [0, 110],
                [0.1, 240],
                [0.75, 130],
              ],
              true,
            ),
            g: curve([
              [0, 0],
              [0.02, 1],
              [0.4, 0.8],
              [0.75, 0],
            ]),
            beat: (t) => 85 - 60 * t,
            rasp: 0.85,
            dirt: 5,
            hollow: [
              [620, 2.5, 1],
              [1450, 3, 0.9],
              [2500, 2, 0.35],
            ],
            open: (t) => 0.8 + 0.5 * hump(0.5)(t),
            sub: 0.3,
          }),
        ],
        ...every(6, (i) => [lump(K, 0.05, 1.2), 0.55 + i * 0.05, 0.5]),
      ),
  },
  gaunt_lunge: {
    a: (K) => sum(K, 0.5, [scream(K, 0.26, 760, 0.8), 0, 0.8], [air(K, 0.26, 1500, 420, { a: 0.03, pink: 1 }), 0.03, 1.6], [lump(K, 0.4), 0, 0.8]),
    b: (K) =>
      sum(
        K,
        0.5,
        [heap(K, 0.12, 9, 0.7)[0], 0, 0.8],
        [
          beast(K, 0.3, {
            f: fall(170, 300, 0.3),
            g: (t) => Math.max(0, Math.min(1, t / 0.03, (0.3 - t) / 0.03)),
            beat: 90,
            rasp: 1.2,
            dirt: 5,
            hollow: [
              [800, 1.4, 1],
              [1900, 1.6, 0.9],
            ],
            sub: 0.1,
          }),
        ],
        [air(K, 0.18, 600, 2000, { a: 0.08, pink: 1 }), 0.16, 1.4],
      ),
  },
  bell_alert: {
    a: (K) => sum(K, 1.5, ...[0, 0.16, 0.3].map((t, i) => [cracked(K, 330, 1, 1), t, 0.9 - 0.2 * i])),
    b: (K) =>
      sum(K, 1.6, ...[0, 0.11, 0.21, 0.32, 0.42].map((t, i) => [cracked(K, i % 2 ? 247 : 262, 1, 1), t, 0.9 - 0.1 * i]), [
        beast(K, 0.8, { f: fall(70, 44, 0.8), g: ad(0.05, 0.7), beat: 24, rasp: 0.7, dirt: 4 }),
        0.02,
        0.7,
      ]),
  },
  bell_charge: {
    a: (K) =>
      sum(
        K,
        0.75,
        [
          K.env(
            K.ring(
              K.env(K.white(0.72), (t) => 0.4 + 0.6 * K.r()),
              bellModes(K, 330, { T: 0.5, crack: 0.25, bright: 1.2 }),
              0.74,
            ),
            (t) => Math.max(0, Math.min(1, (0.73 - t) / 0.02)) * (t / 0.72) ** 1.7,
          ),
          0,
          0.06,
        ],
        [air(K, 0.06, 500, 2200, { a: 0.65, pink: 1, q: 0.8 }), 0, 0.9],
      ),
    b: (K) =>
      sum(
        K,
        0.75,
        [
          beast(K, 0.72, {
            f: (t) => 48 + 50 * t,
            g: (t) => Math.max(0, (t / 0.72) ** 1.6 * Math.min(1, (0.72 - t) / 0.02)),
            beat: (t) => 18 + 40 * t,
            rasp: 0.8,
            dirt: 4,
          }),
          0,
          0.8,
        ],
        ...[0.05, 0.3, 0.48, 0.61, 0.69].map((t, i) => [cracked(K, 330, 1, 0.25), t, 0.2 + 0.12 * i]),
      ),
  },
  toll_shot: {
    a: (K) => sum(K, 1.1, [cracked(K, 262, 1, 1), 0, 0.8], [K.sat(sum(K, 0.4, [push(K, 170, 50, 0.2, 1.4)], [low(K, 0.08, 4000, 400), 0, 1.3]), 2)]),
    b: (K) =>
      sum(
        K,
        0.9,
        [K.sat(sum(K, 0.5, [push(K, 240, 55, 0.2, 1.4)], [low(K, 0.07, 3000, 300), 0, 1.2]), 2.5)],
        [toll(K, 262, { ms: 2, sec: 0.7, T: 0.8, clap: 0, bright: 0.7 }), 0, 0.5],
        [air(K, 0.35, 1200, 350, { a: 0.02, pink: 1 }), 0.02, 1.3],
      ),
  },
  shot_impact: {
    a: (K) =>
      sum(
        K,
        0.6,
        [cracked(K, 520, 1, 0.45), 0, 0.5],
        [K.sat(sum(K, 0.3, [low(K, 0.09, 4000, 300), 0, 1.4], [push(K, 150, 50, 0.13, 1.2)]), 2)],
        [rubble(K, 0.3), 0.03, 0.7],
      ),
    b: (K) => sum(K, 0.5, [lump(K, 0.8), 0, 1.4], [rip(K, 0.14, 1600), 0, 0.8], [knock(K, 'brass', 480, { ms: 0.8, sec: 0.3, long: 0.4 }), 0, 0.5]),
  },
  warden_roar: {
    a: (K) =>
      sum(
        K,
        2.1,
        [
          beast(K, 1.4, {
            f: fall(64, 40, 1.4),
            g: curve([
              [0, 0],
              [0.1, 1],
              [0.8, 0.8],
              [1.4, 0],
            ]),
            beat: 22,
            rasp: 0.55,
            dirt: 3.5,
          }),
        ],
        [fm(K, 70, { decay: 1.8, ratio: 2.8, index: 1.6 }), 0, 0.6],
        [push(K, 60, 30, 0.7, 0.8)],
      ),
    b: (K) =>
      sum(
        K,
        2.6,
        ...[
          [30, 0, 1],
          [43, 0.06, 0.8],
        ].map(([f, d, g]) => [
          beast(K, 2.1, {
            f: curve(
              [
                [0, f],
                [0.35, f * 1.9],
                [1.3, f * 1.6],
                [2.1, f * 0.8],
              ],
              true,
            ),
            g: curve([
              [0, 0],
              [0.25, 0.9],
              [0.9, 1],
              [2.1, 0],
            ]),
            beat: (t) => 13 + 14 * hump(2)(t),
            rasp: 0.7,
            dirt: 5,
            hollow: [
              [150, 2, 1],
              [390, 2, 0.9],
              [900, 2, 0.4],
            ],
            open: (t) => 0.8 + 0.6 * hump(1.8)(t),
          }),
          d,
          g,
        ]),
        [K.env(K.lp(K.pink(2.2), 90), hump(2.2)), 0, 2.4],
      ),
  },
  bulwark_open: {
    a: (K) =>
      sum(
        K,
        0.9,
        [steel(K, 480), 0, 0.8],
        [air(K, 0.24, 700, 1500, { a: 0.1, pink: 1 }), 0.04, 1.2],
        [knock(K, 'iron', 120, { ms: 4, sec: 0.6, long: 0.25 }), 0.32, 1.6],
        [push(K, 90, 42, 0.18, 1), 0.32],
      ),
    b: (K) =>
      sum(
        K,
        1,
        [
          groan(
            K,
            0.42,
            (t) => 40 + 120 * t,
            OLD_IRON,
            () => 0.8,
          ),
          0,
          1.3,
        ],
        [lump(K, 1), 0.43, 1.5],
        [knock(K, 'sheet', 140, { ms: 2, sec: 0.5, long: 0.12 }), 0.43, 1.4],
      ),
  },
  warden_crash: {
    a: (K) =>
      mixTo(
        K,
        1.5,
        [K.sat(sum(K, 0.8, [push(K, 100, 28, 0.5, 1.8)], [low(K, 0.25, 2800, 150), 0, 1.6]), 2)],
        [knock(K, 'iron', 96, { ms: 5, sec: 0.9, long: 0.35 }), 0, 1.2],
        [heap(K, 1, 60, 0.3), 0.05, 0.9],
      ),
    b: (K) =>
      mixTo(
        K,
        2,
        [K.sat(sum(K, 1, [push(K, 80, 24, 0.8, 2)], [low(K, 0.4, 1800, 110), 0, 2], [blast(K, 0.2, { T: 3, body: 0.06, top: 5000, low: 200 }), 0, 0.8]), 3)],
        [heap(K, 1.5, 100, 0.1), 0.08, 1],
      ),
  },
  marksman_alert: {
    a: (K) =>
      sum(
        K,
        0.7,
        [steel(K, 760), 0, 0.9],
        [steel(K, 610), 0.13, 1],
        [beast(K, 0.45, { f: fall(100, 70, 0.45), g: ad(0.04, 0.4), beat: 34, rasp: 0.6, dirt: 2 }), 0, 0.6],
      ),
    b: (K) =>
      sum(
        K,
        0.8,
        [steel(K, 900, 0.8)],
        [air(K, 0.09, 800, 1700, { a: 0.04 }), 0.1, 0.5],
        [steel(K, 520, 1.2), 0.22, 1.1],
        [low(K, 0.05, 2500, 500), 0.22, 0.9],
      ),
  },
  snipe_tell: {
    a: (K) =>
      sum(
        K,
        1.35,
        [
          K.env(
            K.ring(
              K.pink(1.3),
              [
                [740, 0.5, 0.03],
                [746, 0.5, 0.03],
                [1108, 0.4, 0.02],
                [1490, 0.3, 0.012],
              ],
              1.3,
            ),
            (t) => (0.15 + 0.85 * (t / 1.3) ** 1.5) * Math.max(0, Math.min(1, (1.3 - t) / 0.02)),
          ),
          0,
          1,
        ],
        [steel(K, 900, 0.7), 0, 0.5],
      ),
    b: (K) =>
      sum(
        K,
        1.4,
        ...every(9, (i) => [
          sum(K, 0.1, [K.hit(K.hp(K.white(0.02), 2200), 0.0001, 0.008), 0, 1], [cracked(K, 900, 0.5, 0.08), 0, 0.4]),
          1.28 * (1 - (1 - i / 9) ** 1.7),
          0.35 + 0.07 * i,
        ]),
        [air(K, 0.04, 500, 1500, { a: 1.28, pink: 1, q: 1 }), 0, 0.8],
      ),
  },
  snipe_shot: {
    a: (K) => sum(K, 1.5, [shot(K, 0.6, { bark: 1000, deep: 55, crack: 1.5 })], [low(K, 1.2, 1500, 160, 0.03), 0.05, 0.3]),
    b: (K) =>
      sum(
        K,
        1.6,
        [K.hit(K.hp(K.white(0.03), 1500), 0.0001, 0.02), 0, 2],
        [shot(K, 0.6, { bark: 700, deep: 42, crack: 0.6 }), 0.025, 1],
        [low(K, 0.3, 1100, 200, 0.02), 0.21, 0.35],
        [low(K, 0.4, 800, 150, 0.03), 0.43, 0.2],
      ),
  },
  shot_whiz: {
    a: (K) => air(K, 0.2, 3200, 700, { a: 0.03, q: 1.6 }),
    b: (K) => sum(K, 0.35, [K.hit(K.hp(K.white(0.01), 1800), 0.0001, 0.006), 0.03, 1.6], [air(K, 0.24, 1900, 500, { a: 0.03, q: 3 }), 0, 1.6]),
  },
  marksman_die: {
    a: (K) => sum(K, 1.6, [die(K, 92, 0.5)], [low(K, 0.03, 5000, 900), 0.55, 1], [rubble(K, 0.5, 1), 0.56, 0.8]),
    b: (K) =>
      sum(
        K,
        1.6,
        [low(K, 0.06, 2500, 400), 0, 1],
        [beast(K, 0.55, { f: fall(120, 60, 0.55), g: ad(0.01, 0.6), beat: 34, rasp: 0.8, dirt: 4 }), 0, 1.2],
        [steel(K, 420), 0.5, 0.8],
        [body(K), 0.6, 0.8],
      ),
  },
  enemy_hit: {
    a: (K) => K.sat(sum(K, 0.3, [air(K, 0.035, K.j(1500, 0.12), 700), 0, 1.4], [push(K, 190, 52, 0.17, 1.2)], [low(K, 0.16, 900, 220), 0.01, 1.4]), 1.6),
    b: (K) =>
      K.sat(
        sum(
          K,
          0.35,
          [low(K, 0.03, 5000, 800), 0, 1.2],
          [lump(K, 0.7), 0, 1.2],
          [slop(K, 0.08, 3, 0.5), 0.02],
          [knock(K, 'bone', K.j(520, 0.2), { ms: 0.9, sec: 0.06 }), 0.002, 0.8],
        ),
        1.8,
      ),
  },
  enemy_die: {
    a: (K) => sum(K, 1.7, [die(K, 88, 0.8)], [fm(K, 78, { decay: 1.5, ratio: 2.76, index: 1.4 }), 0.05, 0.5]),
    b: (K) =>
      sum(
        K,
        1.8,
        [beast(K, 1.05, { f: fall(74, 28, 1.05), g: ad(0.02, 1.4), beat: (t) => 28 * Math.exp(-t * 1.2) + 8, rasp: 0.75, dirt: 4 }), 0, 1.2],
        [body(K), 0.8, 0.8],
      ),
  },
  ringer_die: {
    a: (K) => die(K, K.j(95, 0.12), 0.48),
    b: (K) =>
      sum(
        K,
        1.6,
        [slop(K, 0.1, 4, 0.8)],
        [beast(K, 0.85, { f: fall(K.j(78, 0.1), 32, 0.85), g: ad(0.02, 1.1), beat: (t) => 30 * Math.exp(-t * 1.3) + 9, rasp: 0.75, dirt: 4 }), 0, 1.2],
        [body(K), 0.62, 0.8],
      ),
  },
  body_land: {
    a: (K) => body(K),
    b: (K) => sum(K, 1, [body(K, 1.3)], [knock(K, 'plank', 110, { ms: 5, sec: 0.4, long: 1.6 }), 0, 0.7], [lump(K, 0.7), 0.17, 0.7]),
  },
  // ------------------------------------------------------------------------------------------------------------- the bell
  great_toll: {
    a: (K) =>
      mixTo(
        K,
        7.5,
        [toll(K, 116.5, { ms: 2.2, sec: 7, T: 13, crack: 0.02, bright: 0.98, clap: 0.9 }), 0, 0.8, -0.35],
        [toll(K, 116.5, { ms: 2.2, sec: 7, T: 13, crack: 0.02, bright: 0.98, clap: 0.5 }), 0, 0.8, 0.35],
        [push(K, 90, 29, 0.9, 1.4)],
        [low(K, 0.12, 3500, 300), 0, 0.9],
      ),
    b: (K) =>
      mixTo(
        K,
        8,
        [toll(K, 87.3, { ms: 3, sec: 8, T: 16, crack: 0.06, bright: 0.95, clap: 1.2 }), 0, 1, -0.3],
        [toll(K, 87.3, { ms: 3, sec: 8, T: 16, crack: 0.06, bright: 0.95, clap: 0.4 }), 0, 1, 0.3],
        [K.sat(push(K, 75, 26, 1, 1.8), 1.6)],
        [
          groan(
            K,
            1.6,
            (t) => 30 - 8 * t,
            OLD_IRON,
            (t) => 0.7 * hump(1.6)(t),
          ),
          0.9,
          0.4,
        ],
      ),
  },
  far_toll: {
    a: (K) =>
      mixTo(
        K,
        5.5,
        ...[
          [0, 1, -0.3],
          [0.33, 0.4, 0.6],
        ].map(([t, g, p]) => [
          K.env(K.lp(toll(K, 116.5, { ms: 3, sec: 5, T: 11, crack: 0.02, bright: 0.95, clap: 0 }), 1100, 0.6), (u) => Math.min(1, u / 0.03)),
          t,
          g,
          p,
        ]),
      ),
    b: (K) =>
      mixTo(
        K,
        6,
        ...[
          [0, 1, 0.2],
          [0.42, 0.45, -0.7],
          [0.95, 0.25, 0.8],
        ].map(([t, g, p]) => [
          K.env(K.lp(toll(K, 87.3, { ms: 3, sec: 5, T: 14, crack: 0.06, bright: 1, clap: 0 }), 800, 0.6), (u) => Math.min(1, u / 0.05)),
          t,
          g,
          p,
        ]),
      ),
  },
  bell_shiver: {
    a: (K) =>
      mixTo(
        K,
        1.6,
        ...[2100, 3300, 1500, 2700].map((f, i) => [
          K.env(
            K.bp(
              K.dust(1.5, (t) => 90 + 60 * Math.sin(t * (5 + i)), 0.2),
              f,
              1.1,
            ),
            ad(0.1, 1.3),
          ),
          0.05 * i,
          1.6,
          i / 1.5 - 1,
        ]),
        [K.env(K.lp(K.pink(1.4), 200), ad(0.1, 1.2)), 0, 0.8],
      ),
    b: (K) =>
      mixTo(
        K,
        2.2,
        ...every(3, (q) => [
          K.env(
            K.bp(
              K.ring(
                K.dust(2, (t) => 150 * (0.4 + Math.abs(Math.sin(t * (7 + q)))), 0.2),
                modesOf(K, q ? 'sheet' : 'glass', 420 + 260 * q, { long: 0.05 }),
                2.1,
              ),
              900 + 400 * q,
              0.6,
            ),
            ad(0.02, 1.7),
          ),
          q * 0.06,
          2,
          q - 1,
        ]),
      ),
  },
  great_clank: {
    a: (K) => mixTo(K, 2.6, [cracked(K, 175, 1, 2.5), 0, 1], [low(K, 0.015, 8000, 2500), 0, 0.9], [push(K, 110, 60, 0.15, 0.5)]),
    b: (K) => mixTo(K, 1.3, [cracked(K, 155, 1, 1.2), 0, 1], [low(K, 0.02, 7000, 1200), 0, 1.2], [rubble(K, 0.2, 1), 0.04, 0.4]),
  },
  bell_strike: {
    a: (K) =>
      mixTo(
        K,
        4.5,
        [toll(K, 130.8, { ms: 1.6, sec: 4.4, T: 7, crack: 0.04, bright: 1.05, clap: 1.4 }), 0, 1],
        [push(K, 85, 34, 0.7, 1.3)],
        [low(K, 0.05, 7000, 900), 0, 1],
      ),
    b: (K) =>
      mixTo(
        K,
        4,
        [cracked(K, 98, 1, 3.8), 0, 1.1],
        [toll(K, 98, { ms: 2, sec: 4, T: 9, bright: 1.05, clap: 1.4 }), 0, 0.7],
        [K.sat(sum(K, 0.8, [push(K, 75, 28, 0.7, 1.8)], [low(K, 0.12, 4000, 300), 0, 1.4]), 2)],
        [heap(K, 0.7, 16, 1), 0.15, 0.3],
      ),
  },
  small_bell: {
    a: (K) =>
      sum(K, 1.5, [cracked(K, 440, 1, 0.7), 0, 0.8], [cracked(K, 420, 1, 0.5), 0.62, 0.6], [rubble(K, 0.7), 0.62, 0.8], [cracked(K, 430, 0.5, 0.4), 0.77, 0.4]),
    b: (K) => sum(K, 1.6, [cracked(K, 294, 1, 0.8), 0, 0.8], ...[0.62, 0.8, 0.92, 1.0, 1.06].map((t, i) => [cracked(K, 294, 1, 0.5), t, 0.7 - 0.12 * i])),
  },
  // ------------------------------------------------------------------------------------------------------------- the pods
  pod_hum: {
    a: (K) =>
      sum(
        K,
        STIR + 0.2,
        [
          beast(K, STIR + 0.1, {
            f: (t) => 55 + 9 * t,
            g: (t) => 0.8 * hump(STIR + 0.1, 0.9)(t),
            beat: (t) => 9 + 5 * t,
            rasp: 0.45,
            dirt: 1.4,
            hollow: [
              [180, 2, 1],
              [410, 2.4, 0.5],
            ],
          }),
        ],
        [K.env(K.lp(K.pink(STIR), 240), hump(STIR)), 0, 1.4],
      ),
    b: (K) =>
      sum(K, STIR + 0.2, ...every(LAW.tremble * 2, (i) => [K.env(K.bp(K.pink(0.4), 210 + 20 * i, 4), hump(0.4)), (i * LAW.beat) / 2, 1 + 0.5 * i]), [
        tone(K, { f0: 55, f1: 62, a: STIR * 0.8, d: STIR * 0.25, saw: 0.4, lp: 300 }),
        0,
        0.7,
      ]),
  },
  pod_stir: {
    a: (K) =>
      sum(
        K,
        STIR + 0.3,
        ...kicks(K, (i, s) => sum(K, 0.3, [K.sat(push(K, 82, 40, 0.16, 1.7 * s), 1.6)], [K.lp(K.hit(K.pink(0.12), 0.004, 0.09), 420), 0, 2.4 * s]), 0.3),
        [
          groan(
            K,
            STIR,
            (t) => 20 + (50 * t) / STIR,
            HEMP,
            (t) => 0.3 + (0.6 * t) / STIR,
          ),
          0,
          0.7,
        ],
      ),
    b: (K) =>
      sum(
        K,
        STIR + 0.3,
        ...kicks(
          K,
          (i, s) => sum(K, 0.3, [K.lp(slop(K, 0.05, 2, s), 900)], [push(K, 80, 38, 0.16, 1.4 * s)], [rip(K, 0.09, 700 + 250 * i, 0.5 * s), 0.02]),
          0.28,
        ),
      ),
  },
  pod_burst: {
    a: (K) =>
      sum(
        K,
        1,
        [K.sat(sum(K, 0.5, [air(K, 0.26, 1700, 380, { pink: 1 }), 0, 2], [push(K, 160, 42, 0.3, 1.5)], [rip(K, 0.12, 1300), 0, 0.8]), 1.8)],
        [low(K, 0.4, 900, 200, 0.02), 0.2, 0.7],
        [slop(K, 0.35, 7, 0.5), 0.16],
      ),
    b: (K) =>
      sum(
        K,
        1.1,
        [rip(K, 0.1, 900), 0, 1.1],
        [K.sat(sum(K, 0.5, [push(K, 230, 40, 0.3, 1.8)], [low(K, 0.12, 2200, 260), 0, 1.5]), 2.4), 0.07],
        [slop(K, 0.5, 12, 0.7), 0.14],
        [lump(K, 0.9), 0.46, 0.7],
      ),
  },
  room_charge: {
    a: (K, { dur: n = 1.9 } = {}) =>
      sum(
        K,
        n + 0.1,
        [tone(K, { f0: 73.4, f1: 146.8, a: n * 0.95, d: 0.08, saw: 0.5, lp: 700 }), 0, 0.8],
        [tone(K, { f0: 110, f1: 220, a: n * 0.95, d: 0.08 }), 0, 0.4],
        [air(K, 0.08, 300, 1800, { a: n * 0.95, pink: 1, q: 1 }), 0, 1.4],
      ),
    b: (K, { dur: n = 1.9 } = {}) =>
      mixTo(
        K,
        n + 0.2,
        ...every(6, (i) => [
          sum(K, 0.4, [K.sat(push(K, 78, 34, 0.2, 1.7), 1.6)], [K.lp(K.hit(K.pink(0.14), 0.004, 0.1), 420), 0, 2.4]),
          0.93 * n * (1 - (1 - i / 6) ** 1.5),
          0.35 + 0.13 * i,
        ]),
        [K.env(rip(K, n, 900), (t) => (t / n) ** 2), 0, 0.5],
      ),
  },
  room_flash: {
    a: (K) => mixTo(K, 2.6, [push(K, 110, 28, 0.9, 1.8)], [bronze(K, 146.8, 2.5, { T: 4, ms: 3, strike: 0.6 }), 0, 0.8], [low(K, 0.5, 3000, 160), 0, 0.9]),
    b: (K) =>
      mixTo(
        K,
        1.8,
        [K.sat(sum(K, 1, [push(K, 90, 24, 0.9, 2.2)], [low(K, 0.3, 2200, 120), 0, 1.6]), 2.6)],
        ...every(5, (i) => [rip(K, 0.12, 1000), 0.05 + i * 0.05, 0.7, K.u(-1, 1)]),
        [slop(K, 0.6, 12, 0.6), 0.2],
      ),
  },
  lines_part: {
    a: (K) =>
      mixTo(
        K,
        1.6,
        ...[0, 0.34, 0.95].map((at, i) => [
          sum(K, 0.4, [low(K, 0.02, 5000, 900), 0, 1.2], [push(K, 260, 90, 0.07, 1)], [air(K, 0.2, 1500, 400, { a: 0.02, pink: 1 }), 0.01, 1]),
          at,
          0.8 + 0.15 * i,
          i % 2 ? 0.7 : -0.7,
        ]),
      ),
    b: (K) =>
      mixTo(
        K,
        1.6,
        ...[0, 0.34, 0.95].map((at, i) => [
          sum(K, 0.5, [rip(K, 0.13, 1100), 0, 1.1], [low(K, 0.09, 1500, 200), 0.12, 1.6], [push(K, 90, 38, 0.2, 1), 0.12]),
          at,
          0.8 + 0.15 * i,
          i % 2 ? 0.7 : -0.7,
        ]),
      ),
  },
  pod_hurl: {
    a: (K) =>
      mixTo(
        K,
        1.7,
        [
          groan(
            K,
            0.42,
            (t) => 24 + 160 * t,
            HEMP,
            (t) => 0.5 + t,
          ),
          0,
          1,
        ],
        [K.sat(push(K, 130, 30, 0.45, 1.8), 1.5), 0.42],
        [air(K, 0.8, 900, 220, { a: 0.18, pink: 1, q: 0.8 }), 0.44, 2.4],
      ),
    b: (K) =>
      mixTo(
        K,
        1.6,
        [sum(K, 0.9, [push(K, 240, 34, 0.5, 2)], [low(K, 0.1, 2600, 300), 0, 1.3]), 0, 1],
        [air(K, 0.9, 420, 1100, { a: 0.35, pink: 1, q: 1 }), 0.05, 2, -0.3],
      ),
  },
  pod_land: {
    a: (K) => sum(K, 1.1, [body(K, 1.5), 0, 1.4], [push(K, 85, 28, 0.4, 1.2)], [slop(K, 0.4, 8, 0.6), 0.03]),
    b: (K) =>
      sum(
        K,
        1.3,
        [K.sat(sum(K, 0.6, [push(K, 75, 24, 0.5, 2)], [low(K, 0.2, 1600, 130), 0, 1.6]), 2)],
        [knock(K, 'plank', 75, { ms: 7, sec: 0.6, long: 2.4 }), 0, 1],
        [rip(K, 0.25, 900), 0.05, 0.6],
      ),
  },
  sky_pop: {
    a: (K) =>
      sum(
        K,
        0.9,
        [K.sat(sum(K, 0.4, [push(K, 260, 60, 0.18, 1.8)], [low(K, 0.05, 4000, 600), 0, 1.4]), 2)],
        [air(K, 0.4, 1500, 350, { a: 0.02, pink: 1 }), 0.03, 1.2],
        [slop(K, 0.4, 7, 0.5), 0.1],
      ),
    b: (K) => sum(K, 1.1, [rip(K, 0.16, 1100), 0, 1.2], [push(K, 190, 38, 0.35, 1.8), 0.13], [slop(K, 0.6, 14, 0.8), 0.15]),
  },
  // ------------------------------------------------------------------------------------------------------------- the rest that was sent back
  flare_fire: {
    a: (K) => sum(K, 0.9, [shot(K, 0.5, { bark: 1100, deep: 50, crack: 0.8 })], [air(K, 0.5, 2600, 700, { a: 0.05, pink: 1, q: 0.7 }), 0.04, 0.7]),
    b: (K) =>
      sum(
        K,
        1,
        [
          K.sat(
            sum(
              K,
              0.4,
              [push(K, 330, 85, 0.13, 2)],
              [low(K, 0.06, 2600, 350), 0, 1.4],
              [
                K.ring(
                  K.tap(1.2),
                  [
                    [310, 0.09, 1],
                    [930, 0.05, 0.5],
                  ],
                  0.2,
                ),
                0,
                0.8,
              ],
            ),
            2,
          ),
        ],
        [air(K, 0.7, 1500, 600, { a: 0.1, pink: 1, q: 0.5 }), 0.05, 0.9],
      ),
  },
  flare_boom: {
    a: (K) =>
      mixTo(
        K,
        1.8,
        [K.sat(sum(K, 1.6, [push(K, 120, 27, 0.7, 2)], [low(K, 0.6, 3000, 140), 0, 1.7], [low(K, 0.05, 7000, 1500), 0, 0.8]), 2.4)],
        [heap(K, 0.8, 26, 0.6), 0.12, 0.45],
      ),
    b: (K) =>
      mixTo(
        K,
        1.8,
        [K.sat(sum(K, 1.5, [push(K, 90, 24, 0.9, 2)], [low(K, 0.9, 1500, 110, 0.03), 0, 2]), 2.6)],
        [air(K, 1.1, 900, 300, { a: 0.12, pink: 1, q: 0.5 }), 0.05, 1.4],
      ),
  },
  rl_break: {
    a: (K) => sum(K, 0.4, [steel(K, 820, 0.7), 0], [steel(K, 430), 0.11, 1], [knock(K, 'oak', 180, { ms: 2, sec: 0.12, long: 0.5 }), 0.11, 1]),
    b: (K) =>
      sum(
        K,
        0.5,
        [low(K, 0.008, 5000), 0, 0.9],
        [cloth(K, 0.12, 1100, 0.5), 0.02],
        [
          sum(K, 0.25, [low(K, 0.035, 2600, 400), 0, 1.3], [knock(K, 'iron', 230, { ms: 1.6, sec: 0.2, long: 0.07 }), 0, 1.4], [push(K, 170, 85, 0.05, 0.9)]),
          0.16,
        ],
      ),
  },
  ice_crack: {
    a: (K) =>
      mixTo(
        K,
        0.7,
        ...every(7, (i) => [
          sum(K, 0.12, [K.hit(K.hp(K.white(0.015), 1800), 0.0001, 0.007), 0, 1.6], [low(K, 0.03, 3000, 600), 0, 1.1], [push(K, 420, 170, 0.03, 0.7)]),
          [0, 0.03, 0.05, 0.13, 0.2, 0.24, 0.42][i] + K.u(0, 0.01),
          1 - i * 0.1,
          K.u(-0.6, 0.6),
        ]),
      ),
    b: (K) =>
      mixTo(
        K,
        1,
        ...[0, 0.09, 0.4].map((at, i) => [
          sum(K, 0.3, [K.hit(K.hp(K.white(0.03), 1200), 0.0001, 0.012), 0, 1.6], [low(K, 0.06, 2600, 300), 0, 1.4], [rubble(K, 0.4, 1), 0.02, 0.6]),
          at,
          [1, 0.6, 0.9][i],
          [0, -0.6, 0.6][i],
        ]),
        [
          groan(
            K,
            0.34,
            (t) => 70 + 260 * t,
            [
              [380, 0.05, 1],
              [905, 0.04, 0.8],
              [1730, 0.03, 0.6],
            ],
            (t) => 0.3 + t,
          ),
          0.08,
          0.7,
        ],
      ),
  },
  ice_burst: {
    a: (K) => mixTo(K, 1.6, [K.sat(sum(K, 0.6, [push(K, 125, 42, 0.28, 1.6)], [low(K, 0.1, 5000, 500), 0, 1.6]), 2)], [heap(K, 1.1, 110, 1), 0.03, 1.1]),
    b: (K) =>
      mixTo(
        K,
        1.8,
        ...SECOND.ice_crack.a(K).map((c, i) => [c, 0, 0.9, i ? 1 : -1]),
        [K.sat(sum(K, 0.8, [push(K, 85, 30, 0.5, 1.8)], [low(K, 0.25, 3000, 200), 0, 1.6]), 2.4), 0.2],
        [heap(K, 1.2, 90, 0.8), 0.24, 1.1],
      ),
  },
  wall_fall: {
    a: (K) =>
      mixTo(
        K,
        2.2,
        [low(K, 0.05, 4000, 500), 0, 1.4],
        [push(K, 80, 27, 0.8, 1.8), 0.1],
        [heap(K, 1.5, 130, 0.1), 0.05, 1.3],
        [low(K, 1.5, 900, 250, 0.2), 0.2, 0.5],
      ),
    b: (K) =>
      mixTo(
        K,
        2.4,
        [
          groan(
            K,
            0.35,
            (t) => 30 + 200 * t,
            HEMP,
            (t) => 0.4 + 2 * t,
          ),
          0,
          1,
        ],
        [K.sat(sum(K, 1.4, [push(K, 62, 24, 1.1, 2.2)], [low(K, 0.7, 1300, 100), 0, 2.2]), 2.4), 0.36],
        [heap(K, 1.3, 90, 0), 0.5, 1.2],
      ),
  },
  shutter_up: {
    a: (K) => {
      let t = 0.02;
      return sum(
        K,
        1.7,
        ...every(16, (i) => {
          const at = t;
          t += 0.086 * 0.985 ** i * K.u(0.85, 1.15);
          return [
            sum(
              K,
              0.16,
              [K.hit(K.ring(K.hit(K.white(0.03), 0.0003, 0.012), modesOf(K, 'sheet', 260, { n: 30, long: 0.18 }), 0.14), 0.0003, 0.12), 0, 0.5],
              [K.hit(K.bp(K.white(0.06), 900, 0.5), 0.0006, 0.035), 0, 1],
            ),
            at,
            K.u(0.5, 0.9),
          ];
        }),
        [K.env(K.lp(K.pink(1.25), 420), hump(1.25, 0.4)), 0, 1.2],
        [sum(K, 0.5, [low(K, 0.2, 2600, 200), 0, 1.6], [push(K, 95, 38, 0.24, 1.4)], [cracked(K, 140, 1, 0.3), 0, 0.5]), 1.26],
      );
    },
    b: (K) =>
      sum(
        K,
        1.6,
        [
          groan(
            K,
            1.1,
            (t) => 34 + 30 * t,
            OLD_IRON,
            () => 0.9,
            0.5,
          ),
          0,
          1.2,
        ],
        [K.env(K.lp(K.pink(1.1), 300), hump(1.1, 0.4)), 0, 1.6],
        ...[0.1, 0.42, 0.7, 0.93].map((at) => [
          sum(
            K,
            0.16,
            [K.hit(K.ring(K.hit(K.white(0.03), 0.0003, 0.012), modesOf(K, 'sheet', 260, { n: 30, long: 0.18 }), 0.14), 0.0003, 0.12), 0, 0.5],
            [K.hit(K.bp(K.white(0.06), 900, 0.5), 0.0006, 0.035), 0, 1],
          ),
          at,
          0.7,
        ]),
        [sum(K, 0.5, [low(K, 0.24, 1800, 160), 0, 1.8], [push(K, 85, 34, 0.3, 1.5)], [cracked(K, 118, 1, 0.35), 0, 0.5]), 1.12],
      ),
  },
  radio: {
    a: (K) =>
      sum(
        K,
        0.7,
        [low(K, 0.01, 3500), 0, 0.7],
        [
          K.sat(
            K.bp(
              sum(
                K,
                0.62,
                [K.env(K.white(0.6), (t) => 0.5 + 0.5 * K.r()), 0, 0.5],
                [
                  K.env(
                    cry(K, 0.36, {
                      f: curve(
                        [
                          [0, 190],
                          [0.12, 240],
                          [0.22, 170],
                          [0.36, 150],
                        ],
                        true,
                      ),
                      g: (t) => (Math.sin(t * 38) > -0.3 ? 1 : 0.1),
                      shake: 31,
                      top: 2600,
                    }),
                    () => 1,
                  ),
                  0.13,
                  1.2,
                ],
              ),
              1250,
              0.8,
            ),
            3,
          ),
          0,
          0.8,
        ],
        [low(K, 0.012, 3000), 0.6, 0.8],
      ),
    b: (K) =>
      sum(
        K,
        0.75,
        [low(K, 0.01, 3500), 0, 0.8],
        [
          K.sat(
            K.bp(
              sum(
                K,
                0.62,
                [K.env(K.white(0.6), (t) => (t < 0.1 ? 1 : t < 0.42 ? 0.18 : 0.9)), 0, 0.8],
                [K.env(tone(K, { f0: 330, a: 0.003, d: 2, saw: 0.4 }), (t) => (t < 0.09 || (t > 0.15 && t < 0.3) ? 1 : 0)), 0.11, 0.9],
              ),
              1150,
              0.7,
            ),
            3,
          ),
          0.01,
          0.8,
        ],
        [low(K, 0.012, 2500), 0.64, 0.9],
      ),
  },
  slide_scrape: {
    a: (K) =>
      sum(
        K,
        0.7,
        [
          K.env(
            K.bp(K.pink(0.65), (t) => 950 - 700 * t, 0.6),
            ad(0.03, 0.62),
          ),
          0,
          2,
        ],
        ...every(6, (i) => [K.lp(lump(K, 0.25), 1200), 0.05 + i * 0.075 + i * i * 0.006, 0.45 - i * 0.05]),
      ),
    b: (K) =>
      sum(
        K,
        0.75,
        [lump(K, 0.6), 0, 0.8],
        [
          K.env(
            K.bp(
              K.dust(0.65, (t) => 6500 - 7500 * t, 0.4),
              1100,
              0.45,
            ),
            ad(0.02, 0.6),
          ),
          0.02,
          1.7,
        ],
        [K.env(K.lp(K.pink(0.6), 420), ad(0.02, 0.55)), 0.02, 0.7],
      ),
  },
  sprint_breath: {
    a: (K) =>
      breaths(K, [
        [0, 0.3, 1],
        [0.36, 0.42, 0],
        [0.92, 0.28, 1],
        [1.26, 0.44, 0],
      ]),
    b: (K) =>
      breaths(
        K,
        [
          [0, 0.5, 0],
          [0.62, 0.34, 1],
          [1.05, 0.62, 0],
        ],
        0.7,
      ),
  },
  lot_groan: {
    a: (K) =>
      sum(
        K,
        1.7,
        [
          groan(
            K,
            1.5,
            curve([
              [0, 26],
              [0.5, 58],
              [1.5, 20],
            ]),
            OLD_IRON,
            hump(1.5, 0.5),
            0.05,
          ),
          0,
          1.6,
        ],
        ...every(9, (i) => [steel(K, K.u(420, 620), 0.8), 0.05 + i * K.u(0.11, 0.16), K.u(0.3, 0.7)]),
      ),
    b: (K) =>
      sum(
        K,
        1.6,
        ...every(6, (i) => [
          sum(
            K,
            0.4,
            [low(K, 0.04, 5000, 700), 0, 1.1],
            [toll(K, K.j(300, 0.12), { ms: 0.6, sec: 0.3, T: 0.4, crack: 0.8, bright: 1.1, clap: 0.8 }), 0, 0.6],
            [push(K, 110, 60, 0.08, 0.7)],
          ),
          1.1 * (1 - (1 - i / 6) ** 1.5),
          0.5 + 0.09 * i,
        ]),
        [
          groan(
            K,
            0.75,
            (t) => 90 - 90 * t,
            OLD_IRON,
            () => 0.9,
          ),
          0.75,
          1.2,
        ],
      ),
  },
  lot_crash: {
    a: (K) =>
      mixTo(
        K,
        3,
        [K.sat(sum(K, 1.5, [push(K, 85, 25, 1, 2.2)], [low(K, 0.4, 3500, 130), 0, 1.8]), 2.4)],
        [toll(K, 196, { ms: 3, sec: 2.9, T: 4, clap: 0.6, bright: 0.8 }), 0.01, 0.6],
        [heap(K, 1.7, 90, 0.9), 0.06, 1],
      ),
    b: (K) =>
      mixTo(
        K,
        3.2,
        ...[
          [0, 1],
          [0.36, 0.6],
          [0.63, 0.35],
        ].map(([t, g]) => [
          K.sat(
            sum(
              K,
              1.4,
              [push(K, 72, 24, 0.9, 2)],
              [low(K, 0.35, 3000, 120), 0, 1.9],
              [toll(K, 130, { ms: 1.5, sec: 1.3, T: 1.8, crack: 0.5, bright: 1.1, clap: 1 }), 0, 0.7],
            ),
            2.2,
          ),
          t,
          g,
        ]),
        [heap(K, 1.8, 90, 0.9), 0.06, 0.9],
      ),
  },
  creak: {
    a: (K) =>
      sum(K, 1.2, [
        groan(
          K,
          1.1,
          curve([
            [0, 40],
            [0.4, 150],
            [0.7, 90],
            [1.1, 30],
          ]),
          HEMP,
          hump(1.1, 0.7),
        ),
        0,
        1.4,
      ]),
    b: (K) =>
      sum(
        K,
        1.6,
        [groan(K, 0.55, (t) => 24 + 60 * t, HEMP, hump(0.55, 0.7), 0.6), 0, 1.2],
        [groan(K, 0.8, (t) => 90 - 80 * t, HEMP, hump(0.8, 0.7), 0.6), 0.68, 1.3],
        [push(K, 70, 42, 0.2, 0.6), 0.66],
      ),
  },
  gull_cry: {
    a: (K) =>
      K.lp(
        sum(
          K,
          1.5,
          ...[
            [0, 1, 0.36],
            [0.4, 1.03, 0.3],
            [0.74, 0.96, 0.26],
            [1.04, 0.86, 0.26],
          ].map(([t, k, n], i) => [gull(K, n, 0.82 * k), t, 1 - i * 0.18]),
        ),
        2600,
      ),
    b: (K) => K.lp(sum(K, 1.5, [gull(K, 1.05, 0.72, 1), 0, 1]), 2200),
  },
  gull_shot: {
    a: (K) => sum(K, 0.7, [low(K, 0.06, 2600, 400), 0, 1.3], [K.hit(K.bp(K.pink(0.3), 1500, 0.4), 0.02, 0.25), 0.02, 0.9], [lump(K, 0.35), 0.42, 0.7]),
    b: (K) =>
      sum(
        K,
        0.8,
        [low(K, 0.05, 2600, 400), 0, 1.2],
        ...[0.05, 0.12, 0.2, 0.3, 0.42].map((t, i) => [K.hit(K.bp(K.pink(0.08), 800, 0.5), 0.02, 0.055), t, 2 - 0.35 * i]),
      ),
  },
};
/** a mouth, not a valve: every breath starts from nothing, wavers as the ribs shake, and darkens as it empties. each [when, how long, in?] */
function breaths(K, list, deep = 1) {
  const y = K.buf(2.2);
  for (const [t, n, inn] of list) {
    const x = K.pink(n),
      w = K.drift(n, 0.035),
      at = (a, b) => (u) => deep * a * (b / a) ** Math.min(1, u / n),
      z = sum(
        K,
        n,
        [K.bp(x, inn ? at(620, 1150) : at(760, 430), 0.9), 0, 1],
        [K.bp(x, inn ? at(1700, 2300) : at(1500, 1100), 1.2), 0, 0.28],
        [K.lp(x, 300), 0, inn ? 0.15 : 0.6],
      );
    for (let i = 0; i < z.length; i++) z[i] *= 0.78 + 0.22 * w[i];
    K.add(
      y,
      K.env(K.lp(z, 3200), (u) => Math.max(0, Math.sin(Math.PI * Math.min(1, u / n) ** (inn ? 1.5 : 0.55))) ** 1.4),
      t,
      inn ? 0.55 : 1,
    );
  }
  return y;
}
/** a herring gull: it breaks upward, hangs, and falls off; clear, a little split, nothing like a whistle */
function gull(K, n, k, long = 0) {
  const f = curve(
      long
        ? [
            [0, 620 * k],
            [0.12, 1080 * k],
            [n * 0.45, 1010 * k],
            [n, 560 * k],
          ]
        : [
            [0, 760 * k],
            [n * 0.25, 1180 * k],
            [n * 0.55, 1090 * k],
            [n, 700 * k],
          ],
      true,
    ),
    x = K.buf(n),
    w = K.drift(n, 0.03);
  let p = 0;
  for (let i = 0; i < x.length; i++) {
    const t = i / K.sr;
    p += (f(t) * (1 + 0.012 * w[i])) / K.sr;
    let v = 0;
    for (let h = 1; h < 6; h++) v += [0.55, 1, 0.7, 0.35, 0.18][h - 1] * Math.sin(TAU * p * h + h);
    x[i] = v * (0.82 + 0.18 * Math.sin(TAU * 46 * t));
  }
  return K.env(K.lp(x, 4200), (t) => Math.min(1, t / 0.025) * Math.max(0, Math.min(1, (n - t) / (n * 0.4))) ** 1.2);
}
