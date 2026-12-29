// THE FOUNDRY, the flare pistol again (2026-12-28). The owner, after the fifth round's shot and the sixth's burst had been in a real fight: "Like a flare
// gun shooting and a small explosion. So a POP then a small BOOM". So: a pop is SHORT, hollow and has a pitch that drops; nothing hisses after it (that
// was the annoying part, half a second of it on every shot). A small boom is a hard front, one falling low note, and it is over before the next shot.
import { knock, blast, push } from './matter.js';
import { mix } from './third.js';
import { tear } from './flesh.js';

/** the pop itself: a note that falls from `hi` to `lo` in `fall` seconds and dies in `die` */
const drop = (K, hi, lo, fall, die, drive = 1.6) =>
  K.sat(
    K.env(
      K.sine(die * 7, (t) => lo + (hi - lo) * Math.exp(-t / fall), 0.18),
      (t) => Math.exp(-t / die),
    ),
    drive,
  );
/** a barrel shut at one end: air slapped in it sings its own note and the odd ones above it, and stops */
const barrel = (K, f, die, ms = 0.8) => {
  const x = K.add(K.tap(ms, 1, 0.6), K.hit(K.white(0.006), 0.0002, 0.006, 0.02));
  return K.ring(
    x,
    [1, 3.02, 5.05, 7.1].map((m, i) => [K.j(f, 0.015) * m, die / (1 + i * 0.7), 1 / (1 + i * 1.1)]),
    die * 1.4,
  );
};
/** the front of it: two or three thousandths of a second of torn air */
const snap = (K, top = 7000, sec = 0.03) => K.hit(K.lp(K.white(sec), top), 0.0002, sec, 1);
/** the powder: torn air, wide open and shut again in `body` seconds. Without it a pop is a bubble, not a gun */
const bark = (K, body, top) => K.hp(blast(K, body * 4, { T: 0.35, body, top, low: 500, k: 2.4 }), 260);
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
    1: [
      'Clean pop',
      (K) =>
        mix(
          K,
          0.3,
          [drop(K, K.j(980), 190, 0.016, 0.032), 0, 0.8],
          [bark(K, 0.045, 7000), 0, 0.6],
          [snap(K, 7500, 0.06), 0, 0.95],
          [push(K, 150, 55, 0.18), 0, 0.75],
        ),
    ],
    2: [
      'Cork from a cannon',
      (K) =>
        mix(
          K,
          0.36,
          [barrel(K, 330, 0.12), 0, 0.85],
          [drop(K, K.j(620), 150, 0.02, 0.045), 0, 0.6],
          [bark(K, 0.05, 4500), 0, 0.6],
          [snap(K, 5000, 0.05), 0, 0.8],
          [push(K, 125, 50, 0.22), 0, 0.8],
        ),
    ],
    3: [
      'Pop with teeth',
      (K) =>
        mix(
          K,
          0.36,
          [K.sat(mix(K, 0.2, [bark(K, 0.075, 9500), 0, 0.8], [snap(K, 9500, 0.08), 0, 0.7], [drop(K, K.j(1250), 220, 0.012, 0.03), 0, 0.75]), 2), 0, 1],
          [push(K, 175, 55, 0.22), 0, 0.85],
        ),
    ],
    4: [
      'Fat brass pistol',
      (K) =>
        mix(
          K,
          0.42,
          [drop(K, K.j(760), 140, 0.022, 0.045, 2.4), 0, 0.75],
          [bark(K, 0.08, 6000), 0, 0.6],
          [snap(K, 6500, 0.09), 0, 1],
          [push(K, 130, 44, 0.3), 0, 1],
          [knock(K, 'brass', K.j(690, 0.02), { ms: 0.5, sec: 0.16, long: 0.25 }), 0.006, 0.16],
        ),
    ],
    5: [
      'Pop, and it rips away',
      (K) =>
        mix(
          K,
          0.42,
          [drop(K, K.j(1050), 190, 0.016, 0.034), 0, 0.8],
          [bark(K, 0.05, 7500), 0, 0.6],
          [snap(K, 8000, 0.06), 0, 0.9],
          [push(K, 145, 52, 0.2), 0, 0.75],
          [K.env(K.lp(tear(K, 0.17, { fibres: 420, f: 1500, to: 0.35, wet: 0 }), 3600), (t) => Math.min(1, t / 0.02) * Math.exp(-t * 11)), 0.03, 0.4],
        ),
    ],
  },
  flare_boom: {
    why: 'And a small BOOM.',
    1: [
      'Small charge',
      (K) =>
        mix(
          K,
          0.75,
          [K.sat(mix(K, 0.7, [push(K, 130, 44, 0.42), 0, 0.9], [air(K, 0.5, 3200, 160), 0, 0.8]), 1.8), 0, 1],
          [blast(K, 0.1, { T: 0.6, body: 0.06, top: 6000 }), 0, 0.6],
        ),
    ],
    2: [
      'Firework shell',
      (K) =>
        mix(
          K,
          0.9,
          [blast(K, 0.12, { T: 0.4, body: 0.07, top: 8500 }), 0, 0.85],
          [push(K, 160, 50, 0.4), 0.004, 0.9],
          [air(K, 0.55, 2400, 140), 0.004, 0.75],
          [bits(K, 0.45, 16, () => K.hit(K.bp(K.white(0.02), K.u(1500, 3000), 1.2), 0.0003, 0.02)), 0.14, 0.14],
        ),
    ],
    3: [
      'Short and dry',
      (K) => mix(K, 0.42, [K.sat(mix(K, 0.4, [push(K, 170, 58, 0.24), 0, 1], [air(K, 0.2, 4200, 220), 0, 0.85]), 2.4), 0, 1], [snap(K, 6000, 0.03), 0, 0.5]),
    ],
    4: [
      'Fat and round',
      (K) =>
        mix(K, 1, [K.sat(push(K, 105, 36, 0.6), 2.6), 0, 0.85], [air(K, 0.75, 1900, 130), 0, 1], [blast(K, 0.12, { T: 1.1, body: 0.08, top: 3500 }), 0, 0.5]),
    ],
    5: [
      'Boom, and the dirt lands',
      (K) =>
        mix(
          K,
          0.95,
          [K.sat(mix(K, 0.6, [push(K, 135, 42, 0.42), 0, 0.95], [air(K, 0.45, 2800, 150), 0, 0.85]), 2), 0, 1],
          [snap(K, 5500, 0.035), 0, 0.5],
          [bits(K, 0.4, 13, () => knock(K, 'stone', K.u(420, 1300), { ms: 0.8, sec: 0.06 })), 0.2, 0.2],
        ),
    ],
  },
};
