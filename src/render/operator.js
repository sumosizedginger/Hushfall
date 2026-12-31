// SIGNAL HOUSE HERSELF, the voice of seven levels (level 7). She was a black shape on lit paper; the owner, 2026-12-30: "This looks like a painted mural, not like someone
// at the glass". So she is somebody: past sixty, dark-skinned, silver hair knotted up with two pencils through it, the headphones she has not taken off for a
// week, a bottle-green cardigan darned at the elbow. She leans over her desk with one palm on the glass, and her eyes and her head go where you go. Sculpted in code with
// the tools Ines was made with (figurekit.js), painted in the corners. Drawn only.
//
// Her space: the floor she stands on is y = 0, she looks toward +z, her left is +x; the glass is GLASS metres in front of her.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ball, carve, egg, lin, melt, mixc, rod, sculpt, sheet, smooth, speck } from './figurekit.js';
import { keep } from './free.js';
import { bodyPaint } from './handshop.js';
import { markEntity } from './entityflag.js';
import { bare, dye } from './ines.js';

export const GLASS = 0.575;
const TAU = Math.PI * 2,
  C = {
    skin: lin(132, 84, 62),
    warm: lin(176, 98, 68),
    deep: lin(70, 38, 28),
    pale: lin(206, 152, 120), // a palm against glass
    lip: lin(128, 62, 52),
    hair: lin(176, 176, 180),
    shine: lin(236, 234, 228),
    dark: lin(74, 72, 80),
    brow: lin(150, 146, 146),
    lash: lin(26, 16, 16),
    knit: lin(34, 82, 62),
    knitHi: lin(72, 128, 92),
    knitLo: lin(12, 32, 28),
    darn: lin(150, 74, 44),
    blouse: lin(232, 218, 188),
    blouseLo: lin(160, 136, 108),
    skirt: lin(54, 44, 50),
    skirtLo: lin(24, 20, 26),
    brass: lin(214, 164, 70),
    brassLo: lin(120, 80, 32),
    black: lin(30, 27, 32),
    pad: lin(94, 56, 36),
    white: lin(246, 238, 224).map((q) => q * 1.15), // (they are what one looks at)
    iris: lin(168, 104, 46),
    pencil: lin(222, 160, 44),
    red: lin(170, 44, 34),
  };

