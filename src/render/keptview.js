// THE KEPT: your own body, back out of the pod (src/engine/podbell.js). It is Ines herself (ines.js) after the water and the pod have had her: no colour left in the
// skin, one eye gone white and the other gone altogether, because what grew on her shoulder has reached it. The growth has a stalk, up out of her back and over her
// head, and she hangs in it like a puppet: the lamp on its end is what looks at you, and the arm that lifts the gun you died with is the only part of her that works.
//
// The simulation knows her as an ordinary creature (a Bellhand if the gun has ammunition, a Tollbearer if you died with something to swing). This file gives the view
// what every creature gives it: { root, rig, J, glow, pose(p), drop } (choir_kit.js). Drawn only.
import * as THREE from 'three';
import { twoHands } from './twohands.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { blowPhases } from './choir_kit.js';
import { DIE_TIME, THROWN } from './deathpose.js';
import { egg, lin, melt, mixc, rod, sculpt, sheet, smooth, speck } from './figurekit.js';
import { keep } from './free.js';
import { weld } from './gunshop.js';
import { bodyPaint } from './handshop.js';
import { hitTint } from './hitflash.js';
import { bare, dye, GRIPS, GUN_SIZE, makeInes, stance, trunk } from './ines.js';
import { MELEE_MAKERS } from './models_melee.js';
import { makeFlareCannon, makeScattergun } from './models.js';
import { makeRivetDriver } from './models_rivet.js';
import { makeHarpoonRifle } from './models_harpoon.js';
import { makeArcLamp } from './models_arc.js';
import { makeCarbine } from './models_carbine.js';
import { makeLineThrower } from './models_rocket.js';
import { makeFork } from './models_fork.js';
import { makeMortar } from './models_mortar.js';

const GUNS = {
  flare: makeFlareCannon,
  scattergun: makeScattergun,
  rivet: makeRivetDriver,
  harpoon: makeHarpoonRifle,
  arc: makeArcLamp,
  carbine: makeCarbine,
  linethrower: makeLineThrower,
  fork: makeFork,
  mortar: makeMortar,
};
const PI = Math.PI,
  V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z),
  clamp01 = (x) => Math.max(0, Math.min(1, x)),
  luma = (c) => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];

// ------------------------------------------------------------------------------------------------------------------------------- what the water did
const PALE = lin(172, 188, 196),
  WEED = lin(52, 74, 44),
  WEED_HI = lin(104, 128, 62),
  FLESH = { skin: lin(122, 58, 96), pale: lin(190, 134, 146), dark: lin(38, 14, 36), vein: lin(66, 20, 52) };
/** the open mouth: a hole under the upper lip */
const gape = (x, y, z) => egg(x, y, z, [0, 0.031, 0.094], [0.0185, 0.0125, 0.03]);
const DROWNED = {
  key: 'drowned',
  colors: {
    skin: lin(166, 184, 194),
    flush: lin(128, 112, 148),
    deep: lin(54, 58, 88),
    lip: lin(74, 78, 116),
    scar: lin(224, 232, 236),
    brow: lin(28, 28, 34),
    hair: lin(46, 40, 42),
    shine: lin(92, 96, 100),
    dark: lin(14, 14, 20),
    oil: lin(150, 126, 48),
    ridge: lin(190, 170, 84),
    crease: lin(36, 44, 34),
    wet: lin(58, 74, 50),
    lining: lin(46, 48, 48),
    wool: lin(28, 40, 58),
    woolHi: lin(58, 76, 88),
    woolLo: lin(12, 16, 28),
    cloth: lin(44, 48, 54),
    clothHi: lin(70, 78, 80),
    clothLo: lin(18, 20, 26),
    red: lin(112, 36, 40),
    redLo: lin(52, 16, 24),
    hide: lin(62, 50, 40),
    hideHi: lin(98, 88, 66),
    hideLo: lin(28, 24, 22),
    brass: lin(118, 158, 122), // gone green
    brassLo: lin(58, 84, 70),
    white: lin(212, 222, 218),
    iris: lin(184, 204, 206),
    irisRim: lin(134, 158, 168),
    pupil: lin(160, 182, 188),
  },
  /** sleeves and hands are cut in her own colours elsewhere (arms.js, handshop.js): skin loses its blood, oilskin its yellow, linen goes green */
  soak(c) {
    const most = Math.max(...c),
      sat = most > 0 ? 1 - Math.min(...c) / most : 0,
      l = luma(c);
    if (sat < 0.5) return [c[0] * 0.5, c[1] * 0.62, c[2] * 0.56];
    if (sat < 0.9) return PALE.map((q) => q * Math.min(0.95, l * 2.3));
    return mixc([c[0] * 0.72, c[1] * 0.84, c[2] * 1.3 + 0.015], WEED, 0.6 * smooth(0.12, 0.05, l));
  },
  skull(d, x, y, z) {
    const X = Math.abs(x);
    d = Math.max(d, -gape(x, y, z));
    return -melt(-d, egg(X, y, z, [0.062, 0.05, 0.06], [0.016, 0.022, 0.024]), 0.012); // hollow under the cheekbones
  },
  skin(c, x, y, z) {
    if (z > 0.03 && gape(x, y, z) < 0.004) return lin(20, 12, 24);
    // veins, dark under the skin, all going toward the growth
    const v = Math.abs(Math.sin(y * 120 + 5 * Math.sin(x * 60) + 22 * z)),
      near = smooth(-0.06, 0.05, x);
    return mixc(c, lin(66, 48, 96), 0.55 * smooth(0.16, 0.02, v) * (0.25 + 0.75 * near));
  },
};

