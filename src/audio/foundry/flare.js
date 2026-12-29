// THE FOUNDRY, the flare pistol (2026-12-28). The owner: "Like a flare gun shooting and a small explosion. So a POP then a small BOOM". Two rounds of pops
// went wrong, and both faults are held by tests/made.test.js. A note sliding down is a laser. The old recipe, two thirds of it under 150 Hz and nothing in
// the middle, is a drum: "the problem is the richness and fullness of the sound ... it sounds like someone slamming a kick drum, not a POP of a gun".
// So a shot here is built as a shot happens: the pressure front (a wave a thousandth of a second long), torn air in EVERY octave at once, each with its own
// time to die, all of it pressed hard together, and then the walls near you giving it back. The thump is the least of it.
import { knock, push } from './matter.js';
import { mix } from './third.js';

/** the pressure front of a charge: up at once, down through nothing, a little under, back. `ms` = how big the charge is; grains of it go off a moment apart */
const front = (K, ms, grains = 5, within = 0.003) => {
  const y = K.buf(0.05);
  for (let g = 0; g < grains; g++) {
    const T = (K.j(ms, 0.4) / 1000) * K.sr,
      o = g ? K.n(within * K.r()) : 0,
      k = g ? K.u(0.3, 0.8) : 1;
    for (let i = 0; i < T * 8 && o + i < y.length; i++) y[o + i] += k * (1 - i / T) * Math.exp((-1.1 * i) / T);
  }
  return y;
};
/** torn air, an octave at a time: [middle of the octave, seconds to die, how much]. This is the fullness: no octave is left out */
const torn = (K, octaves) => {
  const y = K.buf(Math.max(...octaves.map((o) => o[1])) * 1.2);
  for (const [f, die, g] of octaves) {
    const x = K.bp(K.white(die), f, 0.75),
      k = g / Math.sqrt(f); // (the same height whatever the octave)
    K.add(
      y,
      K.env(x, (t) => Math.min(1, t / 0.0006) * Math.exp((-6.9 * t) / die)),
      0,
      k * 40,
    );
  }
  return y;
};
/** what is near gives it back: many copies, later, weaker and duller each, too close together to be told apart */
const walls = (K, x, { n = 26, from = 0.006, to = 0.09, g = 0.4, dull = 3500 } = {}) => {
  const y = K.buf(x.length / K.sr + to),
    soft = [1, 0.55, 0.3].map((k) => K.lp(x, dull * k));
  K.add(y, x);
  for (let i = 0; i < n; i++) {
    const u = ((i + K.r()) / n) ** 1.4;
    K.add(y, soft[Math.min(2, Math.floor(u * 3))], from + (to - from) * u, (K.r() < 0.5 ? -1 : 1) * g * (1 - u) ** 1.5 * K.u(0.5, 1));
  }
  return y;
};
/** pressed together: the front stops being a click with nothing behind it */
const press = (K, x, k = 2.5) => K.sat(K.squash(mix(K, x.length / K.sr, [x, 0, 1]), { thr: 0.12, ratio: 3.5, att: 0.0012, rel: 0.05, make: 2 }), k);
/** air that was pushed out of the way, closing again: dull, and gone in `sec` */
const air = (K, sec, from, to) =>
  K.env(
    K.lp(
      K.lp(K.white(sec), (t) => to + (from - to) * Math.exp((-7 * t) / sec)),
      5000,
    ),
    (t) => Math.min(1, t / 0.0015) * Math.exp((-5.5 * t) / sec),
  );
const bits = (K, sec, n, make) => {
  const y = K.buf(sec + 0.15);
  for (let i = 0; i < n; i++) K.add(y, make(), sec * K.r() ** 1.3, K.u(0.2, 1));
  return y;
};