// ------------------------------------------------------------------------------------------------------------------------------------- the head
const EYE = [0.0325, 0.1025, 0.0688];
function skull(x, y, z) {
  const X = Math.abs(x);
  let d = egg(x, y, z, [0, 0.139, -0.012], [0.0725, 0.09, 0.092]);
  d = melt(d, rod(X, y, z, [0.046, 0.052, 0.006], [0.0125, 0.0055, 0.064], 0.0175, 0.0155), 0.045); // a long jaw
  d = melt(d, ball(x, y, z, [0, 0.0035, 0.0755], 0.0155), 0.016);
  d = melt(d, ball(X, y, z, [0.0455, 0.0865, 0.045], 0.0235), 0.026); // high cheekbones
  d = melt(d, ball(X, y, z, [0.034, 0.05, 0.041], 0.021), 0.05);
  d = carve(d, ball(X, y, z, [0.0685, 0.0555, 0.0465], 0.0125), 0.028); // and a little hollow under them
  d = melt(d, egg(x, y, z, [0, 0.0455, 0.0625], [0.033, 0.027, 0.0275]), 0.03);
  d = melt(d, rod(X, y, z, [0.013, 0.1225, 0.076], [0.046, 0.1225, 0.0565], 0.0085), 0.016);
  d = carve(d, ball(X, y, z, [EYE[0], 0.1025, 0.0948], 0.0185), 0.012);
  d = melt(d, rod(x, y, z, [0, 0.12, 0.0775], [0, 0.0735, 0.0965], 0.0072, 0.0092), 0.022); // a broad nose
  d = melt(d, ball(X, y, z, [0.0125, 0.0722, 0.0865], 0.0078), 0.012);
  d = melt(d, rod(X, y, z, [0, 0.0462, 0.0925], [0.0235, 0.0418, 0.077], 0.0052, 0.0018), 0.005);
  d = melt(d, rod(X, y, z, [0, 0.0362, 0.0912], [0.0215, 0.0402, 0.077], 0.0062, 0.0018), 0.005);
  d = carve(d, rod(X, y, z, [0, 0.0235, 0.0985], [0.012, 0.0245, 0.096], 0.0092), 0.009);
  return carve(d, ball(x, y, z, [0, 0.0605, 0.1025], 0.0078), 0.008);
}
const neck = (x, y, z) => rod(x, y, z, [0, -0.13, -0.04], [0, 0.05, -0.014], 0.047, 0.041);
/** the hair: drawn up from the brow, the ears and the nape into a knot on the crown */
const KNOT = [0, 0.252, -0.052];
function strands(x, y, z) {
  const a = Math.atan2(x - KNOT[0], z - KNOT[2] + 0.02);
  return Math.sin(a * 30 + 2 * Math.sin(y * 40)) + 0.5 * Math.sin(a * 67 + y * 60);
}
function hair(x, y, z) {
  const X = Math.abs(x),
    line = 0.1735 + 0.005 * Math.sin(X * 95) - 0.05 * smooth(0.022, 0.082, X) - 0.95 * Math.max(0, 0.05 - z) * smooth(0.02, 0.07, X),
    s = 0.0011 * strands(x, y, z);
  let d = egg(x, y, z, [0, 0.141, -0.017], [0.08, 0.0935, 0.099]) + s;
  d = Math.max(d, (line - y) * 0.8);
  const roll = Math.atan2(y - KNOT[1], Math.hypot(x, z - KNOT[2])),
    turn = Math.atan2(x, z - KNOT[2]);
  d = melt(d, egg(x, y, z, KNOT, [0.049, 0.036, 0.047]) + 0.0024 * Math.sin(turn * 2 + roll * 7) + s, 0.014);
  // what has come loose in a week: two at the temples, one at the nape
  d = Math.min(
    d,
    rod(x, y, z, [0.068, 0.128, 0.044], [0.08, 0.052, 0.04], 0.0042, 0.0012),
    rod(x, y, z, [-0.067, 0.13, 0.046], [-0.076, 0.074, 0.05], 0.004, 0.0012),
  );
  return Math.min(d, rod(x, y, z, [0.02, 0.06, -0.095], [0.035, -0.005, -0.085], 0.006, 0.0015));
}
const paintHair = (x, y, z, n, shut) => {
  const s = strands(x, y, z);
  return mixc(mixc(C.hair, C.shine, 0.85 * smooth(0.2, 1.2, s)), C.dark, Math.min(1, 0.75 * smooth(-0.3, -1.3, s) + 0.55 * shut));
};
/**
 * The nose is DRAWN, because the light no longer digs it out (lightFace), and big enough to hold at five pixels wide: light down the bridge and on the
 * tip, shade down the side away from her lamp (it hangs to her right), a shadow under the tip with the nostrils in it
 */