// ------------------------------------------------------------------------------------------------------------------------------- what the pod did
/** a chain of rods through [x, y, z, radius]; from far off only the ball round each few of them is asked (her shapes are cut while a level loads) */
const chain = (P) => {
  const parts = [];
  for (let i = 0; i < P.length - 1; i += 4) {
    const Q = P.slice(i, i + 5),
      m = [0, 1, 2].map((e) => (Math.min(...Q.map((q) => q[e])) + Math.max(...Q.map((q) => q[e]))) / 2);
    parts.push([Q, m, Math.max(...Q.map((q) => Math.hypot(q[0] - m[0], q[1] - m[1], q[2] - m[2]) + q[3]))]);
  }
  return (x, y, z) => {
    let d = 9;
    for (const [Q, m, r] of parts) {
      const far = Math.hypot(x - m[0], y - m[1], z - m[2]) - r;
      if (far > 0.05) d = Math.min(d, far);
      else for (let i = 1; i < Q.length; i++) d = Math.min(d, rod(x, y, z, Q[i - 1], Q[i], Q[i - 1][3], Q[i][3]));
    }
    return d;
  };
};
/** points along a smooth line through a few, each with its radius */
const vine = (P, n = 14) => {
  const c = new THREE.CatmullRomCurve3(P.map((p) => V(...p)));
  return [...Array(n + 1).keys()].map((i) => {
    const t = i / n,
      q = t * (P.length - 1),
      a = Math.min(P.length - 2, Math.floor(q)),
      p = c.getPoint(t);
    return [p.x, p.y, p.z, P[a][3] + (P[a + 1][3] - P[a][3]) * (q - a)];
  });
};
const on = (y, a, out, r) => {
  const p = trunk(y, a < 0 ? a + 2 * PI : a, out);
  return [...p, r];
};
/** flesh over a line: pale on what swells, dark in what closes, veined */
const flesh = (x, y, z, n, shut) => {
  const v = Math.abs(Math.sin(38 * x + 5 * Math.sin(31 * y) + 27 * z));
  let c = mixc(FLESH.skin, FLESH.pale, 0.7 * smooth(0.2, 0.95, n[1] * 0.6 + n[2] * 0.5));
  c = mixc(c, FLESH.vein, 0.75 * smooth(0.2, 0.03, v));
  c = mixc(c, FLESH.dark, Math.min(1, 1.1 * shut + 0.5 * smooth(-0.1, -0.9, n[1])));
  return c.map((q) => q * (0.94 + 0.12 * speck(x, y, z)));
};
// the buds on her shoulder: [where, how big]; the glowing ones have split
const BUDS = [
  [[0.196, 0.392, 0.036], 0.036, 1],
  [[0.148, 0.42, -0.026], 0.042, 0],
  [[0.226, 0.352, -0.03], 0.034, 0],
  [[0.166, 0.352, 0.092], 0.029, 1],
  [[0.118, 0.436, 0.03], 0.027, 0],
  [[0.21, 0.31, 0.072], 0.022, 0],
  [[0.112, 0.31, 0.125], 0.02, 1],
];
let grown = null;
function growth() {
  if (grown) return grown;
  // over the shoulder, down the breast, round the ribs, down the back; one up the neck
  const roots = [
      chain(
        vine([
          [0.06, 0.34, -0.12, 0.034],
          [0.13, 0.4, -0.07, 0.04],
          [0.17, 0.4, 0.02, 0.038],
          on(0.31, 0.75, 0.03, 0.028),
          on(0.2, 0.42, 0.028, 0.019),
          on(0.09, 0.62, 0.028, 0.012),
          on(0.01, 0.4, 0.03, 0.005),
        ]),
      ),
      chain(
        vine([[0.2, 0.36, 0.0, 0.034], on(0.24, 1.35, 0.034, 0.026), on(0.13, 1.1, 0.032, 0.018), on(0.05, 1.5, 0.034, 0.011), on(-0.02, 1.2, 0.034, 0.004)]),
      ),
      chain(vine([[0.09, 0.36, -0.12, 0.036], on(0.24, 2.7, 0.034, 0.028), on(0.12, 3.4, 0.034, 0.018), on(0.02, 3.0, 0.034, 0.006)])),
      chain(vine([[0.15, 0.4, 0.03, 0.026], on(0.27, 0.2, 0.034, 0.017), on(0.2, -0.35, 0.034, 0.011), on(0.22, -0.8, 0.034, 0.004)])),
    ],
    lump = (x, y, z) => egg(x, y, z, [0.165, 0.365, -0.012], [0.082, 0.062, 0.088]),
    bud = (x, y, z) => {
      let d = 9;
      for (const [c, r] of BUDS) d = Math.min(d, egg(x, y, z, c, [r, r * 1.12, r]));
      return d;
    },
    slit = (x, y, z) => {
      let d = 9;
      for (const [c, r, lit] of BUDS) if (lit) d = Math.min(d, egg(x, y, z, [c[0], c[1] + 0.1 * r, c[2] + 0.75 * r], [r * 0.3, r * 0.8, r * 0.8]));
      return d;
    };
  const chest = sculpt({
    lo: [-0.2, -0.05, -0.19],
    hi: [0.3, 0.5, 0.2],
    cell: 0.012,
    field: (x, y, z) => {
      let d = lump(x, y, z);
      for (const r of roots) d = melt(d, r(x, y, z), 0.022);
      d = melt(d, bud(x, y, z), 0.012);
      return Math.max(d, -slit(x, y, z)) + 0.0016 * Math.sin(60 * x + 40 * y) * Math.sin(52 * z + 30 * y);
    },
    paint: flesh,
  });
  // up the side of the neck, over the ear and the cheek: fingers of it end round the eye it took (the head's own space)
  const fingers = [
      [
        [0.075, -0.07, -0.02, 0.026],
        [0.079, 0.0, 0.005, 0.022],
        [0.075, 0.058, 0.03, 0.02],
        [0.055, 0.088, 0.066, 0.016],
        [0.034, 0.104, 0.082, 0.015],
      ],
      [
        [0.079, 0.0, 0.005, 0.02],
        [0.088, 0.075, -0.01, 0.018],
        [0.082, 0.135, 0.012, 0.013],
        [0.06, 0.142, 0.06, 0.009],
        [0.028, 0.134, 0.086, 0.004],
      ],
      [
        [0.075, 0.03, 0.03, 0.015],
        [0.055, 0.048, 0.07, 0.011],
        [0.034, 0.066, 0.088, 0.007],
        [0.016, 0.082, 0.098, 0.003],
      ],
      [
        [0.07, 0.01, 0.02, 0.014],
        [0.052, 0.016, 0.06, 0.01],
        [0.03, 0.013, 0.085, 0.006],
        [0.01, 0.004, 0.092, 0.003],
      ],
      [
        [0.055, 0.09, 0.066, 0.012],
        [0.036, 0.122, 0.086, 0.007],
        [0.012, 0.142, 0.092, 0.003],
      ],
    ].map((P) => chain(vine(P, 10))),
    socket = [0.0335, 0.103, 0.084],
    face = sculpt({
      lo: [-0.02, -0.1, -0.06],
      hi: [0.13, 0.18, 0.13],
      cell: 0.0072,
      field: (x, y, z) => {
        let d = 9;
        for (const f of fingers) d = melt(d, f(x, y, z), 0.01);
        d = melt(d, egg(x, y, z, socket, [0.0235, 0.021, 0.018]), 0.012);
        return Math.max(d, -egg(x, y, z, [socket[0], socket[1], socket[2] + 0.018], [0.0145, 0.0105, 0.02]));
      },
      paint: flesh,
    });
  // the stalk (the space of its own foot, between her shoulder blades): back, up, over, and down before her
  const line = vine(
      [
        [0.0, -0.06, 0.03, 0.062],
        [0.01, 0.1, -0.1, 0.05],
        [0.03, 0.32, -0.19, 0.041],
        [0.04, 0.56, -0.15, 0.034],
        [0.03, 0.73, 0.0, 0.029],
        [-0.01, 0.75, 0.16, 0.025],
        [-0.03, 0.68, 0.26, 0.026],
      ],
      26,
    ),
    // thinner ones that climb it, and hooks where they leave it
    climbers = [0, 1].map((q) =>
      chain(
        line.slice(0, 22 - q * 6).map(([x, y, z, r], i) => {
          const a = i * 0.52 + q * 2.6;
          return [x + Math.cos(a) * r * 1.02, y + Math.sin(a) * r * 0.4, z + Math.sin(a) * r * 1.02, 0.013 - 0.0004 * i];
        }),
      ),
    ),
    hooks = [5, 9, 13, 17].map((i, q) => {
      const [x, y, z, r] = line[i],
        s = q % 2 ? 1 : -1;
      return chain([
        [x, y, z, r * 0.8],
        [x + s * 0.05, y + 0.03, z - 0.035, 0.012],
        [x + s * 0.075, y + 0.075, z - 0.03, 0.002],
      ]);
    }),
    body = chain(line),
    end = line.at(-1),
    stalk = sculpt({
      lo: [-0.13, -0.13, -0.31],
      hi: [0.16, 0.86, 0.33],
      cell: 0.013,
      field: (x, y, z) => {
        const wind = Math.atan2(x - 0.02, z + 0.02);
        let d = body(x, y, z);
        for (const c of climbers) d = melt(d, c(x, y, z), 0.012);
        for (const h of hooks) d = melt(d, h(x, y, z), 0.02);
        return d + 0.0022 * Math.sin(47 * y + 31 * z + 2 * wind);
      },
      paint: flesh,
    }),
    // four petals hang open round the lamp
    petals = [0, 1, 2, 3, 4].map((k) =>
      sheet({
        nu: 8,
        nv: 11,
        thick: 0.008,
        at: (u, v) => {
          const down = 1 - v,
            long = 0.175 + 0.045 * Math.sin(k * 2.4 + 1),
            w = (u - 0.5) * 2 * (0.95 * (1 - down ** 3.2) + 0.02),
            a = (k * 2 * PI) / 5 + 0.4 + w * 0.62,
            r = 0.022 + 0.082 * Math.sin(Math.min(1, down * 1.15) * PI * 0.55) + 0.075 * down ** 3 + 0.008 * Math.cos(w * 3);
          return [end[0] + Math.sin(a) * r, end[1] + 0.014 - long * (down - 0.22 * down ** 4), end[2] + Math.cos(a) * r];
        },
        paint: (u, v, inside) => {
          const rib = Math.abs(Math.sin((u - 0.5) * 11)),
            c = inside ? mixc(FLESH.pale, FLESH.skin, v) : mixc(FLESH.skin, FLESH.dark, 0.35 + 0.4 * v);
          return mixc(c, FLESH.dark, 0.6 * smooth(0.3, 0.05, rib) + 0.7 * smooth(0.2, 0, v));
        },
      }),
    ),
    // weed that came up with her: off the growth, off the belt
    ribbon = (from, len, a, w = 0.012) =>
      sheet({
        nu: 3,
        nv: 12,
        thick: 0.003,
        at: (u, v) => {
          const s = 1 - v,
            wide = (u - 0.5) * 2 * w * (0.45 + 0.55 * Math.sin(PI * Math.min(1, 0.15 + 0.9 * s))),
            sway = 0.01 * Math.sin(s * 11 + a * 3) + 0.004 * Math.sin(s * 40 + a);
          return [from[0] + Math.cos(a) * wide + Math.sin(a) * sway, from[1] - len * s, from[2] - Math.sin(a) * wide + Math.cos(a) * sway + 0.012 * s];
        },
        paint: (u, v) => mixc(WEED, WEED_HI, Math.abs(u - 0.5) < 0.2 ? 0.9 : 0.35 * v),
      }),
    weeds = [
      ribbon([0.19, 0.31, 0.092], 0.3, 0.5),
      ribbon([0.175, 0.31, 0.105], 0.22, 0.2, 0.008),
      ribbon([0.245, 0.33, 0.02], 0.24, 1.4, 0.011),
      ribbon([0.13, 0.3, -0.125], 0.36, PI - 0.4, 0.013),
      ribbon([0.09, 0.31, -0.13], 0.27, PI, 0.009),
      ribbon([-0.06, 0.02, 0.135], 0.3, -0.3, 0.01),
      ribbon([-0.075, 0.02, 0.13], 0.2, -0.5, 0.008),
      ribbon([0.03, 0.02, -0.14], 0.33, PI, 0.012),
      ribbon([0.0, 0.02, -0.14], 0.22, PI, 0.009),
    ],
    glows = (list) => mergeGeometries(list.map((g) => bare(dye(g, [1, 1, 1]))));
  // her hair came down: wet ropes of it out from under the hat (the head's own space)
  const ropes = [
      // [where it leaves the hat, where it hangs, how thick]
      [[-0.064, 0.155, 0.055], [-0.083, 0.07, 0.056], [-0.07, -0.03, 0.074], 0.0078],
      [[-0.05, 0.16, 0.07], [-0.068, 0.09, 0.075], [-0.062, 0.0, 0.086], 0.0062],
      [[-0.028, 0.168, 0.085], [-0.047, 0.115, 0.092], [-0.05, 0.035, 0.092], 0.005],
      [[-0.012, 0.172, 0.09], [-0.022, 0.128, 0.099], [-0.031, 0.075, 0.098], 0.0036],
      [[-0.078, 0.145, 0.03], [-0.093, 0.06, 0.028], [-0.092, -0.06, 0.05], 0.0088],
      [[-0.086, 0.14, 0.0], [-0.099, 0.05, -0.004], [-0.1, -0.08, 0.01], 0.0098],
      [[-0.075, 0.12, -0.045], [-0.09, 0.02, -0.055], [-0.095, -0.12, -0.05], 0.0112],
      [[-0.05, 0.1, -0.085], [-0.062, 0.0, -0.108], [-0.07, -0.15, -0.125], 0.0125],
      [[-0.015, 0.1, -0.1], [-0.022, 0.0, -0.122], [-0.03, -0.19, -0.142], 0.0135],
      [[0.022, 0.1, -0.1], [0.018, 0.0, -0.122], [0.012, -0.17, -0.142], 0.0125],
      [[0.07, 0.15, 0.052], [0.088, 0.1, 0.05], [0.094, 0.05, 0.058], 0.005],
    ],
    LOCKS = ropes.map(([a, b, c, r]) =>
      chain(
        vine(
          [
            [...a, r],
            [...b, r * 0.95],
            [...c, r * 0.6],
            [c[0] + 0.004, c[1] - 0.035, c[2] + 0.004, 0.0012],
          ],
          12,
        ),
      ),
    ),
    locks = sculpt({
      lo: [-0.15, -0.3, -0.2],
      hi: [0.13, 0.2, 0.14],
      cell: 0.0068,
      field: (x, y, z) => {
        let d = 9;
        for (const l of LOCKS) d = Math.min(d, l(x, y, z));
        return d + 0.0011 * Math.sin(260 * x + 190 * z + 9 * y);
      },
      paint: (x, y, z, n, shut) =>
        mixc(
          mixc(lin(40, 36, 40), lin(104, 110, 112), 0.8 * smooth(0.35, 0.95, Math.sin(260 * x + 190 * z + 9 * y))),
          lin(12, 12, 18),
          Math.min(1, 0.9 * shut),
        ),
    });
  grown = {
    chest: mergeGeometries([chest, ...weeds].map(bare)),
    face: mergeGeometries([face, locks].map(bare)),
    stalk: mergeGeometries([stalk, ...petals].map(bare)),
    end,
    budGlow: glows(BUDS.filter((b) => b[2]).map(([c, r]) => new THREE.SphereGeometry(r * 0.72, 9, 7).translate(c[0], c[1] + 0.05 * r, c[2] + 0.18 * r))),
    eyeGlow: glows([new THREE.SphereGeometry(0.0125, 10, 8).translate(socket[0], socket[1], socket[2] + 0.0015)]),
    lampGlow: glows([new THREE.SphereGeometry(0.056, 12, 9).scale(1, 1.35, 1).translate(end[0], end[1] - 0.09, end[2])]),
  };
  for (const g of Object.values(grown)) if (g.isBufferGeometry) keep(g);
  return grown;
}

