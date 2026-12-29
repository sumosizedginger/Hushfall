// THE FOUNDRY, fifth round (2026-12-28): the thirty-seven sounds the owner had chosen only because they were asked to choose. What they picked freely since
// says how: metal, wire, chain and torn skin, short, starting at once, one real thing after another. The bells belong to one family here: the great
// one is the deepest and the slowest, his are pieces of the same bronze, and a bell on a living thing is always stopped by the body that carries it.
import { curve } from './dsp.js';
import { knock, modesOf, bounce, cloth, blast, toll } from './matter.js';
import { tear, burst, slime, suck } from './flesh.js';
import { mix, drag, rattle, choke, thud } from './third.js';
import { whip, wire, chain, strain, shake, smack } from './fourth.js';

/** a bell on somebody: it rings, and then he has his hand on it */
const held = (K, f, at, o = {}) => choke(K, toll(K, f, { ms: 1.6, sec: at + 0.4, T: 3.5, clap: 0.5, bright: 0.9, ...o }), at, 0.16);
/** the great bell. Everything of hers is on this note */
const GREAT = 73.4;
/** (her lowest note is under what a laptop can say, so the notes above it are lifted: they are what carries, and what tells you it is a bell) */
const great = (K, sec, o = {}) => {
  const x = toll(K, GREAT, { ms: 3.5, sec, T: 11, bright: 0.86, clap: 0.35, split: 0.003, ...o });
  return mix(K, sec, [K.hp(x, 60), 0, 0.6], [K.hp(K.hp(x, 260), 200), 0, 0.75]);
};
const fade = (K, x, k) => K.env(x, (t) => Math.exp(-t * k));
/** a plate of iron, struck: f, how long it is let ring */
const plate = (K, f, sec, long = 0.4, ms = 1.1) => knock(K, 'sheet', f, { ms, sec, long });
const iron = (K, f, sec, long = 0.4, ms = 1.2) => knock(K, 'iron', f, { ms, sec, long });
const steel = (K, f, sec = 0.12, long = 0.3) => knock(K, 'steel', f, { ms: 0.6, sec, long });
/** loose bits of `make` over `sec`, thinning out */
const spill = (K, sec, n, make, bend = 1.6) => {
  const y = K.buf(sec + 0.3);
  for (let i = 0; i < n; i++) K.add(y, make(K.r()), sec * K.r() ** bend, K.u(0.15, 1));
  return y;
};
const grit = (K, sec, hz, k = 3) => fade(K, K.bp(K.dust(sec, 700, 0.15), hz, 0.6), k);
const fire = (K, sec, from = 1400, k = 5) =>
  K.env(
    K.lp(K.pink(sec), (t) => from * Math.exp(-t * k) + 160),
    (t) => Math.min(1, t / 0.004) * Math.exp(-t * k * 0.8),
  );
/** steel dragged over steel, for scrapes and hinges */
const scrape = (K, sec, f, speed, force = 2.6, long = 0.5) =>
  K.lp(
    drag(
      K,
      sec,
      modesOf(K, 'sheet', f, { n: 10, long }).filter((m) => m[0] < 3200),
      { speed, force: (t) => force * Math.min(1, t / 0.008) * Math.min(1, Math.max(0, (sec - t) / 0.03)) },
    ),
    4500,
  );
const line = (...p) => curve(p);

