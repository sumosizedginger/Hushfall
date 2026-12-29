// THE FOUNDRY, the air of a place: what is there when nothing happens. Three rules. Nothing in it repeats on a beat (the ear finds a loop in seconds and
// stops being afraid). It comes from somewhere: every sound has a side and a distance. And under each place lies one thing that should not be there,
// quiet enough that you ask yourself whether you heard it. Two channels, `sec` long, ends that meet, so it can go round.
import { curve } from './dsp.js';
import { knock, toll, bellModes, creak, water, splinter } from './matter.js';
import { voice, breathe } from './throat.js';
import { PLACES } from './places.js';
import { WORK } from './work.js';

const far = (K, x, hz, g = 1) =>
  (Array.isArray(x) ? x : [x, x]).map((c) => {
    const y = K.lp(K.lp(c, hz, 0.6), hz * 1.6, 0.6);
    for (let i = 0; i < y.length; i++) y[i] *= g;
    return y;
  });
/** at uneven moments: `n` of them over the length, never closer than `gap` */
function now(K, sec, n, gap, fn) {
  let t = K.u(0.3, sec / n);
  for (let i = 0; i < n && t < sec - 0.5; i++) {
    fn(t, i);
    t += gap + -Math.log(1 - K.r() * 0.95) * Math.max(0.05, sec / n - gap);
  }
}
/** one drop, as a room hears it: most of them land on stone and have no note at all */
const drop = (K, note = 0) => {
  const y = K.buf(0.25);
  K.add(y, K.hit(K.bp(K.white(0.03), K.u(900, 3600), 0.8), 0.0004, K.u(0.008, 0.028)), 0, 1);
  if (K.r() < note) K.add(y, K.lp(WORK.cellar_drip(K), 1900), 0, 0.8);
  return y;
};
const both = (K, o, x, at, g = 1) => {
  const a = Array.isArray(x) ? x : [x, x];
  K.add(o[0], a[0], at, g);
  K.add(o[1], a[1], at, g);
};
/** moving air: long breaths of it, each ear with its own, and the low moan of what it goes round. holes = [hertz, side] */
function wind(K, o, sec, g = 1, holes = []) {
  const shared = K.drift(sec, 7);
  for (const c of [0, 1]) {
    const own = K.drift(sec, 1.3),
      fine = K.drift(sec, 0.12),
      amp = (t) => {
        const i = Math.min(own.length - 1, Math.floor(t * K.sr));
        return Math.max(0.1, 0.5 + 0.34 * shared[i] + 0.16 * own[i]);
      };
    // three bands that swell on their own, not one filter that sweeps: a swept filter is what makes it sound like a machine
    const x = K.pink(sec),
      lo = K.lp(x, 140, 0.5),
      mid = K.bp(x, 330, 0.35),
      hi = K.bp(K.pink(sec), 1500, 0.35);
    for (let i = 0; i < x.length; i++) {
      const a = amp(i / K.sr);
      o[c][i] += g * (lo[i] * 1.1 * a + mid[i] * 0.6 * a ** 1.7 + hi[i] * 0.07 * a ** 2 * (1 + 0.5 * fine[i]));
    }
    for (const [f, side] of holes) {
      const near = c === 0 ? Math.max(0.15, 0.5 - side / 2) : Math.max(0.15, 0.5 + side / 2),
        w = K.bp(
          K.bp(K.white(sec), (t) => f * (0.95 + 0.12 * amp(t)), 9),
          (t) => f * (0.95 + 0.12 * amp(t)),
          6,
        );
      for (let i = 0; i < w.length; i++) o[c][i] += g * near * w[i] * 1.6 * Math.max(0, amp(i / K.sr) - 0.45) ** 2;
    }
  }
}
/** the sea against stone, below you: it draws off, it comes back, it slaps, it runs out of the cracks */
function sea(K, o, sec, g = 1, every = 5.2) {
  for (const c of [0, 1]) {
    const x = K.lp(K.pink(sec), 420, 0.6),
      m = K.drift(sec, 1.9);
    for (let i = 0; i < x.length; i++) o[c][i] += g * x[i] * (0.55 + 0.4 * m[i]);
  }
  now(K, sec, Math.round(sec / every), 2.4, (t) => {
    const n = K.u(3, 4.6),
      p = K.u(-0.7, 0.7),
      w = K.lp(K.pink(n), 560, 0.5);
    K.place(
      o,
      K.env(w, (u) => Math.sin(Math.PI * Math.min(1, u / n)) ** 2.4),
      t,
      p,
      0.95 * g,
    );
    // it runs back out of the stones: thousands of small things, none of them a note
    for (const q of [-0.7, 0.7])
      K.place(
        o,
        K.env(K.bp(K.dust(n, 2600, 0.4), 2100, 0.4), (u) => Math.max(0, Math.sin((Math.PI * Math.max(0, u - n * 0.35)) / (n * 0.65))) ** 1.5),
        t,
        q,
        0.35 * g,
      );
  });
}
/** water against wood, close by: slap, suck, and the hull or the piling answers */
function lap(K, o, sec, g = 1, every = 1.7) {
  now(K, sec, Math.round(sec / every), 0.45, (t) => {
    const p = K.u(-0.8, 0.8),
      big = K.u(0.3, 1);
    K.place(
      o,
      K.hit(
        K.lp(K.pink(0.5), (u) => 1300 * Math.exp(-u * 7) + 260),
        0.03,
        0.4 * big + 0.08,
      ),
      t,
      p,
      1.3 * g * big,
    );
    K.place(
      o,
      K.hit(
        K.bp(
          K.dust(0.6, (u) => 1600 * Math.exp(-u * 5), 0.2),
          1500,
          0.5,
        ),
        0.05,
        0.5,
      ),
      t + 0.06,
      p,
      1.1 * g * big,
    );
    if (K.r() < 0.4) K.place(o, K.lp(knock(K, 'plank', K.u(85, 170), { ms: 5, sec: 0.4, long: 1.1 }), 900), t + K.u(0.02, 0.1), p, 0.9 * g * big);
  });
}
/** a room that is shut: the pipes, the weight of the roof, air that has not moved since they left */
function still(K, o, sec, g = 1, f = 62) {
  for (const c of [0, 1]) {
    const x = K.lp(K.pink(sec), 150, 0.6),
      a = K.bp(K.pink(sec), 420, 0.5);
    const r = K.ring(
      K.pink(sec),
      [
        [f, 1.4, 0.004],
        [f * 1.51, 1.1, 0.002],
        [f * 2.98, 0.8, 0.0009],
      ],
      sec,
    );
    const m = K.drift(sec, 3.1);
    for (let i = 0; i < x.length; i++) o[c][i] += g * (x[i] * 0.9 + a[i] * 0.05 + r[i] * (0.7 + 0.6 * m[i]));
  }
}
/** the thing that should not be there: many mouths, shut, a long way down, on notes a hair apart, sliding (nobody ever starts together) */
function hush(K, o, sec, root, g = 1) {
  for (const [k, p] of [
    [1, -0.6],
    [1.06, 0.5],
    [1.5, 0.1],
    [1.587, -0.2],
    [2.02, 0.7],
  ]) {
    const n = sec * K.u(0.45, 0.7),
      at = K.u(0, sec - n),
      m = K.drift(n, 1.7);
    const v = voice(K, n, {
      f: (t) => root * k * (1 + 0.014 * m[Math.min(m.length - 1, Math.floor(t * K.sr))]),
      g: (t) => Math.sin((Math.PI * t) / n) ** 2,
      path: [
        [0, 'u'],
        [n / 2, 'o'],
        [n, 'u'],
      ],
      rough: 0.12,
      breath: 0.35,
      size: 1.15,
      spit: 0,
      drive: 1,
    });
    K.place(o, K.lp(K.lp(v, 420), 600), at, p, 0.026 * g);
  }
}

