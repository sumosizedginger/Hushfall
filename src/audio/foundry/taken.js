// THE FOUNDRY, the taken: Tollbearer, Gaunt, Bellhand, the Heavy, the Marksman. The rule: with your eyes shut you know in half a second WHICH one it is
// and WHAT it is about to do. Tollbearer = a deep man groaning inside a bell. Gaunt = a high throat torn open, and claws. Bellhand = a cracked handbell
// and a man counting under his breath. Heavy = iron and a chest. Each has a call (it saw you), a tell (it is about to), and an end.
import { curve } from './dsp.js';
import { knock, toll, wet, cloth, scatter, creak, push, blast, bubble, splinter, modesOf } from './matter.js';
import { voice, breathe, inBell } from './throat.js';

const swell =
  (a, h, d, g = 1) =>
  (t) =>
    t < a ? g * (t / a) ** 1.3 : t < a + h ? g : g * Math.exp((-4.6 * (t - a - h)) / d);
/** footed weight: a body meeting boards, with what it wears */
const thud = (K, g = 1, big = 1) => {
  const y = K.buf(0.7);
  K.add(y, push(K, 120 / big, 42 / big, 0.2 * big, 1.1 * g));
  K.add(y, knock(K, 'plank', 118 / big, { ms: 5, sec: 0.35, long: 1.6 }), 0, 1.3 * g);
  K.add(y, K.hit(K.lp(K.pink(0.2), 800), 0.002, 0.16), 0, 1.1 * g);
  K.add(y, cloth(K, 0.24, 900, 0.7 * g), 0.03);
  return y;
};

