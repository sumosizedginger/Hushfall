// THE FOUNDRY, guns. A shot is four things in order and each gun is told apart by all four: the lock (metal on metal, a hair before), the blast (one
// jump of pressure and torn air), the gun itself ringing from it, and the push in the chest. The place it is fired in is not here: the room gives that.
import { knock, modesOf, blast, push, cloth, bubble, fire, scatter } from './matter.js';

/** lays the four over each other and holds them down so they fill the speaker together */
function shot(K, sec, { lock, T, body, top, low, hot = 1, k = 3, ring = [], pushes = [], late = 0.0022, make = 1.5, thr = 0.22, tail = 1, extra }) {
  const y = K.buf(sec);
  if (lock) K.add(y, lock(), 0);
  K.add(y, blast(K, Math.min(sec, body * 6), { T, body, top, low, hot, k }), late, 0.8);
  for (const p of pushes) K.add(y, push(K, ...p), late);
  K.sat(y, 1.5);
  const exc = blast(K, 0.03, { T: T * 0.6, body: 0.01, top: 8000 });
  let sum = 0;
  for (const v of exc) sum += Math.abs(v);
  for (let i = 0; i < exc.length; i++) exc[i] *= 2 / sum;
  for (const m of ring) K.add(y, K.ring(exc, m, Math.min(sec, 1)), late);
  K.squash(y, { thr, ratio: 3.2, att: 0.006, rel: 0.16, make });
  extra?.(y);
  const o = K.wide(y, 0.16, 9);
  // the shot leaves, and the air it tore rolls away in every direction: low, ragged, never the same in the two ears
  for (const c of o) {
    const rag = K.drift(sec, 0.028),
      roll = K.lp(
        K.lp(K.white(sec), (t) => 260 + 2300 * Math.exp(-t * 9), 0.7),
        2600,
      );
    for (let i = 0; i < roll.length; i++) roll[i] *= 0.6 + 0.6 * rag[i];
    K.add(
      c,
      K.env(roll, (t) => Math.min(1, t / 0.012) * Math.exp((-5.2 * t) / (sec * 0.8))),
      late,
      0.62 * tail,
    );
  }
  return o;
}
/** a small steel part meeting another: two hard taps on one little bar, because nothing seats in one go */
const clack = (K, f, g = 1, stuff = 'steel', gap = 0.011) => {
  const y = K.buf(0.3);
  // (a gun is not a bar: the same part has a plate and a frame behind it, and those are what makes it heavy)
  K.add(y, knock(K, stuff, K.j(f), { ms: 0.35, sec: 0.2, long: 0.22 }), 0, g * 0.6);
  K.add(y, knock(K, stuff, K.j(f * 0.71), { ms: 0.7, sec: 0.2, long: 0.25 }), gap, g * 0.8);
  K.add(y, knock(K, 'sheet', K.j(f * 0.37), { ms: 0.8, sec: 0.2, long: 0.09, n: 26 }), gap, g * 0.9);
  K.add(y, knock(K, 'oak', K.j(210), { ms: 2.4, sec: 0.12, long: 0.5 }), gap, g * 1.1); // (the stock and the hands behind it)
  K.add(y, K.hit(K.hp(K.white(0.03), 2200), 0.0004, 0.014), 0, g * 0.8);
  K.add(y, K.hit(K.hp(K.white(0.05), 1800), 0.0006, 0.03), gap, g * 0.8);
  for (let i = 0; i < 3; i++) K.add(y, knock(K, stuff, K.j(f * 1.6, 0.2), { ms: 0.2, sec: 0.09, long: 0.15 }), gap + K.u(0.015, 0.07), g * 0.16); // (what is loose in it)
  return y;
};
/** metal sliding in metal: fine grit, then a stop */
const slide = (K, sec, f0, f1, g = 1) => {
  const x = K.dust(sec, 2600, 0.2),
    y = K.ring(x, modesOf(K, 'steel', 1900, { long: 0.1 }), sec);
  K.add(
    y,
    K.bp(K.white(sec), (t) => f0 + (f1 - f0) * (t / sec), 1.6),
    0,
    0.5,
  );
  return K.env(y, (t) => g * 0.8 * Math.sin(Math.PI * Math.min(1, t / sec)) ** 0.7);
};