// ------------------------------------------------------------------------------------------------------------------------------- what she holds
/** the weapon you died with, at the size it has on her, as a few meshes with its length along +y: the way a thing thrown down lies (impactfx.js dropBell) */
export function weaponOf(id, tex) {
  const melee = !GUNS[id];
  if (!id || id === 'fists' || (melee && !MELEE_MAKERS[id])) return null;
  const rig = melee ? MELEE_MAKERS[id](tex.flarecannon_atlas, tex.guns_atlas) : GUNS[id](tex.flarecannon_atlas, tex.guns_atlas, { hands: false }),
    top = melee ? rig.hold : rig.group,
    along = new THREE.Matrix4().makeRotationX(PI / 2),
    flat = new THREE.Group(),
    back = new THREE.Matrix4();
  if (melee) {
    rig.anim({ a: 0, b: 0, c: 0, t: 0 });
    for (const g of rig.gloves ?? []) g.removeFromParent();
    top.position.set(0, 0, 0);
    top.rotation.set(0, 0, 0);
  } else along.scale(V(GUN_SIZE, GUN_SIZE, GUN_SIZE));
  top.updateMatrixWorld(true);
  back.copy(top.matrixWorld).invert();
  top.traverse((m) => {
    if (!m.isMesh || m.material.transparent) return; // (the flash, a blur)
    for (let o = m; o && o !== top; o = o.parent) if (!o.visible) return;
    const q = new THREE.Mesh(m.geometry.clone(), m.material);
    q.geometry.applyMatrix4(m.matrixWorld.clone().premultiply(back));
    if (!melee) q.geometry.applyMatrix4(along);
    flat.add(q);
  });
  for (const m of new Set(flat.children.map((q) => q.material))) weld(flat, m); // (one piece for each paint)
  if (!melee) flat.rotation.x = -PI / 2;
  return { flat, melee };
}

