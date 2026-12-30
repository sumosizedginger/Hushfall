// INES CALDER, harbour pilot, in her thirties: the whole woman (the owner, 2026-12-29: "give me a real fuckin' model of Inez"). Until now the player was two arms.
// The arms are the same ones (arms.js, handshop.js): oilskin sleeves, buckled cuffs, linen round the palms. The rest is made here in the same way, painted in the
// corners: a face with a mended ear, a braid tied off in red, her father's sou'wester, a knitted gansey under a long oilskin coat, sea boots, the lantern on her belt.
//
// She looks toward +z, her left is +x, her soles are at y = 0. `pose(p)`: { t, walk 0..1, run 0..1, phase, aim 0..1, crouch 0..1, slide 0..1, air 0..1, look, up }
// writes the rig only; the root is the place in the world (ground-contract.js). Drawn only: she knows nothing of the rules.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { arm } from './arms.js';
import { bodyPaint, handMesh, outOf, palmOf, wristOf } from './handshop.js';
import { Drape } from './drape.js';
import { keep } from './free.js';
import { ball, carve, coarse, egg, Hose, lin, melt, mixc, rod, sculpt as carveOut, sheet, smooth, speck } from './figurekit.js';

let grain = 1, // (see LIGHT)
  other = null; // whose version of her is being cut now (makeInes `look`); null = herself
const made = {},
  sculpt = (o) => carveOut({ ...o, cell: o.cell * grain });
/** what she is painted with; another `look` lays its own colours over these while it is made */
export const C = {
  skin: lin(212, 150, 120), // (the hands' own)
  flush: lin(200, 104, 84),
  deep: lin(116, 62, 48),
  lip: lin(166, 74, 64),
  scar: lin(236, 190, 170),
  brow: lin(66, 34, 22),
  hair: lin(122, 58, 30),
  shine: lin(178, 96, 48),
  dark: lin(46, 22, 16),
  oil: lin(196, 146, 40), // the coat, a step lighter than the sleeve's shadows
  ridge: lin(226, 182, 74),
  crease: lin(70, 50, 24),
  wet: lin(104, 80, 36),
  lining: lin(84, 60, 38),
  wool: lin(38, 52, 84),
  woolHi: lin(66, 84, 122),
  woolLo: lin(16, 22, 40),
  cloth: lin(58, 54, 60),
  clothHi: lin(84, 78, 82),
  clothLo: lin(24, 22, 28),
  red: lin(168, 38, 30),
  redLo: lin(86, 16, 18),
  hide: lin(92, 56, 34),
  hideHi: lin(146, 96, 58),
  hideLo: lin(40, 24, 18),
  boot: lin(50, 44, 44),
  bootHi: lin(92, 82, 76),
  bootLo: lin(20, 18, 22),
  sole: lin(128, 104, 74),
  brass: lin(214, 164, 70),
  brassLo: lin(110, 72, 28),
  iron: lin(60, 66, 76),
  white: lin(222, 214, 200), // of the eye
  iris: lin(98, 142, 128), // grey-green, like the harbour
  irisRim: lin(28, 50, 52),
  pupil: lin(12, 12, 16),
};
const TAU = Math.PI * 2;

// ------------------------------------------------------------------------------------------------------------------------------------- the head
// (its own space: the joint where the skull sits on the neck; chin at -0.01, crown at 0.22, the face toward +z)
const EYE = [0.0315, 0.1035, 0.0695];
function skull(x, y, z) {
  const X = Math.abs(x);
  let d = egg(x, y, z, [0, 0.135, -0.012], [0.074, 0.088, 0.094]);
  d = melt(d, rod(X, y, z, [0.0445, 0.055, 0.008], [0.0095, 0.01, 0.067], 0.019, 0.0145), 0.05); // the jaw
  d = melt(d, ball(x, y, z, [0, 0.0085, 0.0785], 0.0145), 0.018); // the chin
  d = melt(d, ball(X, y, z, [0.0425, 0.0835, 0.048], 0.0245), 0.034); // cheekbones
  d = melt(d, ball(X, y, z, [0.0345, 0.054, 0.042], 0.0225), 0.05); // the cheek under them
  d = melt(d, egg(x, y, z, [0, 0.047, 0.0635], [0.035, 0.029, 0.0285]), 0.03); // the mouth's mound
  d = melt(d, rod(X, y, z, [0.012, 0.1225, 0.0765], [0.045, 0.1235, 0.058], 0.0095), 0.016); // the brow
  d = carve(d, ball(X, y, z, [EYE[0], 0.1035, 0.0945], 0.0185), 0.01); // the hollow of the eye
  d = melt(d, rod(x, y, z, [0, 0.121, 0.0795], [0, 0.0785, 0.0985], 0.0062, 0.0066), 0.016); // the nose: it starts between the brows and has a root in the cheeks
  d = melt(d, ball(X, y, z, [0.0082, 0.0742, 0.0905], 0.0056), 0.009);
  d = melt(d, rod(X, y, z, [0, 0.0466, 0.0945], [0.0225, 0.0432, 0.0805], 0.0042, 0.0016), 0.005); // the lips
  d = melt(d, rod(X, y, z, [0, 0.0375, 0.0925], [0.0205, 0.0414, 0.0805], 0.005, 0.0016), 0.005);
  d = carve(d, rod(X, y, z, [0, 0.0265, 0.1015], [0.012, 0.0275, 0.099], 0.0098), 0.008); // the dip under the lower lip
  d = carve(d, ball(x, y, z, [0, 0.0605, 0.1035], 0.0085), 0.008); // and the one under the nose
  return other?.skull?.(d, x, y, z) ?? d;
}
/** an ear; the left one has a piece out of it (her father's accident, design/LORE.md) */
function ear(x, y, z) {
  const X = Math.abs(x);
  let d = melt(egg(X, y, z, [0.0785, 0.1, -0.009], [0.0085, 0.0215, 0.0175]), ball(X, y, z, [0.0765, 0.0735, -0.001], 0.0075), 0.014); // the shell and the lobe
  d = carve(d, egg(X, y, z, [0.0875, 0.1, -0.0055], [0.0075, 0.0145, 0.0105]), 0.003); // the hollow inside its rim
  d = carve(d, ball(X, y, z, [0.085, 0.0895, 0.002], 0.0062), 0.003); // the way in
  d = melt(d, ball(X, y, z, [0.0775, 0.0905, 0.0085], 0.0042), 0.004); // the little flap before it
  return x > 0 ? carve(d, ball(x, y, z, [0.081, 0.114, -0.0255], 0.0105), 0.002) : d;
}
const neck = (x, y, z) => rod(x, y, z, [0, -0.1, -0.026], [0, 0.05, -0.012], 0.047, 0.043);
/** the hair: drawn back over the ears to the nape, a loose lock at each temple */
function hair(x, y, z) {
  const X = Math.abs(x),
    line = 0.17 - 0.055 * smooth(0.018, 0.08, X) - 0.9 * Math.max(0, 0.055 - z) * smooth(0.02, 0.07, X), // the hairline: high in front, down before the ear
    flow = Math.atan2(y - 0.09, -z + 0.03),
    strand = 0.001 * Math.sin(flow * 34 + X * 160) + 0.0006 * Math.sin(flow * 71 + X * 90 + 2);
  let d = egg(x, y, z, [0, 0.137, -0.018], [0.082, 0.092, 0.1]) + strand;
  d = melt(d, egg(x, y, z, [0, 0.062, -0.075], [0.054, 0.05, 0.042]) + strand, 0.03); // gathered at the nape
  d = Math.max(d, (line - y) * 0.8);
  const lock = rod(X, y, z, [0.066, 0.152, 0.05], [0.0745, 0.098, 0.047], 0.0085, 0.0055) + strand * 0.6,
    tip = rod(X, y, z, [0.0745, 0.098, 0.047], [0.069, x > 0 ? 0.034 : 0.052, 0.054], 0.0055, 0.0018);
  return Math.min(d, melt(lock, tip, 0.004));
}
const paintHair = (x, y, z, n, shut) => {
  const X = Math.abs(x),
    flow = Math.atan2(y - 0.09, -z + 0.03),
    s = Math.sin(flow * 34 + X * 160) + 0.6 * Math.sin(flow * 71 + X * 90 + 2);
  return mixc(mixc(C.hair, C.shine, 0.75 * smooth(0.35, 1.3, s)), C.dark, Math.min(1, 0.8 * smooth(-0.35, -1.3, s) + 0.45 * shut)).map(
    (q) => q * (0.95 + 0.1 * speck(x, y, z)),
  );
};
function paintSkin(x, y, z, n, shut) {
  const X = Math.abs(x);
  let c = mixc(C.skin, C.flush, 0.36 * smooth(0.032, 0.006, Math.hypot(X - 0.042, y - 0.074, z - 0.068))); // weather on the cheeks
  c = mixc(c, C.flush, 0.2 * smooth(0.016, 0.005, Math.hypot(x, y - 0.076, z - 0.104)));
  if (y > 0.068 && y < 0.093 && z > 0.05 && X < 0.05) c = mixc(c, C.deep, 0.34 * smooth(0.84, 0.94, speck(Math.round(x * 300), Math.round(y * 300), 1))); // freckles
  c = mixc(c, C.deep, 0.24 * smooth(0.024, 0.015, Math.hypot(X - 0.0315, y - 0.098, z - 0.078))); // tired round the eyes
  if (z > 0.045) {
    // the mouth and the brows are drawn on the face as a painter would: by their lines, whatever the flesh does under them
    const q = Math.min(1, X / 0.0245),
      line = 0.0424 + 0.0007 * q * q - 0.0008 * smooth(0.006, 0, X),
      upper = 0.0056 * (1 - q * q) ** 0.8 - 0.0008 * smooth(0.004, 0, X),
      lower = 0.0072 * (1 - Math.min(1, X / 0.0215) ** 2) ** 0.7,
      over = y - line;
    if (X < 0.0245) c = mixc(c, C.lip, (over > 0 ? 0.88 : 0.72) * smooth(0.0012, -0.0006, over > 0 ? over - upper : -over - lower));
    if (X < 0.027) c = mixc(c, C.dark, 0.9 * smooth(0.0018, 0.0006, Math.abs(over)) * smooth(0.027, 0.023, X));
    const t = (X - 0.0145) / 0.036,
      arch = 0.1246 + 0.0062 * Math.sin(Math.min(1, Math.max(0, t)) * 2.2) - 0.006 * Math.max(0, t - 0.6),
      thick = 0.0036 * (1 - 0.62 * Math.max(0, t));
    if (t > -0.05 && t < 1.05) c = mixc(c, C.brow, 0.9 * smooth(0.0015, -0.0005, Math.abs(y - arch) - thick));
  }
  // thirty-odd years of weather: a line from the nose to the mouth, one under each eye, two at the corner of it
  const crease = (a, b, w) => smooth(w, w * 0.2, rod(X, y, 0, [a[0], a[1], 0], [b[0], b[1], 0], 0.0002));
  if (z > 0.02) {
    c = mixc(c, C.deep, 0.42 * crease([0.0155, 0.0715], [0.0275, 0.0475], 0.0026));
    c = mixc(c, C.deep, 0.4 * crease([0.0215, 0.0855], [0.0405, 0.0865], 0.0026));
    c = mixc(c, C.deep, 0.34 * Math.max(crease([0.0515, 0.1035], [0.0595, 0.1075], 0.002), crease([0.0515, 0.099], [0.059, 0.0975], 0.002)));
  }
  const under = 1 - 0.85 * smooth(0.03, 0.014, Math.hypot(x, y - 0.07, z - 0.095)); // (a shadow under the nose reads as a black blob from across a street)
  if (x > 0.05) c = mixc(c, C.scar, 0.85 * smooth(0.0052, 0.002, Math.abs(rod(x, y, z, [0.079, 0.106, -0.03], [0.068, 0.088, 0.03], 0.0015)))); // the scar
  c = mixc(c, C.deep, Math.min(1, (0.55 * shut + 0.24 * smooth(-0.2, -0.9, n[1])) * under + 0.5 * smooth(0.0, -0.06, y)));
  const k = 0.96 + 0.08 * speck(x, y, z);
  c = other?.skin?.(c, x, y, z) ?? c;
  return c.map((q) => q * k);
}

