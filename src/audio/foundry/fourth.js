// THE FOUNDRY, fourth round (2026-12-28): the twelve others the owner marked None, made the way of the three they then said yes to (third.js): a cable that
// snaps, a body that crunches and drops, a skin that rips. What those have in common is the rule here. The sound starts at once. It is two or three
// things that really happen, one after another, each with its own material. Nothing is a voice, and nothing hums along underneath.
import { curve } from './dsp.js';
import { knock, modesOf, bounce, cloth, blast } from './matter.js';
import { tear, burst, slime, slap, suck } from './flesh.js';
import { mix, drag, rattle, choke, thud } from './third.js';
import { LAW } from '../../engine/podbell.js';

/** a soft weight landing, with the part of it only a big speaker hears taken off (a thud beside it does that job, once) */
export const smack = (K, o) => K.hp(slap(K, o), 190);
/** something long going past fast: the air it cuts. The pitch climbs to `peak` at `at` (0..1) and falls away */
export const whip = (K, sec, [from, peak, to], at = 0.45, sharp = 2.2, q = 1.6) =>
  K.env(
    K.bp(
      K.pink(sec),
      curve(
        [
          [0, from],
          [sec * at, peak],
          [sec, to],
        ],
        true,
      ),
      q,
    ),
    (t) => Math.sin(Math.PI * Math.min(1, t / sec) ** (Math.log(0.5) / Math.log(at))) ** sharp,
  );
/** something that turns over and over in the air: a whip for every turn, each lower and further off */
const tumble = (K, sec, rate, f = 900) => {
  const y = K.buf(sec + 0.3);
  for (let t = 0, i = 0; t < sec; i++) {
    const u = t / sec,
      n = 1 / (rate * (1 - 0.35 * u));
    K.add(y, whip(K, n * 1.15, [f * 0.35, f * (1 - 0.6 * u), f * 0.25], 0.5, 1.6), t, (1 - u) ** 1.3);
    t += n * K.u(0.92, 1.08);
  }
  return y;
};
/** a taut wire or rope let go: its own string of notes, a little out of tune with each other */
export const wire = (K, f, T = 0.6, soft = 0.4) =>
  K.ring(
    K.tap(soft, 1, 0.4),
    Array.from({ length: 16 }, (_, i) => [f * (i + 1) * Math.sqrt(1 + 0.004 * (i + 1) ** 2), T / (1 + i * 0.16), 1 / (1 + i * 0.09)]),
    T * 1.2,
  );
/** chain: links that knock each other, crowded where `when(u)` puts them */
export const chain = (K, sec, n, when, [lo, hi] = [500, 1500], long = 0.3) => {
  const y = K.buf(sec + 0.2);
  for (let i = 0; i < n; i++) {
    const f = K.u(lo, hi);
    K.add(y, knock(K, 'steel', f, { ms: 0.6, sec: 0.14, long }), when(K.r()), K.u(0.2, 1) * Math.sqrt(lo / f));
  }
  return y;
};
/** wood or rope under a load, giving a little at a time; tight(u) 0..1 is how near it is to the end */
export const strain = (K, sec, f, tight, stuff = 'oak') =>
  K.lp(
    drag(
      K,
      sec,
      // (wood on its own dies too fast to groan: it is the whole beam and what it carries that moves)
      modesOf(K, stuff, f, { n: 9, long: stuff === 'iron' ? 0.6 : 5 }).filter((m) => m[0] < 2200),
      { speed: (t) => 0.1 + 0.3 * tight(t / sec), force: (t) => 2.6 * (0.35 + 0.65 * tight(t / sec)) * Math.min(1, t / 0.01) },
    ),
    3000,
  );