function paintNose(c, x, y) {
  const X = Math.abs(x),
    along = smooth(0.066, 0.074, y) * smooth(0.122, 0.106, y),
    wide = 0.0085 + 0.0095 * smooth(0.1, 0.074, y), // half its width: narrow between the eyes, broad at the wings
    side = smooth(wide - 0.005, wide - 0.001, X) * smooth(wide + 0.006, wide + 0.002, X) * along,
    ridge = smooth(0.0065, 0.003, X) * along,
    tip = smooth(0.0095, 0.004, Math.hypot(x, (y - 0.0775) * 1.2)),
    below = smooth(0.0565, 0.0595, y) * smooth(0.0695, 0.0665, y) * smooth(0.0205, 0.016, X),
    nostril = smooth(0.0062, 0.003, Math.hypot(X - 0.0088, (y - 0.0655) * 1.5));
  c = mixc(c, C.pale, 0.6 * Math.max(ridge, tip));
  c = mixc(c, C.deep, (x > 0 ? 0.9 : 0.42) * side);
  return mixc(mixc(c, C.deep, 0.92 * below), C.lash, 0.75 * nostril);
}
function paintFace(x, y, z, n, shut) {
  const X = Math.abs(x);
  let c = mixc(
    C.skin,
    C.warm,
    0.5 * smooth(0.034, 0.006, Math.hypot(X - 0.044, y - 0.078, z - 0.064)) + 0.35 * smooth(0.016, 0.005, Math.hypot(x, y - 0.077, z - 0.1)),
  );
  c = mixc(c, C.deep, 0.2 * smooth(0.025, 0.014, Math.hypot(X - EYE[0], y - 0.097, z - 0.077)));
  if (z > 0.045) {
    const q = Math.min(1, X / 0.0255),
      line = 0.0408 + 0.0036 * q * q - 0.0008 * smooth(0.006, 0, X), // (the corners go up a little: she is glad to see you)
      over = y - line,
      upper = 0.0058 * (1 - q * q) ** 0.8,
      lower = 0.0078 * (1 - Math.min(1, X / 0.0225) ** 2) ** 0.7;
    if (X < 0.0255) c = mixc(c, C.lip, 0.8 * smooth(0.0012, -0.0006, over > 0 ? over - upper : -over - lower));
    if (X < 0.028) c = mixc(c, C.lash, 0.85 * smooth(0.0018, 0.0006, Math.abs(over)) * smooth(0.028, 0.024, X));
    const t = (X - 0.0145) / 0.037,
      arch = 0.127 + 0.007 * Math.sin(Math.min(1, Math.max(0, t)) * 2.3) - 0.007 * Math.max(0, t - 0.6);
    if (t > -0.05 && t < 1.05) c = mixc(c, C.brow, 0.85 * smooth(0.0015, -0.0005, Math.abs(y - arch) - 0.0034 * (1 - 0.6 * Math.max(0, t))));
  }
  // sixty years, forty of them by lamplight: brow, eyes, mouth
  const crease = (a, b, w) => smooth(w, w * 0.2, rod(X, y, 0, [a[0], a[1], 0], [b[0], b[1], 0], 0.0002));
  if (z > 0.015) {
    let k = 0.62 * crease([0.0165, 0.072], [0.031, 0.043], 0.0028);
    k = Math.max(k, 0.5 * crease([0.0205, 0.0845], [0.0425, 0.0865], 0.0026), 0.4 * crease([0.024, 0.079], [0.04, 0.0795], 0.002));
    k = Math.max(
      k,
      0.5 * crease([0.053, 0.1045], [0.063, 0.1105], 0.002),
      0.5 * crease([0.053, 0.1], [0.0635, 0.1], 0.002),
      0.45 * crease([0.052, 0.0955], [0.061, 0.0905], 0.002),
    );
    for (const h of [0.146, 0.1535, 0.1605])
      k = Math.max(k, 0.36 * smooth(0.0016, 0.0004, Math.abs(y - h - 0.0022 * Math.sin(X * 90))) * smooth(0.042, 0.03, X));
    c = mixc(c, C.deep, Math.max(k, 0.4 * crease([0.031, 0.036], [0.029, 0.022], 0.002)));
  }
  if (z > 0.055) c = paintNose(c, x, y);
  const under = 1 - 0.85 * smooth(0.03, 0.014, Math.hypot(x, y - 0.07, z - 0.093));
  c = mixc(c, C.deep, Math.min(1, (0.6 * shut + 0.22 * smooth(-0.2, -0.9, n[1])) * under + 0.4 * smooth(-0.02, -0.09, y)));
  return c.map((q) => q * (0.96 + 0.08 * speck(x, y, z)));
}
/**
 * A FACE IS LIT AS A PAINTER LIGHTS IT. Her lamp hangs over her head, so what truly faces down or in (the pits of the eyes, the underside of the nose) went
 * black, and from the hall she was a skull (the owner, 2026-12-30: "Look at the eyes and nose"). So the light is told of a simpler face than the one she
 * has: across the middle of it every corner is turned most of the way toward a smooth mask that looks forward and a little up.
 */