/** an eye: white, iris, pupil, a light in it; two lids with a dark lash line */
function eyeParts(side) {
  const parts = [],
    r = 0.0152,
    place = (g) => g.translate(side * EYE[0], EYE[1], EYE[2]),
    paint = (g, f) => {
      const p = g.attributes.position,
        c = [];
      for (let i = 0; i < p.count; i++) c.push(...f(p.getX(i) / r, p.getY(i) / r, p.getZ(i) / r));
      g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
      g.deleteAttribute('uv');
      return g;
    };
  parts.push(
    paint(new THREE.SphereGeometry(r, 26, 26).rotateX(Math.PI / 2), (x, y, z) => {
      const q = Math.hypot(x + side * 0.05, y),
        white = mixc(C.white, C.deep, 0.35 * smooth(0.5, 0.95, Math.abs(x)));
      if (z < 0) return white;
      if (Math.hypot(x + side * 0.05 + 0.2, y - 0.2) < 0.12) return [1.6, 1.6, 1.5]; // the light in it
      if (q < 0.24) return C.pupil;
      if (q < 0.54) return q > 0.45 ? C.irisRim : C.iris;
      return white;
    }),
  );
  const lid = (up) => {
    const g = new THREE.SphereGeometry(r * 1.13, 26, 12, 0, TAU, 0, up ? 1.5 : 1.27);
    if (!up) g.rotateZ(Math.PI);
    g.rotateX(up ? -0.17 : 0.15).rotateZ(side * 0.06);
    const n = g.attributes.position.count / 27,
      c = [];
    for (let j = 0; j < n; j++)
      for (let i = 0; i <= 26; i++) c.push(...(j === n - 1 ? C.dark : j === n - 2 && up ? mixc(C.skin, C.dark, 0.75) : mixc(C.skin, C.deep, up ? 0.4 : 0.22)));
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    g.deleteAttribute('uv');
    return g;
  };
  parts.push(lid(true), lid(false));
  return parts.map(place);
}

