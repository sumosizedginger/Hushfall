// THE FOUNDRY, third round (2026-12-28). The owner on the second: "Part of it is you are simulating voices, no, we need noises that do what is needed."
// So nothing in here has a mouth. Each sound begins from what it must tell the player in the middle of a fight, and is made of whatever says that
// hardest: metal dragged, wood that rattles faster and faster, skin that tears, a weight that lands. `why` is that job in words.
import { curve } from './dsp.js';
import { knock, modesOf, push, blast } from './matter.js';
import { tear, burst, slime, slap, suck } from './flesh.js';

/** every part is brought to one height first, so the number beside it is really how loud it is in the mix */
export const mix = (K, sec, ...parts) => {
  const y = K.buf(sec);
  for (const [x, at = 0, g = 1] of parts) {
    let m = 1e-9;
    for (const v of x) m = Math.max(m, Math.abs(v));
    K.add(y, x, at, g / m);
  }
  return y;
};

/**
 * metal dragged over metal: the edge grips the plate, bends it, slips, grips again. The plate's own notes decide when it slips, so it shrieks, groans and
 * jumps between them by itself. speed(t), force(t)
 */
export function drag(K, sec, modes, { speed, force, grip = 14 }) {
  const n = K.n(sec),
    out = new Float32Array(n),
    M = modes.length,
    x = new Float64Array(M),
    v = new Float64Array(M),
    c = new Float64Array(M),
    s = new Float64Array(M),
    r = new Float64Array(M),
    uneven = K.drift(sec, 0.011),
    slow = K.drift(sec, 0.06);
  modes.forEach(([f, T], i) => {
    const w = (6.28318 * f) / K.sr;
    c[i] = Math.cos(w);
    s[i] = Math.sin(w);
    r[i] = Math.exp(-6.9 / (T * K.sr));
  });
  const E = Math.sqrt(2 * grip);
  for (let i = 0; i < n; i++) {
    const t = i / K.sr;
    let sum = 0;
    for (let k = 0; k < M; k++) sum += v[k] * modes[k][2];
    const d = speed(t) * (1 + 0.35 * uneven[i] + 0.25 * slow[i]) - sum,
      F = force(t) * E * d * Math.exp(-grip * d * d + 0.5) * (1 + 0.15 * (K.r() * 2 - 1));
    for (let k = 0; k < M; k++) {
      const a = v[k] + F * modes[k][2] * 0.16,
        b = x[k];
      v[k] = Math.max(-4, Math.min(4, r[k] * (a * c[k] - b * s[k])));
      x[k] = r[k] * (a * s[k] + b * c[k]);
    }
    out[i] = sum + 0.12 * F;
  }
  return K.hp(out, 90);
}
/** a ratchet: knocks that come faster and faster until they are a growl */
export function rattle(K, sec, from, to, make, bend = 2) {
  const y = K.buf(sec + 0.15);
  let t = 0,
    i = 0;
  while (t < sec) {
    const u = t / sec;
    K.add(y, make(u, i++), t, 0.35 + 0.65 * u);
    t += K.j(1 / (from * (to / from) ** (u ** (1 / bend))), 0.1);
  }
  return y;
}
/** everything stops dead: what a body does to its own noise when it hits the floor */
export const choke = (K, x, at, over = 0.012) => K.env(x, (t) => (t < at ? 1 : Math.max(0, 1 - (t - at) / over)));
export const thud = (K, f = 95, g = 1) => push(K, f, f * 0.42, 0.22, g);