export const MASK = Object.freeze({ at: [0, 0.088], full: 0.052, none: 0.088, k: 0.72 });
export function lightFace(g, off = [0, 0, 0], all = false) {
  const P = g.attributes.position,
    N = g.attributes.normal,
    n = new THREE.Vector3(),
    m = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) {
    const [x, y, z] = [P.getX(i) + off[0], P.getY(i) + off[1], P.getZ(i) + off[2]],
      k = MASK.k * (all ? 1 : smooth(MASK.none, MASK.full, Math.hypot(x * 1.1, y - MASK.at[1])) * smooth(0.02, 0.05, z));
    if (k <= 0) continue;
    m.set(x * 7, 0.42 + (y - MASK.at[1]) * 3, 1).normalize();
    n.fromBufferAttribute(N, i);
    n.lerp(m, k + (1 - MASK.k) * (k / MASK.k) * Math.max(0, -n.y)).normalize(); // (what looks straight down goes all the way)
    N.setXYZ(i, n.x, n.y, n.z);
  }
  return g;
}
const headOf = () =>
  mergeGeometries(
    [
      lightFace(
        sculpt({
          lo: [-0.095, -0.13, -0.1],
          hi: [0.095, 0.24, 0.12],
          cell: 0.0038,
          field: (x, y, z) => {
            const X = Math.abs(x);
            let d = melt(skull(x, y, z), neck(x, y, z), 0.022);
            return (d = Math.min(d, melt(egg(X, y, z, [0.0775, 0.098, -0.009], [0.0085, 0.022, 0.0175]), ball(X, y, z, [0.075, 0.071, -0.001], 0.008), 0.014)));
          },
          hidden: (x, y, z) => hair(x, y, z) < -0.009 || y < -0.115,
          paint: paintFace,
        }),
      ),
      sculpt({
        lo: [-0.1, -0.02, -0.135],
        hi: [0.1, 0.3, 0.1],
        cell: 0.0056,
        field: hair,
        hidden: (x, y, z) => skull(x, y, z) < -0.009,
        paint: paintHair,
        soft: [0, 0.12, -0.02, 0.5],
      }),
      ...headgear(),
    ].map(bare),
  );
/** the headphones, the two pencils (spectacles were tried: at this size their wire is all ink, and she looked out of two black holes) */
function headgear() {
  const out = [],
    add = (g, c, m = null) => out.push(dye(m ? g.applyMatrix4(m) : g, c)),
    bar = (a, b, r, c, n = 6) => {
      const A = new THREE.Vector3(...a),
        d = new THREE.Vector3(...b).sub(A);
      add(
        new THREE.CylinderGeometry(r, r, d.length(), n),
        c,
        new THREE.Matrix4().compose(
          A.addScaledVector(d, 0.5),
          new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()),
          new THREE.Vector3(1, 1, 1),
        ),
      );
    };
  const band = new THREE.CatmullRomCurve3(
    Array.from({ length: 13 }, (_, i) => {
      const a = (i / 12) * Math.PI;
      return new THREE.Vector3(Math.cos(a) * 0.0975, 0.115 + Math.sin(a) * 0.13, 0.012);
    }),
  );
  add(new THREE.TubeGeometry(band, 36, 0.0055, 6).scale(1, 1, 1), C.brass);
  add(new THREE.TubeGeometry(band, 36, 0.0085, 6).translate(0, 0.0035, -0.012), C.pad);
  for (const s of [-1, 1]) {
    const at = (x) => [s * x, 0.096, -0.004],
      cup = (r, h, x, c) => add(new THREE.CylinderGeometry(r, r, h, 20).rotateZ(Math.PI / 2).translate(...at(x)), c);
    cup(0.0365, 0.017, 0.0885, C.pad);
    cup(0.035, 0.013, 0.1025, C.black);
    cup(0.03, 0.005, 0.111, C.brass);
    cup(0.02, 0.005, 0.114, C.black);
    bar([s * 0.099, 0.128, 0.006], [s * 0.1, 0.1, 0.0], 0.005, C.brass);
  }
  bar([-0.085, 0.236, -0.02], [0.07, 0.275, -0.082], 0.0042, C.pencil);
  bar([0.07, 0.275, -0.082], [0.078, 0.277, -0.0852], 0.0044, C.red);
  bar([0.082, 0.228, -0.03], [-0.062, 0.283, -0.07], 0.0042, C.red);
  bar([-0.062, 0.283, -0.07], [-0.07, 0.286, -0.0722], 0.0044, C.pencil);
  return out;
}
const R = 0.0152;
/** an eyeball looking toward +z about its own middle */
function eyeball() {
  const g = new THREE.SphereGeometry(R, 26, 26).rotateX(Math.PI / 2),
    p = g.attributes.position,
    c = [];
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i) / R, p.getY(i) / R, p.getZ(i) / R],
      q = Math.hypot(x, y);
    c.push(
      ...(z < 0
        ? C.white
        : Math.hypot(x + 0.2, y - 0.22) < 0.13
          ? [1.6, 1.55, 1.4]
          : q < 0.25
            ? C.lash
            : q < 0.55
              ? q > 0.46
                ? C.lash
                : C.iris
              : mixc(C.white, C.deep, 0.4 * smooth(0.6, 0.95, Math.abs(x)))),
    );
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  return bare(g);
}
/** a lid; the upper one is a shape of its own, so that she can blink */
function lid(up) {
  const g = new THREE.SphereGeometry(R * 1.14, 26, 12, 0, TAU, 0, up ? 1.36 : 1.22);
  if (!up) g.rotateZ(Math.PI);
  g.rotateX(up ? -0.17 : 0.15);
  const n = g.attributes.position.count / 27,
    c = [];
  for (let j = 0; j < n; j++) for (let i = 0; i <= 26; i++) c.push(...(j === n - 1 ? C.lash : mixc(C.skin, C.deep, up ? 0.42 : 0.25)));
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  return bare(g);
}