export const FLARE = {
  flare_fire: {
    why: 'POP.',
    // how loud each is played (made.js): full in the middle, they reach the ear 3 to 5 dB harder than the old one at its 0.248; so set, all are as loud as one
    // another, 3 dB over the old shot and 3 under the shotgun
    loud: [0, 0.184, 0.22, 0.24, 0.203, 0.191],
    1: [
      'Snub pistol',
      // small, dry, in your face: a crack with a body behind it
      (K) => {
        const air = [[150, 0.1, 0.9], [300, 0.1, 0.7], [600, 0.11, 0.8], [1200, 0.11, 1], [2400, 0.09, 1], [4800, 0.05, 0.8], [8000, 0.025, 0.5]], // prettier-ignore
          x = mix(K, 0.2, [front(K, 0.35, 4, 0.0015), 0, 0.6], [torn(K, air), 0, 1]);
        return walls(K, press(K, x, 3.4), { n: 16, from: 0.004, to: 0.05, g: 0.4, dull: 5000 });
      },
    ],
    2: [
      'Shot off the harbour wall',
      // the same charge in the open, and the quay answers: once near, once far, and the water between
      (K) => {
        const air = [[110, 0.14, 1], [230, 0.13, 0.9], [460, 0.14, 1], [920, 0.12, 0.8], [1840, 0.08, 0.6], [3700, 0.045, 0.5]], // prettier-ignore
          x = mix(K, 0.24, [front(K, 0.6), 0, 0.7], [torn(K, air), 0, 1]),
          y = press(K, x),
          back = K.hp(K.lp(y, 2200), 200);
        return mix(
          K,
          0.7,
          [walls(K, y, { n: 60, to: 0.24, g: 0.42 }), 0, 1],
          [walls(K, back, { n: 20, to: 0.1 }), 0.095, 0.26],
          [K.lp(back, 1200), 0.21, 0.14],
        );
      },
    ],
    3: [
      'Fat old brass',
      // a bore you could put your thumb in: a wide bark, low in the middle, the pistol jumping in the hand
      (K) => {
        const air = [[170, 0.15, 1], [340, 0.19, 1], [680, 0.16, 0.8], [1360, 0.09, 0.45], [2700, 0.05, 0.35], [5400, 0.025, 0.25]], // prettier-ignore
          x = mix(K, 0.3, [front(K, 0.8, 7, 0.005), 0, 0.7], [torn(K, air), 0, 1], [push(K, 105, 50, 0.16), 0, 0.1]),
          shot = walls(K, press(K, x, 3), { n: 30, to: 0.1, g: 0.42, dull: 2400 });
        return mix(K, 0.48, [shot, 0, 1], [knock(K, 'brass', K.j(840, 0.03), { ms: 0.4, sec: 0.12, long: 0.25 }), 0.004, 0.12]);
      },
    ],
    4: [
      'Cap, then charge',
      // two things, one after the other: the cap snaps, and a hair later the powder behind it goes
      (K) => {
        const cap = torn(K, [[2200, 0.018, 1], [4400, 0.014, 1], [8000, 0.01, 0.6]]), // prettier-ignore
          air = [[130, 0.13, 1], [260, 0.13, 0.8], [520, 0.15, 0.9], [1040, 0.14, 1], [2080, 0.1, 0.9], [4160, 0.05, 0.6]], // prettier-ignore
          x = mix(K, 0.24, [front(K, 0.8, 6, 0.004), 0, 0.7], [torn(K, air), 0, 1]),
          shot = walls(K, press(K, x, 2.8), { n: 26, to: 0.09, g: 0.42 });
        return mix(K, 0.44, [cap, 0, 0.6], [knock(K, 'steel', K.j(1500, 0.03), { ms: 0.3, sec: 0.03, long: 0.1 }), 0, 0.2], [shot, 0.03, 1]);
      },
    ],
    5: [
      'Burst paper bag',
      // air let go all at once and nothing else: the roundest POP of the five, nearly all of it in the middle
      (K) => {
        const air = [[180, 0.08, 0.6], [450, 0.09, 1], [800, 0.1, 1.3], [1300, 0.08, 1], [2600, 0.03, 0.4]], // prettier-ignore
          x = mix(K, 0.16, [front(K, 0.4, 3, 0.001), 0, 0.7], [torn(K, air), 0, 1]);
        return walls(K, press(K, x, 2.6), { n: 24, from: 0.003, to: 0.07, g: 0.4, dull: 2500 });
      },
    ],
  },
  flare_boom: {
    why: 'And a small BOOM.',
    5: [
      'Boom, and the dirt lands',
      (K) =>
        mix(
          K,
          0.95,
          [K.sat(mix(K, 0.6, [push(K, 135, 42, 0.42), 0, 0.95], [air(K, 0.45, 2800, 150), 0, 0.85]), 2), 0, 1],
          [K.hit(K.lp(K.white(0.035), 5500), 0.0002, 0.035), 0, 0.5],
          [bits(K, 0.4, 13, () => knock(K, 'stone', K.u(420, 1300), { ms: 0.8, sec: 0.06 })), 0.2, 0.2],
        ),
    ],
  },
};