export const THIRD = {
  gaunt_screech: {
    why: "It has seen you and it's fast. Look up, now.",
    1: [
      'Hook on iron',
      (K) => {
        const plate = modesOf(K, 'sheet', K.j(330, 0.08), { n: 12, long: 0.7 }).filter((m) => m[0] < 4200),
          v = curve([
            [0, 0.22],
            [0.08, 0.3],
            [0.34, 0.52],
            [0.46, 0.25],
          ]),
          x = drag(K, 0.5, plate, { speed: v, force: (t) => 3.2 * Math.min(1, t / 0.012) * (t < 0.42 ? 1 : 0.2) });
        return mix(
          K,
          0.85,
          [K.sat(K.lp(x, 5200), 1.6), 0, 1],
          [knock(K, 'sheet', 210, { ms: 0.8, sec: 0.35 }), 0, 0.7],
          [knock(K, 'iron', 128, { ms: 1.2, sec: 0.4, long: 0.4 }), 0.43, 0.6],
          [thud(K, 120), 0.43, 0.3],
        );
      },
    ],
    2: [
      'The rattle',
      (K) => {
        const f = K.j(410, 0.08),
          r = rattle(K, 0.52, 11, 85, (u, i) => knock(K, i % 3 ? 'bone' : 'plank', f * (1 + 0.5 * u) * (i % 2 ? 1 : 0.84), { ms: 0.7, sec: 0.07 }));
        return mix(K, 0.95, [r, 0, 1], [knock(K, 'oak', 118, { ms: 1.2, sec: 0.3 }), 0.54, 0.7], [thud(K, 105), 0.54, 0.35]);
      },
    ],
    3: [
      'Cable snap',
      (K) => {
        // a loaded wire lets go: the crack, then the length of it whipping past
        const wire = K.ring(
          K.tap(0.35, 1, 0.4),
          Array.from({ length: 16 }, (_, i) => [K.j(96 * (i + 1) * Math.sqrt(1 + 0.004 * (i + 1) ** 2), 0.004), 0.7 / (1 + i * 0.16), 1 / (1 + i * 0.09)]),
          0.8,
        );
        const whip = K.env(
          K.bp(
            K.pink(0.42),
            curve(
              [
                [0, 500],
                [0.2, 3100],
                [0.42, 420],
              ],
              true,
            ),
            1.6,
          ),
          (t) => Math.sin(Math.PI * Math.min(1, t / 0.42)) ** 2.4,
        );
        return mix(
          K,
          0.95,
          [blast(K, 0.12, { T: 0.6, body: 0.05, top: 7000 }), 0, 1],
          [wire, 0.002, 0.95],
          [whip, 0.05, 0.75],
          [knock(K, 'sheet', 190, { ms: 1, sec: 0.4 }), 0.27, 0.8],
          [thud(K, 140), 0.27, 0.35],
        );
      },
    ],
  },
  ringer_die: {
    why: "That one's down. Next. (His bell hits the floor just after, as it does now.)",
    1: [
      'Dropped',
      (K) =>
        mix(
          K,
          0.95,
          [K.hp(slap(K, { kg: 3, wet: 0.9 }), 260), 0, 1],
          [rattle(K, 0.05, 60, 60, () => knock(K, 'bone', K.u(300, 620), { ms: 0.8, sec: 0.06 })), 0.012, 1],
          [knock(K, 'plank', 105, { ms: 4, sec: 0.35, long: 1.5 }), 0.3, 0.75],
          [thud(K, 98), 0.3, 0.5],
          [slap(K, { kg: 40, wet: 0.35 }), 0.3, 0.7],
          [knock(K, 'plank', 150, { ms: 2.5, sec: 0.2 }), 0.42, 0.35],
        ),
    ],
    2: [
      'Cut strings',
      (K) => {
        const links = K.buf(0.5);
        for (let i = 0; i < 12; i++) K.add(links, knock(K, 'steel', K.u(700, 1900), { ms: 0.5, sec: 0.12, long: 0.35 }), 0.4 * K.r() ** 0.8, K.u(0.2, 0.8));
        return mix(
          K,
          1,
          [choke(K, knock(K, 'iron', 175, { ms: 1.2, sec: 0.4 }), 0.07), 0, 1],
          [slap(K, { kg: 4, wet: 0.5 }), 0, 0.6],
          [links, 0.05, 0.6],
          [thud(K, 90), 0.36, 0.5],
          [knock(K, 'oak', 92, { ms: 4, sec: 0.4 }), 0.36, 0.8],
        );
      },
    ],
    3: [
      'Torn loose',
      (K) =>
        mix(
          K,
          1,
          [tear(K, 0.2, { fibres: 900, f: 1000, wet: 0.6 }), 0, 1.6],
          [thud(K, 150), 0, 0.35],
          [suck(K, 0.16, { from: 420, to: 150 }), 0.12, 0.8],
          [thud(K, 92), 0.37, 0.45],
          [slap(K, { kg: 45, wet: 0.8 }), 0.37, 0.9],
        ),
    ],
  },
  pod_burst: {
    why: 'Something just got out, over there.',
    1: [
      'Pressure',
      (K) =>
        K.sat(
          mix(
            K,
            1.2,
            [tear(K, 0.1, { fibres: 260, f: 1500, pull: 1.2 }), 0, 0.85],
            [burst(K, 0.7, { litres: 80, open: 0.022 }), 0.075, 1],
            [slime(K, 0.6, 90, (u) => 0.6 * u ** 1.8), 0.13, 0.8],
            [slap(K, { kg: 6 }), 0.42, 0.5],
            [slap(K, { kg: 2 }), 0.57, 0.3],
          ),
          1.5,
        ),
    ],
    2: [
      'The rip',
      (K) =>
        mix(
          K,
          1.3,
          [tear(K, 0.46, { fibres: 1300, f: 1250, to: 0.25, wet: 0.7, pull: 2.2 }), 0, 1.7],
          [suck(K, 0.2, { from: 140, to: 480 }), 0.34, 0.6],
          [burst(K, 0.4, { litres: 25, hole: 400, open: 0.03 }), 0.45, 0.75],
          [slap(K, { kg: 30, wet: 1 }), 0.62, 0.85],
          [thud(K, 88), 0.62, 0.4],
        ),
    ],
    3: [
      'It drops out',
      (K) =>
        mix(
          K,
          1.35,
          [suck(K, 0.26, { from: 120, to: 560 }), 0, 1.1],
          [choke(K, knock(K, 'sheet', 160, { ms: 0.7, sec: 0.3 }), 0.12, 0.05), 0.25, 0.55],
          [burst(K, 0.3, { litres: 15, hole: 300, open: 0.018 }), 0.25, 0.8],
          [thud(K, 82), 0.5, 0.45],
          [slap(K, { kg: 60, wet: 1 }), 0.5, 1],
          [rattle(K, 0.24, 14, 32, () => knock(K, 'bone', K.u(240, 420), { ms: 1, sec: 0.06 })), 0.66, 0.4],
        ),
    ],
  },
};