export const GUNS = {
  // a fat brass signal pistol: a bark with a hollow brass throat, then the flare itself tearing away and spitting
  flare_fire(K) {
    return shot(K, 1.1, {
      lock: () => clack(K, 2300, 0.25),
      T: 1.5,
      body: 0.11,
      top: 7000,
      low: 320,
      k: 3.4,
      ring: [modesOf(K, 'brass', K.j(620), { long: 0.5, n: 5 }).map(([a, b, c]) => [a, b, c * 0.5])],
      pushes: [
        [190, 52, 0.2, 0.9],
        [88, 40, 0.3, 0.5],
      ],
      extra: (y) => {
        const s = fire(K, 0.95, 0.5, 90),
          w = K.bp(K.white(0.95), (t) => 3300 * Math.exp(-t * 2.4) + 500, 1.4);
        K.add(
          y,
          K.env(s, (t) => Math.min(1, t / 0.04) * Math.exp(-t * 4.2)),
          0.05,
          0.55,
        );
        K.add(
          y,
          K.env(w, (t) => Math.min(1, t / 0.03) * Math.exp(-t * 5)),
          0.045,
          0.3,
        );
      },
    });
  },
  // both hands and the shoulder: a wall of air, long barrels that hum after, and no echo of its own (the quay has one)
  scatter_fire(K) {
    return shot(K, 1.9, {
      lock: () => clack(K, 1700, 0.5),
      T: 2.8,
      tail: 1.5,
      body: 0.2,
      top: 9500,
      low: 210,
      hot: 1.15,
      k: 4.6,
      make: 1.7,
      ring: [modesOf(K, 'steel', K.j(395), { long: 0.8 }).map(([a, b, c]) => [a, b, c * 0.42]), modesOf(K, 'oak', 170).map(([a, b, c]) => [a, b, c * 0.7])],
      pushes: [
        [150, 44, 0.3, 1.15],
        [70, 31, 0.5, 0.9],
      ],
    });
  },
  // compressed air and a steel pin: it should sound like work, not like war
  rivet_fire(K) {
    const y = K.buf(0.42);
    // the hammer inside meets the anvil: that is the sound you know it by
    K.add(y, knock(K, 'steel', K.j(1850, 0.04), { ms: 0.18, sec: 0.25, long: 0.7 }), 0, 1.5);
    K.add(y, knock(K, 'sheet', K.j(860, 0.05), { ms: 0.25, sec: 0.2, long: 0.16, n: 20 }), 0, 1.3);
    K.add(y, blast(K, 0.09, { T: 0.5, body: 0.022, top: 7500, low: 700, k: 2.6 }), 0, 0.62);
    K.add(y, knock(K, 'steel', K.j(1240, 0.04), { ms: 0.25, sec: 0.2, long: 0.45 }), 0.001, 0.75);
    K.add(y, knock(K, 'iron', K.j(330, 0.05), { ms: 0.9, sec: 0.25, long: 0.18 }), 0.003, 0.9);
    K.add(y, push(K, 230, 78, 0.075, 0.95), 0.001);
    K.add(y, K.hit(K.hp(K.white(0.05), 2300), 0.0004, 0.035), 0, 1.1);
    K.add(y, knock(K, 'steel', K.j(2900, 0.05), { ms: 0.15, sec: 0.2, long: 0.5 }), 0.012, 0.5); // (the pin rebounds)
    K.add(
      y,
      K.hit(
        K.bp(K.white(0.2), (t) => 5600 - 14000 * t, 0.7),
        0.004,
        0.17,
      ),
      0.02,
      0.75,
    ); // the valve breathing out
    K.squash(y, { thr: 0.3, ratio: 3, make: 1.3 });
    return K.wide(y, 0.12, 5);
  },
  carbine_fire(K) {
    return shot(K, 0.75, {
      lock: () => clack(K, 2900, 0.35),
      T: 0.9,
      body: 0.085,
      top: 10500,
      low: 380,
      k: 4,
      ring: [modesOf(K, 'steel', K.j(780), { long: 0.4 }).map(([a, b, c]) => [a, b, c * 0.5])],
      pushes: [
        [210, 62, 0.13, 1],
        [96, 45, 0.18, 0.5],
      ],
      extra: (y) => K.add(y, clack(K, 1500, 0.32), 0.055),
    });
  },
  // a whaling gun: the deepest push of all, a crack over it, and forty metres of line leaving the reel
  harpoon_fire(K) {
    return shot(K, 2.1, {
      tail: 1.4,
      lock: () => clack(K, 1300, 0.4),
      T: 3.6,
      body: 0.16,
      top: 9000,
      low: 180,
      k: 4,
      make: 1.6,
      ring: [
        modesOf(K, 'iron', K.j(240), { long: 0.8, n: 12 }).map(([a, b, c]) => [a, b, c * 0.3]),
        modesOf(K, 'steel', K.j(1500), { long: 1.3 }).map(([a, b, c]) => [a, b, c * 0.12]),
      ],
      pushes: [
        [135, 36, 0.42, 1.2],
        [62, 27, 0.6, 0.9],
      ],
      extra: (y) => {
        const n = 0.62,
          line = K.dust(n, (t) => 190 + 900 * Math.exp(-t * 3.6), 0.4);
        const reel = K.ring(line, [...modesOf(K, 'brass', 940, { long: 0.12 }), ...modesOf(K, 'oak', 320, { long: 0.4 })], n + 0.1);
        K.add(
          y,
          K.env(reel, (t) => Math.min(1, t / 0.05) * Math.max(0, 1 - t / (n + 0.1)) ** 1.6),
          0.07,
          0.6,
        );
      },
    });
  },
  harpoon_cycle(K) {
    const o = K.stereo(0.75);
    K.place(o, clack(K, 1150, 1), 0, 0.15);
    K.place(o, slide(K, 0.13, 1400, 700, 0.6), 0.03, 0.15);
    for (let i = 0; i < 9; i++) K.place(o, knock(K, 'steel', K.j(1650, 0.04), { ms: 0.3, sec: 0.07, long: 0.12 }), 0.2 + i * 0.021, 0.3, 0.32); // the pawl
    K.place(o, slide(K, 0.1, 700, 1500, 0.7), 0.4, 0.1);
    K.place(o, clack(K, 840, 1.35, 'iron', 0.016), 0.5, 0.1);
    return o;
  },
  // lightning is not a note: it is the air tearing at random, over a hum that sags when the arc bites
  arc_fire(K) {
    const n = 0.26,
      f = K.j(100, 0.03),
      y = K.buf(n);
    const spit = K.dust(n, (t) => 1500 * Math.exp(-t * 15) + 120, 0.2);
    K.add(y, K.bp(spit, K.u(2600, 3600), 0.6), 0, 3.4);
    K.add(y, K.hp(spit, 4000), 0, 0.7);
    const hum = K.buf(n);
    for (let i = 0; i < hum.length; i++) {
      const p = (i / K.sr) * f;
      hum[i] = Math.tanh(6 * Math.sin(6.283 * p) + 3 * (K.r() - 0.5)) * 0.5; // mains, clipped flat by a hot bulb
    }
    K.add(y, K.hit(K.lp(hum, 1900), 0.001, 0.2), 0, 0.62);
    K.add(y, push(K, 160, 62, 0.07, 0.6));
    K.add(y, blast(K, 0.03, { T: 0.3, body: 0.012, top: 12000, low: 1500 }), 0, 0.4);
    K.squash(K.sat(y, 1.8), { thr: 0.3, ratio: 2.5, make: 1.2 });
    return K.wide(y, 0.25, 6);
  },
  arc_bolt(K) {
    const n = 1.25,
      y = K.buf(n);
    K.add(y, blast(K, 0.5, { T: 2.2, body: 0.12, top: 13000, low: 420, k: 5 }), 0, 0.75);
    K.add(y, push(K, 170, 33, 0.5, 1.2));
    const tear = K.dust(n, (t) => 3800 * Math.exp(-t * 6) + 60 * Math.exp(-t * 2), 0.1);
    K.add(
      y,
      K.bp(tear, (t) => 4200 * Math.exp(-t * 2.4) + 900, 0.7),
      0,
      3.4,
    );
    const hum = K.buf(n);
    for (let i = 0; i < hum.length; i++) hum[i] = Math.tanh(7 * Math.sin((6.283 * 100 * i) / K.sr) + 4 * (K.r() - 0.5)) * Math.exp((-i / K.sr) * 4.5);
    K.add(
      y,
      K.lp(hum, (t) => 2600 * Math.exp(-t * 4) + 300),
      0,
      0.4,
    );
    K.add(y, knock(K, 'glass', 1650, { ms: 0.5, sec: 0.9, long: 1.6 }), 0.004, 0.22); // the globe ringing
    K.squash(K.sat(y, 1.7), { thr: 0.25, ratio: 3, make: 1.45 });
    return K.wide(y, 0.3, 16);
  },
  arc_charge(K) {
    const n = 1,
      y = K.buf(n);
    for (let i = 0; i < y.length; i++) {
      const t = i / K.sr,
        k = t / n;
      y[i] = Math.tanh((1 + 7 * k) * Math.sin(6.283 * 100 * t)) * 0.28 * k ** 0.7 + 0.05 * k * Math.sin(6.283 * (300 * t + 420 * t * t));
    }
    const z = K.lp(y, (t) => 300 + 3600 * (t / n) ** 2, 1.1);
    K.add(
      z,
      K.bp(
        K.dust(n, (t) => 20 + 700 * (t / n) ** 3, 0.1),
        3400,
        0.8,
      ),
      0,
      2.4,
    );
    K.add(z, knock(K, 'glass', 2100, { ms: 0.6, sec: 0.5, long: 0.5 }), 0, 0.1);
    return K.wide(
      K.env(z, (t) => Math.min(1, t / 0.05) * (t > n - 0.03 ? (n - t) / 0.03 : 1)),
      0.25,
      8,
    );
  },
  charge_full(K) {
    const y = K.buf(0.9);
    K.add(y, knock(K, 'glass', 1318, { ms: 0.7, sec: 0.8, long: 1.5, n: 3 }), 0, 0.7);
    K.add(y, clack(K, 2300, 0.4));
    for (let i = 0; i < y.length; i++) y[i] += Math.tanh(8 * Math.sin((6.283 * 100 * i) / K.sr)) * 0.05 * Math.exp((-i / K.sr) * 5);
    return K.wide(y, 0.2, 8);
  },
  dry_click(K) {
    const y = K.buf(0.2);
    K.add(y, knock(K, 'steel', K.j(2500), { ms: 0.2, sec: 0.08, long: 0.12 }), 0, 0.8);
    K.add(y, knock(K, 'oak', K.j(420), { ms: 0.9, sec: 0.08, long: 0.4 }), 0.001, 0.7);
    K.add(y, knock(K, 'steel', K.j(1700), { ms: 0.4, sec: 0.08, long: 0.1 }), 0.05, 0.28); // the trigger coming back
    return y;
  },
  weapon_switch(K) {
    const o = K.stereo(0.5);
    K.place(o, cloth(K, 0.26, 1300, 0.9), 0, -0.2);
    K.place(o, clack(K, 1450, 0.45), 0.15, 0.2);
    K.place(o, knock(K, 'steel', 2200, { ms: 0.3, sec: 0.12, long: 0.16 }), 0.22, 0.3, 0.3);
    return o;
  },
  // an empty case on boards: it hops, and it is hollow
  case_drop(K) {
    const o = K.stereo(0.75);
    let t = 0,
      gap = K.u(0.11, 0.15),
      g = 1;
    for (let i = 0; i < 6; i++) {
      K.place(o, knock(K, 'brass', K.j(3100, 0.05), { ms: 0.2, sec: 0.25, long: 0.4, n: 3 }), t, 0.25 + i * 0.07, g * 0.7);
      K.place(o, knock(K, 'plank', K.j(300), { ms: 1.2, sec: 0.06 }), t, 0.25, g * 0.4);
      t += gap;
      gap *= K.u(0.55, 0.75);
      g *= 0.6;
    }
    return o;
  },
  // the slide of a pump gun: back with the husk, home with the round
  pump(K) {
    const o = K.stereo(0.5);
    K.place(o, slide(K, 0.075, 900, 1800, 0.8), 0, 0.1);
    K.place(o, clack(K, 1080, 1.05, 'iron'), 0.062, 0.15);
    K.place(o, slide(K, 0.08, 1700, 800, 0.8), 0.17, 0.1);
    K.place(o, clack(K, 860, 1.3, 'iron', 0.014), 0.245, 0.1);
    return o;
  },
  // the burst: a hard front, a push with nothing under it, a ball of fire that rolls, and embers down on wet boards
  flare_boom(K) {
    const n = 2,
      y = K.buf(n);
    K.add(y, blast(K, 1.4, { T: 7, body: 0.36, top: 8000, low: 130, hot: 1.1, k: 4.2 }), 0, 0.9);
    K.add(y, push(K, 105, 27, 0.75, 1.3));
    K.add(
      y,
      K.env(fire(K, 1.7, 1.6, 60), (t) => Math.min(1, t / 0.06) * Math.exp(-t * 2.4)),
      0.05,
      1.1,
    );
    K.squash(K.sat(y, 1.5), { thr: 0.22, ratio: 3.4, rel: 0.25, make: 1.6 });
    const o = K.wide(y, 0.35, 22);
    scatter(
      K,
      o,
      16,
      (u) => 0.25 + 1.4 * u ** 1.5,
      () => K.hit(K.bp(K.white(0.05), K.u(1500, 4200), 1.6), 0.001, K.u(0.015, 0.045)),
      { g: 0.35 },
    );
    return o;
  },
  // ---- by hand
  rl_cloth: (K) => cloth(K, 0.3, 1200, 0.8),
  rl_break(K) {
    const o = K.stereo(0.45);
    K.place(o, clack(K, 1250, 0.8), 0);
    K.place(o, slide(K, 0.12, 700, 1100, 0.35), 0.03);
    K.place(o, knock(K, 'steel', 390, { ms: 1.4, sec: 0.3, long: 0.7 }), 0.13, 0, 0.8);
    K.place(o, knock(K, 'oak', 170, { ms: 3, sec: 0.2 }), 0.13, 0, 0.8);
    return o;
  },
  rl_eject(K) {
    const o = K.stereo(0.35);
    K.place(o, slide(K, 0.06, 1600, 2600, 0.5), 0);
    K.place(o, knock(K, 'brass', 2700, { ms: 0.3, sec: 0.2, long: 0.3 }), 0.045, 0.1, 0.5);
    K.place(o, K.hit(K.bp(K.pink(0.16), 900, 1), 0.01, 0.14), 0.04, 0, 0.7); // the chamber lets its smoke go
    return o;
  },
  rl_shell(K) {
    const o = K.stereo(0.35);
    K.place(o, slide(K, 0.09, 700, 420, 0.7), 0);
    K.place(o, knock(K, 'plank', 260, { ms: 2, sec: 0.12 }), 0.08, 0, 0.7);
    K.place(o, knock(K, 'brass', 1900, { ms: 0.4, sec: 0.15, long: 0.18 }), 0.085, 0, 0.6);
    return o;
  },
  rl_shut(K) {
    const o = K.stereo(0.5);
    K.place(o, clack(K, 690, 1.5, 'iron', 0.009), 0);
    K.place(o, knock(K, 'steel', 395, { ms: 0.8, sec: 0.35, long: 0.8 }), 0.004, 0, 0.8);
    K.place(o, knock(K, 'oak', 150, { ms: 3, sec: 0.2 }), 0.004, 0, 1.2);
    return o;
  },
  rl_drum_off(K) {
    const o = K.stereo(0.45);
    K.place(o, clack(K, 1500, 0.8), 0, -0.1);
    K.place(o, slide(K, 0.1, 900, 1500, 0.5), 0.04, -0.1);
    scatter(
      K,
      o,
      7,
      (u) => 0.08 + u * 0.18,
      () => knock(K, 'steel', K.u(1700, 2600), { ms: 0.3, sec: 0.08, long: 0.12 }),
      { spread: 0.3, g: 0.45 },
    );
    return o;
  },
  rl_drum_on(K) {
    const o = K.stereo(0.45);
    scatter(
      K,
      o,
      6,
      (u) => u * 0.1,
      () => knock(K, 'steel', K.u(1700, 2600), { ms: 0.3, sec: 0.08, long: 0.12 }),
      { spread: 0.3, g: 0.4 },
    );
    K.place(o, clack(K, 760, 1.4, 'iron', 0.013), 0.09, 0);
    return o;
  },
  rl_slap(K) {
    const o = K.stereo(0.25);
    K.place(o, K.hit(K.lp(K.white(0.06), 2400), 0.001, 0.045), 0, 0, 0.8);
    K.place(o, clack(K, 1200, 0.9), 0.002);
    return o;
  },
  rl_crank(K) {
    const o = K.stereo(0.5);
    for (let i = 0; i < 7; i++)
      K.place(o, knock(K, 'steel', K.j(1350 + i * 25, 0.02), { ms: 0.4, sec: 0.1, long: 0.16 }), i * 0.045 * (1 + i * 0.04), 0.1, 0.5 + i * 0.05);
    K.place(o, clack(K, 900, 1.1), 0.35);
    return o;
  },
  // the spray of black water when something is hit in it
  splash_shot(K) {
    const o = K.stereo(0.6);
    K.place(
      o,
      K.hit(
        K.bp(K.white(0.4), (t) => 2600 * Math.exp(-t * 6) + 500, 0.6),
        0.002,
        0.35,
      ),
      0,
      0,
      0.8,
    );
    scatter(
      K,
      o,
      26,
      (u) => 0.02 + 0.45 * u ** 1.4,
      () => bubble(K, K.u(1.5, 6)),
      { g: 0.4 },
    );
    return o;
  },
};
export { shot, clack, slide };
