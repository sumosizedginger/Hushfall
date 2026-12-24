// PICTURES ON THE WALLS (2026-12-23): what people hung up before the bells rang. Posters of the ferry line, a sea chart, the company's enamel sign, and the
// portraits of the Collectors, who grew into their office. Flat shapes laid over each other like cut paper, in the level's own ink, each with a brass lamp
// over it whose light is in the baked picture (tools/bake-light.mjs). A level lists its own in WORKS[id].pictures: { kind, at: [x, y, z] (the middle, on the
// wall's face), n: [nx, nz] (the way it looks), w (metres wide), lamp (its power, 0 = none), t (a portrait: how far gone, 0..1) }
import * as THREE from 'three';
import { lettering } from './models_quay.js';
import { lam } from './models.js';
import { chance, Kit } from './props_quay.js';

const TAU = Math.PI * 2,
  BRASS = 0xb8843a,
  CREAM = 0xe4d2a6,
  INK = 0x1c1822;
/** how tall each is for its width */
const TALL = { orrin: 1.45, light: 1.45, home: 1.45, portrait: 1.32, chart: 0.42, sign: 0.13, sailings: 0.5 };
export const tallOf = (p) => p.w * TALL[p.kind];

/** flat shapes in a picture's own space: x right, y up, `z` the layer (each a millimetre and a half over the last, whatever the picture's size) */
class Paper {
  constructor(k, s) {
    this.k = k;
    this.z = 0;
    this.step = 0.0015 / s;
    this.held = false;
  }
  /** things that do not lie over each other share a layer */
  same(draw) {
    this.z += this.step;
    this.held = true;
    draw();
    this.held = false;
    return this;
  }
  poly(pts, color, mat = 'plain') {
    if (!this.held) this.z += this.step;
    const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))));
    this.k.add(mat, g, color, [0, 0, this.z]);
    return this;
  }
  rect(x0, y0, x1, y1, color, mat) {
    return this.poly([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], color, mat); // prettier-ignore
  }
  disc(x, y, rx, ry, color, a0 = 0, a1 = TAU, mat = 'plain', n = 20) {
    const full = a1 - a0 >= TAU - 1e-6,
      pts = Array.from({ length: n + (full ? 0 : 1) }, (_, i) => {
        const a = a0 + ((a1 - a0) * i) / n;
        return [x + Math.cos(a) * rx, y + Math.sin(a) * ry];
      });
    return this.poly(pts, color, mat);
  }
  /** a band across [x0, x1] for each colour, from y0 up to y1: a sky in flat washes, its edges a little uneven */
  bands(x0, x1, y0, y1, colors, seed = 1) {
    const h = (y1 - y0) / colors.length;
    colors.forEach((c, i) => {
      const y = y0 + i * h,
        wave = Array.from({ length: 9 }, (_, j) => [x0 + ((x1 - x0) * j) / 8, y + (i ? (chance(seed + i, j) - 0.5) * h * 0.5 : 0)]);
      this.poly([...wave, [x1, y1], [x0, y1]], c);
    });
    return this;
  }
}

/** the frame: four bars round w x h */
function frame(k, w, h, color, t, d) {
  for (const s of [-1, 1]) {
    k.box('plain', t, h + t * 2, d, color, [s * (w / 2 + t / 2), h / 2, d / 2]);
    k.box('plain', w + t * 2, t, d, color, [0, h / 2 + s * (h / 2 + t / 2), d / 2]);
  }
}