/** her father's sou'wester: a dome in six panels, a brim turned up in front and long behind */
function souwester() {
  const g = sheet({
    round: true,
    nu: 48,
    nv: 18,
    thick: 0.006,
    at: (u, v) => {
      const a = u * TAU,
        back = (1 - Math.cos(a)) / 2;
      if (v < 0.45) {
        const w = 1 - v / 0.45,
          out = 0.046 + 0.088 * back ** 2.4 - 0.012 * Math.sin(a) ** 2,
          wave = 0.005 * Math.sin(3 * a + 0.8) * w,
          y = w * (0.016 * (1 - back) ** 3 - 0.022 * Math.sin(a) ** 2 - 0.068 * back ** 3) + wave;
        return [Math.sin(a) * (0.0895 + out * w), y, Math.cos(a) * (0.108 + out * w)];
      }
      const b = ((v - 0.45) / 0.55) * (Math.PI / 2),
        seam = 1 + 0.022 * Math.abs(Math.sin(a * 3)) * Math.sin(2 * b), // the panels swell between their seams
        c = Math.cos(b) ** 0.86;
      return [Math.sin(a) * 0.0895 * c * seam, Math.sin(b) * 0.088, Math.cos(a) * 0.108 * c * seam];
    },
    paint: (u, v, inside, p) => {
      if (inside) return mixc(C.lining, C.crease, 0.4);
      const a = u * TAU,
        seam = v > 0.47 ? smooth(0.1, 0.02, Math.abs(Math.sin(a * 3))) : 0,
        stitch = v < 0.45 ? smooth(0.55, 0.9, Math.abs(Math.sin(v * 44))) * 0.25 : 0,
        band = v > 0.43 && v < 0.52 ? 1 : 0;
      let c = mixc(C.oil, C.ridge, 0.65 * smooth(0.45, 0.9, 0.5 + 0.5 * Math.sin(p[0] * 60 + 3 * Math.sin(p[2] * 38))));
      c = mixc(c, C.wet, 0.5 * smooth(0.7, 1, 0.5 + 0.5 * Math.sin(p[2] * 71 + p[0] * 33)) + stitch);
      if (v < 0.04) c = C.ridge;
      return band ? C.hide : mixc(c, C.crease, 0.85 * seam);
    },
  });
  return bare(g);
}
/** the Harbour Board's badge, on the right breast of the coat: a lit tower in brass */
function badgeOf() {
  const badge = [new THREE.CylinderGeometry(0.0175, 0.0175, 0.005, 16), new THREE.TorusGeometry(0.0165, 0.0026, 6, 18).rotateX(Math.PI / 2)].map((b, i) =>
    dye(b, i ? C.brass : C.brassLo),
  );
  badge.push(dye(new THREE.ConeGeometry(0.0072, 0.022, 5).rotateX(-Math.PI / 2).translate(0, 0.004, -0.001), C.brass)); // the Board's light on its tower
  return mergeGeometries(badge.map(bare))
    .rotateX(Math.PI / 2 - 0.1)
    .rotateY(-0.86)
    .translate(...trunk(0.262, TAU - 0.86, 0.031));
}
export const bare = (g) => {
  if (g.attributes.uv) g.deleteAttribute('uv');
  if (!g.index) g.setIndex([...new Array(g.attributes.position.count).keys()]);
  return g;
};
export const dye = (g, c) => {
  const n = g.attributes.position.count,
    a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set(c, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
};

// ------------------------------------------------------------------------------------------------------------------------------------- the trunk
// (the chest's own space: the belt is y = 0)
const TRUNK = [
  // [y, half width, front, back]
  [-0.16, 0.156, 0.108, 0.122],
  [-0.08, 0.146, 0.104, 0.114],
  [0.0, 0.122, 0.092, 0.092],
  [0.07, 0.124, 0.096, 0.09],
  [0.14, 0.137, 0.104, 0.097],
  [0.21, 0.149, 0.116, 0.104],
  [0.27, 0.152, 0.112, 0.104],
  [0.32, 0.15, 0.094, 0.098],
  [0.36, 0.132, 0.076, 0.086],
  [0.39, 0.094, 0.062, 0.07],
  [0.42, 0.06, 0.052, 0.056],
];
export function trunk(y, a, out) {
  let i = 0;
  while (i < TRUNK.length - 2 && y > TRUNK[i + 1][0]) i++;
  const [p, q, r, s] = [TRUNK[Math.max(0, i - 1)], TRUNK[i], TRUNK[i + 1], TRUNK[Math.min(TRUNK.length - 1, i + 2)]],
    t = Math.min(1, Math.max(0, (y - q[0]) / (r[0] - q[0]))),
    m = (k) => 0.5 * (2 * q[k] + (r[k] - p[k]) * t + (2 * p[k] - 5 * q[k] + 4 * r[k] - s[k]) * t * t + (3 * q[k] - p[k] - 3 * r[k] + s[k]) * t ** 3),
    w = m(1) + out,
    z = (Math.cos(a) > 0 ? m(2) : m(3)) + out,
    bust = 0.016 * Math.exp(-(((y - 0.205) / 0.055) ** 2)) * (Math.exp(-(((a - 0.52) / 0.36) ** 2)) + Math.exp(-(((a - TAU + 0.52) / 0.36) ** 2)));
  return [Math.sin(a) * (w + bust), y, Math.cos(a) * (z + bust) - 0.012];
}
/** the gansey: a fisherman's jersey, cables down the front, ribs at the neck */
const gansey = () =>
  sheet({
    round: true,
    lined: false,
    nu: 72,
    nv: 22,
    at: (u, v) => {
      const y = -0.03 + v * 0.45,
        a = u * TAU;
      return trunk(y, a, 0.0022 * Math.sin(a * 24));
    },
    paint: (u, v) => {
      const a = u * TAU,
        y = -0.03 + v * 0.45,
        rib = Math.sin(a * 24),
        cable = Math.sin(y * 190 + (rib > 0 ? 1.6 : 0) + 2.2 * Math.sin(a * 12));
      let c = mixc(C.wool, C.woolHi, 0.75 * smooth(0.1, 0.9, rib) * (0.4 + 0.6 * smooth(-0.2, 0.7, cable)));
      c = mixc(c, C.woolLo, 0.85 * smooth(-0.1, -0.85, rib));
      return y > 0.375 ? mixc(c, C.woolHi, 0.35) : c;
    },
  });

/** folds in stiff oiled cotton: few, hard in the valley, round on the ridge */
const hard = (x) => 1 - 2 * Math.abs(Math.sin(x)) ** 0.7;
const oiled = (f, x, y) => {
  const stain = 0.5 + 0.5 * Math.sin(x * 23 + 2 * Math.sin(y * 17 + x * 9));
  let c = mixc(C.oil, C.wet, 0.42 * smooth(0.6, 1, stain));
  c = mixc(c, C.ridge, 0.8 * smooth(0.15, 0.75, f));
  return mixc(c, C.crease, 0.85 * smooth(-0.1, -0.75, f));
};
/** how far the coat stands open at height y over the belt, in radians either side of the middle */
const open = (y) => 0.17 + 0.42 * smooth(0.0, 0.2, y) - 0.02 * smooth(0.2, 0.4, y);
const coatFold = (a, y) => {
  const pull = Math.exp(-((y / 0.075) ** 2)); // the belt gathers it
  return hard(a * 9 + 0.6 * Math.sin(y * 20)) * 0.8 * pull + 0.55 * hard(y * 26 + 1.5 * Math.sin(a * 2 + 0.5)) * smooth(0.02, 0.12, y) * smooth(0.36, 0.24, y);
};
const coatTop = () =>
  sheet({
    nu: 56,
    nv: 24,
    thick: 0.007,
    at: (u, v) => {
      const y = -0.012 + v * 0.415,
        g = open(y),
        a = g + u * (TAU - 2 * g),
        edge = Math.min(u, 1 - u) * (TAU - 2 * g),
        lapel = 0.02 * smooth(0.2, 0.05, edge) * smooth(0.1, 0.2, y); // the front edge rolls outward
      return trunk(y, a, 0.0155 + 0.0045 * coatFold(a, y) + lapel);
    },
    paint: (u, v, inside) => {
      if (inside) return C.lining;
      const y = -0.012 + v * 0.415,
        g = open(y),
        a = g + u * (TAU - 2 * g),
        edge = Math.min(u, 1 - u) * (TAU - 2 * g),
        side = a > 1.5 && a < 1.72 ? 1 : a > 4.56 && a < 4.78 ? 1 : 0; // the side seam
      let c = oiled(coatFold(a, y), a, y * 6);
      if (edge < 0.05) c = C.ridge;
      else if (edge < 0.085) c = C.crease;
      if (side && Math.abs(((a > 3 ? a - 4.67 : a - 1.61) * 9) % 1) < 0.12) c = mixc(c, C.crease, 0.7);
      if (Math.abs(y - 0.305) < 0.004 && Math.cos(a) < 0.2) c = C.crease; // the yoke over the back
      return c;
    },
  });
/** the collar, turned up against the wind */
const collar = () =>
  sheet({
    nu: 32,
    nv: 7,
    thick: 0.008,
    at: (u, v) => {
      const a = 0.74 + u * (TAU - 1.48),
        back = (1 - Math.cos(a)) / 2,
        y = 0.362 + 0.026 * back + v * (0.046 + 0.046 * back),
        r = 0.082 + 0.03 * v + 0.004 * Math.sin(a * 5) * v;
      return [Math.sin(a) * (r + 0.012), y, Math.cos(a) * r - 0.018];
    },
    paint: (u, v, inside) =>
      inside ? mixc(C.lining, C.hideHi, 0.25) : v > 0.88 || u < 0.03 || u > 0.97 ? C.ridge : oiled(0.6 * Math.sin(u * 26), u * 5, v * 3),
  });
/** the red neckerchief */
const kerchief = () =>
  sheet({
    nu: 36,
    nv: 22,
    thick: 0.005,
    at: (u, v) => {
      const w = (u - 0.5) * 2, // across, -1 .. 1
        a = w * 0.66 * (0.1 + 0.9 * v), // (inside the coat's edges)
        y = 0.392 - 0.012 * (1 - Math.abs(w)) - (1 - v) * 0.15 * (1 - 0.35 * Math.abs(w)),
        r = trunk(Math.min(y, 0.385), a < 0 ? a + TAU : a, 0.011 + 0.003 * Math.sin(w * 9 + v * 4) + 0.007 * v);
      return [r[0], y, r[2] + 0.004];
    },
    paint: (u, v) => {
      const f = Math.sin((u - 0.5) * 18 + v * 4),
        hem = Math.min(u, 1 - u) * 36; // how many threads in from its two free edges
      if (hem > 1.5 && hem < 3.5) return lin(222, 200, 170); // one pale stripe along the hem
      return mixc(C.red, C.redLo, 0.75 * smooth(0.1, -0.9, f));
    },
  });
/** the braid over her left shoulder: three strands that really go over and under one another, tied off in red */
const braid = () => {
  const curve = new THREE.CatmullRomCurve3(
      [
        [0.028, 0.47, -0.098],
        [0.086, 0.452, -0.075],
        [0.121, 0.415, -0.008],
        [0.114, 0.36, 0.08],
        [0.097, 0.28, 0.133],
        [0.084, 0.2, 0.149],
        [0.085, 0.13, 0.141],
      ].map((p) => new THREE.Vector3(...p)),
    ),
    N = 66,
    WEAVES = 6.5,
    mid = [],
    strands = [[], [], []];
  for (let i = 0; i <= N; i++) {
    const t = i / N,
      p = curve.getPointAt(t * 0.94),
      T = curve.getTangentAt(t * 0.94),
      out = V(p.x * 0.6, 0.02, p.z + 0.02).normalize(),
      side = V().crossVectors(T, out).normalize(),
      w = 0.0215 * (1 - 0.32 * t);
    out.crossVectors(side, T).normalize();
    mid.push(p);
    strands.forEach((S, k) => {
      const a = t * WEAVES * TAU + (k * TAU) / 3;
      S.push([
        ...p
          .clone()
          .addScaledVector(side, Math.sin(a) * w * 0.72)
          .addScaledVector(out, Math.sin(2 * a) * w * 0.4)
          .toArray(),
        w * 0.6,
      ]);
    });
  }
  const end = curve.getPointAt(0.95).toArray(),
    tip = [end[0] + 0.004, end[1] - 0.062, end[2] - 0.004],
    /** [how far, which strand's middle, how far along it] */
    strand = (x, y, z) => {
      let near = 0,
        d = 9;
      mid.forEach((p, i) => {
        const q = (p.x - x) ** 2 + (p.y - y) ** 2 + (p.z - z) ** 2;
        if (q < d) {
          d = q;
          near = i;
        }
      });
      if (d > 0.0025) return [Math.sqrt(d) - 0.03, 0];
      d = 9;
      let second = 9;
      for (const S of strands) {
        let one = 9;
        for (let i = Math.max(0, near - 3); i < Math.min(N, near + 3); i++) {
          const a = S[i],
            b = S[i + 1];
          one = Math.min(one, rod(x, y, z, a, b, a[3], b[3]));
        }
        if (one < d) [d, second] = [one, d];
        else second = Math.min(second, one);
      }
      return [d, second - d];
    },
    tie = (x, y, z) => rod(x, y, z, [end[0], end[1] + 0.006, end[2]], [end[0], end[1] - 0.01, end[2]], 0.0165),
    tail = (x, y, z) => rod(x, y, z, end, tip, 0.0155, 0.005);
  return sculpt({
    lo: [-0.01, 0.02, -0.13],
    hi: [0.16, 0.51, 0.185],
    cell: 0.0062,
    field: (x, y, z) => Math.min(strand(x, y, z)[0], tie(x, y, z), tail(x, y, z)),
    paint: (x, y, z) => {
      const [d, gap] = strand(x, y, z);
      if (tie(x, y, z) < Math.min(d, tail(x, y, z))) return C.red;
      // pale on the round of a strand, dark where the next one goes over it
      return mixc(mixc(C.hair, C.shine, 0.45 * smooth(0.008, 0.016, gap)), C.dark, 0.85 * smooth(0.006, 0.0005, gap));
    },
  });
};
/** the belt over the coat, its buckle, a pouch of shells, the tide tables under their strap */
function belt() {
  const parts = [];
  parts.push(
    sheet({
      round: true,
      nu: 60,
      nv: 6,
      thick: 0.01,
      at: (u, v) => trunk(-0.024 + v * 0.05, u * TAU, 0.0275 + 0.002 * Math.sin(v * Math.PI)),
      paint: (u, v) => (v < 0.17 || v > 0.83 ? C.hideHi : mixc(C.hide, C.hideLo, 0.5 * speck(Math.round(u * 60), Math.round(v * 6), 2))),
    }),
  );
  const box = (w, h, d, x, y, z, ry, c) => dye(new THREE.BoxGeometry(w, h, d).rotateY(ry).translate(x, y, z), c);
  /** a thing that lies flat against the belt at angle `a` round her, its middle `out` from the body */
  const onBelt = (w, h, d, a, y, out, c) => box(w, h, d, ...trunk(y, a < 0 ? a + TAU : a, out), a, c);
  for (const [w, h, x, y] of [
    [0.068, 0.01, 0, 0.026],
    [0.068, 0.01, 0, -0.024],
    [0.01, 0.058, -0.03, 0.001],
    [0.01, 0.058, 0.03, 0.001],
  ])
    parts.push(box(w, h, 0.012, x, y, 0.111, 0, C.brass));
  parts.push(box(0.045, 0.008, 0.014, 0.01, 0.001, 0.113, 0, C.brassLo));
  // the pouch, front right of her; the flap overhangs
  parts.push(
    onBelt(0.07, 0.066, 0.034, -1.62, -0.022, 0.046, C.hide),
    onBelt(0.076, 0.034, 0.04, -1.62, 0.004, 0.048, C.hideHi),
    onBelt(0.012, 0.012, 0.006, -1.62, -0.016, 0.07, C.brass),
  );
  // the tide tables: a fat little book at her left hip
  parts.push(
    onBelt(0.074, 0.088, 0.026, 2.4, 0.002, 0.05, lin(44, 70, 72)),
    onBelt(0.07, 0.082, 0.018, 2.35, 0.002, 0.051, lin(216, 200, 164)),
    onBelt(0.08, 0.014, 0.031, 2.4, 0.006, 0.05, C.hideLo),
  );
  return mergeGeometries(parts.map(bare));
}
const chestParts = () => mergeGeometries([gansey(), coatTop(), collar(), kerchief(), ...(other ? [] : [braid()]), belt(), badgeOf(), ...yoke()].map(bare));
/** the round of each shoulder, where the sleeve is set in */
const yoke = () =>
  [1, -1].map((s) =>
    sculpt({
      lo: [s > 0 ? 0.06 : -0.25, 0.24, -0.1],
      hi: [s > 0 ? 0.25 : -0.06, 0.42, 0.08],
      cell: 0.011,
      soft: [0, 0.24, -0.01, 0.6], // (set into the coat without a bright rim)
      field: (x, y, z) =>
        melt(egg(x * s, y, z, [0.166, 0.318, -0.012], [0.067, 0.066, 0.066]), egg(x * s, y, z, [0.112, 0.342, -0.014], [0.07, 0.046, 0.064]), 0.03),
      paint: (x, y, z) => {
        const a = (Math.atan2(x, z) + TAU) % TAU; // (the coat goes on over the shoulder: one cloth, one paint)
        return oiled(coatFold(a, Math.min(y, 0.4)), a, y * 6);
      },
    }),
  );

// ------------------------------------------------------------------------------------------------------------------------------------- below the belt
const THICK = 0.007;
/** the coat's skirt: real cloth (drape.js), held by the belt, lying on the legs under it, dragged by the air */
class Skirt {
  constructor() {
    this.nu = 52;
    this.nv = 15;
    const paint = (u, v, inside) => {
      if (inside) return mixc(C.lining, C.crease, 0.35 * (1 - v));
      const edge = Math.min(u, 1 - u),
        f = Skirt.fold(u) * (1 - 0.4 * v);
      let c = oiled(f, u * 7, v * 4);
      if (v < 0.05) c = C.crease;
      else if (v < 0.13) c = mixc(c, C.wet, 0.75); // wet along the hem
      if (edge < 0.012) c = C.ridge;
      const pocket = Math.abs(u - 0.2) < 0.055 || Math.abs(u - 0.8) < 0.055;
      if (pocket && Math.abs(v - 0.72) < 0.035) c = v > 0.72 ? C.ridge : C.crease;
      return c;
    };
    this.paint = paint;
    this.geo = null;
  }
  static fold(u) {
    return 0.75 * hard(u * 27 + 0.9 * Math.sin(u * 13)) + 0.4 * Math.sin(u * 11 + 1);
  }
  /** how it was cut: [x, y, z] in the space of somebody standing straight */
  static cut(u, v) {
    const s = 1 - v, // 0 at the belt, 1 at the hem
      gap = 0.17 + 0.16 * s,
      a = gap + u * (TAU - 2 * gap),
      ca = Math.cos(a),
      f = 1 + 0.13 * Skirt.fold(u) * smooth(0, 0.4, s),
      rx = 0.142 + 0.1 * s ** 0.8,
      rz = (ca > 0 ? 0.106 : 0.116) + 0.098 * s;
    return [Math.sin(a) * rx * f, 1.052 - (0.6 + 0.012 * ca) * s, ca * rz * f - 0.012];
  }
  /** the net's points as cloth with two sides: what `sheet` does, into the arrays that are there already (this runs for every picture) */
  skin([a, b]) {
    const { nu, nv, net } = this,
      { x } = net,
      w = nu + 1,
      n = w * (nv + 1) * 3,
      P = this.geo.attributes.position,
      N = this.geo.attributes.normal,
      p = P.array,
      q = N.array,
      mx = (a[0] + b[0]) / 2,
      mz = (a[2] + b[2]) / 2;
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        const o = (j * w + i) * 3,
          l = i ? o - 3 : o,
          r = i < nu ? o + 3 : o,
          d = j ? o - w * 3 : o,
          u = j < nv ? o + w * 3 : o,
          [ux, uy, uz] = [x[r] - x[l], x[r + 1] - x[l + 1], x[r + 2] - x[l + 2]],
          [vx, vy, vz] = [x[u] - x[d], x[u + 1] - x[d + 1], x[u + 2] - x[d + 2]];
        let nx = uy * vz - uz * vy,
          ny = uz * vx - ux * vz,
          nz = ux * vy - uy * vx;
        const len = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
        nx /= len;
        ny /= len;
        nz /= len;
        p[o] = x[o];
        p[o + 1] = x[o + 1];
        p[o + 2] = x[o + 2];
        q[o] = nx;
        q[o + 1] = ny;
        q[o + 2] = nz;
        const ix = (p[n + o] = x[o] - nx * THICK),
          iz = (p[n + o + 2] = x[o + 2] - nz * THICK);
        p[n + o + 1] = x[o + 1] - ny * THICK;
        // the lining is shaded softer than it is folded: a sharp fold in the dark catches the rim light and reads as a scratch
        const far = Math.hypot(mx - ix, mz - iz) || 1,
          sx = ((mx - ix) / far) * 1.6 - nx,
          sz = ((mz - iz) / far) * 1.6 - nz,
          sl = Math.sqrt(sx * sx + ny * ny + sz * sz) || 1;
        q[n + o] = sx / sl;
        q[n + o + 1] = -ny / sl;
        q[n + o + 2] = sz / sl;
      }
    P.needsUpdate = N.needsUpdate = true;
  }
  /** `belt(p)` = where a point of the belt line is now */
  hang({ bones, calm, belt, wind, fresh }) {
    const { nu, nv } = this;
    this.net ??= new Drape({ nu, nv, cut: (i, j) => Skirt.cut(i / nu, j / nv) });
    this.net.move({ bones, calm, wind, fresh, belt: (i) => belt(Skirt.cut(i / nu, 1)) });
    this.geo ??= sheet({ at: (u, v) => this.net.at(Math.round(u * nu), Math.round(v * nv)), nu, nv, thick: THICK, paint: this.paint });
    this.skin(bones[0]);
    return this.geo;
  }
}
const trousers = () =>
  new Hose({
    r: (t) => 0.086 - 0.02 * smooth(0, 0.45, t) - 0.008 * smooth(0.5, 0.75, t),
    fold: (t, a) =>
      hard(t * 26 + 1.2 * Math.sin(a) + 0.5) * Math.exp(-(((t - 0.5) / 0.16) ** 2)) + 0.45 * hard(t * 11 + a) * (1 - Math.exp(-(((t - 0.5) / 0.2) ** 2))),
    paint: (t, a, f) => mixc(mixc(C.cloth, C.clothHi, 0.8 * smooth(0.15, 0.8, f)), C.clothLo, 0.85 * smooth(-0.1, -0.8, f)),
  });
