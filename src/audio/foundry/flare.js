// THE FOUNDRY, the flare pistol (2026-12-28). The owner: "Like a flare gun shooting and a small explosion. So a POP then a small BOOM". The first five
// pops were each built on a note sliding down, and a note sliding down is a laser: "Pop more like the original, your others sound like a laser beam. 5 is
// a win for the boom." So a pop has NO note in it that anybody could hum. It is the old recipe (synth.js flare_fire): a wall of torn air over a thump
// you feel, without the half second of hiss after it; each take here adds one thing to that.
import { knock, push } from './matter.js';
import { mix } from './third.js';

/** torn air through a door that closes: `from` to `to` hertz in `sec`, as the old recipe's noises do it */
const gust = (K, type, sec, from, to, q = 0.6) => {
  const x = K.svf(K.white(sec), type, (t) => from * (to / from) ** Math.min(1, t / sec), q);
  return K.env(x, (t) => Math.min(1, t / 0.002) * Math.exp((-7.5 * t) / sec));
};
/** the push in the chest: far too low to be a note */
const chest = (K, from, to, sec) =>
  K.env(
    K.sine(sec, (t) => from * (to / from) ** Math.min(1, t / sec)),
    (t) => Math.min(1, t / 0.003) * Math.exp((-7.5 * t) / sec),
  );
/** the front: a few thousandths of a second of everything */
const crack = (K, ms = 5) => K.hit(K.hp(K.white(ms / 1000), 500), 0.0003, ms / 1000);
/** the old shot, dry: how much of its front, its bark, its body and its two pushes. Heights are the old recipe's own; `k` = how hard it is driven */
const shot = (
  K,
  { front = 0.7, bark = 0.75, body = 0.55, low = 0.55, deep = 0.3, from = 2100, to = 900, barkSec = 0.07, bodySec = 0.24, top = 2600, k = 2.6 } = {},
) => {
  const y = K.buf(0.42);
  K.add(y, crack(K), 0, front);
  K.add(y, gust(K, 'bp', barkSec, K.j(from), to), 0, bark);
  K.add(y, gust(K, 'lp', bodySec, K.j(top), 240), 0, body);
  K.add(y, chest(K, K.j(170, 0.03), 44, 0.2), 0, low);
  K.add(y, chest(K, 72, 34, 0.3), 0, deep);
  return K.sat(y, k);
};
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
    1: ['The original, cleaned up', (K) => shot(K, { front: 0.8, bark: 0.9 })],
    2: ['More crack', (K) => shot(K, { front: 1.2, bark: 1.35, body: 0.45, low: 0.5, deep: 0.2, from: 2900, to: 1000, barkSec: 0.09, k: 3 })],
    3: [
      'More POP',
      // the hollow of a fat short barrel: torn air again, squeezed round one height that never moves
      (K) =>
        mix(K, 0.42, [shot(K, { body: 0.45, deep: 0.2, bodySec: 0.18 }), 0, 1], [K.hit(K.bp(K.bp(K.white(0.11), 480, 0.7), 800, 0.7), 0.0008, 0.11), 0, 0.8]),
    ],
    4: ['More kick', (K) => shot(K, { front: 0.8, bark: 0.85, body: 0.75, low: 0.8, deep: 0.6, bodySec: 0.32, top: 2200, k: 3 })],
    5: [
      'Hear the gun in it',
      (K) =>
        mix(
          K,
          0.42,
          [shot(K, { front: 0.9, bark: 0.9 }), 0, 1],
          [knock(K, 'iron', K.j(410, 0.03), { ms: 0.7, sec: 0.09, long: 0.1 }), 0.001, 0.3],
          [knock(K, 'steel', K.j(900, 0.04), { ms: 0.5, sec: 0.05, long: 0.12 }), 0.085, 0.13],
        ),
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
