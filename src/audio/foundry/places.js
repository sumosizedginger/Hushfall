// THE FOUNDRY, the place: the bell, the pods, doors, what breaks, what you walk on and pick up. One rule over all of it: a thing is told by its matter.
// Boards sound like boards. What you gain is TUNED: a pickup, a key and a secret are notes of the harbour's own tune (`root`), so taking something never
// argues with the music.
import { curve } from './dsp.js';
import { knock, toll, bellModes, scatter, bounce, creak, splinter, water, bubble, wet, push, blast, cloth, fire, modesOf } from './matter.js';
import { voice, breathe } from './throat.js';

const shape = (a, d) => (t) => (t < a ? t / a : Math.exp((-4.6 * (t - a)) / d));
/** a step: heel, then the ball of the foot, then the sleeve and strap that came along */
function step(K, stuff, f, { ms = 2.6, long = 1, grit = 0, gritF = 2500, low = 0.5, sec = 0.4, g = 1, body = 1 } = {}) {
  const y = K.buf(sec),
    gap = K.u(0.07, 0.1);
  for (const [t, v] of [
    [0, 1],
    [gap, 0.5],
  ]) {
    K.add(y, knock(K, stuff, K.j(f, 0.09), { ms: K.j(ms, 0.2), sec: 0.25, long }), t, v * g * body);
    K.add(y, push(K, K.j(105, 0.1), 55, 0.06, low * v * g), t);
    K.add(y, K.hit(K.bp(K.white(0.06), K.j(1700, 0.2), 0.5), 0.0015, 0.04), t, 0.8 * v * g);
    K.add(y, K.hit(K.lp(K.pink(0.1), 900), 0.002, 0.08), t, 1.1 * v * g);
  }
  // the sole turns on what lies there, between heel and ball
  if (grit)
    K.add(
      y,
      K.env(K.bp(K.dust(0.2, 1500, 0.2), gritF, 0.5), (t) => Math.sin(Math.PI * Math.min(1, t / 0.2)) ** 1.5),
      0.02,
      grit * 4 * g,
    );
  K.add(y, cloth(K, 0.16, 1700, 0.09), K.u(0, 0.05));
  return y;
}
/** glass goes in three breaths: the crack runs, the sheet drops as pieces, the crumbs settle */
function glass(K, size = 1) {
  const o = K.stereo(1.7);
  K.place(o, K.hit(K.hp(K.white(0.05), 1800), 0.0003, 0.03), 0, 0, 0.8);
  K.place(o, K.hp(splinter(K, 0.16, 1500, 2600), 1500), 0, 0, 0.9);
  K.place(o, knock(K, 'glass', 640, { ms: 1.2, sec: 0.25, long: 0.12, n: 24 }), 0, 0, 1.2); // the whole pane, for one instant
  K.place(o, knock(K, 'plank', 260, { ms: 2, sec: 0.25, long: 1.2 }), 0.002, 0, 1.1); // ...and the frame it sat in
  scatter(
    K,
    o,
    30,
    (u) => 0.2 + 0.5 * u,
    () => knock(K, 'plank', K.u(300, 700), { ms: 0.8, sec: 0.08 }),
    { g: 0.35 },
  );
  // most of glass is not a note: an edge grinding, a tick. One piece in six is let ring
  const shard = (s) => {
    const y = knock(K, 'glass', K.u(1300, 3600) * (1.7 - s), { ms: 0.2, sec: 0.4, long: K.r() < 0.16 ? 0.4 : K.u(0.02, 0.09), n: 9, loose: 0.25 });
    return K.add(y, K.hit(K.hp(K.white(0.02), K.u(2200, 5000)), 0.0003, K.u(0.004, 0.018)), 0, 1.5);
  };
  scatter(K, o, Math.round(26 * size), (u) => 0.02 + 0.2 * u, shard, { g: 0.55 });
  scatter(K, o, Math.round(46 * size), (u) => 0.2 + 0.34 * u ** 0.8, shard, { g: 0.6 }); // on the floor
  scatter(
    K,
    o,
    Math.round(40 * size),
    (u) => 0.45 + 0.9 * u ** 1.7,
    (s) => shard(s * 0.4),
    { g: 0.25 },
  );
  return o;
}
/** boards giving way: the snap, the fibres, the pieces on the ground */
function crate(K, { f = 190, pieces = 14, hollow = 1, sec = 1.4 } = {}) {
  const o = K.stereo(sec);
  K.place(o, push(K, 150, 52, 0.15, 1.1 * hollow), 0);
  for (let i = 0; i < 4; i++)
    K.place(o, knock(K, 'plank', K.j(f * (1 + i * 0.45), 0.1), { ms: 1.2, sec: 0.35, long: 1.5 }), i * K.u(0.006, 0.02), K.u(-0.4, 0.4), 1.2);
  K.place(o, splinter(K, 0.4, 1300, 620), 0, -0.2, 1.3);
  K.place(o, splinter(K, 0.3, 900, 880), 0.03, 0.3, 1);
  // planks do not go together: four of them snap, each when it has had enough
  for (let i = 0, t = 0; i < 5; i++, t += K.u(0.02, 0.075)) {
    K.place(o, K.hit(K.bp(K.white(0.04), K.u(1500, 3400), 0.6), 0.0003, 0.022), t, K.u(-0.6, 0.6), 1.5);
    K.place(o, knock(K, 'plank', K.u(260, 620), { ms: 0.5, sec: 0.25, long: 1.7 }), t, K.u(-0.6, 0.6), 1.3);
  }
  for (let i = 0; i < pieces; i++)
    bounce(K, o, () => knock(K, 'plank', K.u(230, 820), { ms: K.u(0.7, 1.8), sec: 0.2, long: 1.6 }), {
      at: 0.16 + 0.55 * K.r() ** 1.3,
      first: K.u(0.05, 0.12),
      times: 3,
      pan: K.u(-0.8, 0.8),
      g: K.u(0.35, 1),
    });
  return o;
}