/** the seat of her trousers: what the two legs are joined to. Never seen while she stands, and the first thing anybody sees when she slides */
const seat = () =>
  sculpt({
    lo: [-0.2, -0.13, -0.13],
    hi: [0.2, 0.14, 0.13],
    cell: 0.013,
    field: (x, y, z) => {
      const X = Math.abs(x);
      let d = melt(ball(X, y, z, [0.086, -0.01, -0.006], 0.087), rod(x, y, z, [-0.06, 0, -0.01], [0.06, 0, -0.01], 0.088), 0.03);
      d = melt(d, ball(X, y, z, [0.05, -0.012, -0.03], 0.082), 0.03);
      return melt(d, egg(x, y, z, [0, 0.07, -0.008], [0.126, 0.075, 0.09]), 0.04);
    },
    paint: (x, y, z, n, shut) => mixc(C.cloth, C.clothLo, Math.min(1, shut + 0.8 * smooth(0.004, 0.001, Math.abs(x)))),
  });
/** the leg of a sea boot, from the ankle (0) up: slack at the ankle, turned down below the knee */
const shaft = () =>
  mergeGeometries(
    [
      sheet({
        round: true,
        nu: 22,
        nv: 18,
        thick: 0.005,
        at: (u, v) => {
          const a = u * TAU,
            y = -0.03 + v * 0.36,
            slack = 0.0055 * hard(y * 62 + 0.8 * Math.sin(a * 2 + 1)) * smooth(0.15, 0.03, y),
            r = 0.05 + 0.017 * smooth(0.02, 0.2, y) + slack;
          return [Math.sin(a) * r, y, Math.cos(a) * r * 1.05 - 0.004 - 0.01 * smooth(0.05, 0.22, y)];
        },
        paint: (u, v, inside) => {
          const y = -0.03 + v * 0.36,
            f = hard(y * 62 + 0.8 * Math.sin(u * TAU * 2 + 1)) * smooth(0.15, 0.03, y),
            shine = smooth(0.8, 1, Math.cos((u - 0.08) * TAU)) * 0.55;
          return inside ? C.bootLo : mixc(mixc(C.boot, C.bootHi, Math.min(1, 0.7 * smooth(0.2, 0.8, f) + shine)), C.bootLo, 0.8 * smooth(-0.1, -0.7, f));
        },
      }),
      sheet({
        round: true,
        nu: 30,
        nv: 6,
        thick: 0.007,
        at: (u, v) => {
          const a = u * TAU,
            r = 0.081 - 0.007 * v + 0.0025 * Math.sin(a * 4 + 1);
          return [Math.sin(a) * r, 0.262 + 0.074 * v + 0.007 * Math.sin(a * 2), Math.cos(a) * r * 1.05 - 0.014];
        },
        paint: (u, v, inside) => (inside ? C.bootLo : v < 0.18 ? C.hideHi : mixc(C.hide, C.hideLo, 0.45 * speck(Math.round(u * 30), Math.round(v * 6), 4))),
      }),
    ].map(bare),
  );