const AIR = {
  // 1. Marrow Quay: a harbour nobody tends. Ropes, a halyard tapping its mast, a buoy that rings when the sea wants it to
  quay(K, o, sec) {
    wind(K, o, sec, 0.36, [[410, -0.8]]);
    sea(K, o, sec, 0.42);
    lap(K, o, sec, 0.42);
    now(K, sec, 5, 3, (t) =>
      K.place(
        o,
        K.lp(
          creak(
            K,
            K.u(0.8, 1.7),
            curve([
              [0, 14],
              [0.5, K.u(26, 48)],
              [1.6, 9],
            ]),
            'oak',
            K.u(95, 190),
            { long: 1.4 },
          ),
          1500,
        ),
        t,
        K.u(-0.9, 0.9),
        K.u(0.22, 0.42),
      ),
    );
    now(K, sec, 4, 4, (t) => {
      let u = t;
      const p = K.u(-0.8, 0.8);
      for (let i = 0, n = 3 + Math.floor(K.r() * 6); i < n; i++, u += K.u(0.16, 0.42))
        K.place(o, K.lp(knock(K, 'steel', K.j(1240, 0.015), { ms: 0.6, sec: 0.5, long: 1.1 }), 3000), u, p, K.u(0.02, 0.05));
    });
    now(K, sec, 3, 6, (t) => {
      const b = far(K, toll(K, 392, { ms: 2, sec: 3, T: 4, crack: 0.2, clap: 0.1 }), 1300);
      both(K, o, b, t, 0.1);
      both(K, o, b, t + K.u(0.7, 1.3), 0.06);
    });
    now(K, sec, 2, 8, (t) => both(K, o, far(K, PLACES.gull_cry(K), 1500), t, 0.05));
    hush(K, o, sec, 73.4, 1);
  },
  // 2. The customs hall: marble, a clock that still goes, a machine that counts. And somebody counting with it
  customs(K, o, sec) {
    still(K, o, sec, 0.7, 58);
    wind(K, o, sec, 0.16, [[480, 0.5]]); // (through the high roof)
    for (let t = 0.6, i = 0; t < sec - 0.6; t += 1.5, i++)
      both(K, o, far(K, knock(K, 'oak', i % 2 ? 235 : 262, { ms: 1.6, sec: 0.4, long: 1.6 }), 1700), t + K.u(-0.004, 0.004), 0.11);
    now(K, sec, 3, 6, (t) => K.place(o, far(K, WORK.counter_click(K)[0], 2600)[0], t, K.u(-0.8, 0.8), 0.13));
    now(K, sec, 5, 2.5, (t) =>
      K.place(
        o,
        far(K, K.pick([() => knock(K, 'iron', K.u(170, 330), { ms: 1.4, sec: 0.9, long: 0.5 }), () => splinter(K, 0.3, 160, 500)])(), 1800)[0],
        t,
        K.u(-1, 1),
        0.16,
      ),
    );
    now(K, sec, 3, 6, (t) => {
      // lips and breath only: "...two hundred and eleven, two hundred and twelve..." and never loud enough to be sure
      const s = K.stereo(3),
        p = K.u(-0.9, 0.9),
        W = ['u', 'uh', 'e', 'i', 'er', 'a', 'o', 'e'];
      let u = 0;
      for (let i = 0; i < 6; i++) {
        const n = K.u(0.11, 0.24);
        K.place(
          s,
          breathe(K, n, {
            path: [
              [0, K.pick(W)],
              [n * 0.5, K.pick(W)],
              [n, K.pick(W)],
            ],
            g: (x) => Math.sin((Math.PI * x) / n) ** 1.4,
            size: K.u(0.95, 1.1),
          }),
          u,
          p,
          1,
        );
        u += n + (i % 3 === 2 ? 0.26 : 0.03);
      }
      // at the far end of the hall: what reaches you is mostly the hall
      for (const [d, k] of [
        [0, 0.5],
        [0.037, 0.8],
        [0.083, 0.7],
        [0.151, 0.55],
        [0.26, 0.4],
        [0.41, 0.25],
      ])
        both(K, o, far(K, d ? [s[1], s[0]] : s, 1500 - 2200 * d), t + d, 0.05 * k);
    });
    hush(K, o, sec, 65.4, 0.8);
  },
  // 3. The fish market: ice talking to itself, hooks on their rail, brine finding the drain
  market(K, o, sec) {
    still(K, o, sec, 0.45, 70);
    wind(K, o, sec, 0.24, [[720, -0.6]]);
    lap(K, o, sec, 0.16, 3);
    now(K, sec, 16, 0.5, (t) => K.place(o, drop(K), t, K.u(-1, 1), K.u(0.06, 0.2)));
    now(K, sec, 8, 1.4, (t) => K.place(o, K.lp(splinter(K, K.u(0.05, 0.25), 260, K.u(900, 2200)), 4200), t, K.u(-0.8, 0.8), K.u(0.12, 0.35)));
    now(K, sec, 5, 3, (t) => {
      const p = K.u(-0.9, 0.9);
      K.place(
        o,
        K.lp(
          creak(
            K,
            0.9,
            curve([
              [0, 60],
              [0.45, 130],
              [0.9, 50],
            ]),
            'iron',
            250,
            { long: 0.18 },
          ),
          1300,
        ),
        t,
        p,
        0.14,
      );
      K.place(o, K.lp(knock(K, 'sheet', 480, { ms: 0.9, sec: 0.4, long: 0.16 }), 2000), t + K.u(0.5, 0.9), p, 0.16);
    });
    now(K, sec, 2, 9, (t) => K.place(o, far(K, PLACES.gull_cry(K), 1800)[0], t, K.u(-0.9, 0.9), 0.05));
    hush(K, o, sec, 73.4, 0.9);
  },
  // 4. The drowned chandlery: a cellar full of black water, timbers holding a street up, and something large breathing through the drain
  cellar(K, o, sec) {
    still(K, o, sec, 0.85, 49);
    now(K, sec, 26, 0.25, (t) => K.place(o, drop(K, 0.15), t, K.u(-1, 1), K.u(0.08, 0.32)));
    now(K, sec, 6, 2.4, (t) => {
      const s = K.stereo(2.2);
      water(K, s, 40, (u) => 1.8 * u, [5, 34], 0.35, 0.8);
      both(K, o, far(K, s, 1700), t, 0.55);
    });
    now(K, sec, 4, 4, (t) =>
      K.place(
        o,
        far(
          K,
          creak(
            K,
            K.u(1.2, 2.2),
            curve([
              [0, 9],
              [0.8, 26],
              [2.2, 7],
            ]),
            'oak',
            K.u(58, 90),
            { long: 2 },
          ),
          1200,
        )[0],
        t,
        K.u(-0.7, 0.7),
        0.42,
      ),
    );
    for (let t = 1; t < sec - 5; t += K.u(6.2, 7.6)) {
      const b = K.ring(
        K.pink(4.2),
        [
          [41, 0.3, 0.012],
          [63, 0.25, 0.007],
          [97, 0.2, 0.003],
        ],
        4.2,
      );
      K.place(
        o,
        K.env(b, (u) => Math.sin(Math.PI * Math.min(1, u / 4.2)) ** 2.2),
        t,
        0.15,
        1.1,
      );
    }
    hush(K, o, sec, 82.4, 0.6);
  },
  // 5. Lamplighter Hill: high up, thin air, gas burning, the wires singing over the road, a town below that does not answer
  hill(K, o, sec) {
    wind(K, o, sec, 0.55, [
      [430, -0.7],
      [655, 0.8],
    ]);
    // one telegraph wire: it groans on whatever note the wind finds, and the partials of a real wire do not agree with each other
    for (const [f, p] of [
      [71, -0.6],
      [97.3, 0.5],
    ]) {
      const x = K.ring(
          K.pink(sec),
          [1, 2.03, 3.11, 4.27, 6.6].map((k, i) => [f * k * K.u(0.98, 1.02), 0.5 / (1 + i * 0.4), 0.008 / (1 + i)]),
          sec,
        ),
        m = K.drift(sec, 2.3);
      for (let i = 0; i < x.length; i++) x[i] *= Math.max(0, 0.1 + 0.9 * m[i]) ** 1.5;
      K.place(o, x, 0, p, 0.55);
    }
    // sheet iron and a loose shutter somewhere down the road
    now(K, sec, 4, 4, (t) => {
      const p = K.u(-0.9, 0.9);
      for (let i = 0, u = t; i < 3; i++, u += K.u(0.2, 0.7))
        K.place(o, far(K, knock(K, 'plank', K.j(140, 0.1), { ms: 3, sec: 0.4, long: 1.8 }), 900)[0], u, p, K.u(0.1, 0.3));
    });
    // the lamps: gas, a low flutter, and now and then a dry tick
    for (const p of [-0.5, 0.7]) {
      const m = K.drift(sec, 0.06),
        x = K.lp(K.pink(sec), 300);
      for (let i = 0; i < x.length; i++) x[i] *= 0.4 + 0.5 * m[i];
      K.place(o, x, 0, p, 0.35);
      K.place(o, K.hp(K.dust(sec, 1.6, 0.1), 1800), 0, p, 0.12);
    }
    now(K, sec, 3, 6, (t) =>
      K.place(
        o,
        K.lp(
          creak(
            K,
            0.8,
            curve([
              [0, 22],
              [0.4, 70],
              [0.8, 18],
            ]),
            'iron',
            430,
            { long: 0.2 },
          ),
          2200,
        ),
        t,
        K.u(-0.9, 0.9),
        0.07,
      ),
    );
    now(K, sec, 2, 9, (t) => both(K, o, far(K, K.ring(K.tap(6), bellModes(K, 196, { T: 7 }), 4), 700), t, 0.1));
    hush(K, o, sec, 98, 0.35);
  },
};
/** `sec` of it, whose end runs into its own beginning */
export function bed(K, name, sec) {
  const lap = 3,
    o = K.stereo(sec + lap);
  AIR[name](K, o, sec + lap);
  const n = K.n(sec),
    f = K.n(lap);
  return o.map((c) => {
    const y = c.slice(0, n);
    for (let i = 0; i < f && n + i < c.length; i++) {
      const k = i / f;
      y[i] = y[i] * Math.sqrt(k) + c[n + i] * Math.sqrt(1 - k);
    }
    return y;
  });
}
export const BED_OF_LEVEL = { C1E1M01: 'quay', C1E1M02: 'customs', C1E1M03: 'market', C1E1M04: 'cellar', C1E1M05: 'hill' };
