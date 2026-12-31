// THE LIT WINDOW OVER THE PORCH OF SIGNAL HOUSE (level 7), the first thing one sees of her. It was a sheet of light with black paper on it; inside the house she was sculpted
// already, and the owner saw both on the way up: "Updated one of the models for the radio, but not the other....". So there is a room behind it now: warm boards, her
// lamp, a desk, the same set and the same tea as at her listening post (listening.js). She herself is the one Operator there is (signalview.js): she stands at this glass
// until you are in the house. Drawn only.
//
// Its space: the glass is z = 0, whoever looks in stands at +z, y = 0 is the floor she stands on, x = 0 the middle of the window.
import { chance } from './props_quay.js';
import { lamp, mike, morse, tea, wireless } from './listening.js';
import { GLASS } from './operator.js';

/** one looks up at it from fourteen metres: what is in the room, and she, are a fifth larger than life, or she is a hat over a sill */
const BIG = 1.24,
  LOW = -0.12;
export const PORCH = Object.freeze({
  big: BIG,
  w: 3.1,
  sill: 0.78,
  h: 2.08,
  arch: 0.45,
  deep: 1.68,
  top: 3.2,
  desk: 0.93,
  her: [-0.5, LOW, -GLASS * BIG],
  lamp: [0.02, 2.5, -0.95],
});
const IRON = 0x3c4350,
  { w, sill, h, arch, deep, top, desk } = PORCH,
  /** how high the glass is over the floor at `x` */
  over = (x) => sill + h - arch + arch * Math.sqrt(Math.max(0, 1 - (x / (w / 2)) ** 2));

/** from where to where the boards of the front leave the window free at `x`, or null: beside it */
export const holeAt = (x) => (Math.abs(x) > w / 2 - 0.1 ? null : [sill, over(Math.max(0, Math.abs(x) - 0.26)) - 0.02]);

/** the lamp's light on the boards: they shine by themselves, for the light of the yard does not come in here */
const warm = (x, y, i) => {
  const d = Math.hypot(x - PORCH.lamp[0], (y - PORCH.lamp[1]) * 0.9),
    k = (0.1 + 0.8 * Math.exp(-(d ** 2) / 1.1)) * (0.8 + 0.34 * chance(i, 8));
  return [1.0 * k, 0.5 * k, 0.15 * k];
};

export function porchWindow(k) {
  const at = k.at.clone(),
    // (in the room's own measure, BIG)
    put = (p, r = [0, 0, 0], s = 1) => {
      k.place([p[0] * BIG, p[1] * BIG + LOW, p[2] * BIG], r, BIG * s);
      k.at.premultiply(at);
    };
  // the room: its back in upright boards, a ceiling, two ends
  for (let i = 0; i < 18; i++) {
    const x = -w / 2 - 0.36 + (i + 0.5) * 0.23;
    k.sheet(
      'glow',
      1,
      14,
      (u, v) => [x + (u - 0.5) * 0.216, v * top, -deep],
      (u, v) => warm(x, v * top, i),
    );
  }
  k.box('plain', w + 0.8, top, 0.02, 0x2a1810, [0, top / 2, -deep - 0.03]);
  k.sheet(
    'glow',
    16,
    8,
    (u, v) => [(u - 0.5) * (w + 0.7), top, -deep * v],
    (u, v) => warm((u - 0.5) * w, top + 0.5 * Math.abs(v - 0.5), Math.floor(v * 7)).map((c) => c * 0.55),
  );
  for (const s of [-1, 1])
    k.sheet(
      'glow',
      6,
      10,
      (u, v) => [s * (w / 2 + 0.34), v * top, -deep * u],
      (u, v) => warm(s * 1.9, v * top, Math.floor(u * 6)).map((c) => c * 0.8),
    );
  // on the back wall: a chart of the coast, a shelf with a row of log books, a clock
  put([0, 0, 0]);
  const back = -deep / BIG;
  k.box('plain', 0.7, 0.5, 0.02, 0xd8c89a, [-0.88, 1.92, back + 0.03]);
  for (let i = 0; i < 5; i++) k.bar('plain', [-1.18 + i * 0.13, 2.14, back + 0.05], [-1.12 + i * 0.13, 1.71, back + 0.05], 0.005, 0x8a7450);
  k.bar('plain', [-1.16, 1.82, back + 0.05], [-0.6, 1.98, back + 0.05], 0.012, 0xb02a20);
  k.box('wood', 0.8, 0.04, 0.2, [0.62, 0.42, 0.28], [0.86, 1.86, back + 0.12]);
  for (let i = 0; i < 9; i++) {
    const t = 0.2 + 0.07 * chance(i, 12),
      cloth = [0x7a2e2e, 0x2c5a4a, 0x3a4668, 0xa8803a][Math.floor(chance(i, 13) * 4)];
    k.box('plain', 0.062, t, 0.14, cloth, [0.54 + i * 0.073, 1.88 + t / 2, back + 0.12], [0, 0, i === 8 ? -0.2 : 0]);
  }
  // the desk under the glass; the set stands where she can reach it, turned to whoever comes up the path
  k.box('wood', (w + 0.5) / BIG, 0.05, 0.36, [0.86, 0.58, 0.36], [0, desk - 0.025, -0.36]);
  k.box('wood', 0.8, 0.05, 0.6, [0.8, 0.54, 0.34], [0.98, desk - 0.025, -0.52]);
  put([0.72, desk, -0.42], [0, -0.16, 0], 0.8); // (its horn under the arch)
  wireless(k);
  put([-0.02, desk, -0.17], [0, 2.8, 0]);
  morse(k);
  put([0.06, desk, -0.32], [0, 2.9, 0]);
  mike(k);
  put([-1.06, desk, -0.24]);
  tea(k);
  put([0, 0, 0]);
  lamp(k, [PORCH.lamp[0] / BIG, (PORCH.lamp[1] - LOW) / BIG, PORCH.lamp[2] / BIG], (top - LOW) / BIG);
  k.at.copy(at);
  // iron round the glass, its bars, the stone under it
  const rim = Array.from({ length: 25 }, (_, i) => {
    const x = (i / 24 - 0.5) * w;
    return [x, over(x), 0.08];
  });
  k.tube('plain', [[-w / 2, sill, 0.08], [-w / 2, sill + 0.9, 0.08], ...rim, [w / 2, sill + 0.9, 0.08], [w / 2, sill, 0.08]], 0.085, IRON, 60, 8); // prettier-ignore
  k.box('plain', w + 0.5, 0.14, 0.36, 0x6a6470, [0, sill - 0.06, 0.12]);
  for (const x of [-1.05, 0.12]) k.bar('plain', [x, sill, 0.06], [x, over(x), 0.06], 0.04, IRON);
  k.bar('plain', [-w / 2, sill + h - arch - 0.02, 0.06], [w / 2, sill + h - arch - 0.02, 0.06], 0.04, IRON);
  // the wall round the glass is thick: its inside, so that nobody looks past the boards
  k.sheet(
    'plain',
    40,
    1,
    (u, v) => {
      const x = (u - 0.5) * (w + 0.02);
      return [x, over(x) + 0.05 * v, -0.2 * v + 0.05];
    },
    0x4a3020,
  );
  k.sheet(
    'plain',
    40,
    1,
    (u, v) => {
      const x = (u - 0.5) * (w + 0.7);
      return [x, Math.abs(x) > w / 2 ? sill + (top - sill) * v : over(x) + (top - over(x)) * v, -0.19];
    },
    0x3a2418,
  );
}