/** the foot of it: a round toe, a heel, a thick pale sole */
const foot = () =>
  sculpt({
    lo: [-0.065, -0.1, -0.09],
    hi: [0.065, 0.045, 0.2],
    cell: 0.011,
    field: (x, y, z) => {
      let d = melt(rod(x, y, z, [0, -0.035, -0.022], [0, -0.052, 0.11], 0.043, 0.038), ball(x, y, z, [0, -0.002, 0], 0.052), 0.05);
      d = melt(d, egg(x, y, z, [0, -0.052, 0.122], [0.046, 0.032, 0.046]), 0.03);
      const sole = Math.max(egg(x, y, z, [0, -0.075, 0.05], [0.0515, 0.06, 0.122]), -0.088 - y, y + 0.07);
      d = Math.max(d, -0.076 - y);
      return Math.min(d, z > 0.012 && z < 0.045 ? Math.max(sole, -0.08 - y) : sole); // (the arch before the heel)
    },
    paint: (x, y, z, n, shut) => {
      if (y < -0.0695) return y < -0.085 ? C.bootLo : C.sole;
      const c = mixc(C.boot, C.bootHi, 0.75 * smooth(0.35, 0.9, n[1]) * smooth(0.02, 0.1, z));
      return mixc(c, C.bootLo, Math.min(1, 0.7 * shut + 0.6 * smooth(0.004, 0.001, Math.abs(z - 0.075 + 4 * x * x)))); // the toe cap's seam
    },
  });
/** the lantern at her right hip: brass top and foot, four bars, a ring to hang by */
function lantern() {
  const parts = [
    dye(new THREE.CylinderGeometry(0.043, 0.047, 0.016, 14).translate(0, -0.168, 0), C.brass),
    dye(new THREE.CylinderGeometry(0.047, 0.047, 0.01, 14).translate(0, -0.18, 0), C.brassLo),
    dye(new THREE.CylinderGeometry(0.017, 0.044, 0.03, 14).translate(0, -0.052, 0), C.brass),
    dye(new THREE.CylinderGeometry(0.013, 0.013, 0.018, 10).translate(0, -0.03, 0), C.brassLo),
    dye(new THREE.TorusGeometry(0.019, 0.0032, 6, 16).translate(0, -0.006, 0), C.iron),
  ];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + 0.4;
    parts.push(dye(new THREE.CylinderGeometry(0.0034, 0.0034, 0.1, 5).translate(Math.sin(a) * 0.04, -0.112, Math.cos(a) * 0.04), C.brassLo));
  }
  parts.push(dye(new THREE.TorusGeometry(0.0415, 0.003, 6, 16).rotateX(Math.PI / 2).translate(0, -0.112, 0), C.brass));
  return mergeGeometries(parts.map(bare));
}