export const FIFTH = {
  // ------------------------------------------------------------------------------------------------------------- his and hers: the bells
  great_toll: {
    why: 'The bell has rung and the pods are answering. You will hear it all level long, so it must never grate.',
    1: ['Bronze', (K) => mix(K, 4.2, [great(K, 4.1), 0, 1], [thud(K, 62), 0, 0.35])],
    2: [
      'Iron hull',
      (K) => mix(K, 3.6, [K.hp(iron(K, 82, 3.4, 2.4, 2.5), 90), 0, 1], [great(K, 3.4, { bright: 0.6, clap: 0 }), 0.01, 0.6], [thud(K, 70), 0, 0.4]),
    ],
    3: [
      'Chain, then bell',
      (K) => mix(K, 4.2, [chain(K, 0.22, 7, (u) => 0.22 * u, [380, 900]), 0, 0.2], [great(K, 3.9, { bright: 0.8 }), 0.2, 1], [iron(K, 88, 0.7), 0.2, 0.35]),
    ],
  },
  far_toll: {
    why: 'The same bell, from across the water.',
    1: ['Only the bronze', (K) => mix(K, 3.6, [K.env(K.lp(great(K, 3.5, { clap: 0, ms: 5 }), 420), (t) => Math.min(1, t / 0.05)), 0, 1])],
    2: ['Two quays answer', (K) => mix(K, 3.8, ...[0, 0.42, 0.95].map((t, i) => [K.lp(great(K, 2.8, { clap: 0, ms: 5 }), 480 - 110 * i), t, 0.62 ** i]))],
    3: [
      'Over the masts',
      (K) =>
        mix(
          K,
          3.6,
          [K.lp(great(K, 3.4, { clap: 0, ms: 5 }), 520), 0, 1],
          [
            K.lp(
              chain(K, 1.8, 12, (u) => 0.5 + 1.3 * u, [420, 900], 0.5),
              1400,
            ),
            0,
            0.12,
          ],
        ),
    ],
  },
  great_clank: {
    why: 'You hit the great bell. It noticed.',
    1: ['Off the rim', (K) => mix(K, 1.3, [choke(K, toll(K, GREAT * 4, { ms: 0.6, sec: 1.2, T: 4, bright: 1 }), 0.5, 0.6), 0, 1], [steel(K, 1300), 0, 0.4])],
    2: ['Dented', (K) => mix(K, 0.9, [plate(K, 233, 0.8, 0.9, 0.6), 0, 1], [blast(K, 0.05, { T: 0.4, body: 0.02 }), 0, 0.35])],
    3: ['Skips away', (K) => mix(K, 1, [iron(K, 262, 0.7, 0.6, 0.6), 0, 1], [whip(K, 0.3, [2300, 1500, 700], 0.15, 2), 0.01, 0.35])],
  },
  bell_strike: {
    why: 'A big bell takes a blow. Something heavy is in this fight.',
    1: ['Stopped dead', (K) => mix(K, 1.9, [choke(K, great(K, 1.8, { ms: 2.4, bright: 0.9, clap: 0.7 }), 0.9, 0.8), 0, 1], [thud(K, 78), 0, 0.2])],
    2: [
      'Anvil under it',
      (K) => mix(K, 2.2, [toll(K, GREAT * 1.5, { ms: 2, sec: 2.1, T: 6, bright: 0.85 }), 0, 1], [iron(K, 175, 0.5, 0.4), 0, 0.7], [thud(K, 84), 0, 0.2]),
    ],
    3: [
      'Cracked',
      (K) =>
        mix(
          K,
          1.7,
          [toll(K, GREAT * 1.5, { ms: 1.6, sec: 1.6, T: 5, crack: 0.12, clap: 0.8 }), 0, 1],
          [plate(K, 146, 0.8, 0.7), 0.01, 0.6],
          [thud(K, 74), 0, 0.2],
        ),
    ],
  },
  toll_alert: {
    why: 'A Tollbearer has seen you.',
    1: ['One knock', (K) => mix(K, 0.95, [held(K, K.j(146, 0.05), 0.42), 0, 1], [thud(K, 92), 0, 0.3])],
    2: [
      'Turns, chain and all',
      (K) =>
        mix(
          K,
          1,
          [chain(K, 0.18, 6, (u) => 0.18 * u, [420, 1000]), 0, 0.5],
          [held(K, K.j(131, 0.05), 0.4, { ms: 2 }), 0.12, 1],
          [iron(K, 190, 0.3, 0.3), 0.12, 0.45],
        ),
    ],
    3: ['Two knocks', (K) => mix(K, 1, [held(K, K.j(155, 0.04), 0.13), 0, 0.75], [held(K, K.j(131, 0.04), 0.36), 0.2, 1], [thud(K, 88), 0.2, 0.3])],
  },
  toll_soft: {
    why: 'One of them is near, and it has not seen you.',
    1: [
      'It sways',
      (K) =>
        mix(
          K,
          1.4,
          [K.hp(held(K, 146, 0.5, { ms: 3, clap: 0, bright: 0.7 }), 120), 0, 1],
          [K.hp(held(K, 146, 0.3, { ms: 3, clap: 0, bright: 0.65 }), 120), 0.62, 0.45],
        ),
    ],
    2: [
      'Links',
      (K) =>
        mix(K, 1.2, [chain(K, 0.9, 9, (u) => 0.9 * u, [380, 850], 0.45), 0, 0.8], [K.hp(held(K, 131, 0.35, { ms: 3, clap: 0, bright: 0.7 }), 120), 0.3, 0.8]),
    ],
    3: [
      'Clapper on cloth',
      (K) => mix(K, 1.1, [K.lp(iron(K, 165, 0.5, 0.35, 4), 900), 0, 1], [K.lp(iron(K, 160, 0.4, 0.3, 4), 700), 0.5, 0.5], [cloth(K, 0.3, 600), 0.1, 0.15]),
    ],
  },
  bell_alert: {
    why: 'He is calling the others. Shut him up.',
    1: ['Three fast', (K) => mix(K, 1.2, ...[0, 0.17, 0.34].map((t, i) => [held(K, 294, i < 2 ? 0.12 : 0.5, { ms: 0.9 }), t, 0.75 + 0.12 * i]))],
    2: [
      'Beaten plate',
      (K) =>
        mix(K, 1.2, ...[0, 0.15, 0.3, 0.45].map((t, i) => [plate(K, 262 * (i % 2 ? 1.02 : 1), i < 3 ? 0.14 : 0.6, 0.7), t, 0.7 + 0.1 * i]), [
          thud(K, 100),
          0,
          0.25,
        ]),
    ],
    3: [
      'Bell and chain',
      (K) =>
        mix(
          K,
          1.3,
          [held(K, 233, 0.24, { ms: 1 }), 0, 0.9],
          [held(K, 294, 0.5, { ms: 1 }), 0.26, 1],
          [chain(K, 0.5, 14, (u) => 0.5 * u, [600, 1500]), 0.05, 0.4],
        ),
    ],
  },
  bell_charge: {
    why: 'He is about to throw one at you.',
    1: [
      'Wound up',
      (K) => mix(K, 0.75, [rattle(K, 0.55, 13, 48, (u) => steel(K, 520 + 330 * u, 0.07, 0.25)), 0, 1], [whip(K, 0.26, [300, 1000, 500], 0.8), 0.36, 0.6]),
    ],
    2: ['Wire pulled', (K) => mix(K, 0.75, [scrape(K, 0.6, 233, line([0, 0.15], [0.6, 0.5])), 0, 1], [steel(K, 640), 0.6, 0.6])],
    3: [
      'Bell swung round',
      (K) =>
        mix(
          K,
          0.8,
          [held(K, 233, 0.2, { ms: 1.4 }), 0, 0.7],
          [whip(K, 0.24, [240, 700, 300], 0.5), 0.12, 0.7],
          [whip(K, 0.26, [320, 1100, 420], 0.6), 0.38, 1],
        ),
    ],
  },
  toll_shot: {
    why: 'It is on its way to you.',
    1: ['Thrown bronze', (K) => mix(K, 1, [held(K, 262, 0.3, { ms: 0.9 }), 0, 1], [whip(K, 0.42, [900, 1500, 260], 0.25), 0.01, 0.75], [thud(K, 110), 0, 0.4])],
    2: ['Slung', (K) => mix(K, 0.9, [wire(K, 110, 0.45), 0, 0.9], [plate(K, 294, 0.3, 0.4), 0, 0.7], [whip(K, 0.4, [500, 1700, 240], 0.35), 0.02, 0.9])],
    3: [
      'Out of an iron pipe',
      (K) =>
        mix(
          K,
          0.9,
          [burst(K, 0.3, { litres: 18, hole: 220, open: 0.007 }), 0, 1],
          [iron(K, 196, 0.5, 0.4), 0, 0.8],
          [whip(K, 0.35, [1300, 900, 260], 0.2), 0.02, 0.5],
        ),
    ],
  },
  shot_impact: {
    why: 'That one landed here, not on you.',
    1: [
      'Iron on stone',
      (K) => mix(K, 0.6, [iron(K, 220, 0.3, 0.25), 0, 1], [knock(K, 'stone', 260, { ms: 1.5, sec: 0.12 }), 0, 0.8], [grit(K, 0.35, 1500, 8), 0.02, 0.4]),
    ],
    2: [
      'Shatters',
      (K) => mix(K, 0.7, [plate(K, 330, 0.2, 0.25), 0, 1], [spill(K, 0.4, 9, () => steel(K, K.u(700, 1500), 0.08)), 0.02, 0.5], [thud(K, 120), 0, 0.35]),
    ],
    3: ['Dull ring', (K) => mix(K, 0.7, [held(K, 247, 0.12, { ms: 2 }), 0, 1], [smack(K, { kg: 3, wet: 0.2 }), 0, 0.6])],
  },
  // ------------------------------------------------------------------------------------------------------------- blows and bodies
  strike: {
    why: 'He swung, and you are standing in it.',
    1: [
      'Bell in the ribs',
      (K) =>
        mix(
          K,
          0.6,
          [whip(K, 0.12, [500, 1300, 400], 0.7), 0, 0.6],
          [iron(K, 150, 0.35, 0.25, 1.6), 0.07, 0.9],
          [smack(K, { kg: 7, wet: 0.4 }), 0.07, 0.8],
          [thud(K, 96), 0.07, 0.5],
        ),
    ],
    2: [
      'Hook and cloth',
      (K) =>
        mix(K, 0.5, [whip(K, 0.13, [700, 1900, 500], 0.65), 0, 0.8], [tear(K, 0.09, { fibres: 260, f: 1500, wet: 0.2 }), 0.07, 0.8], [thud(K, 105), 0.07, 0.6]),
    ],
    3: ['Chain', (K) => mix(K, 0.6, [chain(K, 0.09, 7, (u) => 0.09 * u, [600, 1400]), 0, 0.6], [plate(K, 185, 0.3, 0.35), 0.08, 1], [thud(K, 100), 0.08, 0.6])],
  },
  enemy_hit: {
    why: 'You hit it. (Dozens of times a minute, so: short.)',
    1: ['Meat and tin', (K) => mix(K, 0.28, [smack(K, { kg: 2, wet: 0.6 }), 0, 1], [plate(K, K.j(430, 0.15), 0.1, 0.15, 0.6), 0, 0.5], [thud(K, 150), 0, 0.3])],
    2: [
      'Punched through',
      (K) => mix(K, 0.26, [tear(K, 0.05, { fibres: 150, f: 1500, pull: 1.1 }), 0, 1], [thud(K, 165), 0, 0.5], [smack(K, { kg: 1.5, wet: 0.8 }), 0.012, 0.6]),
    ],
    3: [
      'Thock',
      (K) => mix(K, 0.24, [knock(K, 'bone', K.j(340, 0.15), { ms: 1, sec: 0.08 }), 0, 1], [smack(K, { kg: 2, wet: 0.4 }), 0, 0.8], [thud(K, 140), 0, 0.35]),
    ],
  },
  body_land: {
    why: 'He stays down.',
    1: [
      'Weight and buckles',
      (K) => mix(K, 0.7, [smack(K, { kg: 30, wet: 0.3 }), 0, 1], [thud(K, 92), 0, 0.25], [spill(K, 0.2, 5, () => steel(K, K.u(500, 1100), 0.09)), 0.02, 0.4]),
    ],
    2: [
      'Knee, shoulder, head',
      (K) => mix(K, 0.7, ...[0, 0.11, 0.2].map((t, i) => [smack(K, { kg: [8, 26, 5][i], wet: 0.2 }), t, [0.6, 1, 0.5][i]]), [thud(K, 96), 0.11, 0.25]),
    ],
    3: [
      'Sheet iron on his back',
      (K) =>
        mix(
          K,
          0.8,
          [plate(K, 196, 0.45, 0.35, 1.3), 0, 0.8],
          [smack(K, { kg: 25, wet: 0.2 }), 0, 0.9],
          [plate(K, 165, 0.25, 0.2), 0.13, 0.35],
          [thud(K, 88), 0, 0.2],
        ),
    ],
  },
  bulwark_open: {
    why: 'The Heavy has opened up. Shoot what is inside.',
    1: [
      'Bolts and plate',
      (K) =>
        mix(
          K,
          0.8,
          [steel(K, 420, 0.15), 0, 0.8],
          [steel(K, 470, 0.15), 0.08, 0.8],
          [scrape(K, 0.34, 165, line([0, 0.2], [0.34, 0.45])), 0.12, 0.9],
          [iron(K, 140, 0.3, 0.3), 0.46, 0.9],
        ),
    ],
    2: [
      'Pressure let go',
      (K) =>
        mix(
          K,
          0.75,
          [iron(K, 185, 0.25, 0.25), 0, 1],
          [burst(K, 0.45, { litres: 9, hole: 60, open: 0.02 }), 0.03, 0.8],
          [suck(K, 0.2, { from: 180, to: 420 }), 0.2, 0.5],
        ),
    ],
    3: ['Like a stove door', (K) => mix(K, 0.75, [scrape(K, 0.28, 247, line([0, 0.45], [0.28, 0.2])), 0, 0.8], [plate(K, 128, 0.45, 0.5, 1.6), 0.27, 1])],
  },
  warden_crash: {
    why: 'He missed you and hit the wall. Now.',
    1: [
      'Boiler into brick',
      (K) =>
        mix(
          K,
          1.4,
          [plate(K, 118, 1, 0.8, 1.6), 0, 1],
          [thud(K, 74), 0, 0.3],
          [spill(K, 0.7, 16, () => knock(K, 'stone', K.u(180, 700), { ms: 1.2, sec: 0.08 })), 0.05, 0.6],
          [grit(K, 0.8, 1200), 0.05, 0.3],
        ),
    ],
    2: [
      'Everything on him rattles',
      (K) =>
        mix(
          K,
          1.4,
          [iron(K, 74, 0.8, 0.5, 2.5), 0, 1],
          [thud(K, 80), 0, 0.3],
          [shake(K, 0.8, 'sheet', [190, 420], 17, 3), 0.04, 0.6],
          [chain(K, 0.6, 12, (u) => 0.6 * u), 0.04, 0.35],
        ),
    ],
    3: [
      'Wall gives a little',
      (K) =>
        mix(
          K,
          1.4,
          [knock(K, 'stone', 95, { ms: 4, sec: 0.3, long: 3 }), 0, 1],
          [plate(K, 110, 0.6, 0.5), 0, 0.8],
          [thud(K, 70), 0, 0.3],
          [spill(K, 0.8, 22, () => knock(K, 'stone', K.u(300, 1300), { ms: 0.7, sec: 0.05 })), 0.12, 0.5],
        ),
    ],
  },
  marksman_alert: {
    why: 'There is a rifle in here with you.',
    1: [
      'Bolt worked',
      (K) =>
        mix(
          K,
          0.75,
          [steel(K, 760, 0.1), 0, 0.8],
          [scrape(K, 0.1, 520, () => 0.4), 0.04, 0.4],
          [steel(K, 560, 0.14), 0.17, 1],
          [steel(K, 900, 0.1), 0.42, 0.45],
        ),
    ],
    2: ['Wire hums tight', (K) => mix(K, 0.9, [wire(K, 98, 0.7), 0, 1], [steel(K, 640, 0.12), 0.26, 0.8])],
    3: [
      'Round goes in',
      (K) =>
        mix(K, 0.7, [steel(K, 480, 0.12), 0, 0.8], [knock(K, 'brass', 900, { ms: 0.5, sec: 0.12, long: 0.3 }), 0.1, 0.5], [iron(K, 330, 0.18, 0.15), 0.28, 1]),
    ],
  },
  snipe_tell: {
    why: 'He is aiming at you. When it stops climbing, move. (It stops when he does.)',
    1: ['Ratchet', (K) => mix(K, 1.4, [rattle(K, 0.92, 9, 40, (u) => steel(K, 500 * 1.7 ** u, 0.06, 0.2), 1.3), 0, 1], [steel(K, 980, 0.14), 0.98, 0.9])],
    2: [
      'Cable drawn',
      (K) =>
        mix(
          K,
          1.4,
          [strain(K, 0.95, 220, (u) => 0.15 + 0.85 * u, 'iron'), 0, 1],
          [whip(K, 0.95, [260, 900, 880], 0.97, 1.2, 5), 0, 0.5],
          [steel(K, 820, 0.14), 0.97, 0.8],
        ),
    ],
    3: [
      'Clicks, each one closer',
      (K) =>
        mix(K, 1.4, ...[0, 0.26, 0.48, 0.66, 0.8, 0.9].map((t, i) => [steel(K, 440 * 1.122 ** i, 0.12, 0.4), t, 0.45 + 0.1 * i]), [
          iron(K, 330, 0.2, 0.2),
          1,
          0.9,
        ]),
    ],
  },
  snipe_shot: {
    why: 'He fired.',
    1: [
      'Rifle over water',
      (K) =>
        mix(
          K,
          1.5,
          [blast(K, 0.2, { T: 0.6, body: 0.2, top: 8000 }), 0, 1],
          [thud(K, 120), 0, 0.5],
          [fade(K, K.lp(K.pink(1.2), 900), 4), 0.12, 0.28],
          [fade(K, K.lp(K.pink(0.6), 700), 7), 0.42, 0.18],
        ),
    ],
    2: [
      'Cable parts',
      (K) =>
        mix(
          K,
          1.2,
          [blast(K, 0.12, { T: 0.5, body: 0.08, top: 7500 }), 0, 1],
          [wire(K, 131, 0.8), 0.002, 0.9],
          [whip(K, 0.3, [2200, 1400, 300], 0.15), 0.01, 0.6],
        ),
    ],
    3: ['Hammer on rail', (K) => mix(K, 1.2, [blast(K, 0.16, { T: 0.6, body: 0.2 }), 0, 1], [iron(K, 294, 0.8, 0.8, 0.5), 0, 0.7], [thud(K, 105), 0, 0.5])],
  },
  shot_whiz: {
    why: 'That was close.',
    1: [
      'Crack past the ear',
      (K) => mix(K, 0.32, [blast(K, 0.03, { T: 0.3, body: 0.02, top: 9000 }), 0, 0.8], [whip(K, 0.26, [2600, 2000, 500], 0.12, 1.6), 0, 1]),
    ],
    2: ['Wire whips by', (K) => mix(K, 0.35, [whip(K, 0.24, [900, 2800, 500], 0.4, 2.6, 3), 0, 1], [wire(K, 330, 0.2, 0.3), 0.05, 0.3])],
    3: ['Rips the air', (K) => mix(K, 0.3, [tear(K, 0.14, { fibres: 420, f: 2300, to: 0.35, wet: 0 }), 0, 1], [whip(K, 0.24, [1800, 1500, 400], 0.3), 0, 0.7])],
  },
  marksman_die: {
    why: 'The rifle is out of the fight.',
    1: [
      'Drops the gun first',
      (K) =>
        mix(
          K,
          1.1,
          [smack(K, { kg: 3, wet: 0.8 }), 0, 1],
          [steel(K, 430, 0.2, 0.5), 0.26, 0.6],
          [steel(K, 520, 0.14), 0.37, 0.4],
          [thud(K, 92), 0.55, 0.25],
          [smack(K, { kg: 26, wet: 0.2 }), 0.55, 0.8],
        ),
    ],
    2: [
      'String cut',
      (K) =>
        mix(
          K,
          1,
          [wire(K, 123, 0.4), 0, 0.9],
          [tear(K, 0.12, { fibres: 300, f: 1300 }), 0, 0.7],
          [thud(K, 90), 0.42, 0.25],
          [plate(K, 175, 0.3, 0.3), 0.42, 0.7],
        ),
    ],
    3: [
      'Down the stairs',
      (K) =>
        mix(
          K,
          1.2,
          [smack(K, { kg: 4, wet: 0.7 }), 0, 0.9],
          ...[0.26, 0.42, 0.55].map((t, i) => [plate(K, 210 - 25 * i, 0.16, 0.2), t, 0.45]),
          [smack(K, { kg: 28, wet: 0.3 }), 0.72, 1],
          [thud(K, 90), 0.72, 0.25],
        ),
    ],
  },
  // ------------------------------------------------------------------------------------------------------------- the pods and her lines
  pod_hum: {
    why: 'The amber one is by you, and it is not empty.',
    1: [
      'Something turns over',
      (K) =>
        mix(
          K,
          1.7,
          [strain(K, 0.5, 110, (u) => 0.5 * Math.sin(Math.PI * u), 'iron'), 0, 0.7],
          [slime(K, 1.4, 34, (u) => 1.4 * u), 0, 0.8],
          [thud(K, 84), 0.62, 0.5],
          [thud(K, 80), 1.05, 0.35],
        ),
    ],
    2: [
      'Bell inside a bag',
      (K) =>
        mix(
          K,
          1.7,
          [K.hp(K.lp(held(K, 147, 0.7, { ms: 3, clap: 0 }), 900), 110), 0, 1],
          [K.hp(K.lp(held(K, 147, 0.4, { ms: 3, clap: 0 }), 700), 110), 0.8, 0.6],
          [slime(K, 1.2, 16, (u) => 1.2 * u), 0.1, 0.35],
        ),
    ],
    3: [
      'Skin creaking',
      (K) =>
        mix(
          K,
          1.6,
          [tear(K, 0.4, { fibres: 70, f: 520, to: 0.7, wet: 1 }), 0, 0.9],
          [tear(K, 0.5, { fibres: 90, f: 440, to: 0.7, wet: 1 }), 0.75, 1],
          [thud(K, 90), 0.5, 0.4],
        ),
    ],
  },
  pod_land: {
    why: 'It dropped you, and you are still alive.',
    1: [
      'Both feet, plate deck',
      (K) =>
        mix(
          K,
          0.95,
          [plate(K, 156, 0.7, 0.6, 1.6), 0, 0.9],
          [thud(K, 78), 0, 0.35],
          [smack(K, { kg: 20, wet: 0.7 }), 0.01, 0.7],
          [chain(K, 0.25, 6, (u) => 0.25 * u), 0.05, 0.3],
        ),
    ],
    2: [
      'In a heap of slime',
      (K) =>
        mix(
          K,
          1,
          [smack(K, { kg: 55, wet: 1 }), 0, 1],
          [thud(K, 84), 0, 0.25],
          [slime(K, 0.6, 60, (u) => 0.6 * u ** 1.6), 0.05, 0.6],
          [spill(K, 0.4, 5, () => steel(K, K.u(500, 1000))), 0.1, 0.3],
        ),
    ],
    3: [
      'Boots, then hands',
      (K) =>
        mix(
          K,
          0.9,
          [iron(K, 147, 0.5, 0.4, 1.6), 0, 0.9],
          [thud(K, 82), 0, 0.35],
          [plate(K, 210, 0.2, 0.2), 0.17, 0.5],
          [smack(K, { kg: 6, wet: 0.3 }), 0.17, 0.5],
        ),
    ],
  },
  room_charge: {
    why: 'The key woke the room. When this ends, every pod opens. (1.9 seconds.)',
    1: [
      'Every wire pulled tight',
      (K) =>
        mix(K, 2, ...[0, 0.32, 0.62, 0.9, 1.15, 1.37, 1.55, 1.7].map((t, i) => [fade(K, wire(K, 49 * 1.122 ** i, 0.7), 1), t, 0.35 + 0.08 * i]), [
          strain(K, 1.85, 88, (u) => u, 'iron'),
          0,
          0.5,
        ]),
    ],
    2: [
      'Chains hauled in',
      (K) =>
        mix(
          K,
          2,
          [rattle(K, 1.85, 6, 38, (u) => iron(K, 230 + 210 * u + K.u(-30, 30), 0.12, 0.12)), 0, 1],
          [K.env(K.lp(K.pink(1.85), 240), (t) => (t / 1.85) ** 2), 0, 0.5],
        ),
    ],
    3: [
      'The plates begin to shake',
      (K) => {
        const y = K.buf(2);
        for (let t = 0, i = 0; t < 1.85; i++) {
          const u = t / 1.85;
          K.add(y, plate(K, [98, 131, 117, 156][i % 4] * (1 + 0.25 * u), 0.22, 0.25), t, 0.2 + 0.8 * u * u);
          t += 0.19 - 0.14 * u;
        }
        return mix(K, 2, [y, 0, 1]);
      },
    ],
  },
  lines_part: {
    why: 'The ferry is loose. You are going.',
    1: [
      'One, two, three',
      (K) =>
        mix(
          K,
          3,
          ...[0, 0.55, 0.95].flatMap((t, i) => [
            [blast(K, 0.1, { T: 0.6, body: 0.1 }), t, 0.8],
            [wire(K, 62 + 9 * i, 0.9), t, 0.8],
          ]),
          [strain(K, 1.5, 66, (u) => Math.sin(Math.PI * u) * 0.8, 'iron'), 1.25, 0.8],
        ),
    ],
    2: [
      'Cable drum runs out',
      (K) =>
        mix(
          K,
          2.9,
          [wire(K, 55, 1), 0, 1],
          [rattle(K, 1.1, 14, 42, () => steel(K, K.u(300, 520), 0.09, 0.2)), 0.1, 0.55],
          [iron(K, 66, 1.2, 0.8, 3), 1.3, 1],
          [thud(K, 72), 1.3, 0.4],
        ),
    ],
    3: [
      'Rope screams, hull answers',
      (K) =>
        mix(
          K,
          3,
          [strain(K, 0.7, 175, (u) => 0.3 + 0.7 * u, 'iron'), 0, 0.7],
          [blast(K, 0.12, { T: 0.7, body: 0.15 }), 0.7, 1],
          [whip(K, 0.5, [700, 1700, 200], 0.3), 0.71, 0.7],
          [plate(K, 61, 1.8, 1.4, 3), 0.95, 1],
        ),
    ],
  },
  // ------------------------------------------------------------------------------------------------------------- your guns
  flare_fire: {
    why: 'Your pistol: small, fat, angry.',
    1: [
      'Brass and bark',
      (K) =>
        mix(
          K,
          0.85,
          [K.sat(mix(K, 0.3, [blast(K, 0.2, { T: 0.7, body: 0.35, top: 6500 }), 0, 1], [thud(K, 150), 0, 0.8]), 2), 0, 1],
          [knock(K, 'brass', 620, { ms: 0.6, sec: 0.25, long: 0.5 }), 0.004, 0.25],
          [whip(K, 0.6, [1500, 1100, 320], 0.15, 1.5, 1), 0.05, 0.35],
        ),
    ],
    2: [
      'Mortar in the hand',
      (K) =>
        mix(
          K,
          0.8,
          [K.sat(burst(K, 0.35, { litres: 14, hole: 240, open: 0.005 }), 2), 0, 1],
          [iron(K, 230, 0.25, 0.2, 0.8), 0, 0.4],
          [tear(K, 0.4, { fibres: 700, f: 1500, to: 0.3, wet: 0 }), 0.05, 0.35],
        ),
    ],
    3: [
      'Spits fire',
      (K) =>
        mix(
          K,
          0.85,
          [blast(K, 0.16, { T: 0.6, body: 0.25 }), 0, 1],
          [thud(K, 135), 0, 0.7],
          [K.env(fire(K, 0.7, 3800, 4), (t) => Math.min(1, t / 0.03)), 0.03, 0.6],
        ),
    ],
  },
  flare_boom: {
    why: 'It went off. Whatever was there is on fire.',
    1: [
      'Thump and burning scraps',
      (K) =>
        mix(
          K,
          1.3,
          [K.sat(burst(K, 0.7, { litres: 90, hole: 1300, open: 0.006 }), 1.8), 0, 1],
          [thud(K, 82), 0, 0.5],
          [spill(K, 0.9, 26, () => fade(K, K.bp(K.white(0.04), K.u(900, 2600), 1.2), 60)), 0.08, 0.3],
          [fire(K, 1, 2200, 3.4), 0.02, 0.55],
        ),
    ],
    2: [
      'Oil drum',
      (K) =>
        mix(
          K,
          1.3,
          [plate(K, 88, 0.8, 0.7, 1.6), 0, 0.9],
          [blast(K, 0.4, { T: 1, body: 0.4 }), 0, 1],
          [fire(K, 1, 1800, 3), 0.02, 0.6],
          [spill(K, 0.6, 7, () => steel(K, K.u(400, 1100), 0.1)), 0.2, 0.25],
        ),
    ],
    3: [
      'Shrapnel',
      (K) =>
        mix(
          K,
          1.2,
          [blast(K, 0.3, { T: 0.8, body: 0.35, top: 8000 }), 0, 1],
          [thud(K, 90), 0, 0.6],
          [spill(K, 0.5, 18, () => steel(K, K.u(600, 1700), 0.12, 0.35)), 0.04, 0.45],
          [fire(K, 0.8, 2000, 4.5), 0.02, 0.5],
        ),
    ],
  },
  rl_break: {
    why: 'The shotgun is open.',
    1: [
      'Latch, hinge, stop',
      (K) =>
        mix(
          K,
          0.32,
          [steel(K, 720, 0.06, 0.15), 0, 0.6],
          [scrape(K, 0.07, 300, () => 0.4), 0.03, 0.35],
          [iron(K, 290, 0.16, 0.12, 0.9), 0.1, 1],
          [thud(K, 150), 0.1, 0.3],
        ),
    ],
    2: [
      'One heavy clack',
      (K) =>
        mix(K, 0.25, [iron(K, 340, 0.14, 0.1, 0.7), 0, 1], [steel(K, 560, 0.1, 0.2), 0.012, 0.7], [knock(K, 'oak', 190, { ms: 1.5, sec: 0.08 }), 0.012, 0.6]),
    ],
    3: [
      'Two-step',
      (K) =>
        mix(K, 0.32, [steel(K, 500, 0.07, 0.2), 0, 0.9], [plate(K, 380, 0.12, 0.12, 0.7), 0.13, 1], [knock(K, 'oak', 160, { ms: 2, sec: 0.08 }), 0.13, 0.5]),
    ],
  },
  // ------------------------------------------------------------------------------------------------------------- things that break and move
  ice_crack: {
    why: 'It can break. Shoot it again.',
    1: [
      'Splits inside',
      (K) =>
        mix(
          K,
          0.55,
          [blast(K, 0.04, { T: 0.3, body: 0.02 }), 0, 0.8],
          [rattle(K, 0.14, 110, 30, (u) => knock(K, 'glass', 900 - 350 * u, { ms: 0.4, sec: 0.06, long: 0.15 })), 0, 1],
          [wire(K, 210, 0.3, 0.3), 0, 0.4],
        ),
    ],
    2: [
      'Lake ice',
      (K) =>
        mix(
          K,
          0.7,
          [wire(K, 150, 0.5, 0.25), 0, 1],
          [whip(K, 0.25, [2600, 1500, 260], 0.1, 2, 4), 0, 0.6],
          [knock(K, 'stone', 420, { ms: 0.8, sec: 0.06 }), 0, 0.5],
        ),
    ],
    3: [
      'A tooth',
      (K) =>
        mix(
          K,
          0.35,
          [knock(K, 'stone', 620, { ms: 0.5, sec: 0.06, long: 1.5 }), 0, 1],
          [knock(K, 'glass', 700, { ms: 0.4, sec: 0.12, long: 0.2 }), 0.02, 0.6],
          [grit(K, 0.25, 2600, 12), 0.02, 0.4],
        ),
    ],
  },
  ice_burst: {
    why: 'The block is gone. (Look what was in it.)',
    1: [
      'Slabs',
      (K) =>
        mix(
          K,
          1.3,
          [blast(K, 0.12, { T: 0.5, body: 0.2, top: 4500 }), 0, 0.8],
          [thud(K, 100), 0.02, 0.25],
          [spill(K, 0.7, 11, () => knock(K, 'stone', K.u(220, 700), { ms: 1.2, sec: 0.1, long: 2.5 })), 0.03, 0.9],
          [spill(K, 0.9, 28, () => knock(K, 'glass', K.u(700, 1900), { ms: 0.4, sec: 0.08, long: 0.12 })), 0.06, 0.4],
        ),
    ],
    2: [
      'Shop window',
      (K) =>
        mix(
          K,
          1.2,
          [knock(K, 'glass', 420, { ms: 0.8, sec: 0.25, long: 0.4, n: 9 }), 0, 1],
          [thud(K, 110), 0, 0.25],
          [spill(K, 0.9, 44, () => knock(K, 'glass', K.u(600, 2300), { ms: 0.4, sec: 0.1, long: 0.2 }), 1.9), 0.03, 0.7],
        ),
    ],
    3: [
      'Wet and heavy',
      (K) =>
        mix(
          K,
          1.3,
          [tear(K, 0.13, { fibres: 300, f: 1900, wet: 0 }), 0, 0.9],
          [smack(K, { kg: 45, wet: 0.6 }), 0.13, 0.9],
          [thud(K, 92), 0.13, 0.2],
          [spill(K, 0.8, 16, () => knock(K, 'stone', K.u(260, 1000), { ms: 0.9, sec: 0.07, long: 2 })), 0.15, 0.7],
        ),
    ],
  },
  wall_fall: {
    why: 'That was never a wall. There is a way through.',
    1: [
      'Brick by brick',
      (K) =>
        mix(
          K,
          2,
          [knock(K, 'stone', 120, { ms: 3, sec: 0.25, long: 3 }), 0, 0.9],
          [spill(K, 1.1, 34, () => knock(K, 'stone', K.u(140, 520), { ms: 1.8, sec: 0.12, long: 2.5 })), 0.08, 1],
          [thud(K, 74), 0.3, 0.28],
          [grit(K, 1.6, 1300, 2), 0.1, 0.4],
        ),
    ],
    2: [
      'It had iron in it',
      (K) =>
        mix(
          K,
          2,
          [plate(K, 78, 1, 0.7, 2.5), 0.25, 0.9],
          [thud(K, 72), 0.25, 0.25],
          [knock(K, 'stone', 150, { ms: 2, sec: 0.2, long: 3 }), 0, 0.9],
          [spill(K, 1.1, 24, () => knock(K, 'stone', K.u(180, 700), { ms: 1.4, sec: 0.1, long: 2 })), 0.28, 0.9],
          [chain(K, 0.7, 8, (u) => 0.7 * u), 0.3, 0.25],
        ),
    ],
    3: [
      'One slab',
      (K) =>
        mix(
          K,
          1.9,
          [strain(K, 0.32, 105, (u) => 0.4 + 0.6 * u, 'iron'), 0, 0.5],
          [knock(K, 'stone', 110, { ms: 3, sec: 0.4, long: 6 }), 0.42, 1],
          [thud(K, 66), 0.42, 0.35],
          [spill(K, 0.8, 18, () => knock(K, 'stone', K.u(300, 1000), { ms: 1, sec: 0.07, long: 1.6 })), 0.45, 0.6],
          [grit(K, 1.2, 900, 2.5), 0.45, 0.45],
        ),
    ],
  },
  shutter_up: {
    why: 'A shutter is open that was shut. Go and see.',
    1: [
      'Slats over the drum',
      (K) =>
        mix(
          K,
          1.9,
          [rattle(K, 1.3, 9, 32, (u) => plate(K, 205 + 60 * u + K.u(-12, 12), 0.13, 0.16)), 0, 1],
          [iron(K, 112, 0.5, 0.4, 2), 1.36, 1],
          [thud(K, 92), 1.36, 0.35],
        ),
    ],
    2: [
      'Hand over hand',
      (K) =>
        mix(
          K,
          1.9,
          ...[0, 0.42, 0.8, 1.14].flatMap((t, i) => [
            [chain(K, 0.16, 6, (u) => 0.16 * u, [420, 900]), t, 0.5],
            [scrape(K, 0.24, 175 + 15 * i, () => 0.35), t + 0.03, 0.7],
          ]),
          [plate(K, 120, 0.5, 0.5, 2), 1.45, 1],
        ),
    ],
    3: [
      'Spring lets go',
      (K) =>
        mix(
          K,
          1.4,
          [wire(K, 82, 0.6), 0, 0.9],
          [rattle(K, 0.5, 20, 60, (u) => plate(K, 230 + 90 * u, 0.09, 0.12)), 0.03, 0.9],
          [plate(K, 105, 0.7, 0.6, 1.8), 0.56, 1],
        ),
    ],
  },
  lot_groan: {
    why: 'One chain has gone. All of it hangs on the other.',
    1: [
      'It leans',
      (K) =>
        mix(
          K,
          2,
          [chain(K, 0.4, 16, (u) => 0.4 * u, [300, 800]), 0, 0.7],
          [iron(K, 98, 0.5, 0.4), 0, 0.7],
          [strain(K, 1.5, 62, (u) => 0.25 + 0.75 * Math.sin(Math.PI * Math.min(1, u * 1.1)), 'iron'), 0.3, 1],
        ),
    ],
    2: [
      'Links stretching',
      (K) =>
        mix(K, 2, [wire(K, 58, 0.9), 0, 0.9], ...[0.45, 0.85, 1.15, 1.38, 1.56].map((t, i) => [iron(K, 175 + 22 * i, 0.25, 0.2), t, 0.5 + 0.1 * i]), [
          strain(K, 1.3, 74, (u) => u, 'iron'),
          0.4,
          0.6,
        ]),
    ],
    3: [
      'Slow swing',
      (K) =>
        mix(
          K,
          2,
          [iron(K, 82, 0.8, 0.6, 2.5), 0, 0.9],
          [scrape(K, 0.6, 98, (t) => 0.15 + 0.35 * Math.sin((Math.PI * t) / 0.6)), 0.35, 0.8],
          [scrape(K, 0.7, 87, (t) => 0.15 + 0.35 * Math.sin((Math.PI * t) / 0.7)), 1.15, 0.7],
        ),
    ],
  },
  lot_crash: {
    why: 'The great clock is on the floor.',
    1: [
      'Bell, brass, wheels',
      (K) => {
        const o = K.stereo(2.6);
        bounce(K, o, () => knock(K, 'brass', K.u(380, 460), { ms: 0.8, sec: 0.3, long: 0.5 }), { at: 0.35, first: 0.3, keep: 0.72, times: 8 });
        return mix(
          K,
          2.7,
          [thud(K, 66), 0, 0.35],
          [plate(K, 72, 1.4, 0.9, 3), 0, 1],
          [toll(K, 98, { ms: 2, sec: 2.4, T: 6, crack: 0.08 }), 0.01, 0.6],
          [o[0], 0, 0.45],
        );
      },
    ],
    2: [
      'Through the floor',
      (K) =>
        mix(
          K,
          2.5,
          [knock(K, 'plank', 76, { ms: 5, sec: 0.5, long: 2 }), 0, 1],
          [iron(K, 68, 1, 0.6, 3), 0, 0.9],
          [thud(K, 64), 0, 0.3],
          [spill(K, 1.4, 26, () => steel(K, K.u(300, 1100), 0.14, 0.4)), 0.06, 0.45],
          [plate(K, 95, 0.9, 0.6), 0.5, 0.5],
        ),
    ],
    3: [
      'Two hits and a ring',
      (K) =>
        mix(
          K,
          2.7,
          [iron(K, 80, 0.6, 0.4, 2.5), 0, 0.9],
          [plate(K, 66, 1.2, 0.8, 3), 0.24, 1],
          [thud(K, 62), 0.24, 0.3],
          [toll(K, 116, { ms: 1.5, sec: 2.2, T: 6 }), 0.25, 0.6],
          [spill(K, 0.9, 12, () => steel(K, K.u(400, 900))), 0.3, 0.35],
        ),
    ],
  },
  creak: {
    why: 'The harbour is old, and moving.',
    1: ['Mooring line', (K) => mix(K, 1.3, [strain(K, 1, 92, (u) => 0.12 + 0.35 * Math.sin(Math.PI * u) ** 2), 0, 1])],
    2: ['Rusted ring', (K) => mix(K, 1.3, [scrape(K, 0.35, 147, (t) => 0.12 + 0.6 * t, 2), 0, 1], [scrape(K, 0.4, 131, (t) => 0.3 - 0.4 * t, 2), 0.55, 0.8])],
    3: [
      'Hull on fenders',
      (K) =>
        mix(
          K,
          1.4,
          [K.lp(iron(K, 147, 0.6, 0.4, 3), 500), 0, 0.8],
          [
            K.lp(
              strain(K, 0.9, 70, (u) => 0.3 * Math.sin(Math.PI * u), 'iron'),
              900,
            ),
            0.2,
            1,
          ],
        ),
    ],
  },
  // ------------------------------------------------------------------------------------------------------------- you
  slide_scrape: {
    why: 'You are sliding.',
    1: [
      'Buckles on stone',
      (K) =>
        mix(
          K,
          0.85,
          [
            K.env(
              K.bp(K.pink(0.75), (t) => 1700 - 1100 * t, 0.7),
              (t) => Math.min(1, t / 0.03) * Math.exp(-t * 3),
            ),
            0,
            1,
          ],
          [rattle(K, 0.5, 46, 16, () => steel(K, K.u(700, 1500), 0.05, 0.12)), 0.02, 0.35],
          [thud(K, 120), 0, 0.3],
        ),
    ],
    2: [
      'Heel and knee',
      (K) =>
        mix(
          K,
          0.85,
          [smack(K, { kg: 5, wet: 0 }), 0, 0.6],
          [
            K.env(
              K.bp(K.dust(0.75, 5200, 0.2), (t) => 1500 - 900 * t, 0.7),
              (t) => Math.min(1, t / 0.03) * Math.exp(-t * 3.2),
            ),
            0.02,
            1,
          ],
        ),
    ],
    3: [
      'Metal shin',
      (K) =>
        mix(
          K,
          0.8,
          [
            K.env(
              scrape(K, 0.6, 262, (t) => 0.5 - 0.5 * t, 2.2, 0.3),
              (t) => Math.exp(-t * 2.5),
            ),
            0,
            0.7,
          ],
          [K.env(K.bp(K.pink(0.7), 1100, 0.6), (t) => Math.min(1, t / 0.02) * Math.exp(-t * 3.5)), 0, 1],
        ),
    ],
  },
  sprint_breath: {
    why: 'You have run yourself out. (No panting: your gear says it.)',
    1: [
      'Shells and straps',
      (K) =>
        mix(
          K,
          0.95,
          ...[0, 0.34, 0.66].flatMap((t, i) => [
            [spill(K, 0.06, 4, () => knock(K, 'brass', K.u(900, 1500), { ms: 0.5, sec: 0.08, long: 0.2 })), t, 0.7 - 0.15 * i],
            [cloth(K, 0.16, 700), t, 0.7 - 0.15 * i],
          ]),
        ),
    ],
    2: [
      'Pulse in the ears',
      (K) =>
        mix(K, 0.95, ...[0, 0.17, 0.52, 0.69].map((t, i) => [K.hp(thud(K, i % 2 ? 150 : 175), 70), t, i % 2 ? 0.6 : 1]), [
          spill(K, 0.7, 5, () => steel(K, K.u(700, 1300), 0.05, 0.1)),
          0,
          0.12,
        ]),
    ],
    3: [
      'Pack drops on the hips',
      (K) =>
        mix(
          K,
          0.9,
          ...[0, 0.4].flatMap((t, i) => [
            [smack(K, { kg: 3, wet: 0 }), t, 0.8 - 0.25 * i],
            [plate(K, 420, 0.07, 0.08), t, 0.3],
            [cloth(K, 0.2, 600), t + 0.02, 0.5],
          ]),
        ),
    ],
  },
  radio: {
    why: 'Somebody is on the radio.',
    1: [
      'Switch and crackle',
      (K) => mix(K, 0.7, [steel(K, 640, 0.05, 0.1), 0, 0.8], [K.bp(K.dust(0.45, 900, 0.1), 1500, 0.9), 0.05, 0.8], [steel(K, 520, 0.05, 0.1), 0.52, 0.5]),
    ],
    2: [
      'Two taps on the key',
      (K) =>
        mix(
          K,
          0.7,
          ...[0, 0.13].map((t) => [K.env(K.bp(K.pink(0.09), 1250, 2.5), (s) => (s < 0.075 ? 1 : 0.1)), t, 0.8]),
          [steel(K, 700, 0.04, 0.08), 0, 0.5],
          [K.bp(K.dust(0.3, 700, 0.1), 1700, 1), 0.27, 0.5],
        ),
    ],
    3: [
      'Loose wire',
      (K) => mix(K, 0.75, [rattle(K, 0.4, 70, 22, () => fade(K, K.bp(K.white(0.02), K.u(1000, 1900), 1.4), 120)), 0, 1], [wire(K, 262, 0.25, 0.4), 0.42, 0.45]),
    ],
  },
};