// ------------------------------------------------------------------------------------------------------------------------------- how it carries her
const mix = (a, b, k) => a + (b - a) * k,
  mixA = (a, b, k) => a.map((v, i) => mix(v, b[i], k)),
  UPRIGHT = { side: 1 };
/** where everything of her is when it is over: on her back, or on her face */
function lying(style, side) {
  const down = style === 'crumple';
  return down
    ? {
        hips: V(0, 0.128, 0),
        hipTurn: [1.5, 0, 0.1 * side],
        chest: [0.05, 0.12 * side, 0.1 * side],
        head: [-0.22, 0.95 * side, 0],
        feet: [V(0.14, 0.18, -0.8), V(-0.2, 0.18, -0.72)],
        tip: 1.25,
        hands: [V(0.36, 0.05, side > 0 ? 0.95 : 0.05), V(-0.36, 0.05, side < 0 ? 0.95 : 0.05)],
        fingers: [V(0.2, 0, side > 0 ? 1 : -1), V(-0.2, 0, side < 0 ? 1 : -1)],
        palm: V(0, 1, 0),
        lamp: [-1, 0.1, -0.25],
        stalk: [-0.62, 0, 0.5 * side],
        hat: { at: [0.3 * side, 0.02, 1.02], turn: [0.12, 0.9, 0.05] },
      }
    : {
        hips: V(0, 0.145, 0),
        hipTurn: [-1.52, 0, 0.06 * side],
        chest: [-0.03, 0.1 * side, 0.14 * side],
        head: [-0.18, 0.75 * side, 0.2 * side],
        feet: [V(0.17, 0.09, 0.82), V(-0.24, 0.09, 0.7)],
        tip: -1.15,
        hands: [V(0.52, 0.05, -0.36), V(-0.5, 0.05, -0.12)],
        fingers: [V(1, 0, -0.3), V(-1, 0, 0.25)],
        palm: V(0, -1, 0),
        lamp: [-0.85, -0.5, 0.2],
        stalk: [0.66, 0, 0.35 * side],
        hat: { at: [0.34 * side, 0.02, -1.0], turn: [0.1, 2.2, -0.05] },
      };
}
/** the stance of somebody who does not carry herself (the shape of ines.js `stance`) */
function hung(p) {
  const {
      t = 0,
      walk = 0,
      phase = 0,
      look = 0,
      raise = 0,
      blow = 0,
      rec = 0,
      kick = 0,
      awake = 1,
      armed = true,
      melee = false,
      reel = 0,
      gaze = 0,
      swayF = 0,
      swayS = 0,
    } = p,
    S = stance({ t: 0, walk: 0.72 * walk, phase, look: 0 }),
    sway = Math.sin(t * 1.3),
    up = raise * (1 - rec),
    tug = Math.sin(phase * 2 + 0.6) * walk, // each step is a pull from above
    live = awake ? 1 : 0;
  S.hips.set(-0.02 + 0.035 * Math.sin(phase) * walk + 0.012 * sway, 0.905 + 0.022 * tug - 0.012 * reel, 0.01);
  S.hipTurn = [0.06 + 0.06 * walk, 0.2 * Math.sin(phase) * walk, 0.05 + 0.07 * Math.sin(phase) * walk];
  // slung from the left shoulder: that side is up, the rest of her sags from it. When the gun comes up she is pulled straight
  S.chest = [
    0.26 - 0.2 * up + 0.05 * walk + 0.02 * sway + 0.3 * blow * (melee ? 1 : 0) - 0.4 * reel + swayF,
    -0.12 * Math.sin(phase) * walk + 0.35 * look * live + (armed && !melee ? 0.34 * up : 0) + 0.3 * reel,
    0.16 - 0.09 * up + 0.035 * Math.sin(t * 1.3 + 1) + swayS,
  ];
  S.head = [
    0.34 - 0.5 * up - 0.14 * live - 0.7 * gaze + 0.05 * tug - 0.3 * reel,
    0.45 * look * live - (armed && !melee ? 0.3 * up : 0) + 0.04 * sway,
    -0.5 + 0.34 * up + 0.08 * Math.sin(phase + 1) * walk + 0.05 * Math.sin(t * 0.9),
  ];
  // the left foot is dragged, on its toes
  const L = S.feet[0];
  L.at.z = L.at.z * 0.55 - 0.1 * walk;
  L.tip = 0.55 * walk + 0.12;
  L.turn = 0.4;
  L.at.y = 0.088 * Math.cos(L.tip) + 0.2 * Math.sin(L.tip);
  // the left arm is only hanging there
  const swing = 0.07 * Math.sin(phase + 0.7) * walk + 0.02 * Math.sin(t * 1.3 - 0.6);
  Object.assign(S.hands[0], { hip: false, at: V(0.235 + 0.12 * reel, 0.775 + 0.2 * reel, 0.13 + swing), fingers: V(0.04, -1, 0.14), back: V(1, 0.1, 0.25) });
  Object.assign(S.hands[1], { hip: false, back: V(-1, 0.1, 0.25) });
  const R = S.hands[1];
  if (!armed) {
    // nothing in her hands: both come up, and down on you
    for (const h of S.hands) {
      h.at.lerp(V(h.s * 0.2, 1.62, 0.16), raise * (1 - blow)).lerp(V(h.s * 0.13, 1.0, 0.5), blow * (1 - rec));
      h.fingers.lerp(V(-h.s * 0.12, 0.25, 1), up).normalize();
      if (up > 0.1) h.back = V(h.s * 0.3, 1, -0.1);
    }
  } else if (melee) {
    R.at.set(-0.27, 0.84 + 0.02 * tug, 0.02 + swing);
    R.at.lerp(V(-0.22, 1.6, 0.0), raise * (1 - blow)).lerp(V(-0.08, 0.98, 0.42), blow * (1 - rec));
    S.gun = { pitch: mix(mix(mix(2.42, 0.95, raise), -1.75, blow), 2.42, rec), yaw: 0.1 };
    if (raise > 0) R.pole = [-0.9, 0.2, -0.4];
    S.haft = twoHands(p.id, { raise, blow, rec, it: true });
    if (S.haft) R.pole = undefined;
  } else {
    // the gun hangs in her hand; then the arm goes out straight, all by itself
    const y = 0.5 * look * up;
    R.at.set(-0.265, 0.83 + 0.015 * tug, 0.1 + swing * 0.6);
    R.at.lerp(V(-0.2 + 0.42 * Math.sin(y), 1.33 + 0.07 * kick, 0.46 * Math.cos(y) - 0.09 * kick), up);
    S.gun = { pitch: mix(-1.12, 0.02, up) + 0.36 * kick, yaw: y + 0.12 * (1 - up), roll: 0.12 * up };
  }
  S.wind = [0.05 * sway, 0, -0.1 * walk, 0];
  return S;
}
/** ... and of somebody it has let go of: `T` seconds since */
function dropped(S, p) {
  const { style, side = 1 } = p.die ?? UPRIGHT,
    T = p.dead * DIE_TIME,
    E = lying(style, side),
    knees = style === 'crumple' ? clamp01(T / 0.28) ** 2 : 0,
    k = style === 'thrown' ? 1 - (1 - clamp01(T / THROWN.air)) ** 2 : style === 'crumple' ? clamp01((T - 0.24) / 0.42) ** 2 : clamp01(T / 0.6) ** 2;
  if (knees) {
    // straight down first, onto her knees
    S.hips.lerp(V(0, 0.5, -0.02), knees);
    S.feet.forEach((f) => {
      f.at.lerp(V(f.s * 0.13, 0.1, -0.36), knees);
      f.tip = mix(f.tip, 1.2, knees);
    });
    S.chest = mixA(S.chest, [0.5, 0.1, 0.12], knees);
    S.head = mixA(S.head, [0.6, 0, -0.3], knees);
    for (const h of S.hands) h.at.lerp(V(h.s * 0.27, 0.42, 0.1), knees);
  }
  S.hips.lerp(E.hips, k);
  S.hipTurn = mixA(S.hipTurn, E.hipTurn, k);
  S.chest = mixA(S.chest, E.chest, k);
  S.head = mixA(S.head, E.head, k);
  S.feet.forEach((f, i) => {
    f.at.lerp(E.feet[i], k);
    f.tip = mix(f.tip, E.tip, k);
    f.turn = mix(f.turn, f.s * 0.35, k);
  });
  S.hands.forEach((h, i) => {
    h.at.lerp(E.hands[i], k);
    h.fingers.lerp(E.fingers[i], k).normalize();
    h.back = h.back.clone().lerp(E.palm, k);
    h.pole = [h.s, 0.35, 0];
  });
  S.gun = S.haft = null;
  if (k > 0.3) S.lamp = E.lamp;
  S.hat = { ...E.hat, k: clamp01((k - 0.35) / 0.55) };
  S.stalkTo = E.stalk;
  S.fell = k;
  S.wind = [0, 0, 0, 0];
  return S;
}