// ------------------------------------------------------------------------------------------------------------------------------------- the body
const LEAN = 0.15, // radians, from the hips
  HIP = 0.84,
  TRUNK = [
    // [y, half width, front, back]
    [0.78, 0.172, 0.128, 0.138],
    [0.88, 0.158, 0.12, 0.118],
    [0.98, 0.15, 0.122, 0.106],
    [1.08, 0.158, 0.134, 0.104],
    [1.17, 0.166, 0.13, 0.108],
    [1.25, 0.164, 0.108, 0.106],
    [1.31, 0.138, 0.08, 0.092],
    [1.35, 0.088, 0.062, 0.07],
    [1.38, 0.056, 0.05, 0.054],
  ],
  /** a point of her in the space of somebody upright, bent forward at the hips as she stands */
  leant = ([x, y, z]) => [x, HIP + (y - HIP) * Math.cos(LEAN) - z * Math.sin(LEAN), (y - HIP) * Math.sin(LEAN) + z * Math.cos(LEAN)];
function trunk(y, a, out) {
  let i = 0;
  while (i < TRUNK.length - 2 && y > TRUNK[i + 1][0]) i++;
  const [q, r] = [TRUNK[i], TRUNK[i + 1]],
    t = smooth(0, 1, (y - q[0]) / (r[0] - q[0])),
    m = (k) => q[k] + (r[k] - q[k]) * t + out;
  return [Math.sin(a) * m(1), y, Math.cos(a) * m(Math.cos(a) > 0 ? 2 : 3) - 0.01];
}
/** knitting: ridges that run up, each a chain of stitches */
const knit = (a, y) => {
  const ridge = Math.sin(a),
    st = Math.sin(y * 420 + (Math.cos(a) > 0 ? 1.5 : 0));
  return mixc(mixc(C.knit, C.knitHi, 0.75 * smooth(0, 0.9, ridge) * (0.45 + 0.55 * smooth(-0.3, 0.7, st))), C.knitLo, 0.85 * smooth(-0.15, -0.9, ridge));
};
const open = (y) => 0.05 + 0.5 * smooth(1.02, 1.3, y); // the V of the cardigan
function bodyOf() {
  const parts = [
    sheet({
      round: true,
      lined: false,
      nu: 56,
      nv: 16,
      at: (u, v) => leant(trunk(0.95 + 0.43 * v, u * TAU, 0.002 + 0.002 * Math.sin(u * TAU * 14))),
      paint: (u, v) => mixc(C.blouse, C.blouseLo, 0.7 * smooth(0.2, -0.9, Math.sin(u * TAU * 14)) + 0.2 * (1 - v)),
    }),
    sheet({
      nu: 84,
      nv: 34,
      thick: 0.009,
      at: (u, v) => {
        const y = 0.72 + 0.625 * v,
          g = open(y),
          a = g + u * (TAU - 2 * g),
          edge = Math.min(u, 1 - u) * (TAU - 2 * g),
          sag = 0.012 * smooth(0.95, 0.8, y) + 0.004 * Math.sin(a * 5 + y * 20),
          collar = 0.016 * smooth(0.22, 0.05, edge) * smooth(1.0, 1.15, y);
        return leant(trunk(Math.max(0.78, y), a, 0.013 + sag + collar).map((q, i) => (i === 1 ? y : q)));
      },
      paint: (u, v, inside) => {
        const y = 0.72 + 0.625 * v,
          g = open(y),
          a = g + u * (TAU - 2 * g),
          edge = Math.min(u, 1 - u) * (TAU - 2 * g);
        if (inside) return C.knitLo;
        if (edge < 0.16) return mixc(knit(y * 330, a * 0.05), C.knitHi, 0.25); // the band is knitted across
        if (y < 0.78) return mixc(knit(a * 40, y), C.knitLo, 0.3);
        const pocket = Math.abs(Math.abs(Math.sin(a)) - 0.72) < 0.17 && Math.cos(a) > 0 && Math.abs(y - 0.9) < 0.007;
        return pocket ? C.knitLo : knit(a * 26, y);
      },
    }),
    // the blouse's collar, laid over the wool
    sheet({
      nu: 34,
      nv: 6,
      thick: 0.004,
      at: (u, v) => {
        const a = 0.16 + u * (TAU - 0.32),
          fall = 1 - v,
          point = Math.max(smooth(0.9, 0.2, a), smooth(TAU - 0.9, TAU - 0.2, a)),
          r = 0.062 + fall * (0.034 + 0.012 * point);
        return leant([Math.sin(a) * r * 1.12, 1.385 - fall * (0.022 + 0.05 * point) - 0.012 * Math.cos(a), Math.cos(a) * r * 1.02 - 0.012]);
      },
      paint: (u, v) => (v < 0.12 ? C.blouseLo : C.blouse),
    }),
    // a skirt of dark wool down to her shoes
    sheet({
      round: true,
      lined: false,
      nu: 44,
      nv: 12,
      at: (u, v) => {
        const a = u * TAU,
          y = 0.1 + 0.74 * v,
          f = 1 + 0.06 * Math.sin(a * 11) * (1 - v),
          k = 1 - v;
        return [Math.sin(a) * (0.17 + 0.06 * k) * f, y, Math.cos(a) * (0.13 + 0.07 * k) * f - 0.01];
      },
      paint: (u, v) => mixc(C.skirt, C.skirtLo, 0.8 * smooth(0.2, -0.8, Math.sin(u * TAU * 11)) + 0.2 * (1 - v)),
    }),
  ];
  for (let i = 0; i < 4; i++) {
    const y = 0.83 + i * 0.075,
      p = leant(trunk(y, open(y) * 0.2, 0.03));
    parts.push(dye(new THREE.CylinderGeometry(0.0115, 0.0115, 0.006, 12).rotateX(Math.PI / 2).translate(...p), C.brassLo));
  }
  // a brooch at her throat: a little lamp, lit
  const at = leant([0, 1.335, 0.071]);
  parts.push(dye(new THREE.CylinderGeometry(0.0135, 0.0135, 0.006, 16).rotateX(Math.PI / 2).translate(...at), C.brass));
  parts.push(dye(new THREE.SphereGeometry(0.0062, 10, 8).translate(at[0], at[1], at[2] + 0.004), [1.3, 0.8, 0.3]));
  return mergeGeometries(parts.map(bare));
}
/** her arms: [shoulder, elbow, wrist]; the left one is up, its palm on the glass, the other leans on the desk */
const ARMS = [
  [[0.152, 1.27, 0.058], [0.288, 1.07, 0.255], [0.246, 1.25, 0.488]],
  [[-0.152, 1.27, 0.058], [-0.262, 1.03, 0.055], [-0.182, 0.972, 0.275]],
]; // prettier-ignore
const armOf = ([S, E, W]) => {
  const lo = [0, 1, 2].map((i) => Math.min(S[i], E[i], W[i]) - 0.1),
    hi = [0, 1, 2].map((i) => Math.max(S[i], E[i], W[i]) + 0.1),
    f = (x, y, z) => {
      const upper = rod(x, y, z, S, E, 0.058, 0.047),
        lower = rod(x, y, z, E, W, 0.047, 0.036),
        near = Math.hypot(x - E[0], y - E[1], z - E[2]);
      const wrinkle = 0.004 * Math.sin(near * 130) * smooth(0.12, 0.03, near);
      return melt(melt(upper, lower, 0.03) + wrinkle, egg(x, y, z, S, [0.07, 0.066, 0.068]), 0.03);
    };
  return sculpt({
    lo,
    hi,
    cell: 0.0115,
    field: f,
    paint: (x, y, z, n, shut) => {
      const p = [x, y, z],
        along = (a, b) => {
          const d = b.map((q, i) => q - a[i]),
            l = Math.hypot(...d);
          return p.reduce((s, q, i) => s + ((q - a[i]) * d[i]) / l, 0) / l;
        },
        t = along(E, W),
        up = rod(x, y, z, S, E, 0.05) < rod(x, y, z, E, W, 0.045),
        [a, b] = up ? [S, E] : [E, W],
        dir = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)).normalize(),
        u = new THREE.Vector3(0.3, 0.2, 1).cross(dir).normalize(),
        w = dir.clone().cross(u),
        N = new THREE.Vector3(...n),
        round = Math.atan2(N.dot(u), N.dot(w));
      let c = knit(round * 9, (up ? along(S, E) : t) * 0.28);
      if (!up && t > 0.8) c = mixc(c, C.knitHi, 0.3);
      // the elbow has been mended in another wool
      const far = Math.hypot(x - E[0], y - E[1] + 0.03, z - E[2] + 0.02);
      if (far < 0.042) c = Math.sin(x * 480) * Math.sin(y * 480) > 0 ? C.darn : mixc(C.darn, C.knitLo, 0.5);
      return mixc(c, C.knitLo, 0.6 * shut);
    },
  });
};
/** an open hand, pressed flat: fingers toward +y, the palm at z = 0 looking toward +z, the wrist going back and down; `s` 1 = a left one (its thumb toward -x) */
const handOf = (s, bend) => {
  const F = [
      [-0.029, 0.034, -0.26, 0.064, 0.0088],
      [-0.0095, 0.041, -0.07, 0.074, 0.0092],
      [0.011, 0.039, 0.1, 0.069, 0.0088],
      [0.0295, 0.029, 0.3, 0.054, 0.0078],
    ].map(
      // prettier-ignore
      ([x, y, a, l, r]) => {
        const at = (k) => [x + Math.sin(a) * l * k, y + Math.cos(a) * l * k, -0.0085 - 0.003 * Math.sin(k * Math.PI)];
        return [at(0), at(0.52), at(1), r];
      },
    ),
    wrist = [0, -0.04 - 0.045 * Math.cos(bend), -0.014 - 0.06 * Math.sin(bend)],
    field = (X, y, z) => {
      const x = X * s;
      let d = melt(egg(x, y, z, [0, 0.004, -0.013], [0.042, 0.047, 0.0165]), egg(x, y, z, [-0.02, -0.022, -0.013], [0.021, 0.029, 0.0165]), 0.02);
      d = melt(d, rod(x, y, z, [0, -0.028, -0.014], wrist, 0.0255, 0.0255), 0.02);
      for (const [a, b, c, r] of F) {
        const f = Math.min(rod(x, y, z, a, b, r, r * 0.92), rod(x, y, z, b, c, r * 0.95, r * 0.8));
        d = melt(d, f, 0.009);
      }
      const thumb = Math.min(
        rod(x, y, z, [-0.03, -0.02, -0.014], [-0.058, 0.012, -0.012], 0.0115, 0.0098),
        rod(x, y, z, [-0.058, 0.012, -0.012], [-0.071, 0.04, -0.0105], 0.0098, 0.0082),
      );
      return carve(melt(d, thumb, 0.014), -z, 0.006); // (flat where it meets the glass)
    };
  return sculpt({
    lo: [-0.095, -0.12, -0.09],
    hi: [0.095, 0.13, 0.008],
    cell: 0.0042,
    field,
    paint: (X, y, z, n, shut) => {
      const x = X * s,
        touch = n[2] > 0.7;
      let c = mixc(C.skin, C.pale, touch ? 0.95 : 0.6 * smooth(-0.1, 0.6, n[2]));
      if (touch) {
        const line = (a, b) => smooth(0.0022, 0.0006, rod(x, y, 0, [a[0], a[1], 0], [b[0], b[1], 0], 0));
        c = mixc(
          c,
          C.warm,
          0.75 * Math.max(line([-0.034, 0.012], [-0.004, -0.03]), line([-0.034, 0.014], [0.024, 0.004]), line([-0.018, 0.028], [0.034, 0.014])),
        );
      } else
        for (const [, b, tip, r] of F) {
          if (Math.hypot(x - tip[0], y - tip[1]) < r * 0.95 && n[2] < -0.5) c = C.pale; // a nail
          c = mixc(c, C.deep, 0.3 * smooth(0.004, 0.001, Math.abs(y - b[1])) * smooth(0.012, 0.008, Math.abs(x - b[0])));
        }
      return mixc(c, C.deep, 0.6 * shut);
    },
  });
};