const DRAW = {
  /** the Orrin, daily to the isles: she is moored outside */
  orrin(p) {
    p.rect(-0.5, 0, 0.5, 1.45, CREAM);
    p.bands(-0.43, 0.43, 0.62, 1.38, [0xf2b260, 0xf09048, 0xe0683e, 0xb8485a, 0x6a3a66], 3);
    p.disc(0.06, 0.62, 0.24, 0.24, 0xffe6a8, 0, Math.PI);
    p.rect(-0.43, 0.3, 0.43, 0.63, 0x1d4a60);
    p.same(() => {
      for (let i = 0; i < 9; i++) {
        const y = 0.6 - i * 0.033,
          w = 0.2 - i * 0.012 + 0.08 * chance(i, 3);
        p.rect(0.06 - w, y, 0.06 + w * 0.8, y + 0.008, i % 2 ? 0xf2b260 : 0x2f6f84);
      }
    });
    // smoke, funnel, house, hull, the wheel in its box
    for (const [x, y, r] of [[-0.12, 0.98, 0.05], [-0.2, 1.04, 0.07], [-0.31, 1.08, 0.085]]) p.disc(x, y, r * 1.3, r, 0x4a3050); // prettier-ignore
    p.poly([[-0.09, 0.72], [0.0, 0.72], [-0.02, 0.95], [-0.09, 0.95]], CREAM); // prettier-ignore
    p.rect(-0.087, 0.84, -0.008, 0.88, 0xa83226).rect(-0.092, 0.93, -0.014, 0.955, INK);
    p.rect(-0.26, 0.6, 0.24, 0.74, CREAM).rect(-0.28, 0.735, 0.27, 0.75, 0xa83226).rect(0.09, 0.75, 0.2, 0.83, CREAM);
    p.same(() => {
      for (let i = 0; i < 7; i++) p.rect(-0.23 + i * 0.065, 0.655, -0.195 + i * 0.065, 0.7, INK);
    });
    p.poly([[-0.36, 0.63], [0.43, 0.66], [0.36, 0.5], [-0.31, 0.5]], INK); // prettier-ignore
    p.disc(-0.02, 0.55, 0.12, 0.13, 0xa83226, 0, Math.PI).disc(-0.02, 0.55, 0.085, 0.095, CREAM, 0, Math.PI).rect(-0.38, 0.495, 0.42, 0.512, 0xbfe0e0);
    return [
      ['ORRIN', 0.2, 0.026, INK],
      ['DAILY TO THE ISLES', 0.075, 0.0074, 0xa83226],
    ];
  },
  /** the lighthouse service: whoever kept that lamp knew why */
  light(p) {
    p.rect(-0.5, 0, 0.5, 1.45, 0xd8c690);
    p.bands(-0.43, 0.43, 0.42, 1.38, [0x2c5a78, 0x234a6c, 0x1c3a5c, 0x162c4a, 0x11203a], 7);
    p.poly([[0.17, 1.12], [-0.43, 1.33], [-0.43, 1.02]], 0xf6d880).poly([[0.17, 1.12], [-0.43, 1.23], [-0.43, 1.11]], 0xfff2c0); // prettier-ignore
    p.poly([[0.17, 1.12], [0.43, 1.2], [0.43, 1.05]], 0xf6d880); // prettier-ignore
    p.same(() => {
      for (let i = 0; i < 16; i++) p.disc(-0.4 + 0.8 * chance(i, 1), 1.04 + 0.32 * chance(i, 2), 0.006, 0.006, 0xe8e0c0, 0, TAU, 'plain', 5);
    });
    const side = (y) => 0.085 - 0.04 * ((y - 0.5) / 0.55);
    p.same(() => {
      for (let i = 0; i < 5; i++) {
        const y0 = 0.5 + i * 0.11,
          y1 = y0 + 0.11;
        p.poly([[0.17 - side(y0), y0], [0.17 + side(y0), y0], [0.17 + side(y1), y1], [0.17 - side(y1), y1]], i % 2 ? 0xe8dcc0 : 0xa83226); // prettier-ignore
      }
    });
    p.rect(0.1, 1.05, 0.24, 1.07, INK).rect(0.13, 1.07, 0.21, 1.17, 0xfff2c0).poly([[0.115, 1.17], [0.225, 1.17], [0.17, 1.24]], INK); // prettier-ignore
    p.poly([[-0.08, 0.42], [0.43, 0.42], [0.43, 0.5], [0.3, 0.56], [0.12, 0.53], [0.02, 0.47]], 0x0e1626); // prettier-ignore
    p.rect(-0.43, 0.32, 0.43, 0.43, 0x0f2c40);
    p.same(() => {
      for (let i = 0; i < 6; i++) p.rect(-0.4 + 0.5 * chance(i, 5), 0.34 + i * 0.014, -0.2 + 0.5 * chance(i, 5), 0.346 + i * 0.014, 0x3f7288);
    });
    return [
      ['KEEP', 0.235, 0.02, 0x14263e],
      ['THE LIGHT', 0.1, 0.0155, 0xa83226],
    ];
  },
  /** what the harbour told its children */
  home(p) {
    p.rect(-0.5, 0, 0.5, 1.45, 0xc8862e);
    p.z += p.step;
    p.held = true;
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU,
        b = a + TAU / 28;
      const ray = (c) => [Math.max(-0.45, Math.min(0.45, Math.cos(c) * 0.62)), 0.86 + Math.sin(c) * 0.55];
      p.poly([[0, 0.86], ray(a), ray(b)], 0xe4ac48);
    }
    p.held = false;
    // the bell, its lip, its clapper; the houses under it, one window lit
    p.disc(0, 0.57, 0.055, 0.06, 0x14202c);
    p.poly([[-0.31, 0.6], [0.31, 0.6], [0.25, 0.7], [0.2, 0.9], [0.17, 1.06], [0.1, 1.15], [-0.1, 1.15], [-0.17, 1.06], [-0.2, 0.9], [-0.25, 0.7]], 0x14202c); // prettier-ignore
    p.rect(-0.35, 0.585, 0.35, 0.615, 0x14202c).disc(0, 1.19, 0.05, 0.06, 0x14202c).disc(0, 1.19, 0.022, 0.03, 0xe4ac48);
    p.poly([[-0.17, 0.72], [-0.14, 0.72], [-0.09, 1.05], [-0.11, 1.05]], 0x3c5866); // prettier-ignore
    const roofs = [-0.45];
    for (let i = 0; i < 6; i++) roofs.push(roofs.at(-1) + 0.11 + 0.08 * chance(i, 9));
    for (let i = 0; i < 6; i++) {
      const a = roofs[i],
        b = Math.min(0.45, roofs[i + 1]),
        h = 0.39 + 0.05 * chance(i, 4);
      p.poly([[a, 0.32], [b, 0.32], [b, h], [(a + b) / 2, h + 0.06], [a, h]], 0x14202c); // prettier-ignore
    }
    p.rect(0.06, 0.35, 0.085, 0.385, 0xfff0b0);
    return [
      ['WHEN IT RINGS', 0.235, 0.0118, 0x14202c],
      ['COME HOME', 0.105, 0.0158, 0xa02818],
    ];
  },
  /** a Collector of Customs. `t`: how long the hall had had him */
  portrait(p, { t = 0, seed = 1 }) {
    const H = 1.32,
      c = (i) => chance(seed * 7 + i, 3),
      skin = [0xc89a78, 0xd8b090, 0xa87a5c, 0xc8a890][Math.floor(c(1) * 4)],
      coat = [0x1c2430, 0x2a1c22, 0x1e2a24][Math.floor(c(2) * 3)],
      hair = [0x3a2a20, 0x8a8078, 0x6a4a2a, 0xb8b0a4][Math.floor(c(3) * 4)];
    p.rect(-0.5, 0, 0.5, H, 0x2a2420).disc(0.05, 0.78, 0.44, 0.5, 0x3c3428).disc(0.08, 0.84, 0.3, 0.36, 0x4e4230);
    p.poly([[-0.48, 0], [0.48, 0], [0.46, 0.3], [0.32, 0.46], [0.12, 0.54], [-0.12, 0.54], [-0.32, 0.46], [-0.46, 0.3]], coat); // prettier-ignore
    p.poly(
      [
        [-0.1, 0.54],
        [0.1, 0.54],
        [0.03, 0.22],
        [-0.03, 0.22],
      ],
      0xd8ccb0,
    );
    p.poly([[-0.03, 0.5], [0.03, 0.5], [0.045, 0.3], [0, 0.24], [-0.045, 0.3]], 0x7a2420); // prettier-ignore
    for (const s of [-1, 1]) {
      p.poly([[s * 0.1, 0.55], [s * 0.2, 0.44], [s * 0.05, 0.16], [s * 0.02, 0.2]], new THREE.Color(coat).multiplyScalar(1.7).getHex()); // prettier-ignore
      for (let i = 0; i < 3; i++) p.disc(s * 0.13, 0.32 - i * 0.1, 0.014, 0.014, BRASS, 0, TAU, 'plain', 8);
    }
    // the chain of office, and what hangs on it
    for (let i = 0; i <= 10; i++) {
      const a = Math.PI * (i / 10);
      p.held = i > 0;
      p.disc(Math.cos(a) * 0.25, 0.42 - Math.sin(a) * 0.17, 0.016, 0.016, BRASS, 0, TAU, 'plain', 7);
    }
    p.held = false;
    const bell = (x, y, k, color, lip) => {
      const side = [[1, 0], [0.8, 0.35], [0.68, 1], [0.52, 1.6], [0.26, 1.9]]; // prettier-ignore
      p.poly(
        [...side, ...side.map(([a, b]) => [-a, b]).reverse()].map(([a, b]) => [x + a * k, y + b * k]),
        color,
      );
      p.rect(x - k * 1.12, y - k * 0.1, x + k * 1.12, y + k * 0.1, lip);
    };
    bell(0, 0.17, 0.035 + 0.05 * Math.min(1, t * 2), BRASS, 0x8a5a20);
    if (t < 0.99) {
      p.rect(-0.07, 0.5, 0.07, 0.66, skin).disc(0, 0.82, 0.155, 0.2, skin);
      p.disc(0.05, 0.8, 0.1, 0.17, new THREE.Color(skin).multiplyScalar(0.78).getHex());
      if (c(4) > 0.45)
        p.poly([[-0.14, 0.76], [0.14, 0.76], [0.09, 0.6], [0, 0.55], [-0.09, 0.6]], hair).rect(-0.045, 0.715, 0.045, 0.73, 0x5a2a24); // prettier-ignore
      else p.rect(-0.05, 0.7, 0.05, 0.712, 0x6a3228);
      p.poly([[-0.012, 0.86], [0.02, 0.86], [0.035, 0.765], [-0.02, 0.765]], new THREE.Color(skin).multiplyScalar(0.62).getHex()); // prettier-ignore
      for (const s of [-1, 1])
        p.disc(s * 0.062, 0.85, 0.026, 0.013, 0xe8dcc4, 0, TAU, 'plain', 10).disc(s * 0.062, 0.85, 0.011, 0.012, INK, 0, TAU, 'plain', 8);
      if (t < 0.3) p.disc(0, 0.92, 0.165, 0.125, hair, 0.12, Math.PI - 0.12);
    }
    // the hat: every Collector wore his lower than the last
    if (t >= 0.3) {
      const d = (t - 0.3) / 0.7;
      bell(0, 0.93 - 0.42 * d, 0.19 + 0.06 * d, t > 0.8 ? 0xb87c34 : 0x8a6a34, t > 0.8 ? 0x6a4218 : 0x5a4220);
      p.poly([[-0.1, 1.0 - 0.4 * d], [-0.07, 1.0 - 0.4 * d], [-0.05, 1.18 - 0.36 * d], [-0.075, 1.18 - 0.36 * d]], 0xe4b868); // prettier-ignore
      if (t > 0.99) p.disc(0, 0.545, 0.17, 0.028, 0x3fffe0, 0, TAU, 'glow');
    }
    return [];
  },
  /** the chart of the routes: every line on it ends at the same quay */
  chart(p) {
    const H = TALL.chart,
      quay = [0.27, 0.19];
    p.rect(-0.5, 0, 0.5, H, 0xc8b484)
      .rect(-0.49, 0.012, 0.49, H - 0.012, 0x4a3c30)
      .rect(-0.486, 0.016, 0.486, H - 0.016, 0xa8b498);
    p.same(() => {
      for (let i = 1; i < 12; i++) p.rect(-0.486 + i * 0.081, 0.016, -0.4852 + i * 0.081, H - 0.016, 0x8a9a86);
      for (let i = 1; i < 5; i++) p.rect(-0.486, 0.016 + i * 0.078, 0.486, 0.0168 + i * 0.078, 0x8a9a86);
    });
    const rings = [];
    const isle = (x, y, r, s, wide = 1) => {
      const ring = (k) => Array.from({ length: 18 }, (_, j) => {
          const a = (j / 18) * TAU,
            q = r * k * (0.62 + 0.55 * chance(s, j) + 0.25 * Math.sin(a * 2 + s));
          return [Math.max(-0.485, Math.min(0.485, x + Math.cos(a) * q * wide)), Math.max(0.017, Math.min(H - 0.017, y + Math.sin(a) * q))];
        }); // prettier-ignore
      rings.push([[ring(1.32), 0x90a694], [ring(1.14), 0x748c7c], [ring(1), 0x5a4a30], [ring(0.9), 0xd0b070], [ring(0.45), 0xb08c4c]]); // prettier-ignore
    };
    isle(0.4, 0.22, 0.13, 3, 0.8);
    const isles = [];
    for (let i = 0; i < 17; i++) {
      const x = -0.44 + ((i % 6) / 6) * 0.66 + 0.07 * chance(i, 1),
        y = 0.075 + Math.floor(i / 6) * 0.115 + 0.07 * chance(i, 2);
      if (Math.hypot(x - quay[0], y - quay[1]) < 0.09) continue;
      isle(x, y, 0.014 + 0.024 * chance(i, 5), i + 11, 1.3);
      isles.push([x, y]);
    }
    for (let q = 0; q < 5; q++) p.same(() => rings.forEach((r) => p.poly(...r[q])));
    p.z += p.step;
    p.held = true;
    for (const [i, [x, y]] of isles.entries()) {
      const dx = quay[0] - x,
        dy = quay[1] - y,
        l = Math.hypot(dx, dy),
        n = Math.floor(l / 0.012);
      for (let j = 1; j < n; j++) {
        if (j % 2) continue;
        const u = j / n,
          b = Math.sin(Math.PI * u) * 0.02 * (i % 2 ? 1 : -1),
          at = [x + dx * u - (dy / l) * b, y + dy * u + (dx / l) * b],
          d = [(dx / l) * 0.0042, (dy / l) * 0.0042];
        const end = (u, v) => [at[0] + u * d[0] + v * d[1], at[1] + u * d[1] - v * d[0]];
        p.poly([end(-1, -0.2), end(-1, 0.2), end(1, 0.2), end(1, -0.2)], 0x8a2a20);
      }
      p.disc(x, y, 0.0045, 0.0045, 0xa83226, 0, TAU, 'plain', 8);
    }
    p.held = false;
    for (const [r, c] of [[0.034, 0x8a2a20], [0.03, 0xe0cc98], [0.022, 0x8a2a20], [0.018, 0xe0cc98], [0.01, INK]]) p.disc(...quay, r, r, c); // prettier-ignore
    // the rose
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU,
        l = i % 2 ? 0.018 : 0.034;
      const to = (b, r) => [-0.4 + Math.cos(b) * r, 0.075 + Math.sin(b) * r];
      p.poly([to(0, 0), to(a - 0.3, 0.008), to(a, l), to(a + 0.3, 0.008)], i % 2 ? 0x8a2a20 : INK);
    }
    return [];
  },
  /** the board of sailings: every boat on it waits for the same bell */
  sailings(p) {
    p.rect(-0.5, 0, 0.5, 0.5, 0x15161c).rect(-0.5, 0.405, 0.5, 0.5, 0x5a2420).rect(-0.488, 0.4, 0.488, 0.404, BRASS);
    p.same(() => {
      for (let i = 0; i < 6; i++) p.rect(-0.488, 0.012 + i * 0.064, 0.488, 0.068 + i * 0.064, i % 2 ? 0x1e2028 : 0x24262e);
    });
    p.same(() => {
      for (let i = 0; i < 6; i++) p.disc(0.462, 0.04 + i * 0.064, 0.011, 0.011, 0xa83226, 0, TAU, 'plain', 10);
    });
    const rows = [['ORRIN', 'THE ISLES', '2124'], ['MERROW', 'SALT WORKS', '2140'], ['PETREL', 'LIGHT', '2155'], ['OSPREY', 'NORTH ISLE', '2210'], ['TERN', 'THE ISLES', '2230'], ['CURLEW', 'SALT WORKS', '2245']]; // prettier-ignore
    const out = [['SAILINGS', 0.452, 0.0128, CREAM]];
    const px = 0.0053,
      left = (t, x) => x + (t.length * px * 5.9) / 2; // (a column begins at x)
    rows.forEach((r, i) => {
      const y = 0.36 - i * 0.064;
      out.push([r[0], y, px, 0xf2b969, left(r[0], -0.47)], [r[1], y, px, CREAM, left(r[1], -0.235)]);
      out.push([r[2], y, px, 0xf2b969, left(r[2], 0.125)], ['HELD', y, px, 0xd8503a, left('HELD', 0.292)]);
    });
    return out;
  },
  /** the company's name in enamel, over the hall it built */
  sign(p, P) {
    p.rect(-0.5, 0, 0.5, 0.13, 0x14363e).rect(-0.494, 0.006, 0.494, 0.124, CREAM).rect(-0.491, 0.009, 0.491, 0.121, 0x14363e);
    for (let i = 0; i < 9; i++) p.disc(-0.47 + 0.94 * chance(i, 6), i % 2 ? 0.012 : 0.118, 0.004 + 0.006 * chance(i, 7), 0.003, 0x5a3424, 0, TAU, 'plain', 6);
    return [[P.text ?? 'THE ORRIN LINE', 0.065, 0.0106, CREAM]];
  },
};
const FRAMES = { portrait: [0xb08a3c, 0.09, 0.07], chart: [0x4a3020, 0.016, 0.06], sign: [0x2a2a2e, 0.004, 0.04], sailings: [0x3a2a20, 0.014, 0.07] };