/** her hands on a gun of `weaponOf`, which has its size already, and on something to hit with */
export const GRIP_GUN = Object.fromEntries(Object.entries(GRIPS).map(([k, g]) => [k, { at: g.at.map((v) => v * GUN_SIZE), rot: g.rot }]));
export const GRIP_MELEE = { right: { at: [0, 0, 0], rot: [0, PI / 2 + 0.5, 0] }, left: GRIPS.left };
/**
 * her, for the creature `kind` with the weapon `gun` (a weapon's id). `tex` = the view's paintings; `light` = the coarser cut (she is never looked at from nearer than
 * an arm's length, and never holds still for it)
 */
export function makeKept(tex, gun, { light = true } = {}) {
  const G = growth(),
    mat = bodyPaint({ emissive: 0x0c1216 }),
    weapon = weaponOf(gun, tex),
    holder = weapon && new THREE.Group().add(weapon.flat),
    grips = weapon?.melee ? GRIP_MELEE : GRIP_GUN;
  let S = null;
  const view = makeInes({
    look: DROWNED,
    light,
    mat,
    gun: holder,
    grips,
    size: 1,
    moves: (p) => {
      S = hung({ ...p, armed: !!weapon, melee: !!weapon?.melee, id: gun });
      return p.dead > 0 ? dropped(S, p) : S;
    },
  });
  const { rig, J, glow } = view,
    add = (parent, geo, m) => {
      const o = new THREE.Mesh(geo, m);
      parent.add(o);
      return o;
    };
  add(J.chest, G.chest, mat);
  add(J.head, G.face, mat);
  add(J.chest, G.budGlow, glow);
  add(J.head, G.eyeGlow, glow);
  J.stalk = new THREE.Group();
  J.stalk.position.set(0.045, 0.32, -0.125);
  J.chest.add(J.stalk);
  add(J.stalk, G.stalk, mat);
  add(J.stalk, G.lampGlow, glow);
  J.rig = rig;
  // what falls out of her hand when she dies, straight on its own joint (impactfx.js dropBell)
  J.gun = weapon?.flat ?? new THREE.Group();
  rig.rotation.order = 'YXZ';
  let done = false;
  function pose(p) {
    if (p.dead > 0) glow.color.multiplyScalar(1 - 0.92 * clamp01(p.dead * 1.3)); // the lamp goes out
    if (p.dead >= 1 && done && !p.fresh) return; // she lies there
    done = p.dead >= 1;
    const b = blowPhases(p),
      melee = !weapon || weapon.melee,
      dead = p.dead > 0;
    view.pose({
      ...p,
      raise: melee ? b.raise : Math.max(b.raise, clamp01((p.attack ?? 0) / 0.4) ** 2),
      blow: b.slam,
      rec: b.rec,
      kick: melee || dead ? 0 : Math.max(0, b.slam * (1 - b.rec) - 0.1) * (1 - 0.6 * b.rec),
      swayF: dead ? 0 : (p.leanF ?? 0),
      swayS: dead ? 0 : (p.leanS ?? 0),
      look: Math.max(-1, Math.min(1, p.look ?? 0)),
    });
    // the stalk is always pulling a little; it leans over you when she takes aim, and goes slack last
    const t = p.t ?? 0,
      k = S.fell ?? 0,
      up = b.raise * (1 - b.rec);
    J.stalk.rotation.set(
      mix(0.07 * Math.sin(t * 1.1) + 0.05 * Math.sin((p.phase ?? 0) * 2) * (p.walk ?? 0) + 0.12 * up - S.chest[0] * 0.8, S.stalkTo?.[0] ?? 0, k),
      mix(0.1 * Math.sin(t * 0.7) + 0.3 * (p.look ?? 0) * (dead ? 0 : 1), 0, k),
      mix(0.06 * Math.sin(t * 0.9 + 1) - S.chest[2] * 0.9, S.stalkTo?.[2] ?? 0, k),
    );
    rig.rotation.y = p.fall && dead ? p.fall * clamp01(p.dead * 3) : 0;
    rig.position.set(0, 0, 0);
    if (dead && p.die?.style === 'thrown') {
      const T = p.dead * DIE_TIME,
        a = clamp01(T / THROWN.air),
        s = (1 - (1 - clamp01(T / THROWN.slide)) ** 2) * (p.die.dist ?? 0);
      rig.position.set((p.die.lx ?? 0) * s, 4 * THROWN.hop * a * (1 - a), (p.die.lz ?? 0) * s);
    }
    mat.emissive.setRGB(...hitTint(p.flash).map((v, i) => v + [0.0037, 0.006, 0.008][i]));
  }
  pose({ awake: true });
  return { root: view.root, rig, pose, mat, glow, J, ines: view, drop: ['gun', 0.09, 'silent'] };
}