export const PLACES = {
  // -------------------------------------------------------------------------------------------------------------- the bell
  // four tonnes of it, close: the clapper, a chord that is wrong by a minor third, and a hum that is still there when you have forgotten it
  great_toll(K) {
    const f = 116.5,
      n = 8,
      o = K.stereo(n);
    for (const c of [0, 1]) {
      const y = K.add(
        K.ring(K.tap(4.2, 1, 0.3), bellModes(K, f, { T: 15, split: 0.0026 }), n),
        K.ring(K.tap(0.55, 1, 0.6), bellModes(K, f, { T: 11, split: 0.0026, bright: 1.25 }), n),
        0,
        0.75,
      );
      o[c].set(y); // (each ear hears its own beating: the bell is wider than your head)
    }
    const hit = K.buf(0.7);
    K.add(hit, knock(K, 'iron', 205, { ms: 2, sec: 0.6, long: 0.35, n: 26 }), 0, 1.5);
    K.add(hit, K.hit(K.bp(K.white(0.08), 1500, 0.5), 0.0008, 0.06), 0, 0.9);
    K.place(o, hit, 0, 0, 0.55);
    K.place(o, push(K, 82, 29.1, 1.6, 1.1), 0);
    const hum = K.sine(n, (t) => 58.25 * (1 + 0.0007 * Math.sin(t * 2.1)));
    K.place(
      o,
      K.env(hum, (t) => Math.min(1, t / 0.6) * Math.exp(-t * 0.42)),
      0,
      0,
      0.42,
    );
    for (const c of o) K.sat(c, 1.15);
    return o;
  },
  // the same bell across the water: the strike is gone, the note arrives in two pieces, and the wind takes some of it
  far_toll(K) {
    const o = K.stereo(6);
    for (const [at, g, p] of [
      [0, 1, -0.25],
      [0.31, 0.4, 0.5],
      [0.74, 0.22, -0.6],
    ]) {
      const y = K.lp(K.ring(K.tap(9, 1, 0.1), bellModes(K, 116.5, { T: 10, bright: 0.8 }), 5), 900);
      const m = K.drift(5, 0.5);
      for (let i = 0; i < y.length; i++) y[i] *= (0.75 + 0.25 * m[i]) * Math.min(1, i / (0.025 * K.sr));
      K.place(o, y, at, p, g);
    }
    return o;
  },
  // what the toll does to a harbour: panes, chains and cups a moment after
  bell_shiver(K) {
    const o = K.stereo(2.6);
    const buzz = (f, stuff, p, a) => {
      const x = K.buf(2.2);
      for (let t = 0; t < 2; t += 1 / 58.25) K.add(x, K.tap(0.3, Math.exp(-t * 2.2) * K.u(0.3, 1)), t);
      K.place(o, K.ring(x, modesOf(K, stuff, f, { long: 0.12, n: 5 }), 2.2), a, p, 0.5);
    };
    buzz(1450, 'glass', -0.8, 0);
    buzz(1900, 'glass', 0.7, 0.05);
    buzz(900, 'steel', 0.3, 0.09);
    buzz(2300, 'steel', -0.3, 0.12);
    return o;
  },
  great_clank(K) {
    const o = K.stereo(3);
    const y = K.ring(K.tap(0.5, 0.8), bellModes(K, 116.5, { T: 4.5, bright: 1.5 }), 2.9);
    K.add(y, knock(K, 'iron', 700, { ms: 0.3, sec: 0.4, long: 0.4 }), 0, 0.9);
    K.place(o, y, 0);
    return o;
  },
  bell_strike(K) {
    return toll(K, 146.8, { ms: 3, sec: 4, T: 6, clap: 0.8 });
  },
  small_bell: (K) => toll(K, K.j(880, 0.06), { ms: 0.6, sec: 1.4, T: 1.2, clap: 0.3 }),
  // -------------------------------------------------------------------------------------------------------------- pods
  // something in there has heard the bell: skin tightens, a stalk creaks, whoever is inside turns over
  pod_stir(K) {
    const o = K.stereo(1.6);
    K.place(
      o,
      creak(K, 0.9, (t) => 18 + 70 * Math.sin(Math.PI * (t / 0.9)), 'oak', 130, { g: 0.9, long: 0.6 }),
      0,
      -0.1,
    );
    K.place(o, wet(K, 1, 0.45, 1.9), 0.18);
    K.place(
      o,
      breathe(K, 0.9, {
        path: [
          [0, 'u'],
          [0.5, 'o'],
          [0.9, 'u'],
        ],
        g: shape(0.4, 0.5),
        size: 1.4,
      }),
      0.35,
      0.1,
      0.8,
    );
    K.place(o, push(K, 55, 38, 0.3, 0.8), 0.2);
    K.place(o, push(K, 55, 38, 0.3, 0.55), 0.62);
    return o;
  },
  // the seams go one after another, the front lets go, a bath of sap hits the ground, and there are feet in it
  pod_burst(K) {
    const o = K.stereo(2);
    let t = 0;
    for (let i = 0; i < 6; i++) {
      K.place(o, K.hit(K.bp(K.white(0.05), K.u(700, 1900), 0.8), 0.0008, 0.035), t, K.u(-0.5, 0.5), 0.75 + i * 0.12);
      K.place(o, push(K, 210, 80, 0.06, 0.6), t);
      t += 0.075 * 0.8 ** i;
    }
    const at = t;
    K.place(o, blast(K, 0.35, { T: 9, body: 0.09, top: 2600, low: 160, k: 2.5 }), at, 0, 0.75);
    K.place(o, push(K, 115, 36, 0.35, 1.2), at);
    K.place(
      o,
      K.env(
        K.lp(K.pink(1), (u) => 2600 * Math.exp(-u * 5) + 300),
        shape(0.05, 0.8),
      ),
      at + 0.03,
      0,
      1.6,
    );
    water(K, o, 90, (u) => at + 0.04 + 1.1 * u ** 1.6, [2.4, 15], 0.4);
    K.place(o, wet(K, 0.5, 1.1, 1.7), at + 0.1);
    K.place(o, step(K, 'plank', 150, { g: 0.9 }), at + 0.42, 0.1);
    return o;
  },
  room_charge(K, o = {}) {
    // every pod in the room draws one breath with you
    const n = o.dur ?? 1.2,
      out = K.stereo(n);
    for (const [p, s, d] of [
      [-0.8, 1.5, 0],
      [0.1, 1.3, 0.05],
      [0.8, 1.7, 0.09],
    ])
      K.place(
        out,
        breathe(K, n - d, {
          path: [
            [0, 'u'],
            [n, 'a'],
          ],
          g: (t) => 1.7 * (t / n) ** 2,
          size: s,
          rattle: 0.3,
        }),
        d,
        p,
      );
    const b = K.ring(
      K.pink(n),
      [
        [58.3, 1, 0.05],
        [116.5, 1, 0.03],
        [138.6, 1, 0.03],
        [174.6, 1, 0.02],
      ],
      n,
    );
    K.place(
      out,
      K.env(b, (t) => (t / n) ** 2),
      0,
      0,
      1.6,
    );
    return out;
  },
  room_flash(K) {
    const o = K.stereo(3);
    K.place(o, push(K, 95, 28, 0.9, 1.4), 0);
    K.place(o, K.ring(K.tap(4), bellModes(K, 233, { T: 4, crack: 0.2 }), 2.9), 0, -0.1, 0.9);
    K.place(
      o,
      K.env(
        K.lp(K.white(1), (t) => 6000 * Math.exp(-t * 7) + 200),
        shape(0.003, 0.7),
      ),
      0,
      0,
      0.8,
    );
    return o;
  },
  // -------------------------------------------------------------------------------------------------------------- doors
  door_open(K) {
    // the latch, the hinge taking the weight (it sticks, it slips), the door finding its stop
    const o = K.stereo(1.35);
    K.place(o, knock(K, 'iron', K.j(520), { ms: 0.6, sec: 0.2, long: 0.2 }), 0, 0.2, 1);
    K.place(o, knock(K, 'oak', 180, { ms: 2.5, sec: 0.2 }), 0.02, 0.2, 0.9);
    const p = K.u(0.9, 1.15);
    K.place(
      o,
      K.env(K.bp(K.dust(0.8, 700, 0.1), 1500, 0.6), () => 1),
      0.1,
      0.1,
      0.9,
    ); // (rust)
    K.place(
      o,
      creak(
        K,
        0.85,
        curve([
          [0, 30],
          [0.2, 95 * p],
          [0.45, 62 * p],
          [0.7, 130 * p],
          [0.85, 20],
        ]),
        'oak',
        250,
        { g: 1.1, rough: 0.2, long: 0.7 },
      ),
      0.09,
      -0.1,
    );
    K.place(
      o,
      creak(
        K,
        0.8,
        curve([
          [0, 60],
          [0.3, 210 * p],
          [0.8, 90],
        ]),
        'steel',
        690,
        { g: 0.75, rough: 0.1, long: 0.5 },
      ),
      0.1,
      0.2,
    );
    K.place(o, knock(K, 'plank', 95, { ms: 5, sec: 0.4, long: 1.8 }), 0.93, -0.3, 1.5);
    K.place(o, push(K, 90, 48, 0.14, 0.7), 0.93);
    return o;
  },
  door_close(K) {
    const o = K.stereo(1);
    K.place(
      o,
      creak(K, 0.3, (t) => 120 - 200 * t, 'oak', 250, { g: 0.7, long: 0.7 }),
      0,
    );
    K.place(o, knock(K, 'plank', 88, { ms: 4, sec: 0.5, long: 2 }), 0.3, 0, 1.9);
    K.place(o, push(K, 110, 44, 0.2, 1.1), 0.3);
    K.place(o, knock(K, 'iron', 480, { ms: 0.7, sec: 0.25, long: 0.25 }), 0.325, 0.1, 1);
    return o;
  },
  door_locked(K) {
    const o = K.stereo(0.7);
    for (const [t, g] of [
      [0, 1],
      [0.13, 0.8],
      [0.22, 0.5],
    ]) {
      K.place(o, knock(K, 'plank', K.j(105), { ms: 4, sec: 0.3, long: 1.4 }), t, 0, 1.2 * g);
      K.place(o, knock(K, 'iron', K.j(640), { ms: 0.5, sec: 0.2, long: 0.2 }), t + 0.012, 0.1, 0.8 * g);
      K.place(o, knock(K, 'steel', K.j(1600), { ms: 0.3, sec: 0.1, long: 0.15 }), t + 0.03, 0.1, 0.35 * g);
    }
    return o;
  },
  gate_unlock(K) {
    const o = K.stereo(1.4);
    for (let i = 0; i < 4; i++) K.place(o, knock(K, 'steel', K.j(900 - i * 60), { ms: 0.6, sec: 0.25, long: 0.5 }), i * 0.09, 0, 0.7);
    K.place(o, knock(K, 'iron', 130, { ms: 2.5, sec: 1, long: 0.9 }), 0.42, 0, 1.6);
    K.place(o, push(K, 95, 42, 0.25, 0.9), 0.42);
    return o;
  },
  switch_click(K) {
    // a lever as long as your forearm: it drags, goes over its middle, and the contacts slam
    const y = K.buf(0.7);
    K.add(
      y,
      creak(K, 0.13, (t) => 60 + 700 * t, 'iron', 380, { g: 0.7, long: 0.15 }),
    );
    K.add(y, push(K, 130, 62, 0.12, 0.7), 0.14);
    K.add(y, knock(K, 'iron', 150, { ms: 1.6, sec: 0.5, long: 0.3 }), 0.14, 1.5);
    K.add(y, knock(K, 'iron', 420, { ms: 0.8, sec: 0.3, long: 0.25 }), 0.14, 1);
    K.add(y, knock(K, 'steel', 1500, { ms: 0.4, sec: 0.12, long: 0.2 }), 0.2, 0.6);
    K.add(y, knock(K, 'oak', 200, { ms: 2, sec: 0.15 }), 0.2, 0.9);
    return y;
  },
  // -------------------------------------------------------------------------------------------------------------- what breaks
  glass_burst: (K) => glass(K),
  crate_burst: (K) => crate(K),
  cask_burst(K) {
    const o = crate(K, { f: 120, pieces: 12, hollow: 1.4, sec: 1.8 });
    bounce(K, o, () => knock(K, 'steel', K.j(340, 0.03), { ms: 0.8, sec: 0.7, long: 1.2 }), { at: 0.16, first: 0.2, times: 7, pan: 0.3, g: 0.4 }); // a hoop goes for a walk
    water(K, o, 40, (u) => 0.05 + 1.1 * u ** 1.4, [2.5, 12], 0.3);
    return o;
  },
  phys_hit(K) {
    const y = K.buf(0.4);
    K.add(y, knock(K, 'plank', K.j(170, 0.12), { ms: 2, sec: 0.35, long: 1.6 }), 0, 1.4);
    K.add(y, splinter(K, 0.1, 500, 800), 0, 0.6);
    return y;
  },
  wire_snap(K) {
    // three strands go, then all of it: a crack like a whip, its own length ringing in the air, and the end of it coming down on iron
    const o = K.stereo(1.5);
    for (const [t, g] of [
      [0, 0.45],
      [0.05, 0.55],
      [0.085, 0.7],
    ]) {
      K.place(o, K.hit(K.hp(K.white(0.02), 1200), 0.0002, 0.009), t, K.u(-0.2, 0.2), g);
      K.place(o, knock(K, 'steel', K.u(2100, 3100), { ms: 0.2, sec: 0.2, long: 0.5 }), t, 0, g * 0.8);
    }
    const at = 0.125;
    K.place(o, blast(K, 0.12, { T: 0.8, body: 0.018, top: 12000, low: 700, k: 4 }), at, 0, 0.9);
    K.place(o, push(K, 190, 70, 0.09, 0.7), at);
    const zing = K.dust(0.5, (t) => 900 * Math.exp(-t * 7), 0.3);
    zing[0] = 1.5;
    K.place(
      o,
      K.ring(
        zing,
        [1, 1.58, 2.24, 2.87, 3.46, 4.08].map((k) => [1180 * k * K.u(0.98, 1.02), 0.32 / k, 0.5 / k]),
        0.8,
      ),
      at,
      -0.3,
      0.7,
    );
    K.place(
      o,
      K.env(
        K.bp(K.white(0.34), (t) => 1100 + 6400 * Math.sin((Math.PI * t) / 0.34) ** 2, 1.5),
        shape(0.12, 0.2),
      ),
      at + 0.02,
      0.5,
      0.8,
    );
    for (let i = 0; i < 4; i++)
      K.place(o, knock(K, 'sheet', K.u(420, 900), { ms: 0.5, sec: 0.35, long: 0.3 }), at + 0.36 + i * K.u(0.04, 0.08), 0.6, 0.6 - i * 0.12);
    return o;
  },
  cargo_crash(K) {
    const o = K.stereo(2.6);
    K.place(o, push(K, 90, 26, 0.7, 1.7), 0);
    K.place(o, blast(K, 0.4, { T: 12, body: 0.07, top: 3500, low: 150 }), 0, 0, 0.7);
    for (let i = 0; i < 4; i++) K.place(o, crate(K, { f: K.u(80, 190), pieces: 6 })[0], i * 0.05, K.u(-0.7, 0.7), 0.8);
    K.place(o, knock(K, 'sheet', 74, { ms: 4, sec: 1.8, long: 1.6 }), 0.02, 0.2, 1);
    scatter(
      K,
      o,
      40,
      (u) => 0.2 + 1.7 * u ** 1.5,
      (s) => knock(K, K.pick(['plank', 'plank', 'steel', 'stone']), 900 - 600 * s, { ms: 1.2, sec: 0.25, long: 0.8 }),
      { g: 0.8 },
    );
    return o;
  },
  drum_boom(K) {
    const o = K.stereo(1.6);
    K.place(o, knock(K, 'sheet', K.j(68, 0.05), { ms: 5, sec: 1.5, long: 1.5 }), 0, 0, 1.8);
    K.place(o, push(K, 110, 60, 0.4, 1), 0);
    return o;
  },
  burn_start: (K) => {
    const o = K.stereo(1.6);
    K.place(
      o,
      K.env(
        K.lp(K.pink(0.6), (t) => 300 + 2200 * Math.exp(-((t - 0.12) ** 2) * 90)),
        shape(0.1, 0.4),
      ),
      0,
      0,
      2,
    );
    K.place(o, push(K, 80, 38, 0.4, 0.9), 0.05);
    K.place(o, K.env(fire(K, 1.5, 1.3, 50), shape(0.15, 1.3)), 0.05);
    return o;
  },
  // -------------------------------------------------------------------------------------------------------------- bullets meeting things
  impact_wood(K) {
    const y = K.buf(0.3);
    K.add(y, knock(K, 'plank', K.j(310, 0.15), { ms: 0.7, sec: 0.2, long: 1.2 }), 0, 1.3);
    K.add(y, splinter(K, 0.12, 1000, 1100), 0, 1);
    return y;
  },
  impact_metal(K) {
    // lead on plate: a crack, then the plate's own two or three hard notes, gone in a tenth of a second
    const y = K.buf(0.5);
    K.add(y, K.hit(K.hp(K.white(0.05), 3000), 0.0002, 0.03), 0, 1.3);
    K.add(y, K.hit(K.bp(K.white(0.03), 1300, 0.7), 0.0003, 0.02), 0, 0.7);
    for (const [f, d, g] of [
      [K.u(1900, 2800), 0.13, 0.5],
      [K.u(3050, 3750), 0.09, 0.34],
      [K.u(4700, 5600), 0.05, 0.2],
      [K.u(820, 1050), 0.06, 0.3],
    ]) {
      K.add(
        y,
        K.hit(
          K.sine(d * 1.5, () => f),
          0.0004,
          d,
        ),
        0,
        g,
      );
      K.add(
        y,
        K.hit(
          K.sine(d * 1.5, () => f * 1.013),
          0.0004,
          d * 0.8,
        ),
        0,
        g * 0.5,
      );
    }
    return y;
  },
  impact_soft: (K) => K.add(K.hit(K.lp(K.pink(0.14), 900), 0.001, 0.09, 2), push(K, 130, 60, 0.05, 0.6)),
  impact_wet: (K) => wet(K, 0.2, 1, 0.9),
  impact(K) {
    const y = K.buf(0.45);
    K.add(y, knock(K, 'stone', K.j(620, 0.2), { ms: 0.4, sec: 0.12 }), 0, 1.4);
    K.add(
      y,
      K.env(
        K.bp(
          K.dust(0.4, (t) => 900 * Math.exp(-t * 10), 0.1),
          2600,
          0.7,
        ),
        () => 1,
      ),
      0.004,
      2.2,
    ); // chips
    K.add(y, K.hit(K.lp(K.pink(0.1), 1500), 0.001, 0.07), 0, 0.8);
    return y;
  },
  // -------------------------------------------------------------------------------------------------------------- your feet
  step_plank: (K) => step(K, 'plank', 135, { long: 1.5, grit: 0.05 }),
  step_stone: (K) => step(K, 'stone', 430, { ms: 2.4, long: 0.6, grit: 0.16, gritF: 3200, low: 0.7, g: 0.8, body: 0.35 }),
  step_metal: (K) => step(K, 'sheet', 210, { ms: 1.8, long: 0.28, grit: 0.05, low: 0.5, sec: 0.5 }),
  step_outdoor(K) {
    // wet gravel: the stones shift under the heel, then under the ball; there is no knock in it at all
    const y = K.buf(0.45),
      gap = K.u(0.1, 0.13);
    for (const [t, v, n] of [
      [0, 1, 0.13],
      [gap, 0.75, 0.16],
    ]) {
      K.add(y, K.hit(K.lp(K.pink(0.12), 600), 0.004, 0.09), t, 1.3 * v);
      K.add(
        y,
        K.env(
          K.bp(
            K.dust(n, (u) => 3800 * (1 - u / n) + 200, 0.5),
            K.j(1500, 0.15),
            0.45,
          ),
          (u) => Math.sin(Math.PI * Math.min(1, u / n) ** 0.6),
        ),
        t,
        1.7 * v,
      );
      K.add(
        y,
        K.env(K.bp(K.dust(n, 700, 0.5), 3600, 0.6), (u) => 1 - u / n),
        t + 0.01,
        0.8 * v,
      );
    }
    return y;
  },
  step_soft: (K) => step(K, 'plank', 80, { ms: 7, long: 0.4, low: 0.5, g: 0.6 }),
  step_wet(K) {
    const y = step(K, 'plank', 95, { ms: 5, long: 0.4, g: 0.6 });
    return K.add(y, wet(K, 0.16, 0.4, 0.9));
  },
  step_water(K) {
    const o = K.stereo(0.6);
    K.place(
      o,
      K.env(
        K.bp(K.pink(0.4), (t) => 1700 * Math.exp(-t * 5) + 400, 0.7),
        shape(0.03, 0.3),
      ),
      0,
      0,
      1.4,
    );
    water(K, o, 16, (u) => 0.03 + 0.4 * u, [2, 9], 0.35, 0.4);
    return o;
  },
  // -------------------------------------------------------------------------------------------------------------- what you gain (tuned)
  // a cork, two swallows, and the warmth of it: root and fifth on a hammered string
  pickup_health(K, o = {}) {
    const out = K.stereo(1.5),
      f = o.root ?? 146.83;
    K.place(
      out,
      K.add(
        K.hit(
          K.sine(0.07, (t) => 380 + 5200 * t),
          0.001,
          0.05,
        ),
        K.hit(K.bp(K.white(0.03), 1400, 1), 0.0005, 0.02),
      ),
      0,
      0.1,
      0.9,
    );
    for (const t of [0.13, 0.26]) K.place(out, K.lp(wet(K, 0.09, 0.4, 0.8), 1100), t, 0, 0.9);
    for (const [k, t, p] of [
      [1, 0.12, -0.2],
      [1.5, 0.2, 0.2],
      [2, 0.28, 0],
    ])
      K.place(out, pluck(K, f * k, 1.1), t, p, 0.55);
    return out;
  },
  pickup_ammo(K, o = {}) {
    const out = K.stereo(0.9);
    K.place(out, cloth(K, 0.2, 1400, 0.8), 0, -0.1);
    scatter(
      K,
      out,
      7,
      (u) => 0.03 + u * 0.13,
      () => knock(K, 'brass', K.u(1700, 2600), { ms: 0.4, sec: 0.2, long: 0.25 }),
      { spread: 0.35, g: 0.6 },
    );
    K.place(out, knock(K, 'oak', 170, { ms: 3, sec: 0.2 }), 0.12, 0, 1.3);
    K.place(out, pluck(K, (o.root ?? 146.83) * 2, 0.5), 0.1, 0, 0.35);
    return out;
  },
  pickup_armor(K, o = {}) {
    const out = K.stereo(1);
    K.place(out, cloth(K, 0.34, 800, 1.4), 0, -0.2);
    K.place(out, knock(K, 'steel', 700, { ms: 0.8, sec: 0.25, long: 0.4 }), 0.2, 0.25, 0.7);
    K.place(out, knock(K, 'oak', 150, { ms: 4, sec: 0.25 }), 0.2, 0, 1.4);
    K.place(out, cloth(K, 0.15, 1500, 0.8), 0.3, 0.2);
    K.place(out, pluck(K, o.root ?? 146.83, 0.8), 0.18, 0, 0.5);
    return out;
  },
  // iron on its ring, and under it the bell, very small and very far off: it has noticed
  pickup_key(K, o = {}) {
    const out = K.stereo(3),
      r = o.root ?? 146.83;
    bounce(K, out, () => knock(K, 'steel', K.j(1180, 0.06), { ms: 0.4, sec: 0.7, long: 1.5, n: 5 }), { first: 0.13, keep: 0.8, times: 5, pan: -0.1, g: 0.6 });
    for (const [k, t] of [
      [1, 0.1],
      [1.5, 0.22],
      [2.378, 0.34],
    ])
      K.place(out, pluck(K, r * k, 1.8), t, 0, 0.5);
    K.place(out, K.lp(toll(K, r / 2, { ms: 8, sec: 2.6, T: 7, clap: 0 }), 700), 0.34, 0, 0.6);
    return out;
  },
  // the wall gives up something: the harbour's tune, four notes of it, on glass, and the air behind the wall
  secret(K, o = {}) {
    const out = K.stereo(3.4),
      r = (o.root ?? 146.83) * 2;
    for (const [i, k] of [1, 1.5, 1.782, 2.378].entries()) {
      const y = K.ring(
        K.tap(1.6),
        [
          [r * k, 2.2, 1],
          [r * k * 1.003, 2, 0.7],
          [r * k * 2.76, 0.7, 0.22],
          [r * k * 5.4, 0.25, 0.1],
        ],
        2.6,
      );
      K.place(out, y, i * 0.17, -0.5 + i * 0.33, 0.55);
    }
    K.place(out, K.env(K.bp(K.pink(2.4), 420, 0.8), shape(0.7, 1.5)), 0, 0, 0.8);
    return out;
  },
  // -------------------------------------------------------------------------------------------------------------- the harbour's own
  creak(K) {
    const n = K.u(0.5, 1.1),
      a = K.u(16, 40);
    return creak(
      K,
      n,
      curve([
        [0, a],
        [n * 0.5, a * K.u(1.6, 3)],
        [n, a * 0.6],
      ]),
      'oak',
      K.u(120, 260),
      { g: 0.9, rough: 0.25, long: 0.9 },
    );
  },
  water_lap(K) {
    const o = K.stereo(1.8);
    K.place(
      o,
      K.env(
        K.lp(K.pink(1.4), (t) => 350 + 1500 * Math.exp(-((t - 0.3) ** 2) * 30), 0.7),
        (t) => Math.sin(Math.PI * Math.min(1, t / 1.4)) ** 2,
      ),
      0,
      0,
      1.2,
    );
    water(K, o, 34, (u) => 0.25 + 1.1 * u, [3, 20], 0.35, 0.6);
    K.place(o, push(K, 90, 60, 0.12, 0.5), 0.3);
    return o;
  },
  gull_cry(K) {
    // a throat too, only small: it breaks upward and falls away laughing
    const y = K.buf(2.2);
    let t = 0;
    for (const [n, f] of [
      [0.42, 1],
      [0.24, 1.08],
      [0.2, 1.04],
      [0.18, 0.98],
      [0.16, 0.9],
    ]) {
      const b = K.j(880, 0.04) * f;
      const v = voice(K, n, {
        f: curve(
          [
            [0, b * 0.72],
            [n * 0.25, b * 1.3],
            [n * 0.6, b * 1.12],
            [n, b * 0.7],
          ],
          true,
        ),
        g: shape(0.02, n),
        path: [
          [0, 'e'],
          [n * 0.4, 'a'],
          [n, 'e'],
        ],
        rough: 0.5,
        sub: 0.25,
        breath: 0.25,
        size: 0.52,
        press: 0.45,
        drive: 2,
      });
      K.add(y, v, t, 0.7);
      t += n + K.u(0.05, 0.09);
    }
    return y;
  },
  heartbeat(K) {
    const y = K.buf(0.6);
    K.add(y, push(K, 74, 40, 0.16, 1.2));
    K.add(y, push(K, 64, 36, 0.2, 0.8), 0.2);
    K.add(y, K.hit(K.lp(K.pink(0.1), 220), 0.004, 0.08), 0, 1.4);
    return y;
  },
};
/** a hammered string over a wooden box: the harbour's own voice for anything you gain */
function pluck(K, f, sec) {
  f *= K.u(0.997, 1.003);
  const y = K.ring(
    K.tap(1.1, 1),
    [1, 2, 3, 4, 5, 6, 7].flatMap((k, i) => [
      [f * k * (1 + 0.0004 * k * k), sec / (1 + i * 0.55), 1 / (1 + i * 0.9)],
      [f * k * 1.0022, (sec * 0.8) / (1 + i * 0.55), 0.5 / (1 + i)],
    ]),
    sec + 0.1,
  );
  // an old upright with the lid down: felt, a loose string, the box answering
  const z = K.lp(y, (t) => 700 + 2600 * Math.exp(-t * 7), 0.6);
  K.add(z, knock(K, 'oak', 200, { ms: 2.4, sec: 0.16 }), 0, 0.7);
  return K.add(z, K.hit(K.bp(K.pink(0.05), 1600, 0.8), 0.001, 0.04), 0, 0.5);
}
export { pluck, step, bubble };