export const TAKEN = {
  // -------------------------------------------------------------------------------------------------------------- Tollbearer
  // it has seen you: the bell on it swings once, and the man in it says the only word he has left
  toll_alert(K) {
    const y = K.buf(3.2),
      f = K.j(98, 0.07),
      n = K.u(1.15, 1.4);
    const line = curve(
      [
        [0, f * 0.86],
        [0.22, f * 1.22],
        [n * 0.6, f * 1.05],
        [n, f * 0.68],
      ],
      true,
    );
    const v = voice(K, n, {
      f: line,
      g: swell(0.09, n * 0.45, n * 0.45),
      path: [
        [0, 'u'],
        [0.16, 'o'],
        [n * 0.4, 'a'],
        [n * 0.7, 'a'],
        [n, 'uh'],
      ],
      rough: 0.7,
      sub: 0.4,
      breath: 0.45,
      fry: 0.08,
      size: 1.12,
      drive: 2.4,
    });
    K.add(y, inBell(K, v, K.j(164, 0.03), { mix: 0.3, T: 2.2, sec: 3 }), 0.05, 1.5);
    K.add(y, toll(K, K.j(164, 0.02), { ms: 3.5, sec: 3.1, T: 3.2, crack: 0.12, bright: 0.85 }), 0, 0.5);
    return y;
  },
  // what you hear when one is near and has not come yet: the bell moves as he walks, and he breathes
  toll_soft(K) {
    const y = K.buf(1.9);
    K.add(y, toll(K, K.j(196, 0.12), { ms: 4, sec: 1.8, T: 2.2, crack: 0.15, bright: 0.7, clap: 0.12 }), 0, 0.34);
    if (K.r() < 0.6)
      K.add(
        y,
        breathe(K, 0.9, {
          path: [
            [0, 'uh'],
            [0.9, 'u'],
          ],
          g: swell(0.3, 0.1, 0.45, 0.8),
          size: 1.25,
          rattle: 0.25,
        }),
        0.12,
        0.7,
      );
    K.add(
      y,
      creak(K, 0.3, () => 34, 'oak', 260, { g: 0.35 }),
      0.05,
    );
    return y;
  },
  // the arm goes back: a wet breath dragged IN and the note climbs: everybody knows what follows a breath in
  wheeze_windup(K) {
    const y = K.buf(0.8);
    K.add(
      y,
      breathe(K, 0.5, {
        path: [
          [0, 'u'],
          [0.5, 'a'],
        ],
        g: (t) => 1.9 * (t / 0.5) ** 1.5,
        size: 1.2,
        rattle: 0.5,
      }),
    );
    const v = voice(K, 0.5, {
      f: (t) => 70 + 75 * (t / 0.5) ** 2,
      g: (t) => 0.75 * (t / 0.5) ** 1.2,
      path: [
        [0, 'u'],
        [0.5, 'a'],
      ],
      rough: 0.8,
      sub: 0.5,
      breath: 0.5,
      size: 1.2,
    });
    K.add(y, inBell(K, v, 164, { mix: 0.45, T: 0.7, sec: 0.75 }));
    K.add(
      y,
      creak(K, 0.45, (t) => 25 + 90 * t, 'oak', 240, { g: 0.4 }),
    );
    return y;
  },
  strike(K) {
    const o = K.buf(0.6);
    K.add(
      o,
      K.hit(
        K.bp(K.pink(0.16), (t) => 500 + 5000 * t, 1.1),
        0.05,
        0.1,
      ),
      0,
      1.6,
    );
    K.add(o, thud(K, 0.9), 0.06);
    K.add(o, K.hit(K.lp(K.white(0.05), 3200), 0.0008, 0.035), 0.06, 0.9);
    return o;
  },
  // -------------------------------------------------------------------------------------------------------------- Gaunt
  // two throats in one neck, a third apart and not together, torn at the top; then the claws take hold of the floor
  gaunt_screech(K) {
    const n = K.u(0.62, 0.78),
      y = K.buf(1.25),
      f = K.j(430, 0.08);
    for (const [k, g, d] of [
      [1, 1, 0],
      [1.23, 0.7, 0.018],
    ]) {
      const v = voice(K, n, {
        f: curve(
          [
            [0, f * k * 0.62],
            [0.07, f * k * 1.5],
            [0.2, f * k * 1.28],
            [n * 0.7, f * k * 1.36],
            [n, f * k * 0.5],
          ],
          true,
        ),
        g: swell(0.025, n * 0.55, n * 0.4),
        path: [
          [0, 'er'],
          [0.08, 'e'],
          [n * 0.6, 'a'],
          [n, 'er'],
        ],
        rough: 1.1,
        sub: 0.35,
        breath: 0.75,
        fry: 0.16,
        size: 0.94,
        press: 0.42,
        drive: 3.6,
      });
      K.add(y, v, d, g * 0.7);
    }
    const tear = K.bp(K.dust(n, 1500, 0.2), (t) => 1900 + 900 * Math.sin(t * 11), 1.4);
    K.add(y, K.env(tear, swell(0.03, n * 0.5, n * 0.4)), 0, 1.5);
    let t = n * 0.75;
    for (let i = 0; i < 5; i++, t += K.u(0.045, 0.075)) K.add(y, knock(K, 'bone', K.j(1900, 0.25), { ms: 0.3, sec: 0.05 }), t, 0.55 * (1 - i * 0.1));
    return y;
  },
  // it leaves the ground: a snarl that climbs in 0.3 s and stops dead, because it is in the air now
  gaunt_lunge(K) {
    const y = K.buf(0.7),
      n = 0.36;
    for (let i = 0; i < 3; i++) K.add(y, knock(K, 'bone', K.j(1500, 0.3), { ms: 0.4, sec: 0.05 }), i * 0.028, 0.6);
    const v = voice(K, n, {
      f: (t) => 150 + 520 * (t / n) ** 1.7,
      g: (t) => (t / n) ** 0.6,
      path: [
        [0, 'er'],
        [n, 'e'],
      ],
      rough: 1.1,
      sub: 0.7,
      breath: 0.6,
      fry: 0.12,
      size: 0.95,
      drive: 3.8,
    });
    K.add(
      y,
      K.env(v, (t) => (t > n - 0.02 ? (n - t) / 0.02 : 1)),
      0.04,
      0.9,
    );
    K.add(
      y,
      K.env(
        K.bp(K.pink(0.35), (t) => 400 + 3400 * t, 1.2),
        (t) => Math.sin(Math.PI * Math.min(1, t / 0.35)) ** 2,
      ),
      0.3,
      1.3,
    );
    return y;
  },
  // -------------------------------------------------------------------------------------------------------------- Bellhand
  // a cracked handbell shaken twice, and a man's voice under it, hoarse, on one note: an order being passed on
  bell_alert(K) {
    const y = K.buf(2),
      f = K.j(415, 0.03);
    for (const [t, g] of [
      [0, 1],
      [0.17, 0.7],
      [0.3, 0.45],
    ])
      K.add(y, toll(K, f * K.u(0.995, 1.005), { ms: 1.1, sec: 1.6, T: 2, crack: 0.55, bright: 1.05, clap: 0.35 }), t, g * 0.62);
    const v = voice(K, 0.55, {
      f: curve(
        [
          [0, 118],
          [0.1, 150],
          [0.55, 104],
        ],
        true,
      ),
      g: swell(0.04, 0.22, 0.28),
      path: [
        [0, 'e'],
        [0.3, 'a'],
        [0.55, 'er'],
      ],
      rough: 0.7,
      sub: 0.2,
      breath: 0.6,
      fry: 0.12,
      size: 1.05,
      drive: 2.4,
    });
    K.add(y, v, 0.05, 0.75);
    return y;
  },
  // it is going to throw its note at you: the bell sings before it is struck (a wet finger round bronze), rising, with the hand shaking
  bell_charge(K) {
    const n = 0.72,
      y = K.buf(n + 0.1),
      f = 415;
    const x = K.pink(n);
    for (let i = 0; i < x.length; i++) x[i] *= 0.6 + 0.4 * Math.sin((i / K.sr) * 6.283 * (9 + 22 * (i / x.length)));
    const s = K.ring(
      x,
      [
        [f, 0.5, 0.05],
        [f * 1.006, 0.5, 0.05],
        [f * 1.19, 0.4, 0.035],
        [f * 2, 0.3, 0.045],
        [f * 3.01, 0.2, 0.03],
        [f * 4.16, 0.15, 0.02],
      ],
      n,
    );
    K.add(
      y,
      K.env(s, (t) => 1.6 * (t / n) ** 1.8 * (t > n - 0.02 ? (n - t) / 0.02 : 1)),
    );
    for (let t = 0.08, k = 0; t < n - 0.05; t += 0.12 - 0.09 * (t / n), k++)
      K.add(y, knock(K, 'steel', K.j(2300, 0.1), { ms: 0.3, sec: 0.05, long: 0.08 }), t, 0.12 + 0.035 * k);
    return y;
  },
  toll_shot(K) {
    const y = K.buf(1.3);
    K.add(y, toll(K, K.j(415, 0.02), { ms: 0.8, sec: 1.2, T: 1.4, crack: 0.5, bright: 1.15, clap: 0.6 }), 0, 0.8);
    K.add(y, blast(K, 0.12, { T: 2, body: 0.03, top: 6000, low: 300 }), 0, 0.5);
    K.add(y, push(K, 190, 70, 0.16, 0.8));
    K.add(
      y,
      K.env(
        K.bp(K.pink(0.4), (t) => 1700 - 2600 * t, 2.2),
        (t) => Math.exp(-t * 9),
      ),
      0.02,
      0.9,
    );
    return y;
  },
  shot_impact(K) {
    const y = K.buf(0.7);
    K.add(y, toll(K, K.j(622, 0.04), { ms: 0.6, sec: 0.6, T: 0.5, crack: 0.8, clap: 0.4 }), 0, 0.6);
    K.add(y, blast(K, 0.1, { T: 1, body: 0.02, top: 7000, low: 400 }), 0, 0.45);
    K.add(y, splinter(K, 0.2, 500, 600), 0.004, 0.6);
    return y;
  },
  // -------------------------------------------------------------------------------------------------------------- the Heavy
  // three chests as one under an iron door: it does not call out, it fills the room
  warden_roar(K) {
    const y = K.buf(3.4),
      n = 1.75;
    for (const [f, d, s] of [
      [52, 0, 1.45],
      [61, 0.03, 1.35],
      [78, 0.07, 1.25],
    ])
      K.add(
        y,
        voice(K, n, {
          f: curve(
            [
              [0, f * 0.8],
              [0.3, f * 1.35],
              [n * 0.6, f * 1.2],
              [n, f * 0.62],
            ],
            true,
          ),
          g: swell(0.14, n * 0.5, n * 0.4),
          path: [
            [0, 'u'],
            [0.35, 'a'],
            [n * 0.65, 'o'],
            [n, 'u'],
          ],
          rough: 0.85,
          sub: 0.6,
          breath: 0.5,
          fry: 0.1,
          size: s,
          drive: 3.4,
        }),
        d,
        0.5,
      );
    const z = inBell(K, y.slice(0, K.n(2.1)), 98, { mix: 0.42, T: 3, sec: 3.4 });
    K.add(z, push(K, 70, 30, 0.8, 0.8));
    K.add(
      z,
      K.ring(
        K.dust(1.2, (t) => 60 * Math.exp(-t * 2), 0.3),
        modesOf(K, 'iron', 140, { n: 16 }),
        1.6,
      ),
      0.1,
      0.8,
    ); // its plates shaking
    return K.squash(z, { thr: 0.3, ratio: 2.5, make: 1.3 });
  },
  bulwark_open(K) {
    const y = K.buf(1.2);
    K.add(
      y,
      creak(K, 0.55, (t) => 30 + 160 * t, 'iron', 190, { long: 0.35, g: 0.7 }),
    );
    K.add(y, knock(K, 'iron', 128, { ms: 3, sec: 1, long: 0.9 }), 0.5, 1.5);
    K.add(y, thud(K, 0.8, 1.3), 0.5);
    return y;
  },
  warden_crash(K) {
    const o = K.stereo(1.8);
    K.place(o, thud(K, 1.7, 1.6), 0);
    K.place(o, knock(K, 'iron', 86, { ms: 4, sec: 1.6, long: 1.4 }), 0, 0, 1.6);
    K.place(o, splinter(K, 0.5, 700, 380), 0.01, 0, 1);
    scatter(
      K,
      o,
      18,
      (u) => 0.06 + u ** 1.4,
      (s) => knock(K, 'stone', 900 - 600 * s, { ms: 1, sec: 0.1 }),
      { g: 0.8 },
    );
    return o;
  },
  // -------------------------------------------------------------------------------------------------------------- the Marksman
  marksman_alert(K) {
    const y = K.buf(1);
    K.add(
      y,
      breathe(K, 0.55, {
        path: [
          [0, 'i'],
          [0.55, 'uh'],
        ],
        g: swell(0.05, 0.15, 0.35, 1.3),
        size: 1.05,
      }),
    );
    K.add(y, knock(K, 'steel', 1500, { ms: 0.4, sec: 0.2, long: 0.3 }), 0.42, 0.7);
    K.add(y, knock(K, 'steel', 1050, { ms: 0.7, sec: 0.2, long: 0.35 }), 0.53, 0.9);
    return y;
  },
  marksman_die(K) {
    const y = K.buf(1.6);
    K.add(y, TAKEN.ringer_die(K));
    K.add(y, knock(K, 'steel', 480, { ms: 0.8, sec: 0.5, long: 1 }), 0.62, 0.7);
    K.add(y, knock(K, 'oak', 210, { ms: 2, sec: 0.2 }), 0.64, 0.8);
    return y;
  },
  // -------------------------------------------------------------------------------------------------------------- hurt and dead
  enemy_hit(K) {
    const y = K.buf(0.42);
    K.add(y, wet(K, 0.22, 1, K.u(0.9, 1.2)));
    K.add(y, K.hit(K.bp(K.white(0.03), K.u(1500, 2400), 0.8), 0.0006, 0.022), 0, 0.8);
    if (K.r() < 0.5) K.add(y, knock(K, 'bone', K.j(900, 0.2), { ms: 0.6, sec: 0.06 }), 0.004, 0.8);
    return y;
  },
  enemy_die(K) {
    return TAKEN.ringer_die(K);
  },
  // the breath leaves him, and for the first time it sounds like relief; then the weight of him
  ringer_die(K) {
    const y = K.buf(1.5),
      f = K.j(118, 0.12),
      n = K.u(0.62, 0.85);
    K.add(y, wet(K, 0.4, 0.8, 1.2));
    const v = voice(K, n, {
      f: curve(
        [
          [0, f * 1.35],
          [0.09, f * 1.5],
          [n, f * 0.5],
        ],
        true,
      ),
      g: swell(0.02, 0.1, n * 0.9),
      path: [
        [0, 'a'],
        [n * 0.4, 'uh'],
        [n, 'u'],
      ],
      rough: 0.6,
      sub: 0.25,
      breath: 0.8,
      fry: 0.18,
      size: K.u(1, 1.2),
      drive: 1.8,
    });
    K.add(y, v, 0.02, 1.7);
    K.add(
      y,
      breathe(K, 0.7, {
        path: [
          [0, 'a'],
          [0.7, 'u'],
        ],
        g: swell(0.05, 0.05, 0.6, 1.2),
        size: 1.15,
        rattle: 0.6,
      }),
      n * 0.55,
      1,
    );
    K.add(y, thud(K, 0.9), n * 0.72 + 0.08);
    K.add(y, knock(K, 'bone', 700, { ms: 1, sec: 0.08 }), n * 0.72 + 0.12, 0.5);
    return y;
  },
  body_land(K) {
    const y = K.buf(1);
    K.add(y, thud(K, 1.3, 1.1));
    K.add(y, wet(K, 0.4, 0.7, 1.4), 0.004);
    K.add(y, thud(K, 0.4), 0.19);
    return y;
  },
  // his bell comes off and rolls: struck once hard, then on its lip, round and round, faster, until it lies down
  bell_drop(K, o = {}) {
    const f = (o.f ?? 330) * K.u(0.97, 1.03),
      y = K.buf(2.2),
      m = { T: 1.3, crack: 0.25, bright: 1 };
    K.add(y, toll(K, f, { ms: 0.8, sec: 1.6, ...m, clap: 0.7 }), 0, 0.8);
    let t = 0.17,
      gap = 0.15,
      g = 0.5;
    while (gap > 0.022 && t < 1.7) {
      K.add(y, toll(K, f * K.u(0.99, 1.01), { ms: 0.9, sec: 0.7, ...m, T: 0.7, clap: 0.5 }), t, g);
      t += gap * K.u(0.9, 1.1);
      gap *= 0.87;
      g *= 0.9;
    }
    return y;
  },
  hurt(K) {
    // you: a blow into cloth and ribs, and the air knocked out of a woman in her thirties
    const y = K.buf(0.6);
    K.add(y, thud(K, 0.9));
    K.add(y, K.hit(K.lp(K.white(0.05), 2200), 0.0008, 0.04), 0, 0.8);
    const n = 0.2,
      v = voice(K, n, {
        f: curve(
          [
            [0, 270],
            [0.03, 310],
            [n, 185],
          ],
          true,
        ),
        g: swell(0.008, 0.03, 0.15),
        path: [
          [0, 'uh'],
          [n, 'e'],
        ],
        rough: 0.5,
        breath: 0.9,
        fry: 0.1,
        size: 0.88,
        drive: 1.6,
      });
    K.add(y, v, 0.015, 0.5);
    return y;
  },
  player_die(K) {
    const y = K.buf(2.6);
    K.add(y, thud(K, 1.2, 1.2), 0.42);
    const v = voice(K, 0.7, {
      f: curve(
        [
          [0, 300],
          [0.08, 330],
          [0.7, 140],
        ],
        true,
      ),
      g: swell(0.01, 0.12, 0.5),
      path: [
        [0, 'a'],
        [0.7, 'uh'],
      ],
      rough: 0.7,
      breath: 1,
      fry: 0.2,
      size: 0.88,
      drive: 1.6,
    });
    K.add(y, v, 0, 0.6);
    K.add(
      y,
      breathe(K, 1.2, {
        path: [
          [0, 'uh'],
          [1.2, 'u'],
        ],
        g: swell(0.15, 0.1, 0.8, 0.9),
        size: 0.9,
      }),
      0.75,
    );
    K.add(y, toll(K, 58.3, { ms: 9, sec: 2, T: 7, clap: 0, bright: 0.7 }), 0.55, 0.6);
    return y;
  },
  gore(K) {
    const o = K.stereo(1);
    K.place(o, wet(K, 0.6, 1.3, 1.5), 0);
    scatter(
      K,
      o,
      12,
      (u) => 0.12 + 0.6 * u,
      () => K.add(K.hit(K.lp(K.white(0.05), 1300), 0.001, 0.045), bubble(K, K.u(4, 9))),
      { g: 0.5 },
    );
    return o;
  },
};
export { thud, swell };
