// THE FOUNDRY, everything else levels 1 to 5 do: your own hands, the machines of the customs hall, the fish market and the drowned cellar, the hill.
import { curve } from './dsp.js';
import { knock, toll, bellModes, scatter, bounce, creak, splinter, water, bubble, wet, push, blast, cloth, fire, modesOf } from './matter.js';
import { voice, breathe } from './throat.js';
import { thud } from './taken.js';
import { pluck } from './places.js';
import { clack, slide } from './guns.js';

const shape = (a, d) => (t) => (t < a ? t / a : Math.exp((-4.6 * (t - a)) / d));
const hump = (n) => (t) => Math.sin(Math.PI * Math.min(1, t / n)) ** 1.6;
/** air pushed aside by something long: it has a front, a body and a wake */
const whoosh = (K, n, lo, hi, g = 1) => {
  const y = K.bp(K.pink(n), (t) => lo + (hi - lo) * Math.sin(Math.PI * Math.min(1, t / n)) ** 2, 1.1);
  K.add(
    y,
    K.bp(K.white(n), (t) => 2.6 * (lo + (hi - lo) * Math.sin(Math.PI * Math.min(1, t / n)) ** 2), 0.8),
    0,
    0.22,
  );
  return K.env(y, (t) => g * 2.4 * hump(n)(t));
};
/** links over a wheel */
const chain = (K, o, at, n, gap, f, g = 0.5, pan = 0) => {
  for (let i = 0; i < n; i++)
    K.place(o, knock(K, 'steel', K.j(f, 0.12), { ms: 0.5, sec: 0.12, long: 0.2 }), at + i * gap * K.u(0.8, 1.2), pan + K.u(-0.15, 0.15), g * K.u(0.6, 1));
};
const two = (K, sec, fn) => {
  const o = K.stereo(sec);
  fn(o);
  return o;
};
/** a toll from over the water, once, for the title: how high it speaks says how hard it will be */
const title = (k) => (K) =>
  two(K, 6, (o) => {
    for (const [at, g, p] of [
      [0, 1, 0],
      [0.33, 0.35, 0.6],
      [0.78, 0.2, -0.6],
    ])
      K.place(o, K.lp(K.ring(K.tap(4, 1, 0.2), bellModes(K, 116.5 * k, { T: 11 }), 5), 2400), at, p, g);
  });

