// THE FOUNDRY, sixth round (2026-12-28): the two the owner was "not really happy with", old or new. The old ones were all weight and no thing; the ones of
// the fifth round were all thing and no weight. So here every take stands on the same long drop in pitch the old ones had, and has something real on top.
import { knock, blast, push, bounce } from './matter.js';
import { tear, burst, slime, suck } from './flesh.js';
import { mix, rattle, thud } from './third.js';
import { whip, wire, chain, smack } from './fourth.js';

/** the weight: a note that falls out from under you. Driven a little, so a small speaker has something of it too */
const deep = (K, from, to, sec, drive = 1.8) => K.sat(mix(K, sec + 0.1, [push(K, from, to, sec), 0, 1]), drive);
const burning = (K, sec, from, k) =>
  K.env(
    K.lp(K.pink(sec), (t) => from * Math.exp(-t * k) + 170),
    (t) => Math.min(1, t / 0.006) * Math.exp(-t * k * 0.75),
  );
/** bits of something that burns, spat out and landing */
const spit = (K, sec, n, [lo, hi]) => {
  const y = K.buf(sec + 0.2);
  for (let i = 0; i < n; i++) {
    const s = K.bp(K.white(0.05), K.u(lo, hi), 1.3);
    K.add(
      y,
      K.env(s, (t) => Math.exp(-t * 85)),
      sec * K.r() ** 1.4,
      K.u(0.15, 1),
    );
  }
  return y;
};
const scraps = (K, sec, n, [lo, hi]) => {
  const y = K.buf(sec + 0.2);
  for (let i = 0; i < n; i++) K.add(y, knock(K, 'steel', K.u(lo, hi), { ms: 0.7, sec: 0.12, long: 0.3 }), sec * K.r() ** 1.4, K.u(0.2, 1));
  return y;
};

export const SIXTH = {
  flare_boom: {
    why: 'It went off. Whatever was there is on fire.',
    1: [
      'Depth charge',
      (K) =>
        mix(
          K,
          1.4,
          [deep(K, 120, 30, 0.7), 0, 0.6],
          [K.sat(blast(K, 0.22, { T: 0.7, body: 0.4, top: 6000 }), 2.2), 0, 0.85],
          [burning(K, 1.2, 2400, 3), 0.02, 0.5],
          [scraps(K, 0.7, 9, [350, 900]), 0.16, 0.22],
        ),
    ],
    2: [
      'Crack, then boom',
      (K) =>
        mix(
          K,
          1.4,
          [blast(K, 0.07, { T: 0.4, body: 0.05, top: 7500 }), 0, 0.9],
          [deep(K, 105, 28, 0.75, 2.4), 0.055, 0.42],
          [K.sat(burst(K, 0.6, { litres: 120, hole: 1500, open: 0.012 }), 2), 0.05, 0.8],
          [burning(K, 1.1, 1500, 3), 0.08, 0.5],
        ),
    ],
    3: [
      'White fire',
      (K) =>
        mix(
          K,
          1.6,
          [deep(K, 130, 34, 0.5), 0, 0.55],
          [blast(K, 0.14, { T: 0.6, body: 0.25 }), 0, 0.85],
          [spit(K, 1.2, 60, [1100, 3400]), 0.05, 0.4],
          [K.env(K.bp(K.pink(1.4), 1700, 0.8), (t) => Math.min(1, t / 0.03) * Math.exp(-t * 2.6)), 0.03, 0.5],
        ),
    ],
    4: [
      'Boiler goes',
      (K) =>
        mix(
          K,
          1.5,
          [deep(K, 100, 30, 0.7, 2.2), 0, 0.42],
          [knock(K, 'sheet', 92, { ms: 1.2, sec: 0.9, long: 0.8 }), 0, 0.75],
          [blast(K, 0.16, { T: 0.7, body: 0.3, top: 5500 }), 0, 0.8],
          [tear(K, 0.16, { fibres: 500, f: 900, to: 0.4, wet: 0 }), 0.02, 0.5],
          [scraps(K, 0.8, 14, [260, 1000]), 0.12, 0.4],
          [burning(K, 0.9, 1600, 3.5), 0.02, 0.35],
        ),
    ],
  },
  pod_land: {
    why: 'It dropped you, and you are still alive.',
    1: [
      'Straight down',
      (K) =>
        mix(
          K,
          1,
          [deep(K, 130, 34, 0.45), 0, 0.42],
          [knock(K, 'sheet', 140, { ms: 1.4, sec: 0.6, long: 0.5 }), 0, 0.6],
          [smack(K, { kg: 25, wet: 0.4 }), 0, 0.7],
          [chain(K, 0.3, 8, (u) => 0.3 * u, [420, 1000]), 0.05, 0.3],
        ),
    ],
    2: [
      'Dead weight',
      (K) =>
        mix(
          K,
          0.95,
          [deep(K, 110, 36, 0.4), 0, 0.42],
          [K.hp(smack(K, { kg: 6, wet: 1 }), 220), 0, 0.9],
          [rattle(K, 0.05, 60, 60, () => knock(K, 'bone', K.u(260, 520), { ms: 0.9, sec: 0.06 })), 0.012, 0.6],
          [knock(K, 'iron', 175, { ms: 1.2, sec: 0.3, long: 0.3 }), 0.24, 0.5],
          [thud(K, 105), 0.24, 0.35],
        ),
    ],
    3: [
      'Torn out of it',
      (K) =>
        mix(
          K,
          1.15,
          [tear(K, 0.12, { fibres: 380, f: 1100, wet: 0.7, pull: 1.1 }), 0, 0.8],
          [deep(K, 125, 33, 0.45), 0.11, 0.45],
          [smack(K, { kg: 40, wet: 1 }), 0.11, 0.8],
          [knock(K, 'sheet', 165, { ms: 1.2, sec: 0.35, long: 0.35 }), 0.11, 0.45],
          [slime(K, 0.6, 46, (u) => 0.6 * u ** 1.6), 0.16, 0.45],
          [suck(K, 0.14, { from: 380, to: 160 }), 0.42, 0.25],
        ),
    ],
    4: [
      'Through a grate',
      (K) => {
        const o = K.stereo(1.2);
        bounce(K, o, () => knock(K, 'steel', K.u(420, 560), { ms: 0.8, sec: 0.15, long: 0.4 }), { at: 0.3, first: 0.13, keep: 0.62, times: 5 });
        return mix(
          K,
          1.2,
          [wire(K, 98, 0.35), 0, 0.5],
          [knock(K, 'iron', 131, { ms: 1.3, sec: 0.6, long: 0.45 }), 0, 0.8],
          [deep(K, 120, 34, 0.45), 0.01, 0.4],
          [smack(K, { kg: 20, wet: 0.2 }), 0.01, 0.6],
          [o[0], 0, 0.35],
          [whip(K, 0.16, [700, 500, 250], 0.2), 0, 0.3],
        );
      },
    ],
  },
};