/** wings: a stiff fan of feathers beating air. No bird in it says anything */
const wings = (K, n, rate, g = 1) => {
  const y = K.buf(n / rate + 0.4);
  for (let i = 0, t = 0; i < n; i++) {
    const u = i / n,
      beat = K.bp(K.pink(0.085), (s) => 950 - 5200 * s, 0.8);
    K.env(beat, (s) => Math.sin(Math.PI * Math.min(1, s / 0.085)) ** 1.3);
    K.add(y, beat, t, g * (1 - 0.75 * u));
    K.add(y, K.hit(K.hp(K.dust(0.05, 900, 0.2), 1800), 0.004, 0.05), t + 0.03, 0.25 * g * (1 - 0.75 * u));
    t += K.j(1 / (rate * (1 - 0.25 * u)), 0.12);
  }
  return y;
};
/** panes in dry putty, or cups on a shelf: many small things shaking for the same reason */
export const shake = (K, sec, stuff, [lo, hi], rate, n) => {
  const y = K.buf(sec + 0.2);
  for (let i = 0; i < n; i++) {
    const f = K.u(lo, hi),
      r = rate * K.u(0.8, 1.25),
      g = K.u(0.3, 1);
    for (let t = K.u(0, 0.12); t < sec; t += K.j(1 / (r * (1 - (0.35 * t) / sec)), 0.12))
      K.add(y, knock(K, stuff, f, { ms: 0.7, sec: 0.07, long: 0.12, n: 5 }), t, g * (1 - t / sec) ** 1.4 * Math.min(1, t / 0.12 + 0.3));
  }
  return y;
};
const beats = (K, make) => {
  const n = LAW.tremble,
    y = K.buf(n * LAW.beat + 0.15);
  for (let i = 0; i < n; i++) {
    K.add(y, make(i / (n - 1), 0), i * LAW.beat, 0.6 + 0.2 * i);
    K.add(y, make(i / (n - 1), 1), (i + 0.5) * LAW.beat, 0.3 + 0.15 * i);
  }
  return y;
};
const top = (K, x, hz) => K.lp(x, hz);

