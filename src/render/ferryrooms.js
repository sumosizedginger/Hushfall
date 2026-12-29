// TWO SECRETS OF THE FERRY TERMINAL ANYBODY CAN SEE (2026-12-29, level 6): the one ticket window with its lamp still on (the glass and the bars drop, one climbs in over
// the counter), and the drain in the wall of the low quay, whose grating stands under water most of the time. Doors for levelmesh.js ROOMS, as in deadletters.js.
import * as THREE from 'three';
import { mergeStatic } from './merge.js';
import { HATCH, hatchKit, sign } from './deadletters.js';
import { Kit, chance } from './props_quay.js';

const OAK = 0x4e3422,
  BRASS = 0xc08a3a,
  IRON = 0x33363e,
  RUST = 0x7a4228,
  PAPER = 0xd8c89a;

/** the window: a counter one could step over, glass with a hole to talk through, brass bars, a blind half down; the sign over it still says OPEN */
export function ticketWindow(map, s, tex) {
  const { w, h, deep } = HATCH.ticket,
    base = hatchKit(map, s, tex),
    F = base.k,
    G = hatchKit(map, s, tex).k;
  G.box('wood', w, 0.62, 0.06, 0x7a5636, [0, 0.31, -deep]); // (the panel under the counter goes with it)
  G.box('glow', w - 0.06, h - 0.74, 0.02, (x, y) => [0.95 - 0.1 * Math.abs(x), 0.62 + 0.1 * y, 0.26 + 0.05 * y], [0, 0.66 + (h - 0.7) / 2, -deep - 0.03]);
  for (let i = 0; i < 7; i++) G.box('plain', 0.028, h - 0.7, 0.028, BRASS, [((i - 3) * w) / 7, 0.64 + (h - 0.7) / 2, -deep + 0.03]);
  G.box('plain', w, 0.05, 0.05, BRASS, [0, 1.42, -deep + 0.03]);
  G.add('plain', new THREE.TorusGeometry(0.13, 0.022, 6, 18), BRASS, [0, 1.18, -deep + 0.05]);
  G.box('plain', w - 0.04, 0.34, 0.012, 0x3a5a44, [0, h - 0.18, -deep + 0.012]); // the blind
  for (const u of [-1, 1]) F.box('wood', 0.16, h + 0.14, 0.13, OAK, [u * (w / 2 + 0.08), (h + 0.14) / 2, 0.05]);
  F.box('wood', w + 0.44, 0.18, 0.18, OAK, [0, h + 0.12, 0.07]);
  F.box('plain', w + 0.5, 0.04, 0.24, BRASS, [0, h + 0.23, 0.08]);
  F.box('plain', 1.06, 0.36, 0.05, 0x1c2a26, [0, h + 0.46, 0.08]);
  const [still, moving] = [F.group(), G.group()];
  sign(still, base, 'OPEN', 0xffd890, 0, h + 0.38, 0.112, 0.036, true);
  mergeStatic(moving);
  return { still, moving, up: -(h + 0.3) };
}
/** the clerk's side: rolls of tickets on a rack, a high stool, the drawer pulled out, and the list of who was to board */
export function ticketRoom(map, s, tex) {
  const { k } = hatchKit(map, s, tex),
    far = -map.cell * 2 + 0.05;
  for (let j = 0; j < 4; j++) {
    k.box('wood', 5.6, 0.04, 0.3, OAK, [0, 0.95 + j * 0.42, far + 0.17]);
    for (let i = 0; i < 26; i++) {
      const c = chance(i, j * 7 + 3);
      if (c < 0.18) continue;
      const col = [0xb8543a, 0xd8b050, 0x5a8a80, PAPER][Math.floor(c * 40) % 4];
      k.add('plain', new THREE.CylinderGeometry(0.075, 0.075, 0.1 + 0.12 * c, 10), col, [-2.65 + i * 0.212, 1.03 + j * 0.42 + 0.06 * c, far + 0.18]);
    }
  }
  k.box('plain', 1.3, 0.8, 0.02, PAPER, [-1.9, 1.75, far + 0.35]);
  for (let i = 0; i < 12; i++) k.box('plain', 0.95 - 0.3 * chance(i, 5), 0.018, 0.006, 0x4a3a34, [-1.95, 2.07 - i * 0.055, far + 0.363]);
  k.add('wood', new THREE.CylinderGeometry(0.19, 0.17, 0.07, 12), 0x8a6040, [1.5, 0.74, far + 1]);
  for (let i = 0; i < 4; i++) {
    const a = 0.8 + (i * Math.PI) / 2;
    k.bar('wood', [1.5 + 0.2 * Math.cos(a), 0, far + 1 + 0.2 * Math.sin(a)], [1.5 + 0.1 * Math.cos(a), 0.72, far + 1 + 0.1 * Math.sin(a)], 0.045, 0x6a4a30);
  }
  const g = k.group();
  for (const m of g.children) m.userData.dressing = true;
  return g;
}
/** the grating: rusted uprights in a stone ring, weed hung on them as high as the sea comes */
export function drainBars(map, s, tex) {
  const { w, h, deep } = HATCH.drain,
    F = hatchKit(map, s, tex).k,
    G = hatchKit(map, s, tex).k;
  for (let i = 0; i < 7; i++) G.box('plain', 0.05, h - 0.04, 0.05, i % 3 ? RUST : IRON, [((i - 3) * w) / 7, h / 2, -deep]);
  for (const y of [0.32, h * 0.62, h - 0.1]) G.box('plain', w, 0.08, 0.07, RUST, [0, y, -deep]);
  for (let i = 0; i < 12; i++)
    G.box('plain', 0.09, 0.2 + 0.4 * chance(i, 2), 0.03, i % 2 ? 0x3e5226 : 0x26402c, [((i + 0.5) / 12 - 0.5) * w, 0.9 * chance(i, 3) + 0.4, -deep + 0.05]);
  for (const u of [-1, 1])
    for (let i = 0; i < 4; i++) F.box('plain', 0.3, h / 4 - 0.03, 0.14, i % 2 ? 0x6a6a5e : 0x5c5e56, [u * (w / 2 + 0.15), (i + 0.5) * (h / 4), 0.05]);
  for (let i = 0; i < 6; i++)
    F.box('plain', (w + 0.6) / 6 - 0.03, 0.32, 0.16, i % 2 ? 0x66665a : 0x74746a, [((i + 0.5) / 6 - 0.5) * (w + 0.6), h + 0.16, 0.06]);
  const [still, moving] = [F.group(), G.group()];
  mergeStatic(moving);
  return { still, moving, up: h - 0.1 };
}
/** behind it: brick rings of a pipe that climbs, and at its end the lamp somebody carried in there and never came back for */
export function drainRoom(map, s, tex) {
  const { k } = hatchKit(map, s, tex),
    S = map.cell,
    foot = map.floor(...s.panel);
  s.cells.slice(0, 4).forEach(([x, z], i) => {
    const y = map.floor(x, z) - foot;
    for (const u of [-1, 1]) k.box('plain', 0.12, 2.3, 0.22, 0x4e4a46, [u * 0.93, y + 1.15, -S * (i + 1)]);
    k.box('plain', 1.98, 0.2, 0.22, 0x5a5650, [0, y + 2.3, -S * (i + 1)]);
    if (i !== 2) return;
    k.bar('plain', [0, y + 2.2, -S * 3], [0, y + 1.86, -S * 3], 0.02, IRON);
    k.add('glow', new THREE.CylinderGeometry(0.1, 0.13, 0.26, 8), 0xffc060, [0, y + 1.72, -S * 3]);
    k.add('plain', new THREE.ConeGeometry(0.17, 0.12, 8), IRON, [0, y + 1.9, -S * 3]);
  });
  const g = k.group();
  for (const m of g.children) m.userData.dressing = true;
  return g;
}