let made = null;
const shapes = () =>
  (made ??= Object.fromEntries(
    Object.entries({
      head: headOf(),
      body: mergeGeometries([bodyOf(), ...ARMS.map(armOf)].map(bare)),
      palm: handOf(1, 0.75),
      rest: handOf(-1, 0.2),
      eye: lightFace(eyeball(), [0, EYE[1], EYE[2]], true),
      upper: lightFace(lid(true), [0, EYE[1], EYE[2]], true),
      lower: lightFace(lid(false), [0, EYE[1], EYE[2]], true),
    }).map(([k, g]) => [k, keep(g)]),
  ));

const V = (...p) => new THREE.Vector3(...p),
  clamp = (x, m) => Math.min(m, Math.max(-m, x));
export class Operator {
  constructor(mat = bodyPaint()) {
    const G = shapes(),
      root = (this.root = new THREE.Group()),
      sway = (this.sway = new THREE.Group()),
      mesh = (to, geo, p = [0, 0, 0], r = [0, 0, 0]) => {
        const m = new THREE.Mesh(geo, mat);
        m.position.set(...p);
        m.rotation.set(...r);
        to.add(m);
        return m;
      };
    root.add(sway);
    mesh(sway, G.body);
    this.head = new THREE.Group();
    this.head.position.set(...leant([0, 1.402, -0.004]));
    this.head.rotation.order = 'YXZ';
    sway.add(this.head);
    mesh(this.head, G.head);
    this.eyes = [1, -1].map((s) => {
      const at = [s * EYE[0], EYE[1], EYE[2]];
      mesh(this.head, G.lower, at, [0, 0, s * -0.05]); // (the outer corner a little lower: the other way round she glared)
      return { ball: mesh(this.head, G.eye, at), lid: mesh(this.head, G.upper, at, [0, 0, s * -0.09]) };
    });
    // (the hands do not sway with her: one is on the glass, one on the desk)
    mesh(root, G.palm, [0.244, 1.335, GLASS - 0.008], [0, 0, -0.1]);
    mesh(root, G.rest, [-0.168, 0.944, 0.345], [Math.PI / 2, 0, 0.2]);
    // the wire of the headphones: out of her collar, down, and along the desk to the set
    const wire = new THREE.CatmullRomCurve3(
      [
        [0.105, 1.45, 0.06],
        [0.125, 1.3, 0.15],
        [0.16, 1.05, 0.2],
        [0.3, 0.95, 0.3],
        [0.7, 0.942, 0.38],
        [1.2, 0.942, 0.3],
        [1.72, 0.99, 0.16],
      ].map((p) => V(...p)),
    );
    mesh(root, bare(dye(new THREE.TubeGeometry(wire, 48, 0.0048, 5), C.black)));
    this.gaze = [0, 0];
    markEntity(root, { hostile: false, rim: false }); // a person's ink, not a wall's: the corner lines filled her eyes (post.js)
  }
  /** `at` = where the player's eyes are, in the world; `still` = somebody who has asked for less movement */
  update(t, dt, at, still = false) {
    const p = this.root
        .worldToLocal(V(...at))
        .sub(this.head.position)
        .sub(V(0, 0.1, 0)),
      yaw = Math.atan2(p.x, Math.max(0.15, p.z)),
      up = Math.atan2(p.y, Math.hypot(p.x, p.z)),
      k = 1 - Math.exp(-dt * 3.2);
    // the head goes most of the way and late, the eyes go the rest at once
    this.gaze[0] += (clamp(yaw * 0.72, 0.85) - this.gaze[0]) * k;
    this.gaze[1] += (clamp(up * 0.7, 0.4) - this.gaze[1]) * k;
    const breath = still ? 0 : Math.sin(t * 1.25);
    this.sway.rotation.set(0.004 * breath, 0, still ? 0 : 0.006 * Math.sin(t * 0.5));
    this.head.rotation.set(-this.gaze[1] + 0.03 + 0.012 * breath, this.gaze[0], still ? 0.03 : 0.03 + 0.03 * Math.sin(t * 0.37));
    const b = (t * 0.27 + 0.13 * Math.sin(t * 0.31)) % 1,
      shut = b < 0.04 ? Math.sin((b / 0.04) * Math.PI) : 0;
    for (const e of this.eyes) {
      e.ball.rotation.set(-clamp(up - this.gaze[1], 0.35), clamp(yaw - this.gaze[0], 0.5), 0, 'YXZ');
      e.lid.rotation.x = 1.05 * shut;
    }
  }
}