/** half a wrist under its linen, y along it, round at the joint (0) and running 7 cm down: one half lies with the arm, one with the hand */
function wristGeometry() {
  return sheet({
    round: true,
    lined: false,
    nu: 14,
    nv: 11,
    at: (u, v) => {
      const a = u * TAU,
        y = -0.07 + 0.0945 * v,
        r = 0.0245 * Math.sqrt(Math.max(0.0004, 1 - Math.max(0, y / 0.0246) ** 2)) + (y < 0 ? 0.0011 * Math.sin(y * 260 + a) : 0);
      return [Math.sin(a) * r, y, Math.cos(a) * r * 0.9];
    },
    paint: (u, v) => mixc(lin(214, 196, 166), lin(150, 128, 100), 0.8 * smooth(0.3, -0.7, Math.sin((-0.07 + 0.0945 * v) * 260 + u * TAU))),
  });
}
const hatOf = () => souwester().rotateX(-0.27).translate(0, 0.158, -0.014);
/** the shapes that every Ines of one cut shares; they are never given back (free.js) */
const MADE = (g) => {
  grain = g;
  return (made[(other?.key ?? '') + g] ??= {
    head: mergeGeometries(
      [
        sculpt({
          lo: [-0.095, -0.1, -0.085],
          hi: [0.095, 0.235, 0.12],
          cell: 0.0033,
          field: (x, y, z) => Math.min(melt(skull(x, y, z), neck(x, y, z), 0.022), ear(x, y, z)),
          hidden: (x, y, z) => hair(x, y, z) < -0.009 || y > 0.186 + 0.2 * z || y < -0.075, // under hair, hat and collar
          paint: paintSkin,
        }),
        sculpt({
          lo: [-0.1, 0.0, -0.135],
          hi: [0.1, 0.24, 0.1],
          cell: 0.0058,
          field: hair,
          hidden: (x, y, z) => (!other && y > 0.19 + 0.2 * z) || skull(x, y, z) < -0.009, // (under her hat, if it stays on)
          paint: paintHair,
          soft: [0, 0.1, -0.02, 0.6], // (a groove between two locks turned to the sky is a grey scratch)
        }),
        ...eyeParts(1),
        ...eyeParts(-1),
        ...(other ? [] : [hatOf()]),
      ].map(bare),
    ),
    hat: other ? hatOf() : null,
    chest: chestParts(),
    shaft: shaft(),
    foot: foot(),
    lantern: lantern(),
    wrist: wristGeometry(),
    seat: seat(),
  });
};

// ------------------------------------------------------------------------------------------------------------------------------------- how she moves
const THIGH = 0.43,
  SHIN = 0.405,
  ANKLE = 0.088;
/** how coarsely she is cut now: 1 = to be looked in the face; LIGHT = for a weak machine, or for somebody never seen close (the ghost of a run) */
export const LIGHT = 1.7;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z),
  LAMP = TAU - 0.64, // where on the belt the lantern hangs: the right of her front
  // the legs of somebody standing straight, for a coat that is hung up anew
  CALM = [
    [[0.05, 0.905, -0.012], [-0.05, 0.905, -0.012], 0.092, 0.092],
    ...[1, -1].flatMap((s) => [
      [[s * 0.086, 0.915, -0.006], [s * 0.095, 0.49, 0.02], 0.092, 0.076],
      [[s * 0.095, 0.49, 0.02], [s * 0.1, 0.09, -0.02], 0.082, 0.07],
    ]),
  ];
/** what a moment of hers is made of: hips, chest, head, feet (ankles) and hands, before the bones are solved */
export function stance(p) {
  const { t = 0, walk = 0, run = 0, phase = 0, aim = 0, crouch = 0, slide = 0, air = 0, look = 0, up = 0 } = p,
    go = Math.max(walk, run) * (1 - slide) * (1 - air),
    sin = Math.sin(phase),
    breath = Math.sin(t * 1.6) * (1 - go),
    ease = (1 - go) * (1 - Math.max(crouch, slide, air)), // standing about: her weight on her right leg
    rest = ease * (1 - aim), // and nothing in her hands
    reach = (0.24 + 0.17 * run) * go,
    lift = (0.07 + 0.2 * run) * go;
  const S = {
    hips: V(
      0.012 * Math.cos(phase) * go - 0.034 * ease,
      0.925 - 0.03 * go - 0.03 * run - 0.32 * crouch * (1 - slide) - 0.72 * slide + 0.018 * go * Math.cos(2 * phase) - 0.012 * ease,
      0,
    ),
    hipTurn: [0.06 * run + 0.1 * crouch - 0.5 * slide, 0.16 * sin * go + 0.1 * rest, 0.03 * Math.cos(phase) * go - 0.06 * ease],
    chest: [
      0.03 + 0.05 * walk + 0.2 * run + 0.34 * crouch - 0.12 * slide + 0.08 * aim + 0.008 * breath,
      -0.24 * sin * go - 0.42 * aim - 0.12 * rest,
      0.1 * ease,
    ],
    head: [
      -0.02 - 0.14 * run - 0.32 * crouch * (1 - slide) + 0.42 * slide - 0.06 * aim - up,
      look + 0.4 * aim + 0.08 * sin * go + (0.1 + 0.05 * Math.sin(t * 0.43)) * rest,
      -0.07 * rest,
    ],
    feet: [],
    hands: [],
    wind: [0, 0.05 * run + 0.12 * air + 0.1 * slide, -0.06 * walk - 0.24 * run - 0.62 * slide, 0.75 * slide],
  };
  for (const s of [1, -1]) {
    const ph = phase + (s > 0 ? 0 : Math.PI),
      swing = Math.max(0, Math.cos(ph)), // the foot is in the air on its way forward
      z = Math.sin(ph) * reach,
      f = V(
        s * (0.095 + 0.02 * (1 - go)),
        ANKLE + lift * swing ** 1.3 + 0.22 * run * go * smooth(0, -1, Math.sin(ph)) * (0.35 + swing),
        z - 0.02 + (s > 0 ? 0.035 : -0.045) * (1 - go),
      ),
      pitch = go * (0.5 * smooth(0, -1, Math.sin(ph)) * (0.5 + run) - 0.3 * smooth(0.5, 1, Math.sin(ph)));
    let tip = pitch;
    f.x += (s > 0 ? 0.035 : -0.012) * ease;
    f.z += (s > 0 ? 0.015 : 0) * ease;
    if (crouch) f.z += s * 0.16 * crouch * (1 - go);
    if (air) {
      f.y += air * (s > 0 ? 0.36 : 0.16);
      f.z += air * (s > 0 ? 0.2 : -0.2);
      tip = s > 0 ? -0.1 : 0.7;
    }
    if (slide) {
      f.lerp(s > 0 ? V(0.09, 0.1, 0.8) : V(-0.26, 0.1, 0.24), slide); // one leg out in front, the other folded under
      tip = s > 0 ? -0.75 * slide : 0.1;
    }
    for (const z of [-0.085, 0.2]) f.y = Math.max(f.y, ANKLE * Math.cos(tip) + z * Math.sin(tip)); // neither heel nor toe goes into the ground
    S.feet.push({ s, at: f, tip, turn: s * 0.16 * (1 - go) + (s > 0 ? 0.24 * ease : 0) + (s < 0 ? -0.7 * slide : 0), open: s < 0 ? slide : 0 });
    // the hands: at rest beside the coat, pumping when she runs
    const back = -Math.sin(ph) * go;
    S.hands.push({
      s,
      at: V(
        s * (0.262 - 0.05 * run * smooth(-0.5, 0.5, back) + 0.03 * run * smooth(0, -1, back) + 0.1 * air),
        0.86 + 0.12 * air + 0.16 * run + 0.1 * run * Math.max(0, back) - 0.2 * crouch - 0.3 * slide,
        0.05 - 0.075 * rest + back * (0.2 + 0.02 * run) + 0.1 * run + 0.1 * crouch,
      ),
      fingers: V(-s * 0.12 * run, -1 + 1.25 * run, 0.12 + 0.95 * run).normalize(),
      back: V(s, 0.05, 0.1),
      hip: s > 0 && rest > 0.5, // the left fist on her hip
    });
  }
  return S;
}

/** other colours laid over a finished shape */
function recolour(geo, f) {
  const c = geo.attributes.color;
  for (let i = 0; i < c.count; i++) c.setXYZ(i, ...f([c.getX(i), c.getY(i), c.getZ(i)]));
  return geo;
}
/** the frame of a hand: where its fingers point and which way its back looks. A left hand is modelled fingers -z, back +y (handshop.js), a right one mirrored */
/** her hands seen from outside need a third of the corners they have at the edge of the screen */
const MITTS = {};
function layHand(hand, at, fingers, back) {
  const z = fingers.clone().negate().normalize(),
    y = back.clone().addScaledVector(z, -back.dot(z)).normalize(),
    x = V().crossVectors(y, z);
  hand.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
  hand.position.copy(at);
}