const LEATHER = [0x7a4a2c, 0x4e3226, 0x8a6a3e, 0x3e4a44, 0x6a2e2a, 0x9a8a68, 0x34384a];
/** one case standing or lying on a shelf, its straps, its corners, its handle to the front */
export function valise(k, x, y, w, h, d, f, s) {
  const c = LEATHER[Math.floor(chance(s, 1) * LEATHER.length)],
    z = f * (0.27 - d / 2),
    face = f * (0.27 + 0.006);
  k.box('plain', w, h, d, c, [x, y + h / 2, z], [0, 0.05 * (chance(s, 2) - 0.5), 0]);
  for (const u of [-1, 1]) {
    if (chance(s, 3) < 0.7) k.box('plain', 0.035, h + 0.012, 0.014, 0x2a1c14, [x + u * w * 0.28, y + h / 2, face]);
    for (const v of [0.05, 0.95]) k.box('plain', 0.055, 0.055, 0.016, BRASS, [x + u * (w / 2 - 0.03), y + h * v, face]);
  }
  k.box('plain', Math.min(0.16, w * 0.4), 0.025, 0.05, 0x1e1614, [x, y + h * 0.72, face + f * 0.02]);
  if (chance(s, 4) < 0.45) k.box('plain', 0.1, 0.075, 0.006, PAPER, [x + w * 0.12, y + h * 0.36, face + f * 0.004], [0, 0, 0.5 * (chance(s, 5) - 0.5)]); // where it was to go
}
/** two metres of the racks in the hall, everything they were allowed to bring on it: it goes over as the archive's stacks do (engine/topple.js), and is as big as one */
export function luggageStack(tex, seed = 0) {
  const k = new Kit(tex),
    H = 3.9,
    up = 0.74;
  k.shade = (x, y) => 0.68 + 0.32 * Math.min(1, y / 1.1);
  for (const x of [-0.97, 0.97]) for (const z of [-0.25, 0.25]) k.box('plain', 0.06, H - 0.3, 0.06, IRON, [x, (H - 0.3) / 2, z]); // prettier-ignore
  for (let i = 0; i < 5; i++) {
    const y = 0.14 + i * up;
    k.box('wood', 2, 0.05, 0.56, () => [0.62, 0.48, 0.34], [0, y - 0.025, 0]);
    for (const f of [1, -1]) {
      if (i < 4) k.box('plain', 1.96, 0.03, 0.03, BRASS, [0, y + 0.07, 0.285 * f]);
      for (let x = -0.92, n = 0; x < 0.72; n++) {
        const s = seed * 37 + i * 11 + n * 3 + (f > 0 ? 0 : 5),
          w = Math.min(0.94 - x, 0.3 + 0.42 * chance(s, 7)),
          h = 0.26 + 0.2 * chance(s, 8);
        if (chance(s, 11) > 0.14) {
          valise(k, x + w / 2, y + 0.012, w - 0.03, h, 0.25, f, s);
          if (h < 0.36 && chance(s, 9) < 0.7) valise(k, x + w / 2, y + h + 0.02, w * 0.8, 0.2, 0.22, f, s + 50);
        } else k.add('plain', new THREE.CylinderGeometry(0.13, 0.13, 0.2, 14), [0xc8a0a0, 0x8aa8a0][n % 2], [x + w / 2, y + 0.112, f * 0.13]); // a hat box
        x += w;
      }
    }
  }
  // what would not go on a shelf: a trunk or a rolled mattress on top
  if (chance(seed, 60) < 0.5)
    k.add(
      'plain',
      new THREE.CylinderGeometry(0.2, 0.2, 1.2, 12),
      (_x, y) => [0.7, 0.66, 0.52].map((v) => v * (Math.abs(y * 5 - Math.round(y * 5)) < 0.12 ? 0.5 : 1)),
      [0.1, 3.3 + 0.2, 0],
      [0, 0, Math.PI / 2],
    );
  else k.box('plain', 0.95, 0.4, 0.46, 0x4a3626, [-0.2, 3.3, 0], [0, 0.12, 0]);
  const g = k.group();
  g.traverse((o) => o.isMesh && (o.userData.solid = true));
  return g;
}