export const WORK = {
  title_easy: title(1.26),
  title_normal: title(1),
  title_hard: title(0.75),
  // ---- your hands
  fist_charge: (K) =>
    two(
      K,
      0.5,
      (o) => (
        K.place(
          o,
          creak(K, 0.4, (t) => 30 + 60 * t, 'plank', 420, { g: 0.5, long: 0.4 }),
          0,
        ),
        K.place(o, cloth(K, 0.4, 900, 0.8), 0)
      ),
    ),
  swing: (K) => two(K, 0.35, (o) => (K.place(o, whoosh(K, 0.22, 420, 1900), 0, 0.2), K.place(o, cloth(K, 0.2, 1500, 0.6), 0, -0.2))),
  swing_heavy: (K) => two(K, 0.55, (o) => (K.place(o, whoosh(K, 0.38, 220, 1150, 1.3), 0, 0.25), K.place(o, cloth(K, 0.3, 1100, 0.8), 0, -0.2))),
  melee_hit(K) {
    const y = K.buf(0.45);
    K.add(y, wet(K, 0.2, 1, 1));
    K.add(y, K.hit(K.lp(K.white(0.05), 3800), 0.0006, 0.03), 0, 1.3);
    K.add(y, knock(K, 'bone', K.j(620, 0.15), { ms: 1.1, sec: 0.08 }), 0.002, 1.3);
    K.add(y, push(K, 150, 62, 0.12, 0.8));
    return y;
  },
  melee_hit_heavy(K) {
    // a sack of wet sand hit with a sledge: the slap of it, the weight, and one thing that gives inside
    const y = K.buf(0.7);
    K.add(y, push(K, 130, 34, 0.32, 1.25));
    K.add(
      y,
      K.hit(
        K.lp(K.white(0.24), (t) => 3400 * Math.exp(-t * 13) + 220),
        0.0006,
        0.2,
      ),
      0,
      1.5,
    );
    K.add(y, K.hit(K.hp(K.white(0.04), 2800), 0.0003, 0.025), 0, 0.8);
    K.add(y, K.hit(K.bp(K.dust(0.09, 900, 0.5), 900, 0.8), 0.001, 0.08), 0.012, 2.6);
    K.add(y, wet(K, 0.3, 0.3, 1.3), 0.03);
    return y;
  },
  // the reward for reading him right: iron turned aside by iron, and it rings long enough to enjoy
  parry(K) {
    // two blades, each with its own note, neither of them agreeing; the edges run along each other for a moment; then only the ring
    return two(K, 1.6, (o) => {
      K.place(o, K.hit(K.hp(K.white(0.02), 3000), 0.0002, 0.012), 0, 0, 0.9);
      for (const [f, p, g] of [
        [1185, -0.3, 1],
        [1432, 0.3, 0.8],
      ]) {
        const m = [1, 1.004, 2.31, 2.76, 3.9, 5.4, 6.1].map((k, i) => [
          f * k * K.u(0.996, 1.004),
          1.1 / (1 + i * 0.35),
          [1, 0.7, 0.5, 0.6, 0.35, 0.4, 0.25][i],
        ]);
        K.place(o, K.ring(K.tap(0.3, 1, 0.6), m, 1.5), 0, p, 0.55 * g);
      }
      K.place(o, knock(K, 'iron', 410, { ms: 0.8, sec: 0.3, long: 0.12 }), 0, 0, 1);
      const x = K.dust(0.16, 1500, 0.3);
      K.place(
        o,
        K.env(
          K.ring(
            x,
            [
              [2700, 0.03, 0.6],
              [3900, 0.02, 0.5],
              [5600, 0.014, 0.4],
            ],
            0.18,
          ),
          shape(0.02, 0.13),
        ),
        0.012,
        0.3,
        0.5,
      );
      K.place(o, push(K, 150, 62, 0.1, 0.6), 0);
    });
  },
  guard_up: (K) => two(K, 0.3, (o) => (K.place(o, cloth(K, 0.16, 1400, 0.9), 0), K.place(o, clack(K, 1700, 0.3), 0.06, 0.2))),
  block(K) {
    const y = K.buf(0.6);
    K.add(y, knock(K, 'iron', K.j(340), { ms: 0.8, sec: 0.5, long: 0.3 }), 0, 1.3);
    K.add(y, knock(K, 'oak', 190, { ms: 2, sec: 0.2 }), 0, 1.2);
    K.add(y, push(K, 130, 58, 0.12, 0.9));
    K.add(y, K.hit(K.hp(K.white(0.03), 2000), 0.0004, 0.02), 0, 0.8);
    return y;
  },
  guard_break: (K) =>
    two(
      K,
      1.1,
      (o) => (
        K.place(o, knock(K, 'iron', 210, { ms: 1.5, sec: 1, long: 0.6 }), 0, 0, 1.4),
        K.place(o, splinter(K, 0.35, 1100, 480), 0.01, 0.2, 1.4),
        K.place(o, thud(K, 1.3, 1.2), 0.02)
      ),
    ),
  pin_thunk: (K) =>
    two(
      K,
      0.8,
      (o) => (
        K.place(o, wet(K, 0.25, 0.9), 0),
        K.place(o, knock(K, 'plank', 150, { ms: 1.4, sec: 0.4, long: 2 }), 0.012, 0, 1.6),
        K.place(o, splinter(K, 0.2, 900, 700), 0.012),
        K.place(o, knock(K, 'steel', 520, { ms: 0.5, sec: 0.6, long: 1.1 }), 0.014, 0, 0.5)
      ),
    ),
  // ---- you hit it: dry, tiny, never in the way of the blow itself
  hit_tick(K) {
    const y = K.buf(0.09);
    K.add(y, knock(K, 'bone', K.j(1500, 0.05), { ms: 0.35, sec: 0.06 }), 0, 1);
    return K.add(y, K.hit(K.hp(K.white(0.012), 3000), 0.0003, 0.008), 0, 0.5);
  },
  kill_tick(K) {
    const y = K.buf(0.5);
    K.add(y, knock(K, 'bone', 760, { ms: 0.9, sec: 0.1 }), 0, 1.4);
    K.add(y, knock(K, 'bone', 540, { ms: 1.1, sec: 0.1 }), 0.032, 1.2);
    return K.add(y, toll(K, 440, { ms: 1.2, sec: 0.45, T: 0.6, clap: 0 }), 0.03, 0.22);
  },
  head_tick(K) {
    const y = K.buf(0.6);
    K.add(y, toll(K, 698, { ms: 0.5, sec: 0.55, T: 0.6, crack: 0.3, clap: 0.6 }), 0, 0.8);
    return K.add(y, wet(K, 0.2, 0.7, 0.8));
  },
  armor_ping: (K) =>
    two(
      K,
      0.9,
      (o) => (
        K.place(o, knock(K, 'iron', K.j(560, 0.12), { ms: 0.3, sec: 0.8, long: 0.6 }), 0, 0, 1.2),
        K.place(
          o,
          K.hit(
            K.sine(0.4, (t) => 2100 * Math.exp(-t * 1.3)),
            0.004,
            0.36,
          ),
          0.004,
          0.4,
          0.1,
        )
      ),
    ),
  shield_ping: (K) => toll(K, 932, { ms: 0.5, sec: 1.1, T: 1.6, clap: 0.3 }),
  // ---- moving
  hop: (K) => two(K, 0.3, (o) => (K.place(o, cloth(K, 0.2, 1200, 1), 0), K.place(o, K.hit(K.bp(K.pink(0.1), 900, 0.7), 0.004, 0.08), 0, 0, 1.2))),
  land_thud: (K) => thud(K, 0.9),
  air_land: (K) =>
    two(
      K,
      0.6,
      (o) => (
        K.place(o, thud(K, 1), 0),
        K.place(o, knock(K, 'plank', 160, { ms: 2, sec: 0.2, long: 1.4 }), 0.035, 0.2, 0.7),
        K.place(o, cloth(K, 0.2, 1500, 0.8), 0.02)
      ),
    ),
  slide_scrape(K) {
    const n = 0.75,
      y = K.env(
        K.bp(
          K.dust(n, (t) => 5200 * (1 - t / n) + 300, 0.1),
          (t) => 1700 - 1100 * (t / n),
          0.7,
        ),
        shape(0.02, n),
      );
    K.add(y, K.env(K.lp(K.pink(n), 600), shape(0.03, n)), 0, 1.2);
    return K.wide(K.add(y, cloth(K, 0.6, 1100, 0.6)), 0.25, 9);
  },
  sprint_breath: (K) =>
    two(
      K,
      1.2,
      (o) => (
        K.place(
          o,
          breathe(K, 0.4, {
            path: [
              [0, 'er'],
              [0.4, 'i'],
            ],
            g: hump(0.4),
            size: 0.88,
          }),
          0,
          0,
          0.8,
        ),
        K.place(
          o,
          breathe(K, 0.5, {
            path: [
              [0, 'uh'],
              [0.5, 'u'],
            ],
            g: hump(0.5),
            size: 0.88,
          }),
          0.52,
        )
      ),
    ),
  splash: (K) => two(K, 1, (o) => (K.place(o, push(K, 120, 60, 0.14, 0.7), 0), water(K, o, 40, (u) => 0.02 + 0.6 * u ** 1.4, [2.2, 13], 0.7))),
  impact_splash: (K) =>
    two(
      K,
      0.6,
      (o) => (K.place(o, K.hit(K.bp(K.white(0.2), 1900, 0.6), 0.001, 0.12), 0, 0, 0.9), water(K, o, 18, (u) => 0.02 + 0.4 * u ** 1.4, [1.8, 8], 0.5)),
    ),
  knock_hollow(K) {
    const y = K.buf(0.8);
    K.add(y, knock(K, 'plank', K.j(240), { ms: 1.2, sec: 0.2, long: 1.2 }), 0, 1.3);
    K.add(y, splinter(K, 0.08, 500, 900), 0, 0.5);
    return K.add(
      y,
      K.ring(
        K.hit(K.pink(0.03), 0.001, 0.03),
        [
          [74, 0.4, 1],
          [118, 0.3, 0.7],
          [176, 0.22, 0.4],
        ],
        0.7,
      ),
      0.028,
      0.9,
    ); // prettier-ignore  (somebody left a room in there)
  },
  // ---- doors and walls
  switch_dead: (K) =>
    two(K, 0.35, (o) => (K.place(o, clack(K, 620, 0.8, 'iron'), 0), K.place(o, knock(K, 'iron', 300, { ms: 1.4, sec: 0.15, long: 0.12 }), 0.09, 0, 0.9))),
  wall_fall: (K) =>
    two(K, 2.4, (o) => {
      K.place(o, push(K, 85, 28, 0.8, 1.5), 0.12);
      K.place(o, blast(K, 0.5, { T: 10, body: 0.1, top: 2600, low: 140 }), 0.1, 0, 0.7);
      for (let i = 0; i < 5; i++) K.place(o, knock(K, 'stone', K.u(240, 700), { ms: 1.5, sec: 0.15, long: 1.4 }), i * 0.022, K.u(-0.5, 0.5), 1.1);
      scatter(
        K,
        o,
        60,
        (u) => 0.12 + 1.7 * u ** 1.5,
        (s) => knock(K, 'stone', 1300 - 1050 * s, { ms: 0.6 + 2 * s, sec: 0.15, long: 1 + s }),
        { g: 1.3 },
      );
      K.place(
        o,
        K.env(
          K.bp(
            K.dust(2, (t) => 2400 * Math.exp(-t * 1.7), 0.05),
            2100,
            0.6,
          ),
          shape(0.1, 1.8),
        ),
        0.2,
        0.2,
        2,
      );
    }),
  shutter_up: (K) =>
    two(K, 1.9, (o) => {
      let t = 0,
        gap = 0.13;
      for (let i = 0; i < 24 && t < 1.4; i++) {
        K.place(o, knock(K, 'sheet', K.j(290 + i * 6, 0.05), { ms: 0.9, sec: 0.25, long: 0.16 }), t, K.u(-0.3, 0.3), 0.8);
        t += gap * K.u(0.9, 1.1);
        gap = Math.max(0.036, gap * 0.9);
      }
      K.place(o, knock(K, 'sheet', 120, { ms: 3, sec: 0.7, long: 0.7 }), t + 0.03, 0, 1.8);
      K.place(o, push(K, 100, 48, 0.2, 0.8), t + 0.03);
    }),
  lift_rumble(K) {
    const n = 1.6,
      y = K.buf(n);
    for (let i = 0; i < y.length; i++) y[i] = Math.tanh(3 * Math.sin((6.283 * 47 * i) / K.sr) + 1.4 * Math.sin((6.283 * 94.6 * i) / K.sr)) * 0.35;
    K.add(y, K.lp(K.pink(n), 300), 0, 1.4);
    K.env(K.lp(y, 700), (t) => Math.min(1, t / 0.2, (n - t) / 0.3));
    return two(K, n, (o) => (K.place(o, y, 0), chain(K, o, 0.05, 22, 0.066, 1100, 0.45, 0.2)));
  },
  lift_thunk: (K) =>
    two(
      K,
      1,
      (o) => (
        K.place(o, knock(K, 'iron', 105, { ms: 3, sec: 0.9, long: 0.6 }), 0, 0, 1.6),
        K.place(o, push(K, 95, 42, 0.25, 1), 0),
        chain(K, o, 0.06, 4, 0.05, 1300, 0.4)
      ),
    ),
  // ---- the Marksman's line of light, his shot, and one that missed you
  snipe_tell(K) {
    // a wire drawn tight beside your ear: it creeps up, and it shakes faster
    const n = 1.35,
      x = K.dust(n, (t) => 60 + 700 * (t / n) ** 2, 0.4);
    const y = K.ring(
      x,
      [
        [620, 0.05, 1],
        [1240, 0.04, 0.6],
        [1870, 0.03, 0.4],
      ],
      n,
    );
    const s = K.sine(n, (t) => 620 + 330 * (t / n) ** 2 + 6 * Math.sin(t * 60));
    for (let i = 0; i < y.length; i++) y[i] = y[i] * 0.5 + s[i] * 0.12;
    return K.env(y, (t) => (0.15 + 0.85 * (t / n) ** 1.6) * (t > n - 0.015 ? (n - t) / 0.015 : 1));
  },
  snipe_shot: (K) =>
    two(K, 1.6, (o) => {
      K.place(o, blast(K, 0.5, { T: 1.2, body: 0.07, top: 12000, low: 260, k: 4.4 }), 0, 0, 1);
      K.place(o, push(K, 160, 46, 0.25, 0.9), 0);
      K.place(
        o,
        K.env(
          K.lp(K.pink(1.5), (t) => 1800 * Math.exp(-t * 3) + 200),
          shape(0.05, 1.3),
        ),
        0.05,
        0.3,
        0.7,
      );
    }),
  shot_whiz(K) {
    const y = K.hit(
      K.bp(K.white(0.25), (t) => 6000 * Math.exp(-t * 9) + 500, 1.8),
      0.012,
      0.2,
    );
    return K.add(y, K.hit(K.hp(K.white(0.01), 1500), 0.0002, 0.005), 0.012, 1.2);
  },
  // ---- pods and those in them
  pod_hum(K) {
    const n = 1.6,
      x = K.ring(
        K.pink(n),
        [
          [58, 0.6, 0.02],
          [87, 0.5, 0.014],
          [116.5, 0.5, 0.01],
        ],
        n,
      );
    return K.add(
      K.env(x, hump(n)),
      breathe(K, n, {
        path: [
          [0, 'u'],
          [n / 2, 'o'],
          [n, 'u'],
        ],
        g: hump(n),
        size: 1.5,
      }),
      0,
      0.5,
    );
  },
  lines_part: (K) =>
    two(K, 1.5, (o) => {
      for (let i = 0; i < 5; i++) {
        const t = i * K.u(0.07, 0.13),
          p = K.u(-0.8, 0.8);
        K.place(o, splinter(K, 0.12, 1700, 700), t, p, 1.2);
        K.place(o, knock(K, 'plank', K.u(180, 330), { ms: 0.8, sec: 0.2, long: 1.4 }), t, p, 1);
        K.place(o, whoosh(K, 0.3, 300, 1300, 0.7), t + 0.02, -p);
      }
    }),
  sky_pop: (K) =>
    two(
      K,
      1.2,
      (o) => (
        K.place(o, blast(K, 0.3, { T: 4, body: 0.06, top: 3200, low: 200 }), 0, 0, 0.9),
        K.place(o, push(K, 150, 50, 0.25, 1), 0),
        K.place(o, wet(K, 0.6, 0.9, 1.5), 0.03),
        water(K, o, 26, (u) => 0.1 + 0.8 * u, [2.5, 12], 0.4)
      ),
    ),
  pod_hurl: (K) =>
    two(
      K,
      1.8,
      (o) => (
        K.place(
          o,
          creak(K, 0.5, (t) => 30 + 200 * t, 'oak', 95, { g: 1.2 }),
          0,
          -0.3,
        ),
        K.place(o, push(K, 90, 30, 0.5, 1.2), 0.5),
        K.place(o, whoosh(K, 1.2, 160, 760, 1.3), 0.5, 0.3)
      ),
    ),
  pod_land: (K) =>
    two(
      K,
      1.6,
      (o) => (
        K.place(o, thud(K, 1.8, 1.7), 0),
        K.place(o, wet(K, 0.8, 1.2, 2), 0.01),
        K.place(o, splinter(K, 0.4, 800, 420), 0.01, 0.2, 1.1),
        water(K, o, 30, (u) => 0.05 + 0.9 * u ** 1.4, [3, 14], 0.4)
      ),
    ),
  // your own body, let go of: a held breath, at last let out
  kept_rise: (K) =>
    two(
      K,
      3,
      (o) => (
        K.place(
          o,
          breathe(K, 0.7, {
            path: [
              [0, 'er'],
              [0.7, 'a'],
            ],
            g: (t) => 1.6 * (t / 0.7) ** 1.6,
            size: 0.95,
            rattle: 0.5,
          }),
          0,
        ),
        K.place(
          o,
          breathe(K, 1.5, {
            path: [
              [0, 'a'],
              [1.5, 'u'],
            ],
            g: shape(0.12, 1.4),
            size: 0.95,
          }),
          0.85,
        ),
        K.place(o, K.lp(toll(K, 116.5, { ms: 9, sec: 2.4, T: 8, clap: 0 }), 600), 0.8, 0, 0.6)
      ),
    ),
  kept_fell: (K) => two(K, 0.9, (o) => (K.place(o, thud(K, 0.7), 0), K.place(o, cloth(K, 0.35, 900, 1), 0.02))),
  // ---- what breaks
  phys_break: (K) =>
    two(
      K,
      1,
      (o) => (
        K.place(o, splinter(K, 0.35, 1500, 520), 0, 0, 1.6),
        K.place(o, knock(K, 'plank', 150, { ms: 1.6, sec: 0.4, long: 1.8 }), 0, 0, 1.6),
        scatter(
          K,
          o,
          9,
          (u) => 0.12 + 0.6 * u,
          (s) => knock(K, 'plank', 700 - 400 * s, { ms: 1.4, sec: 0.2, long: 1.3 }),
          { g: 1 },
        )
      ),
    ),
  tar_fizz(K) {
    const n = 1.6,
      y = K.env(fire(K, n, 1, 40), (t) => 0.25 + 0.9 * (t / n) ** 1.5);
    K.add(
      y,
      K.env(
        K.bp(
          K.dust(n, (t) => 80 + 2200 * (t / n) ** 2, 0.1),
          2600,
          0.8,
        ),
        () => 1,
      ),
      0,
      2.6,
    );
    return K.add(y, K.hit(K.lp(K.pink(0.4), 700), 0.03, 0.35), 0, 1.6);
  },
  ice_crack(K) {
    const o = K.stereo(1);
    let t = 0;
    for (let i = 0; i < 9; i++) {
      K.place(o, knock(K, 'glass', K.u(420, 1300), { ms: 0.35, sec: 0.35, long: K.u(0.05, 0.2), n: 9, loose: 0.2 }), t, K.u(-0.6, 0.6), 1.2 - i * 0.09);
      K.place(o, K.hit(K.hp(K.white(0.02), 1600), 0.0002, 0.01), t, K.u(-0.6, 0.6), 0.9);
      t += K.u(0.012, 0.07) * (1 + i * 0.12);
    }
    K.place(
      o,
      K.hit(
        K.sine(0.5, (u) => 900 * Math.exp(-u * 5) + 130),
        0.002,
        0.3,
      ),
      0,
      0,
      0.3,
    ); // (the block answers from inside)
    return o;
  },
  ice_burst: (K) =>
    two(K, 1.9, (o) => {
      K.place(o, push(K, 130, 42, 0.35, 1.2), 0);
      for (const c of [0, 1]) K.add(o[c], WORK.ice_crack(K)[c], 0, 1);
      scatter(
        K,
        o,
        60,
        (u) => 0.03 + 1.4 * u ** 1.5,
        (s) =>
          K.add(
            knock(K, 'glass', 2400 - 1900 * s, { ms: 0.5, sec: 0.25, long: K.u(0.03, 0.14), n: 9, loose: 0.2 }),
            K.hit(K.hp(K.white(0.02), 1500), 0.0003, 0.014),
            0,
            0.9,
          ),
        { g: 1 },
      );
    }),
  hull_sink: (K) =>
    two(K, 3.2, (o) => {
      K.place(o, thud(K, 1.4, 1.6), 0);
      K.place(
        o,
        creak(
          K,
          2.4,
          curve([
            [0, 18],
            [0.8, 60],
            [1.6, 30],
            [2.4, 12],
          ]),
          'oak',
          74,
          { g: 1.6, long: 1.6 },
        ),
        0.2,
        -0.3,
      );
      water(K, o, 150, (u) => 0.4 + 2.3 * u, [4, 26], 0.8);
      K.place(o, K.env(K.lp(K.pink(2.9), 420), hump(2.9)), 0.2, 0.2, 1.7);
    }),
  tremor_rumble: (K) =>
    two(
      K,
      2.4,
      (o) => (
        K.place(o, K.env(K.lp(K.pink(2.4), 130), hump(2.4)), 0, 0, 3),
        K.place(o, K.env(K.ring(K.dust(2, 40, 0.2), modesOf(K, 'glass', 900, { long: 0.1 }), 2.2), hump(2.2)), 0.1, 0.5, 0.5)
      ),
    ),
  gull_shot: (K) =>
    two(
      K,
      0.7,
      (o) => (
        K.place(
          o,
          voice(K, 0.16, {
            f: curve(
              [
                [0, 1100],
                [0.04, 1500],
                [0.16, 700],
              ],
              true,
            ),
            g: shape(0.006, 0.14),
            path: [
              [0, 'a'],
              [0.16, 'e'],
            ],
            rough: 0.9,
            breath: 0.6,
            size: 0.52,
          }),
          0,
          0,
          0.8,
        ),
        K.place(o, cloth(K, 0.4, 2600, 1.3), 0.05),
        K.place(o, wet(K, 0.12, 0.5, 0.6), 0)
      ),
    ),
  // ---- the customs hall
  counter_click: (K) =>
    two(
      K,
      1.1,
      (o) => (
        K.place(o, clack(K, 1350, 0.7), 0),
        chain(K, o, 0.05, 6, 0.028, 2100, 0.35),
        K.place(o, clack(K, 760, 1.1, 'iron'), 0.24),
        K.place(o, toll(K, 1244, { ms: 0.4, sec: 0.8, T: 0.9, clap: 0.2 }), 0.27, 0.2, 0.2)
      ),
    ),
  ui_stamp: (K) =>
    two(
      K,
      0.6,
      (o) => (
        K.place(o, knock(K, 'oak', 128, { ms: 4, sec: 0.3, long: 1.2 }), 0, 0, 2),
        K.place(o, push(K, 120, 60, 0.1, 0.9), 0),
        K.place(o, K.hit(K.bp(K.pink(0.08), 1500, 0.7), 0.001, 0.05), 0, 0, 1.2),
        K.place(o, knock(K, 'steel', 1700, { ms: 0.4, sec: 0.2, long: 0.3 }), 0.12, 0.1, 0.25)
      ),
    ),
  radio(K) {
    // a set that has been in salt air for a year: the carrier opens, something under it tries to be a voice, and it shuts
    const n = 0.6,
      x = K.white(n),
      m = K.drift(n, 0.015);
    for (let i = 0; i < x.length; i++)
      x[i] = x[i] * (0.5 + 0.5 * m[i]) + 0.7 * Math.sin((6.283 * 812 * i) / K.sr) * (i / K.sr > 0.09 && i / K.sr < 0.2 ? 1 : 0);
    const v = voice(K, 0.32, {
      f: () => 130,
      g: hump(0.32),
      path: [
        [0, 'uh'],
        [0.12, 'e'],
        [0.2, 'o'],
        [0.32, 'uh'],
      ],
      rough: 0.3,
      breath: 0.4,
    });
    K.add(x, v, 0.23, 1.5);
    const y = K.sat(K.bp(K.bp(x, 1500, 0.7), 1500, 0.8), 3);
    K.env(y, (t) => Math.min(1, t / 0.004, (n - t) / 0.01));
    return K.add(y, K.hit(K.hp(K.white(0.02), 900), 0.0003, 0.015), n - 0.03, 0.8);
  },
  gavel: (K) =>
    two(
      K,
      0.8,
      (o) => (
        K.place(o, knock(K, 'oak', 330, { ms: 0.9, sec: 0.3, long: 1.2 }), 0, 0, 1.5),
        K.place(o, knock(K, 'plank', 120, { ms: 3, sec: 0.5, long: 2 }), 0.002, 0, 1.4)
      ),
    ),
  // ---- the fish market
  hoist: (K) =>
    two(K, 2, (o) => {
      const r = WORK.lift_rumble(K);
      for (const c of [0, 1]) K.add(o[c], r[c], 0, 0.9);
      chain(K, o, 0.1, 20, 0.074, 760, 0.6, -0.2);
      K.place(o, clack(K, 420, 1.5, 'iron'), 1.65);
    }),
  net_fall: (K) =>
    two(
      K,
      1,
      (o) => (
        K.place(o, whoosh(K, 0.8, 260, 900, 1), 0),
        scatter(
          K,
          o,
          14,
          (u) => 0.08 + 0.7 * u,
          () => knock(K, 'plank', K.u(520, 900), { ms: 1.2, sec: 0.1 }),
          { g: 0.8 },
        )
      ),
    ),
  net_land: (K) =>
    two(
      K,
      1,
      (o) => (
        K.place(o, thud(K, 1.1, 1.4), 0),
        K.place(o, wet(K, 0.4, 1, 1.7), 0),
        scatter(
          K,
          o,
          26,
          (u) => 0.01 + 0.45 * u ** 1.5,
          () => knock(K, K.pick(['plank', 'stone']), K.u(500, 1100), { ms: 1, sec: 0.1 }),
          { g: 0.9 },
        )
      ),
    ),
  side_slap: (K) =>
    two(
      K,
      0.5,
      (o) => (
        K.place(o, wet(K, 0.3, 1.3, 1.6), 0),
        K.place(o, K.hit(K.lp(K.white(0.06), 1700), 0.0008, 0.05), 0, 0, 1.3),
        K.place(o, knock(K, 'steel', 640, { ms: 0.6, sec: 0.35, long: 0.6 }), 0.02, 0.2, 0.25)
      ),
    ),
  side_off: (K) =>
    two(K, 0.9, (o) => bounce(K, o, () => knock(K, 'steel', K.j(520, 0.04), { ms: 0.6, sec: 0.5, long: 0.9 }), { first: 0.12, keep: 0.75, times: 6, g: 0.8 })),
  side_thud: (K) => two(K, 0.8, (o) => (K.place(o, thud(K, 1.3, 1.5), 0), K.place(o, wet(K, 0.5, 1.3, 2), 0))),
  sluice_roar: (K) =>
    two(K, 4.4, (o) => {
      chain(K, o, 0, 10, 0.04, 900, 0.8);
      K.place(o, knock(K, 'iron', 84, { ms: 4, sec: 1.4, long: 1.1 }), 0.42, 0, 1.8);
      K.place(o, push(K, 80, 28, 0.8, 1.4), 0.42);
      for (const p of [-0.8, 0.8]) {
        const n = 3.9,
          m = K.drift(n, 0.09);
        const x = K.lp(K.pink(n), (t) => 500 + 3600 * Math.min(1, t / 0.35) * Math.exp(-t * 0.35), 0.6);
        for (let i = 0; i < x.length; i++) x[i] *= 0.75 + 0.35 * m[i];
        K.place(
          o,
          K.env(x, (t) => Math.min(1, t / 0.3) * Math.min(1, (n - t) / 1.4)),
          0.45,
          p,
          2.2,
        );
      }
      water(K, o, 160, (u) => 0.6 + 3.2 * u, [3, 24], 0.6);
    }),
  sluice_dry: (K) =>
    two(
      K,
      1.2,
      (o) => (
        chain(K, o, 0, 8, 0.04, 900, 0.7),
        K.place(o, knock(K, 'iron', 100, { ms: 3, sec: 0.9, long: 0.7 }), 0.34, 0, 1.5),
        water(K, o, 10, (u) => 0.4 + 0.6 * u, [4, 14], 0.3)
      ),
    ),
  sluice_ready: (K) =>
    two(
      K,
      1.2,
      (o) => (
        K.place(o, knock(K, 'plank', 170, { ms: 3, sec: 0.3, long: 1.6 }), 0, 0, 1.2),
        K.place(o, knock(K, 'plank', 190, { ms: 3, sec: 0.3, long: 1.6 }), 0.22, 0, 1),
        water(K, o, 24, (u) => 0.1 + 0.9 * u, [4, 16], 0.5)
      ),
    ),
  flap_bang: (K) =>
    two(
      K,
      1.6,
      (o) => (
        K.place(
          o,
          creak(K, 0.25, (t) => 90 + 200 * t, 'iron', 240, { g: 0.6, long: 0.3 }),
          0,
          0.3,
        ),
        K.place(o, knock(K, 'plank', 58, { ms: 6, sec: 1.1, long: 3.2 }), 0.24, 0, 2.2),
        K.place(o, push(K, 90, 34, 0.45, 1.4), 0.24)
      ),
    ),
  swept: (K) => two(K, 1.6, (o) => (K.place(o, thud(K, 0.8), 0), water(K, o, 110, (u) => 0.02 + 1.3 * u, [4, 28], 1.2))),
  washed_up: (K) =>
    two(
      K,
      2.2,
      (o) => (
        water(K, o, 50, (u) => 1 * u ** 1.3, [3, 16], 0.8),
        K.place(o, thud(K, 0.6), 0.25),
        [0.55, 0.95, 1.25].map((t, i) =>
          K.place(
            o,
            voice(K, 0.18, {
              f: () => 210 - i * 14,
              g: shape(0.006, 0.15),
              path: [
                [0, 'k'],
                [0.05, 'uh'],
                [0.18, 'er'],
              ],
              rough: 1,
              breath: 1.4,
              fry: 0.3,
              size: 0.88,
            }),
            t,
            0,
            0.7,
          ),
        )
      ),
    ),
  lot_bell: (K) => toll(K, 311, { ms: 2.2, sec: 2.2, T: 2.4, clap: 0.4 }),
  lot_dull: (K) => K.env(toll(K, 311, { ms: 4, sec: 0.4, T: 0.3, clap: 0.5 }), shape(0.001, 0.25)),
  lot_clank: (K) => toll(K, 207, { ms: 0.7, sec: 2, T: 1.9, bright: 1.2, clap: 0.9 }),
  lot_groan: (K) =>
    two(
      K,
      2.2,
      (o) => (
        chain(K, o, 0, 26, 0.03, 700, 0.8, 0.3),
        K.place(
          o,
          creak(
            K,
            1.8,
            curve([
              [0, 24],
              [0.6, 70],
              [1.8, 14],
            ]),
            'iron',
            88,
            { g: 1.2, long: 0.8 },
          ),
          0.3,
          -0.1,
        )
      ),
    ),
  lot_crash: (K) =>
    two(K, 5, (o) => {
      K.place(o, push(K, 90, 24, 1.1, 2), 0);
      K.place(o, blast(K, 0.6, { T: 12, body: 0.1, top: 5000, low: 140 }), 0, 0, 1);
      K.place(o, knock(K, 'iron', 70, { ms: 3, sec: 2.6, long: 2.4 }), 0, -0.2, 1.8);
      K.place(o, toll(K, 207, { ms: 1, sec: 4.6, T: 6, clap: 1 }), 0.02, 0.1, 1);
      scatter(
        K,
        o,
        55,
        (u) => 0.1 + 2.4 * u ** 1.6,
        (s) => knock(K, K.pick(['steel', 'brass', 'sheet']), 1900 - 1500 * s, { ms: 0.6, sec: 0.4, long: 0.4 }),
        { g: 0.9 },
      );
      let t = 0.9,
        gap = 0.16;
      for (let i = 0; i < 26 && t < 3.4; i++, t += gap, gap *= 0.93)
        K.place(o, knock(K, 'brass', K.j(1150, 0.02), { ms: 0.5, sec: 0.2, long: 0.3 }), t, 0.6, 0.35); // one wheel, spinning down
    }),
  lot_tock: (K) => knock(K, 'oak', 520, { ms: 0.8, sec: 0.25, long: 1.3 }),
  lot_sold: (K) =>
    two(K, 1.8, (o) => {
      for (const [t, g] of [
        [0, 0.8],
        [0.34, 0.9],
        [0.72, 1.4],
      ]) {
        const y = WORK.gavel(K);
        for (const c of [0, 1]) K.add(o[c], y[c], t, g);
      }
      K.place(o, clack(K, 800, 1, 'iron'), 1.1);
    }),
  rail_joint: (K) => two(K, 0.6, (o) => (K.place(o, clack(K, 480, 0.9, 'iron', 0.02), 0), K.place(o, clack(K, 480, 0.7, 'iron', 0.02), 0.16))),
  thaw_gasp: (K) =>
    two(
      K,
      1.6,
      (o) => (
        K.place(
          o,
          breathe(K, 0.65, {
            path: [
              [0, 'k'],
              [0.65, 'a'],
            ],
            g: (t) => 2 * (t / 0.65) ** 0.8,
            size: 1.05,
            rattle: 0.9,
          }),
          0,
        ),
        K.place(
          o,
          voice(K, 0.5, {
            f: curve(
              [
                [0, 95],
                [0.5, 60],
              ],
              true,
            ),
            g: shape(0.03, 0.45),
            path: [
              [0, 'uh'],
              [0.5, 'er'],
            ],
            rough: 1,
            sub: 0.5,
            breath: 1,
            fry: 0.4,
          }),
          0.72,
          0,
          0.5,
        )
      ),
    ),
  // ---- the drowned cellar
  arc_wet: (K) =>
    two(K, 2, (o) => {
      K.place(o, blast(K, 0.5, { T: 3, body: 0.1, top: 11000, low: 300, k: 5 }), 0, 0, 0.9);
      K.place(o, push(K, 140, 34, 0.45, 1.3), 0);
      for (const p of [-0.8, 0.8])
        K.place(
          o,
          K.bp(
            K.dust(1.4, (t) => 3400 * Math.exp(-t * 3), 0.1),
            2600,
            0.7,
          ),
          0.01,
          p,
          2.6,
        );
      water(K, o, 130, (u) => 0.04 + 1.5 * u ** 1.5, [2.5, 18], 1);
    }),
  pump_stroke: (K) =>
    two(
      K,
      1.2,
      (o) => (
        K.place(
          o,
          creak(K, 0.4, (t) => 40 + 90 * t, 'iron', 260, { g: 0.6, long: 0.3 }),
          0,
          0.2,
        ),
        K.place(o, knock(K, 'iron', 140, { ms: 2.5, sec: 0.5, long: 0.4 }), 0.36, 0, 1.2),
        K.place(o, wet(K, 0.3, 0.8, 1.8), 0.18),
        water(K, o, 34, (u) => 0.45 + 0.6 * u, [4, 18], 0.8)
      ),
    ),
  pump_breath: (K) =>
    breathe(K, 0.9, {
      path: [
        [0, 'a'],
        [0.9, 'u'],
      ],
      g: hump(0.9),
      size: 1.1,
      rattle: 0.5,
    }),
  plug_pull: (K) =>
    two(K, 3.4, (o) => {
      K.place(o, clack(K, 380, 1.4, 'iron'), 0);
      chain(K, o, 0.05, 34, 0.03, 820, 0.8, 0.3);
      K.place(o, thud(K, 1.2, 1.6), 1.1);
      water(K, o, 60, (u) => 1.1 + 1 * u ** 1.4, [4, 26], 1);
      K.place(
        o,
        K.env(
          K.ring(
            K.pink(2),
            [
              [62, 0.3, 0.05],
              [94, 0.25, 0.03],
              [141, 0.2, 0.02],
            ],
            2,
          ),
          hump(2),
        ),
        1.4,
        0,
        2.4,
      ); // prettier-ignore  (and the drain draws its first breath in ninety years)
    }),
  drain_run: (K) =>
    two(K, 2.6, (o) => {
      for (const p of [-0.7, 0.7]) {
        const m = K.drift(2.6, 0.06),
          x = K.bp(K.pink(2.6), (t) => 420 + 160 * Math.sin(t * 9), 1.3);
        for (let i = 0; i < x.length; i++) x[i] *= 0.7 + 0.5 * m[i];
        K.place(o, K.env(x, hump(2.6)), 0, p, 2);
      }
      water(K, o, 90, (u) => 2.4 * u, [6, 34], 1);
    }),
  plug_dry: (K) =>
    two(K, 3, (o) => {
      let t = 0;
      for (let i = 0; i < 14; i++) {
        K.place(o, wet(K, 0.22, 0.9, 2.2), t, K.u(-0.3, 0.3), 1 - i * 0.05);
        K.place(o, bubble(K, K.u(14, 34)), t, 0, 0.7);
        t += 0.05 + i * 0.022;
      }
      for (let i = 0; i < 3; i++) K.place(o, WORK.cellar_drip(K), 2 + i * 0.3, K.u(-0.6, 0.6), 0.5);
    }),
  cellar_drip(K) {
    // a drop is mostly the tick of it and the ring of the room; the note is short, small and hardly moves
    const y = K.buf(0.4);
    K.add(y, K.hit(K.bp(K.white(0.012), K.u(2400, 5200), 0.9), 0.0002, 0.008), 0, 1);
    const f = K.u(1300, 3100);
    return K.add(
      y,
      K.hit(
        K.sine(0.05, () => f),
        0.0008,
        K.u(0.014, 0.034),
      ),
      K.u(0.004, 0.012),
      0.45,
    );
  },
  // ---- the hill
  lamp_catch: (K) =>
    two(
      K,
      1.6,
      (o) => (
        K.place(o, clack(K, 1900, 0.6), 0),
        K.place(o, K.env(K.lp(K.pink(0.4), 900), shape(0.05, 0.3)), 0.12, 0, 2.2),
        K.place(o, push(K, 110, 60, 0.2, 0.7), 0.13),
        K.place(o, K.env(fire(K, 1.3, 0.5, 16), shape(0.1, 1.2)), 0.16),
        K.place(o, knock(K, 'glass', 1175, { ms: 0.6, sec: 0.6, long: 0.7 }), 0.15, 0.2, 0.3)
      ),
    ),
  far_window(K, p = {}) {
    // somebody far below answers: one lit window, one note higher each time
    const f = 196 * [1, 1.125, 1.189, 1.335, 1.498, 1.587, 1.782, 2][Math.min(7, p.n ?? 0)];
    return two(
      K,
      3,
      (o) => (
        K.place(o, K.lp(toll(K, f, { ms: 3, sec: 2.5, T: 3.4, clap: 0 }), 1900), 0, -0.3, 0.7),
        K.place(o, K.lp(toll(K, f, { ms: 4, sec: 2, T: 3, clap: 0 }), 900), 0.42, 0.5, 0.3)
      ),
    );
  },
  beacon_roar: (K) =>
    two(
      K,
      4,
      (o) => (
        K.place(o, push(K, 80, 26, 1, 1.8), 0.1),
        K.place(o, blast(K, 0.8, { T: 14, body: 0.2, top: 3200, low: 130, k: 2 }), 0.08, 0, 0.8),
        [-0.7, 0.7].map((p) =>
          K.place(
            o,
            K.env(fire(K, 3.8, 2.4, 60), (t) => Math.min(1, t / 0.25) * Math.min(1, (3.8 - t) / 2)),
            0.12,
            p,
            1,
          ),
        )
      ),
    ),
  // ---- the shell
  ui_click(K) {
    const y = K.buf(0.12);
    K.add(y, knock(K, 'oak', K.j(560, 0.03), { ms: 0.8, sec: 0.1, long: 0.7 }), 0, 1);
    return K.add(y, knock(K, 'brass', 2100, { ms: 0.3, sec: 0.1, long: 0.1 }), 0, 0.25);
  },
  level_complete: (K, p = {}) =>
    two(K, 5, (o) => {
      const r = p.root ?? 146.83;
      for (const [k, t, s] of [
        [0.5, 0, 0],
        [1, 0.02, -0.4],
        [1.5, 0.2, 0.4],
        [2, 0.4, -0.2],
        [2.378, 0.62, 0.2],
        [3, 0.86, 0],
      ])
        K.place(o, pluck(K, r * k, 3.2), t, s, 0.7);
      K.place(o, toll(K, r / 2, { ms: 6, sec: 4.6, T: 9, clap: 0.1 }), 0.02, 0, 0.9);
    }),
  // ---- the rest of the reloads
  rl_gate: (K) => clack(K, 1750, 0.8),
  rl_husk: (K) =>
    two(K, 0.3, (o) => (K.place(o, slide(K, 0.07, 1500, 2300, 0.6), 0), K.place(o, knock(K, 'brass', 1700, { ms: 0.4, sec: 0.2, long: 0.25 }), 0.05, 0, 0.6))),
  rl_flare: (K) => two(K, 0.35, (o) => (K.place(o, slide(K, 0.1, 800, 480, 0.8), 0), K.place(o, knock(K, 'plank', 300, { ms: 1.8, sec: 0.12 }), 0.09, 0, 0.8))),
  rl_gate_shut: (K) => clack(K, 1050, 1.3, 'brass', 0.008),
  rl_mag_out: (K) =>
    two(
      K,
      0.4,
      (o) => (
        K.place(o, clack(K, 1900, 0.6), 0),
        K.place(o, slide(K, 0.09, 1200, 700, 0.8), 0.03),
        K.place(o, knock(K, 'sheet', 640, { ms: 0.7, sec: 0.2, long: 0.12 }), 0.12, 0, 0.6)
      ),
    ),
  rl_mag_in: (K) => two(K, 0.4, (o) => (K.place(o, slide(K, 0.08, 700, 1300, 0.8), 0), K.place(o, clack(K, 980, 1.4, 'iron'), 0.075))),
  rl_handle_back: (K) => two(K, 0.35, (o) => (K.place(o, slide(K, 0.1, 900, 1900, 1), 0), K.place(o, clack(K, 1400, 1), 0.09))),
  rl_handle_fwd: (K) => two(K, 0.35, (o) => (K.place(o, slide(K, 0.05, 1900, 900, 1), 0), K.place(o, clack(K, 900, 1.5, 'iron', 0.007), 0.04))),
  rl_bolt_back: (K) =>
    two(K, 0.45, (o) => (K.place(o, clack(K, 1300, 0.8), 0), K.place(o, slide(K, 0.14, 700, 1500, 1), 0.05), K.place(o, clack(K, 800, 1, 'iron'), 0.19))),
  rl_dart: (K) =>
    two(
      K,
      0.5,
      (o) => (
        K.place(o, slide(K, 0.16, 1500, 700, 0.8), 0),
        K.place(o, knock(K, 'steel', 760, { ms: 0.5, sec: 0.35, long: 0.9 }), 0.14, 0, 0.6),
        K.place(o, knock(K, 'oak', 170, { ms: 2.6, sec: 0.2 }), 0.16, 0, 1.1)
      ),
    ),
  rl_bolt_fwd: (K) => two(K, 0.45, (o) => (K.place(o, slide(K, 0.1, 1500, 700, 1), 0), K.place(o, clack(K, 700, 1.7, 'iron', 0.01), 0.09))),
  rl_cell_off: (K) =>
    two(K, 0.4, (o) => (K.place(o, clack(K, 1600, 0.7), 0), K.place(o, knock(K, 'glass', 1500, { ms: 0.7, sec: 0.3, long: 0.3 }), 0.06, 0, 0.5))),
  rl_cell_on: (K) =>
    two(
      K,
      0.4,
      (o) => (
        K.place(o, slide(K, 0.07, 900, 600, 0.6), 0),
        K.place(o, knock(K, 'glass', 1200, { ms: 0.9, sec: 0.3, long: 0.25 }), 0.07, 0, 0.6),
        K.place(o, clack(K, 1000, 1, 'iron'), 0.075)
      ),
    ),
  rl_cell_lock: (K) => clack(K, 1250, 1.2),
  rl_light: (K) =>
    two(
      K,
      0.6,
      (o) => (
        K.place(
          o,
          K.bp(
            K.dust(0.3, (t) => 1400 * Math.exp(-t * 9), 0.1),
            3200,
            0.8,
          ),
          0,
          0,
          3,
        ),
        K.place(o, K.env(GUNS_HUM(K, 0.55), shape(0.08, 0.45)), 0.03, 0, 0.5)
      ),
    ),
  rl_floor: (K) =>
    two(K, 0.8, (o) =>
      bounce(K, o, () => K.add(knock(K, 'sheet', K.j(560, 0.08), { ms: 0.7, sec: 0.25, long: 0.14 }), knock(K, 'plank', 170, { ms: 3, sec: 0.2 })), {
        first: 0.13,
        keep: 0.55,
        times: 4,
        g: 1,
      }),
    ),
};
/** mains, through a bulb */
function GUNS_HUM(K, n) {
  const y = K.buf(n);
  for (let i = 0; i < y.length; i++) y[i] = Math.tanh(5 * Math.sin((6.283 * 100 * i) / K.sr)) * 0.4;
  return K.lp(y, 1600);
}
export { whoosh, chain, hump, shape };