/** where her hands go on a long gun, in the gun's own space: where the first-person hands are (models.js) */
export const GRIPS = { right: { at: [0, -0.15, 0.12], rot: [0.3, 1.571, 0] }, left: { at: [0, -0.105, -0.24], rot: [1.571, 0, 0] } };
/** the guns are drawn larger than life for the hand at the edge of the screen: on her they are this much of it (a flare cannon of 1.1 m) */
export const GUN_SIZE = 0.58;

/** what she may cost: there is one of her on the screen, never a crowd (gun included) */
export const SHOULD = { triangles: 135_000 };

/** the first hand's breadth of a sleeve in the paint of the shoulder it is set into, with its seam */
function dyeRoot(geo) {
  const { rings, sides } = geo.userData,
    c = geo.attributes.color;
  for (let i = 0; i < rings; i++) {
    const t = i / (rings - 1),
      k = smooth(0.3, 0.12, t);
    if (k > 0) for (let j = i * sides; j < (i + 1) * sides; j++) c.setXYZ(j, ...mixc([c.getX(j), c.getY(j), c.getZ(j)], C.oil, k));
  }
}
/** Ines. `gun` = a gun's group (its maker called with { hands: false }) to hold when she aims; `light` = cut coarser: 65,000 triangles for 106,000 and quicker to make; only her hair and braid show it, close up.
 * `look` = somebody else's version of her (drowned.js): { key, colors, soak(c), skull, skin }; `moves` = how she carries herself, in place of `stance` */