export const FOURTH = {
  wheeze_windup: {
    why: 'He is about to hit you. Move.',
    1: [
      'Rope pulled tight',
      (K) =>
        mix(
          K,
          0.72,
          [strain(K, 0.5, K.j(150, 0.08), (u) => u ** 1.4), 0, 1],
          [chain(K, 0.4, 5, (u) => 0.04 + 0.42 * u), 0, 0.35],
          [whip(K, 0.24, [260, 900, 380], 0.7), 0.26, 0.75],
        ),
    ],
    2: [
      'Bell hauled up',
      (K) =>
        mix(
          K,
          0.72,
          [choke(K, knock(K, 'iron', K.j(205, 0.06), { ms: 1.4, sec: 0.4 }), 0.1, 0.05), 0, 0.8],
          [rattle(K, 0.42, 12, 34, () => knock(K, 'steel', K.u(420, 700), { ms: 0.8, sec: 0.08, long: 0.25 })), 0.05, 0.8],
          [whip(K, 0.26, [220, 760, 300], 0.7), 0.25, 0.75],
        ),
    ],
    3: [
      'Boards give',
      (K) =>
        mix(
          K,
          0.72,
          [knock(K, 'plank', 120, { ms: 3, sec: 0.25 }), 0, 0.8],
          [rattle(K, 0.44, 9, 60, (u) => knock(K, 'oak', K.u(260, 380) * (1 + 0.5 * u), { ms: 0.7, sec: 0.07, long: 0.4 })), 0.03, 0.9],
          [whip(K, 0.24, [260, 820, 300], 0.7), 0.26, 0.75],
        ),
    ],
  },
  gaunt_lunge: {
    why: "It's in the air. Get out of the way.",
    1: [
      'The cable again',
      (K) => mix(K, 0.55, [wire(K, K.j(128, 0.06), 0.35), 0, 0.8], [whip(K, 0.36, [600, 2600, 340], 0.4), 0.01, 1], [cloth(K, 0.22, 1100), 0.12, 0.3]),
    ],
    2: [
      'Sprung trap',
      (K) =>
        mix(
          K,
          0.55,
          [knock(K, 'steel', K.j(520, 0.06), { ms: 0.5, sec: 0.2, long: 0.6 }), 0, 0.8],
          [knock(K, 'oak', 210, { ms: 1.4, sec: 0.15 }), 0.004, 0.8],
          [rattle(K, 0.16, 48, 30, () => knock(K, 'steel', K.u(600, 800), { ms: 0.5, sec: 0.05, long: 0.2 })), 0.02, 0.4],
          [whip(K, 0.32, [420, 1700, 260], 0.45), 0.04, 0.9],
        ),
    ],
    3: [
      'Torn sail',
      (K) =>
        mix(
          K,
          0.55,
          [tear(K, 0.16, { fibres: 420, f: 1700, to: 0.5, wet: 0 }), 0, 0.9],
          [whip(K, 0.36, [500, 1500, 220], 0.5), 0.05, 1],
          [thud(K, 120), 0, 0.3],
        ),
    ],
  },
  warden_roar: {
    why: 'The big one has seen you.',
    1: [
      'Anchor let go',
      (K) =>
        mix(
          K,
          1.7,
          [knock(K, 'iron', 96, { ms: 2, sec: 0.8, long: 0.6 }), 0, 0.9],
          [rattle(K, 0.8, 16, 44, () => knock(K, 'iron', K.u(240, 420), { ms: 1, sec: 0.16, long: 0.12 })), 0.1, 0.75],
          [knock(K, 'iron', 78, { ms: 2.4, sec: 0.7, long: 0.6 }), 0.95, 1],
          [thud(K, 84), 0.95, 0.6],
        ),
    ],
    2: [
      'Ship against the quay',
      (K) =>
        mix(
          K,
          1.7,
          [thud(K, 92), 0, 0.5],
          [
            K.lp(
              strain(K, 1.05, 82, (u) => Math.sin(Math.PI * Math.min(1, u * 1.05)) ** 0.6, 'iron'),
              2600,
            ),
            0,
            1,
          ],
          [knock(K, 'iron', 88, { ms: 2, sec: 0.6, long: 0.5 }), 1.02, 0.8],
          [knock(K, 'oak', 104, { ms: 3, sec: 0.4 }), 1.02, 0.6],
        ),
    ],
    3: [
      'Two steps',
      (K) =>
        mix(
          K,
          1.6,
          ...[0, 0.52].flatMap((t, i) => [
            [thud(K, 80), t, 0.35 + 0.1 * i],
            [knock(K, 'plank', 92, { ms: 4, sec: 0.35, long: 1.6 }), t, 0.6 + 0.15 * i],
            [knock(K, 'sheet', 170, { ms: 1.2, sec: 0.5, long: 0.6 }), t + 0.02, 0.6 + 0.2 * i],
          ]),
          [chain(K, 0.4, 9, (u) => 0.4 * u, [380, 900]), 0.6, 0.4],
        ),
    ],
  },
  enemy_die: {
    why: 'A bigger one is finished. It should feel paid for.',
    1: [
      'Knees, then all of him',
      (K) =>
        mix(
          K,
          1.35,
          [smack(K, { kg: 5, wet: 1 }), 0, 1],
          [rattle(K, 0.07, 60, 45, () => knock(K, 'bone', K.u(260, 520), { ms: 0.9, sec: 0.07 })), 0.01, 0.9],
          [knock(K, 'plank', 128, { ms: 3, sec: 0.25 }), 0.32, 0.55],
          [knock(K, 'plank', 84, { ms: 5, sec: 0.45, long: 1.7 }), 0.62, 0.8],
          [thud(K, 84), 0.62, 0.65],
          [knock(K, 'sheet', 190, { ms: 1, sec: 0.35, long: 0.4 }), 0.64, 0.45],
        ),
    ],
    2: [
      'The iron comes off him',
      (K) => {
        const o = K.stereo(1.5);
        bounce(K, o, () => knock(K, 'sheet', K.u(250, 300), { ms: 0.8, sec: 0.25, long: 0.3 }), { at: 0.62, first: 0.15, keep: 0.6, times: 5 });
        return mix(
          K,
          1.5,
          [tear(K, 0.18, { fibres: 700, f: 1000, wet: 0.7 }), 0, 1],
          [knock(K, 'iron', 165, { ms: 1.2, sec: 0.3, long: 0.3 }), 0.02, 0.55],
          [thud(K, 88), 0.4, 0.4],
          [smack(K, { kg: 40, wet: 0.5 }), 0.4, 0.7],
          [o[0], 0, 0.55],
        );
      },
    ],
    3: [
      'Dropped load',
      (K) =>
        mix(
          K,
          1.35,
          [wire(K, 74, 0.35), 0, 0.7],
          [smack(K, { kg: 5, wet: 0.7 }), 0, 0.8],
          [thud(K, 80), 0.44, 0.35],
          [knock(K, 'oak', 82, { ms: 4, sec: 0.5 }), 0.44, 0.8],
          [rattle(K, 0.34, 26, 9, () => knock(K, 'plank', K.u(180, 380), { ms: 1.2, sec: 0.09 })), 0.5, 0.45],
        ),
    ],
  },
  bell_shiver: {
    why: 'The whole quay felt that toll. (It plays quietly, under the bell.)',
    1: [
      'Panes in old putty',
      (K) => mix(K, 1.4, [top(K, shake(K, 1.2, 'glass', [900, 1700], 19, 5), 5200), 0, 1], [shake(K, 1, 'plank', [170, 260], 13, 2), 0, 0.5]),
    ],
    2: [
      'Hanging chains',
      (K) => mix(K, 1.5, [chain(K, 1.2, 26, (u) => 0.05 + 1.15 * u ** 1.5, [420, 1200], 0.45), 0, 1], [shake(K, 0.8, 'sheet', [240, 330], 15, 1), 0, 0.35]),
    ],
    3: [
      'Dust and boards',
      (K) =>
        mix(
          K,
          1.4,
          [shake(K, 1.1, 'plank', [140, 320], 15, 5), 0, 1],
          [K.env(K.bp(K.dust(1.2, 260, 0.2), 1500, 0.7), (t) => Math.min(1, t / 0.3) * Math.exp(-t * 2)), 0.15, 0.5],
        ),
    ],
  },
  small_bell: {
    why: 'You shot a bell down off its rope.',
    1: [
      'Clank, fall, roll',
      (K) => {
        const o = K.stereo(1.7),
          f = K.j(300, 0.08);
        bounce(K, o, () => choke(K, knock(K, 'iron', f * K.u(0.96, 1.05), { ms: 1, sec: 0.35, long: 0.35 }), 0.12, 0.1), {
          at: 0.55,
          first: 0.24,
          keep: 0.6,
          times: 6,
        });
        return mix(
          K,
          1.7,
          [knock(K, 'iron', f, { ms: 0.7, sec: 0.5, long: 0.4 }), 0, 0.8],
          [wire(K, 150, 0.3), 0.02, 0.5],
          [o[0], 0, 1],
          [thud(K, 130), 0.55, 0.35],
        );
      },
    ],
    2: [
      'Cracked in half',
      (K) =>
        mix(
          K,
          1.2,
          [choke(K, knock(K, 'iron', K.j(390, 0.08), { ms: 0.5, sec: 0.3 }), 0.09, 0.03), 0, 1],
          [blast(K, 0.08, { T: 0.5, body: 0.05 }), 0, 0.5],
          [knock(K, 'steel', 520, { ms: 1, sec: 0.2, long: 0.3 }), 0.5, 0.7],
          [knock(K, 'steel', 610, { ms: 0.8, sec: 0.2, long: 0.3 }), 0.61, 0.55],
          [knock(K, 'plank', 130, { ms: 2, sec: 0.2 }), 0.5, 0.7],
        ),
    ],
    3: [
      'Through the boards',
      (K) =>
        mix(
          K,
          1.3,
          [knock(K, 'iron', K.j(330, 0.08), { ms: 0.8, sec: 0.45, long: 0.35 }), 0, 0.8],
          [whip(K, 0.4, [260, 520, 700], 0.8), 0.12, 0.3],
          [knock(K, 'plank', 105, { ms: 3, sec: 0.35 }), 0.52, 1],
          [rattle(K, 0.3, 34, 10, () => knock(K, 'plank', K.u(260, 620), { ms: 0.8, sec: 0.07 })), 0.54, 0.6],
          [knock(K, 'iron', 300, { ms: 1, sec: 0.25, long: 0.2 }), 0.53, 0.5],
        ),
    ],
  },
  pod_stir: {
    why: 'That one is about to open. (Three beats, and it opens on the fourth.)',
    1: [
      'Kicked from inside',
      (K) =>
        beats(K, (u, off) => mix(K, 0.24, [smack(K, { kg: off ? 3 : 9, wet: 0.5 }), 0, 1], [strain(K, 0.12, 210 + 90 * u, () => 0.5 + 0.5 * u), 0.01, 0.35])),
    ],
    2: [
      'Skin stretched',
      (K) =>
        beats(K, (u, off) =>
          mix(
            K,
            0.24,
            [tear(K, off ? 0.06 : 0.11, { fibres: off ? 40 : 90 + 120 * u, f: 700 + 500 * u, to: 0.7, wet: 0.8 }), 0, 0.9],
            [thud(K, 105 + 20 * u), 0, off ? 0.3 : 0.6],
          ),
        ),
    ],
    3: [
      'Knuckles',
      (K) =>
        beats(K, (u, off) =>
          mix(
            K,
            0.24,
            [knock(K, 'bone', 300 + 90 * u, { ms: 1.2, sec: 0.1 }), 0, 0.8],
            [knock(K, 'plank', 135, { ms: 3, sec: 0.16 }), 0, 0.9],
            off ? [slime(K, 0.1, 9, (v) => 0.1 * v), 0.02, 0.5] : [suck(K, 0.09, { from: 160, to: 330 }), 0.03, 0.5],
          ),
        ),
    ],
  },
  room_flash: {
    why: 'Every pod in here just opened. Run.',
    1: [
      'All of them at once',
      (K) => {
        const y = K.buf(1.5);
        for (let i = 0; i < 6; i++)
          K.add(y, tear(K, K.u(0.16, 0.34), { fibres: 520, f: K.u(700, 1500), to: 0.3, wet: 0.7, pull: 1.2 }), 0.05 * i * K.u(0.6, 1.2), K.u(0.5, 1));
        return mix(
          K,
          1.7,
          [y, 0, 1],
          [burst(K, 0.9, { litres: 300, hole: 1500, open: 0.05 }), 0, 0.9],
          [slime(K, 0.8, 130, (u) => 0.2 + 0.7 * u ** 1.4), 0.1, 0.45],
        );
      },
    ],
    2: [
      'The doors are off',
      (K) =>
        mix(
          K,
          1.9,
          [knock(K, 'sheet', 92, { ms: 1.6, sec: 1.4, long: 1.1 }), 0, 1],
          [burst(K, 0.8, { litres: 250, hole: 1400, open: 0.02 }), 0, 0.9],
          [thud(K, 74), 0, 0.5],
          [rattle(K, 0.6, 30, 8, () => knock(K, 'iron', K.u(180, 420), { ms: 1, sec: 0.14, long: 0.12 })), 0.12, 0.45],
        ),
    ],
    3: [
      'Every wire in the room',
      (K) => {
        const y = K.buf(1.4);
        for (let i = 0; i < 7; i++) K.add(y, wire(K, K.u(52, 150), 0.9, 0.35), 0.045 * i * K.u(0.5, 1.2), K.u(0.5, 1));
        return mix(
          K,
          1.7,
          [blast(K, 0.3, { T: 0.8, body: 0.3, top: 6000 }), 0, 1],
          [y, 0, 1],
          [whip(K, 0.6, [300, 1500, 160], 0.3), 0.05, 0.6],
          [thud(K, 78), 0.02, 0.6],
        );
      },
    ],
  },
  pod_hurl: {
    why: 'Something heavy has been thrown at you, from far off. Look up.',
    1: ['Over and over', (K) => mix(K, 1.7, [knock(K, 'oak', 84, { ms: 3, sec: 0.4 }), 0, 0.9], [wire(K, 62, 0.6), 0, 0.7], [tumble(K, 1.4, 7, 700), 0.08, 1])],
    2: [
      'Catapult',
      (K) =>
        mix(
          K,
          1.6,
          [strain(K, 0.2, 120, (u) => 0.4 + 0.6 * u), 0, 0.6],
          [knock(K, 'plank', 82, { ms: 3, sec: 0.4 }), 0.2, 1],
          [thud(K, 88), 0.2, 0.6],
          [whip(K, 1.2, [260, 900, 150], 0.22, 1.7, 1.3), 0.22, 0.95],
        ),
    ],
    3: [
      'Out of a mortar',
      (K) =>
        mix(
          K,
          1.7,
          [burst(K, 0.4, { litres: 60, hole: 500, open: 0.012 }), 0, 1],
          [knock(K, 'iron', 118, { ms: 1.4, sec: 0.5, long: 0.4 }), 0, 0.5],
          [K.env(tumble(K, 1.3, 15, 520), (t) => Math.exp(-t * 0.6)), 0.12, 0.85],
        ),
    ],
  },
  sky_pop: {
    why: 'You hit it in the air. Good shot.',
    1: [
      'Burst and rain',
      (K) => {
        const y = K.buf(1);
        for (let i = 0; i < 8; i++) K.add(y, smack(K, { kg: K.u(0.3, 1.4), wet: 0.5 }), 0.22 + 0.5 * K.r() ** 1.3, K.u(0.3, 1));
        return mix(
          K,
          1.3,
          [tear(K, 0.09, { fibres: 420, f: 1700, pull: 1.1 }), 0, 1],
          [burst(K, 0.35, { litres: 30, hole: 500, open: 0.01 }), 0.01, 0.9],
          [y, 0, 0.7],
        );
      },
    ],
    2: [
      'Snap, then silence, then bits',
      (K) =>
        mix(
          K,
          1.2,
          [blast(K, 0.14, { T: 0.6, body: 0.08, top: 7500 }), 0, 1],
          [wire(K, 175, 0.5), 0.002, 0.8],
          [whip(K, 0.35, [1600, 1300, 260], 0.2), 0.05, 0.5],
          [rattle(K, 0.35, 26, 9, () => smack(K, { kg: K.u(0.3, 1), wet: 0.6 })), 0.42, 0.7],
        ),
    ],
    3: [
      'Struck like a target',
      (K) =>
        mix(
          K,
          1.1,
          [knock(K, 'sheet', K.j(430, 0.05), { ms: 0.5, sec: 0.6, long: 0.7 }), 0, 0.9],
          [burst(K, 0.3, { litres: 25, hole: 450, open: 0.01 }), 0, 0.9],
          [tear(K, 0.2, { fibres: 500, f: 1200, wet: 0.7 }), 0.03, 0.8],
        ),
    ],
  },
  gull_cry: {
    why: 'You startled a bird. The harbour is alive. (No cry: only what a bird does.)',
    1: ['Wings', (K) => mix(K, 1.4, [wings(K, 9, 8.5), 0, 1])],
    2: [
      'Off the rail',
      (K) =>
        mix(
          K,
          1.4,
          [knock(K, 'steel', 340, { ms: 1.4, sec: 0.5, long: 0.7 }), 0, 0.3],
          [
            K.hp(
              rattle(K, 0.14, 24, 30, () => knock(K, 'bone', K.u(700, 950), { ms: 0.5, sec: 0.03 })),
              500,
            ),
            0,
            0.35,
          ],
          [wings(K, 8, 8), 0.1, 1],
        ),
    ],
    3: ['Two of them', (K) => mix(K, 1.6, [wings(K, 9, 9), 0, 1], [wings(K, 8, 7.4, 0.7), 0.16, 0.7], [K.lp(cloth(K, 0.3, 900), 2200), 0.02, 0.2])],
  },
  gull_shot: {
    why: 'You hit the bird, you monster.',
    1: [
      'A puff of feathers',
      (K) =>
        mix(
          K,
          0.9,
          [K.env(K.bp(K.pink(0.16), 850, 0.7), (t) => Math.exp(-t * 32)), 0, 1],
          [smack(K, { kg: 0.6, wet: 0.2 }), 0, 0.7],
          [wings(K, 3, 13, 0.6), 0.09, 0.45],
          [smack(K, { kg: 1, wet: 0 }), 0.6, 0.45],
        ),
    ],
    2: [
      'Smack',
      (K) =>
        mix(
          K,
          0.8,
          [smack(K, { kg: 0.9, wet: 0.8 }), 0, 1],
          [tear(K, 0.06, { fibres: 90, f: 1700, wet: 0 }), 0, 0.5],
          [knock(K, 'plank', 165, { ms: 3, sec: 0.16 }), 0.5, 0.5],
        ),
    ],
    3: [
      'Out like a pillow',
      (K) =>
        mix(K, 0.6, [thud(K, 150), 0, 0.5], [cloth(K, 0.3, 1000), 0, 1], [K.env(K.hp(K.dust(0.45, 420, 0.15), 1500), (t) => Math.exp(-t * 7)), 0.04, 0.35]),
    ],
  },
};