/** one picture, its frame and its lamp, facing +z, its middle at the origin */
export function picture(P) {
  const k = new Kit(),
    g = new THREE.Group(),
    h = TALL[P.kind],
    s = P.w,
    [color, t, d] = FRAMES[P.kind] ?? [0x3a2a20, 0.035, 0.035];
  k.place([0, (-h / 2) * s, 0.012], [0, 0, 0], s);
  k.box('plain', 1, h, 0.01, 0x2a2018, [0, h / 2, -0.005]);
  const paper = new Paper(k, s),
    words = DRAW[P.kind](paper, P);
  frame(k, 1, h, color, t, d / Math.max(1, s * 0.6));
  if (P.kind === 'portrait') {
    k.box('plain', 0.96, 1.28, 0.012, 0x6a4a1c, [0, h / 2, -0.004]);
    k.box('plain', 0.36, 0.075, 0.02, BRASS, [0, -0.045, 0.075]);
  }
  k.place();
  const top = (h / 2 + t) * s;
  if (P.lamp) {
    const wide = Math.min(1.2, 0.34 * s + 0.12);
    const arm = (x) => [[x, top - 0.02, 0.01], [x, top + 0.17, 0.1], [x, top + 0.2, 0.3]]; // prettier-ignore
    for (const x of wide > 0.7 ? [-wide * 0.36, wide * 0.36] : [0]) k.tube('plain', arm(x), () => 0.014, BRASS, 6, 5);
    k.add('plain', new THREE.CylinderGeometry(0.055, 0.055, wide, 8, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), BRASS, [0, top + 0.19, 0.32]);
    k.box('glow', wide * 0.92, 0.018, 0.07, 0xffdc98, [0, top + 0.165, 0.32]);
  }
  g.add(...k.group().children);
  for (const [text, y, px, c, x = 0] of words) {
    const w = new THREE.Group();
    lettering(w, text, lam({ color: c }), 0, 0, px * s);
    w.rotation.y = Math.PI;
    w.position.set(x * s, (y - h / 2) * s, 0.014 + paper.z * s);
    g.add(w);
  }
  g.position.set(...P.at);
  g.rotation.y = Math.atan2(P.n[0], P.n[1]);
  return g;
}

/** the light of the lamps over them, for the bake: { p, c, i, reach } */
export const pictureLamps = (list = []) =>
  list
    .filter((P) => P.lamp)
    .map((P) => ({
      p: [P.at[0] + P.n[0] * 0.42, P.at[1] + tallOf(P) / 2 + 0.12, P.at[2] + P.n[1] * 0.42],
      c: [1, 0.74, 0.4],
      i: P.lamp,
      reach: 6,
    }));
/** the wall cells they hang on */
export const pictureCells = (list = [], S = 2) =>
  list.flatMap(({ at, n, w }) => {
    const out = new Set();
    for (let u = -w / 2 - 0.2; u <= w / 2 + 0.2; u += 0.5)
      out.add([Math.floor((at[0] - n[0] * 0.5 + n[1] * u) / S), Math.floor((at[2] - n[1] * 0.5 + n[0] * u) / S)].join());
    return [...out];
  });