export function makeInes(o = {}) {
  const own = {};
  other = o.look ?? null;
  for (const [k, c] of Object.entries(other?.colors ?? {})) {
    own[k] = C[k];
    C[k] = c;
  }
  try {
    return build(o);
  } finally {
    Object.assign(C, own);
    other = null;
  }
}
function build({ gun = null, grips = GRIPS, size = GUN_SIZE, mat = bodyPaint(), light = false, look = null, moves = stance }) {
  const G = MADE(light ? LIGHT : 1),
    root = new THREE.Group(),
    rig = new THREE.Group(),
    joint = (parent, x = 0, y = 0, z = 0) => {
      const g = new THREE.Group();
      g.position.set(x, y, z);
      parent.add(g);
      return g;
    },
    mesh = (parent, geo, m = mat) => {
      const o = new THREE.Mesh(geo, m);
      parent.add(o);
      return o;
    };
  root.add(rig);
  const glow = new THREE.MeshBasicMaterial({ color: 0xffd98a }),
    hips = joint(rig),
    chest = joint(hips, 0, 0.135, 0),
    head = joint(chest, 0, 0.427, -0.004),
    lamp = joint(chest, ...trunk(-0.03, LAMP, 0.062));
  for (const g of Object.values(G)) if (g) keep(g);
  mesh(head, G.head);
  mesh(chest, G.chest);
  const hat = G.hat && mesh(rig, G.hat); // (one that can come off)
  const pants = mesh(hips, G.seat);
  mesh(lamp, G.lantern);
  mesh(lamp, new THREE.CylinderGeometry(0.026, 0.03, 0.088, 10).translate(0, -0.113, 0), glow);
  const skirt = new Skirt(),
    legs = [1, -1].map((s) => {
      const hose = trousers(),
        leg = { s, hose, shaft: joint(rig), foot: joint(rig), hip: V(), knee: V(), ankle: V() };
      mesh(rig, hose.geo).frustumCulled = false;
      mesh(leg.shaft, G.shaft);
      mesh(leg.foot, G.foot);
      return leg;
    }),
    arms = [1, -1].map((s) => {
      const a = arm(mat, 0.041, 0.262, 0.242);
      rig.add(a.mesh);
      if (look?.soak) for (const o of [a.mesh, a.cuff]) o.traverse((m) => m.isMesh && recolour(m.geometry, look.soak));
      dyeRoot(a.mesh.children[0].geometry);
      const own = (pose, mirror) => {
          const h = handMesh(mat, pose, mirror);
          h.geometry = MITTS[pose + mirror + grain + (look?.key ?? '')] ??= keep(
            look?.soak ? recolour(coarse(h.geometry, 0.0052 * grain), look.soak) : coarse(h.geometry, 0.0052 * grain),
          );
          return h;
        },
        poses = { cup: own('cup', s < 0), fist: own('fist', s > 0), grip: own(s > 0 ? 'grip' : 'trigger', false), haft: own('haft', s > 0) };
      for (const h of Object.values(poses)) rig.add(h);
      const wrist = [mesh(rig, G.wrist), mesh(rig, G.wrist)];
      return { s, a, poses, wrist };
    });
  const along = V();
  let cloth = null;
  const hold = joint(rig);
  hold.scale.setScalar(size);
  if (gun) hold.add(gun);
  const M = new THREE.Matrix4(),
    front = V();

  function solveLeg(L, F) {
    L.hip.set(L.s * 0.086, -0.01, -0.006).applyMatrix4(hips.matrix);
    L.ankle.copy(F.at);
    const d = V().subVectors(L.ankle, L.hip);
    let l = d.length();
    const most = (THIGH + SHIN) * 0.995;
    if (l > most) {
      L.ankle.copy(L.hip).addScaledVector(d, most / l);
      l = most;
    }
    d.normalize();
    const a = (THIGH * THIGH - SHIN * SHIN + l * l) / (2 * l),
      h = Math.sqrt(Math.max(0, THIGH * THIGH - a * a));
    front.set(L.s * (0.16 + 1.5 * (F.open ?? 0)), d.z > 0.75 ? 1 : 0.12, 1);
    front.addScaledVector(d, -front.dot(d)).normalize();
    L.knee.copy(L.hip).addScaledVector(d, a).addScaledVector(front, h);
    L.hose.bend(L.hip, L.knee, L.ankle, front);
    // the boot's leg stands along the shin, its front the knee's
    const y = V().subVectors(L.knee, L.ankle).normalize(),
      z = front.clone().addScaledVector(y, -front.dot(y)).normalize(),
      x = V().crossVectors(y, z);
    L.shaft.position.copy(L.ankle);
    L.shaft.quaternion.setFromRotationMatrix(M.makeBasis(x, y, z));
    L.foot.position.copy(L.ankle);
    L.foot.rotation.set(F.tip, F.turn, 0, 'YXZ');
  }
  /** a fist closed round a haft: `g` = where on the weapon and how the haft runs there; turned round it until the wrist looks at the elbow,
   * which hangs low and a little out (looking at the shoulder it broke the wrist, and the arm put its elbow up to mend that: "LOOK AT THOSE ELBOWS!") */
  function closeOn(hand, g, shoulder, elbow = null) {
    hand.position.set(...g.at).applyMatrix4(hold.matrix);
    hand.quaternion.setFromEuler(new THREE.Euler(...g.rot)).premultiply(hold.quaternion);
    const back = (elbow?.clone() ?? V(shoulder[0] * 1.5, shoulder[1] - 0.24, shoulder[2] + 0.04))
        .sub(hand.position)
        .applyQuaternion(hand.quaternion.clone().invert()),
      [x, , z] = hand.userData.wrist;
    hand.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.atan2(back.x, back.z) - Math.atan2(x, z)));
  }
  /** a weapon in both hands goes where both arms can reach it */
  function layHaft({ p, q, hands, pose: name }, shoulders) {
    hold.visible = !!gun;
    hold.position.copy(p);
    hold.quaternion.copy(q);
    for (let round = 0; round < 6; round++)
      arms.forEach(({ poses }, i) => {
        hold.updateMatrix();
        closeOn(poses[name], hands[1 - i], shoulders[i]);
        const far = V(...shoulders[i]).sub(V(...wristOf(poses[name]))),
          over = far.length() - 0.484;
        if (over > 0) hold.position.addScaledVector(far.normalize(), over);
      });
    hold.updateMatrix();
  }
  function solveArms(S, p) {
    chest.updateMatrix();
    const toRig = M.clone().multiplyMatrices(hips.matrix, chest.matrix),
      aim = p.aim ?? 0;
    const shoulderOf = (s) =>
      V(s * 0.17, 0.322, -0.012)
        .applyMatrix4(toRig)
        .toArray();
    if (S.haft) layHaft(S.haft, [shoulderOf(1), shoulderOf(-1)]);
    else if (S.gun) {
      // carried in one hand: her right one is where the pose has it, and the weapon points where the pose says
      hold.visible = !!gun;
      hold.rotation.set(S.gun.pitch, Math.PI + (S.gun.yaw ?? 0), S.gun.roll ?? 0, 'YXZ');
      hold.position
        .set(...grips.right.at)
        .multiplyScalar(-size)
        .applyQuaternion(hold.quaternion)
        .add(S.hands[1].at);
      hold.updateMatrix();
    } else if (gun) {
      hold.visible = aim > 0.02;
      hold.position.set(-0.1, 1.375 + 0.02 * Math.sin((p.t ?? 0) * 1.6), 0.34).lerp(V(-0.16, 1.0, 0.3), 1 - aim);
      hold.position.y += hips.position.y - 0.925 - 0.06 * (p.crouch ?? 0) * (1 - (p.slide ?? 0)) - 0.12 * (p.slide ?? 0);
      hold.position.z += 0.12 * (p.crouch ?? 0) * (1 - (p.slide ?? 0)) - 0.02 * (p.slide ?? 0);
      hold.rotation.set(0.5 * (1 - aim) - (p.up ?? 0), Math.PI, 0);
      hold.updateMatrix();
    }
    arms.forEach(({ s, a, poses, wrist }, i) => {
      const H = S.hands[i],
        shoulder = shoulderOf(s),
        held = S.haft ? !!gun : S.gun ? !!gun && s < 0 : gun && aim > 0.5,
        running = (p.run ?? 0) > 0.45 && !p.slide,
        name = held ? (S.haft?.pose ?? 'grip') : running || H.hip ? 'fist' : 'cup',
        hand = poses[name];
      for (const [k, h] of Object.entries(poses)) h.visible = k === name;
      if (held && S.haft) closeOn(hand, S.haft.hands[1 - i], shoulder);
      else if (held) {
        const g = grips[s < 0 ? 'right' : 'left'];
        hand.quaternion.setFromEuler(new THREE.Euler(...g.rot)).premultiply(hold.quaternion);
        hand.position.set(...g.at).applyMatrix4(hold.matrix);
      } else if (H.hip) {
        layHand(hand, V(0.186, 0.112, 0.038).applyMatrix4(hips.matrix), V(-0.45, -0.55, 0.7).normalize(), V(0.75, 0.25, 0.6));
      } else layHand(hand, H.at, H.fingers, running ? V(s, 0.2, 0) : H.back);
      const reach = (dress) => {
        let w = wristOf(hand);
        // a hand can be no farther away than the arm is long
        const span = Math.hypot(w[0] - shoulder[0], w[1] - shoulder[1], w[2] - shoulder[2]),
          over = span - 0.488;
        if (over > 0) {
          const back = V(shoulder[0] - w[0], shoulder[1] - w[1], shoulder[2] - w[2]).multiplyScalar(over / span);
          hand.position.add(back);
          if (held && S.gun) hold.position.add(back);
          w = wristOf(hand);
        }
        const pole = H.pole ?? (H.hip ? [1, -0.1, -0.55] : [s * (held ? 0.55 : 0.5), held ? -0.8 : -0.25, held ? 0.05 : -1]);
        a.aim(shoulder, hand.position.toArray(), pole, w, outOf(hand, w), S.haft ? 0 : 1, 9, dress);
      };
      const free = !held && !H.hip;
      if (held && S.haft)
        for (let turn = 0; turn < 3; turn++) {
          reach(false);
          closeOn(hand, S.haft.hands[1 - i], shoulder, a.last.E);
        }
      reach(!free);
      if (free)
        for (let turn = 0; turn < 3; turn++) {
          // an empty hand goes on where its forearm points: nobody runs with a broken wrist
          along.subVectors(a.last.W, a.last.E).normalize().lerp(H.fingers, 0.2);
          layHand(hand, H.at, along, running ? V(s, 0.2, 0) : H.back);
          reach(turn === 2);
        }
      // her own wrist, wrapped, from inside the sleeve to inside the hand: no daylight between them
      const { E, W } = a.last;
      along.subVectors(W, E).normalize();
      wrist[0].quaternion.setFromUnitVectors(V(0, 1, 0), along);
      along.subVectors(W, palmOf(hand).at.clone().applyMatrix4(hand.matrix)).normalize();
      wrist[1].quaternion.setFromUnitVectors(V(0, 1, 0), along);
      for (const half of wrist) half.position.copy(W);
      wrist[1].scale.set(1, 0.6, 1);
    });
  }
  /** a place for the lantern's middle that is not inside a thigh */
  function offLegs(c) {
    const near = V();
    for (const L of legs) {
      const d = V().subVectors(L.knee, L.hip),
        h = Math.min(1, Math.max(0, near.subVectors(c, L.hip).dot(d) / d.lengthSq()));
      near.copy(L.hip).addScaledVector(d, h).sub(c).negate();
      const need = 0.132 - near.length();
      if (need > 0) c.addScaledVector(near.normalize(), need);
    }
    return c;
  }
  /** the lantern hangs from the belt by its ring, straight down, unless the coat is in its way: then it lies on the coat */
  function hangLamp(S, p, trunkAt) {
    const hook = lamp.position.clone().applyMatrix4(trunkAt),
      go = Math.max(p.walk ?? 0, p.run ?? 0),
      way = (
        S.lamp ? V(...S.lamp) : V(0.02 * Math.cos(p.phase ?? 0) * go, -1, 1.1 * Math.max(-0.3, S.wind[2]) + 0.2 * go * Math.sin((p.phase ?? 0) * 2))
      ).normalize(),
      { net, nu, nv } = skirt,
      col = Math.round(((LAMP - 0.17) / (TAU - 0.34)) * nu);
    const out = V(hook.x - hips.position.x, 0, hook.z - hips.position.z).normalize();
    // how far out must it swing, at its shoulder and at its foot, for the thickest cloth beside it to be behind it?
    for (const deep of [0.09, 0.165]) {
      const c = hook.clone().addScaledVector(way, deep);
      let need = 0;
      for (let j = nv - 9; j < nv; j++)
        for (let i = col - 5; i <= Math.min(nu, col + 5); i++) {
          const q = V(...net.at(i, j)).sub(c),
            deepest = q.dot(out);
          if (Math.abs(q.y) < 0.03 && q.addScaledVector(out, -deepest).length() < 0.045) need = Math.max(need, deepest + 0.037);
        }
      way
        .copy(offLegs(c.addScaledVector(out, Math.min(need, deep * 0.8))))
        .sub(hook)
        .normalize();
    }
    lamp.quaternion.setFromUnitVectors(V(0, -1, 0), way).premultiply(new THREE.Quaternion().setFromRotationMatrix(trunkAt).invert());
  }
  function pose(p = {}) {
    const S = moves(p);
    hips.position.copy(S.hips);
    hips.rotation.set(...S.hipTurn);
    chest.rotation.set(...S.chest);
    head.rotation.set(...S.head);
    hips.updateMatrix();
    legs.forEach((L, i) => solveLeg(L, S.feet[i]));
    chest.updateMatrix();
    const trunkAt = M.clone().multiplyMatrices(hips.matrix, chest.matrix),
      bonesNow = () => [
        [V(0.05, -0.02, -0.012).applyMatrix4(hips.matrix).toArray(), V(-0.05, -0.02, -0.012).applyMatrix4(hips.matrix).toArray(), 0.092, 0.092],
        ...legs.flatMap((L) => [
          [L.hip.toArray(), L.knee.toArray(), 0.092, 0.076],
          [L.knee.toArray(), L.ankle.toArray(), 0.082, 0.07],
        ]),
      ],
      g = skirt.hang({
        bones: bonesNow(),
        calm: CALM,
        belt: (c) =>
          V(c[0], c[1] - 1.06, c[2])
            .applyMatrix4(trunkAt)
            .toArray(),
        wind: S.wind,
        fresh: !!p.fresh,
      });
    if (!cloth) {
      cloth = mesh(rig, g);
      cloth.frustumCulled = false;
    }
    hangLamp(S, p, trunkAt);
    solveArms(S, p);
    if (!hat) return;
    // the hat: on her head, or on its way to where it lies
    hat.position.copy(head.position).applyMatrix4(trunkAt);
    hat.quaternion.setFromRotationMatrix(trunkAt).multiply(head.quaternion);
    if (S.hat) {
      hat.position.lerp(V(...S.hat.at), S.hat.k);
      hat.quaternion.slerp(new THREE.Quaternion().setFromEuler(new THREE.Euler(...S.hat.turn)), S.hat.k);
    }
  }
  pose();
  return { root, rig, pose, mat, glow, skirt, J: { hips, chest, head, lamp, hold }, legs, arms, seat: pants, hat };
}
