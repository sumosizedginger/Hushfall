// THE POD OF EVERY MONSTER, AS A SKETCH (design/PODS.md): shapes to be looked at and corrected before one is built into the game. Nothing here is in the game: what
// is already built (podmodels.js) is only shown. tools/dev/shoot-pods.mjs stands each on a bare floor in the running game, beside whoever comes out of it.
import * as THREE from 'three';
import { bas, bud, lam, leafGeo, lit, rosette, sheet, V2, veined, vine } from '../../src/render/bloom.js';
import { makeHatchPod } from '../../src/render/podmodels.js';
import { GameView } from '../../src/render/view.js';

const T = Math.PI * 2;
/** a kit bound to one pod's colours: `skin`, `dark`, `glow`, and any plain material by colour */
function kit(tex, c) {
  const g = new THREE.Group(),
    M = {
      skin: veined(lam({ map: tex, color: c.skin, emissive: c.emissive ?? 0x140a18, vertexColors: true, side: THREE.DoubleSide }), c.glow, 0.9),
      dark: lam({ color: c.dark, side: THREE.DoubleSide }),
      glow: bas({ color: c.glow, vertexColors: true, side: THREE.DoubleSide }),
    },
    mat = (m) => (typeof m === 'number' ? (M[m] ??= lam({ color: m, side: THREE.DoubleSide })) : M[m]),
    add = (geo, m, p = [0, 0, 0], r = [0, 0, 0], s = 1, to = g) => {
      const o = new THREE.Mesh(geo, mat(m));
      o.position.set(...p);
      o.rotation.set(...r);
      Array.isArray(s) ? o.scale.set(...s) : o.scale.setScalar(s);
      to.add(o);
      return o;
    },
    K = {
      g,
      mat,
      add,
      pol: (a, r, y) => [Math.sin(a) * r, y, Math.cos(a) * r],
      ball: (r, m, p, s, to) => add(m === 'glow' ? lit(new THREE.SphereGeometry(r, 14, 10), r) : new THREE.SphereGeometry(r, 14, 10), m, p, [0, 0, 0], s, to),
      vine: (pts, r, m = 'dark', o, to) => add(vine(pts, r, o), m, undefined, undefined, 1, to),
      ring: (r, w, y, m = 'dark', to) => add(new THREE.TorusGeometry(r, w, 7, 26).rotateX(Math.PI / 2), m, [0, y, 0], undefined, 1, to),
      bud: (prof, o, p = [0, 0, 0], r, s, to) => {
        const b = new THREE.Group();
        b.position.set(...p);
        if (r) b.rotation.set(...r);
        if (s) b.scale.setScalar(s);
        for (const q of bud(V2(prof), o)) b.add(new THREE.Mesh(q, M.skin));
        (to ?? g).add(b);
        return b;
      },
      leaves: (n, path, wide, o = {}, m = 'skin', to = g) => rosette(to, mat(m), n, path, wide, o),
      slit: (p, a, w, h, r = [0, 0, 0], to) => add(lit(new THREE.SphereGeometry(0.1, 10, 10), 0.1), 'glow', p, [r[0], a + r[1], r[2]], [w * 5, h * 5, 0.5], to),
      // the bent stalk (or, under a roof, the cords) that something hangs from, `h` up
      hang: (h, r = 0.1) => {
        K.vine([[1.7, 0, 0], [1.95, h * 0.45, 0], [1.5, h * 0.95, 0], [0.6, h + 0.35, 0], [0, h, 0]], [r * 1.7, r * 0.7], 'dark', { nv: 26 }); // prettier-ignore
        for (let i = 0; i < 5; i++) K.vine([[1.7, 0.06, 0], [1.7 + 0.4 * Math.cos(i * 1.26), 0.08, 0.4 * Math.sin(i * 1.26)], [1.7 + 0.8 * Math.cos(i * 1.26 + 0.2), 0.01, 0.8 * Math.sin(i * 1.26 + 0.2)]], [r, 0.02], 'dark', { nv: 6 }); // prettier-ignore
      },
      each: (n, f) => Array.from({ length: n }, (_, i) => f((i * T) / n, i)),
    };
  return K;
}

/** built already: only shown */
const built = (look, n, h) => (tex) => {
  const up = { sacs: 0, grave: 0, float: 0, spear: 0 }[look] === 0,
    v = makeHatchPod({ look, n, top: up ? 0 : h, y: up ? 1 : h - (look === 'heavy' ? 2 : look === 'amber' ? 1.75 : 1.9), floor: 0, open: !up }, tex, { dir: 'e' });
  const g = new THREE.Group();
  v.group.position.y = v.still.position.y = up ? 0 : h;
  g.add(v.group, v.still);
  return g;
};
const sk = (c, f) => (tex) => {
  const K = kit(tex, c);
  f(K);
  return K.g;
};

export const PODS = {
  tollbearer: built('husk', 1, 3.2),
  gaunt: built('sacs', 3, 0),
  bellhand: built('amber', 1, 3.2),
  bulwark: built('heavy', 1, 4.2),
  sexton: built('grave', 1, 0),
  marksman: built('spear', 1, 0),
  gill: built('float', 1, 0),

  // snowdrops: three white bells nodding on one stem, the only pod that looks kind
  mender: sk({ skin: 0xf2f0ea, dark: 0x4d7a5a, glow: 0xb8ffc8, emissive: 0x20281c }, (K) => {
    K.leaves(5, [[0.05, 0], [0.2, 0.5], [0.45, 0.8], [0.85, 0.7]], 0.12, { tint: [0.3, 0.6, 0.36], cup: 0.7 }); // prettier-ignore
    [[0, 1], [2.2, 0.8], [4.2, 0.62]].forEach(([a, k]) => { // prettier-ignore
      const e = K.pol(a, 0.62 * k, 1.75 * k);
      K.vine([[0, 0, 0], K.pol(a, 0.08, 1.2 * k), K.pol(a, 0.3 * k, 2.05 * k), e], [0.05, 0.025], 'dark', { nv: 18 });
      K.ball(0.09, 'dark', e);
      const b = new THREE.Group();
      b.position.set(...e);
      b.scale.setScalar(k * 1.1);
      K.g.add(b);
      for (let i = 0; i < 3; i++) K.leaves(1, [[0.03, 0], [0.24, -0.16], [0.32, -0.5], [0.24, -0.72]], 0.2, { turn: (i * T) / 3, tint: [1.1, 1.1, 1.05], cup: -0.3, vary: 0 }, 'skin', b); // prettier-ignore
      K.ball(0.17, 'glow', [0, -0.42, 0], [1, 1.35, 1], b);
    });
  }),
  // pipes: a rank of tall pitchers of unequal length with their lids up, like an organ with nobody at it
  chorister: sk({ skin: 0x9fb4e8, dark: 0x3c3f66, glow: 0x9ff0ff, emissive: 0x0c1230 }, (K) => {
    [[0, 0, 2.7], [0.42, 0.1, 2.2], [-0.42, 0.1, 2.35], [0.2, 0.42, 1.6], [-0.24, 0.42, 1.75], [0.72, 0.32, 1.35], [-0.72, 0.32, 1.45]].forEach(([x, z, h], i) => { // prettier-ignore
      const w = 0.2 + 0.02 * (i % 2);
      K.bud([[0.05, 0], [w * 0.55, h * 0.25], [w, h * 0.72], [w * 0.8, h * 0.93], [w * 1.3, h]], { n: 3, pinch: 0.14, nu: 6, nv: 16, turn: 1 }, [x, 0, z]); // prettier-ignore
      K.ball(w * 0.95, 'glow', [x, h - 0.03, z], [1, 0.3, 1]);
      K.slit([x, h * 0.72, z + w], 0, 0.1, 0.42);
      K.leaves(1, [[-w, 0], [-w * 0.8, 0.26], [0.1, 0.42], [w * 1.6, 0.3]], w * 1.1, { vary: 0, tint: [0.95, 0.7, 1.05] }, 'skin'); // prettier-ignore
      K.g.children.at(-1).position.set(x, h, z);
    });
    K.leaves(7, [[0.2, 0], [0.7, 0.3], [1.1, 0.2], [1.3, 0]], 0.16, {}, 'dark'); // prettier-ignore
  }),
  // a ribcage that never had a man round it, with the red thing it guards
  wardengraft: sk({ skin: 0xc4453a, dark: 0xd8cdb4, glow: 0xff7a5a, emissive: 0x300806 }, (K) => {
    K.hang(4.3, 0.13);
    K.vine([[0, 4.3, 0], [0, 3.6, -0.5], [0, 2.4, -0.75], [0, 1.2, -0.45]], [0.14, 0.09], 'dark', { nv: 30, knot: 0.3 }); // prettier-ignore
    for (let i = 0; i < 7; i++) {
      const y = 3.6 - i * 0.36,
        r = 0.62 + 0.3 * Math.sin((i / 6) * 2.6);
      for (const s of [-1, 1]) K.vine([[0, y, -0.62], [s * r, y + 0.12, -0.35], [s * r * 1.08, y - 0.12, 0.25], [s * 0.14, y - 0.42, 0.72]], [0.085, 0.03], 'dark', { nv: 14, knot: 0.05 }); // prettier-ignore
    }
    K.bud([[0.02, -0.95], [0.4, -0.7], [0.58, -0.1], [0.45, 0.5], [0.12, 0.95]], { n: 5, pinch: 0.2, twist: 0.8 }, [0, 2.45, 0]); // prettier-ignore
    K.each(5, (a) => K.slit(K.pol(a + 0.6, 0.5, 2.35), a + 0.6, 0.1, 0.55));
  }),
  // a censer: a pierced bowl under a lid, on three chains, and the violet burns in it
  acolyte: sk({ skin: 0xd9a648, dark: 0x5a4060, glow: 0xd79aff, emissive: 0x2a1a06 }, (K) => {
    K.hang(3.7, 0.1);
    K.each(3, (a) => { for (let k = 0; k < 9; k++) K.add(new THREE.TorusGeometry(0.07, 0.02, 5, 10), 'dark', K.pol(a, 0.07 * k * 0.9, 3.65 - k * 0.14), [0, a + (k % 2) * 1.57, 0]); }); // prettier-ignore
    K.bud([[0.02, 0.75], [0.3, 0.95], [0.66, 1.35], [0.72, 1.75], [0.62, 1.9]], { n: 6, pinch: 0.1, nu: 7 }); // prettier-ignore
    K.bud([[0.72, 2.0], [0.6, 2.25], [0.34, 2.5], [0.24, 2.75], [0.05, 3.1]], { n: 6, pinch: 0.12, nu: 7 }); // prettier-ignore
    K.ball(0.58, 'glow', [0, 1.95, 0], [1, 0.3, 1]);
    K.each(6, (a) => { K.slit(K.pol(a, 0.63, 1.5), a, 0.13, 0.34); K.slit(K.pol(a, 0.47, 2.3), a, 0.09, 0.2, [-0.6, 0, 0]); }); // prettier-ignore
    K.vine([[0, 0.78, 0], [0.05, 0.6, 0], [-0.04, 0.42, 0.04], [0, 0.25, 0]], [0.05, 0.012]);
  }),
  // the mourner: a tree bowed over like somebody at a grave, its hair hanging to the ground, and through the one parting she stands with the light behind her
  weeping: sk({ skin: 0x5674a8, dark: 0x2c3444, glow: 0xa8ffd8, emissive: 0x0a1c24 }, (K) => {
    K.vine([[-2.7, 0, -0.9], [-3.25, 1.7, -0.9], [-3.2, 3.7, -0.7], [-2.3, 5.5, -0.4], [-0.9, 6.15, -0.1], [0.1, 5.75, 0.1], [0.35, 5.1, 0.3]], [0.52, 0.34], 'dark', { nv: 44, knot: 0.14, nu: 9 }); // prettier-ignore
    for (let i = 0; i < 6; i++) K.vine([[-2.7, 0.3, -0.9], [-2.7 + 0.8 * Math.sin(i * 1.05), 0.2, -0.9 + 0.8 * Math.cos(i * 1.05)], [-2.7 + 1.4 * Math.sin(i * 1.05 + 0.2), 0, -0.9 + 1.4 * Math.cos(i * 1.05 + 0.2)]], [0.2, 0.03], 'dark', { nv: 8 }); // prettier-ignore
    // two layers of hair, both parted at the front; the hem is torn
    for (const [k, gap, tint, low] of [[1, 0.5, 1, 0.12], [0.84, 0.36, 0.55, 0.02]]) { // prettier-ignore
      const hair = sheet(150, 24, (u, v) => {
        const a = gap + u * (T - 2 * gap), pleat = Math.sin(a * 21) * 0.5 + 0.5, fall = Math.min(1, v * (1 + 0.1 * Math.sin(a * 13) + 0.05 * Math.sin(a * 31))), // prettier-ignore
          r = k * ((1.25 * Math.sin(Math.min(1, fall * 2.6) * 1.57) ** 0.75 + 0.85 * fall ** 1.7) + 0.02) * (1 - 0.13 * (1 - pleat) * Math.min(1, fall * 3)),
          y = 5.95 - (5.95 - low) * (0.1 * Math.min(1, fall * 2.6) + 0.9 * fall ** 1.3), s = tint * (0.45 + 0.75 * pleat) * (1.15 - 0.45 * fall); // prettier-ignore
        return [Math.sin(a) * r, y, Math.cos(a) * r, [s, s, s]];
      });
      hair.attributes.uv.array.forEach((v, i, l) => i % 2 || (l[i] = v * 22));
      K.add(hair, 'skin');
    }
    // she, and the light behind her
    K.ball(0.95, 'glow', [0, 2.3, -0.55], [1, 2, 0.3]);
    K.add(new THREE.LatheGeometry(V2([[0.85, 0], [0.55, 0.9], [0.3, 1.9], [0.34, 2.15], [0.15, 2.5], [0.24, 2.75], [0.22, 3.05], [0.02, 3.25]]), 18), 0x15121c, [0, 0.05, 0]); // prettier-ignore
    // her brood on the ends of the hair, curled up and lit
    [0.75, 1.5, 2.3, -0.8, -1.45, -2.2].forEach((a, i) => { // prettier-ignore
      const y = 1.5 + 0.45 * Math.sin(i * 2.3), p = K.pol(a, 1.95, y); // prettier-ignore
      K.vine([K.pol(a, 0.7, 5.6), K.pol(a, 1.4, 4.7), K.pol(a, 1.75, 3), K.pol(a, 1.95, y + 0.55)], [0.05, 0.04]);
      K.bud([[0.02, -0.62], [0.34, -0.36], [0.38, 0.05], [0.16, 0.42], [0.03, 0.6]], { n: 3, nu: 6, nv: 10, tint: [0.75, 0.7, 0.95] }, p); // prettier-ignore
      K.slit(K.pol(a, 1.95 + 0.37, y - 0.1), a, 0.2, 0.42);
    });
  }),
  // a bud of gold scales standing like a candle, tight as a fist
  zealot: sk({ skin: 0xe6b04a, dark: 0x6a3020, glow: 0xfff0a0, emissive: 0x3a1c04 }, (K) => {
    K.leaves(6, [[0.15, 0], [0.5, 0.2], [0.85, 0.25], [1.05, 0.02]], 0.22, { tint: [0.6, 0.35, 0.25] }); // prettier-ignore
    K.vine([[0, 0, 0], [0.02, 0.3, 0], [0, 0.6, 0]], [0.2, 0.3]);
    K.bud([[0.1, 0.45], [0.42, 0.85], [0.46, 1.35], [0.26, 2], [0.02, 2.55]], { n: 5, pinch: 0.12, twist: 1.2 });
    for (let k = 0; k < 5; k++) K.leaves(8 - k, [[0.36 - k * 0.05, 0], [0.5 - k * 0.05, 0.16], [0.5 - k * 0.06, 0.4], [0.4 - k * 0.06, 0.62]], 0.19 - k * 0.018, { y: 0.55 + k * 0.32, turn: k * 0.4, tint: [1.15, 0.85, 0.5], vary: 0.05 }); // prettier-ignore
    K.each(5, (a) => K.slit(K.pol(a + 0.3, 0.2, 2.18), a + 0.3, 0.07, 0.34, [-0.25, 0, 0]));
    K.ball(0.1, 'glow', [0, 2.62, 0], [1, 1.9, 1]);
  }),
  // a stone egg, cracked, with crystal in the crack; it hums before it opens
  resonant: sk({ skin: 0x8a8398, dark: 0x4c4658, glow: 0x7ff4ff, emissive: 0x0a0a14 }, (K) => {
    K.bud([[0.3, 0], [0.85, 0.35], [1.05, 1.1], [0.85, 1.9], [0.4, 2.45], [0.02, 2.65]], { n: 5, pinch: 0.3, nu: 5, nv: 6 });
    K.each(5, (a, i) => {
      for (let k = 0; k < 5; k++) {
        const y = 0.5 + k * 0.38,
          r = 0.72 + 0.22 * Math.sin((k / 4) * 3.1);
        K.add(lit(new THREE.ConeGeometry(0.1, 0.62 + 0.3 * ((k + i) % 2), 5)), 'glow', K.pol(a + 0.628, r, y), [1.15 - k * 0.22, a + 0.628, 0, 'YXZ'].slice(0, 3), 1);
      }
    });
    K.each(7, (a, i) => K.add(new THREE.DodecahedronGeometry(0.22 + 0.08 * (i % 3), 0), 'dark', K.pol(a, 1.15, 0.12), [i, i, 0]));
  }),
  // a paper lantern gone to lace. Every other pod hides what is in it; this one hides nothing: somebody asleep with their knees drawn up, and a night light
  vaelfolk: sk({ skin: 0xe8d8b0, dark: 0x8a6a4c, glow: 0xffe2a8, emissive: 0x3a2c14 }, (K) => {
    K.vine([[-1.5, 0, -0.3], [-1.75, 1.5, -0.2], [-1.2, 2.75, -0.1], [-0.35, 3.05, 0], [0, 2.75, 0]], [0.12, 0.05], 'dark', { nv: 26 });
    for (let i = 0; i < 4; i++) K.leaves(1, [[0, 0], [0.4, 0.12], [0.8, 0], [1, -0.2]], 0.2, { turn: i * 1.7, y: 0.05, tint: [0.5, 0.75, 0.5] }), K.g.children.at(-1).position.set(-1.5, 0.02, -0.3); // prettier-ignore
    const R = (h) => 1.02 * Math.sin(Math.min(1, h * 1.02) ** 0.72 * 3.1) ** 0.72 + 0.02,
      at = (a, h) => K.pol(a, R(h), 0.22 + 2.5 * h);
    K.each(8, (a) => {
      K.vine(Array.from({ length: 11 }, (_, i) => at(a, i / 10)), [0.045, 0.045], 'dark', { nv: 30, knot: 0 });
      // the net between two ribs: most of the paper is gone
      for (let k = 1; k < 9; k++) { const h = k / 10, m = a + 0.39; K.vine([at(a, h), at(m, h + 0.05), at(a + 0.785, h)], [0.018, 0.018], 'dark', { nv: 6, nu: 4, knot: 0 }); K.vine([at(m, h + 0.05), at(k % 2 ? a : a + 0.785, h + 0.1)], [0.014, 0.014], 'dark', { nv: 3, nu: 4, knot: 0 }); } // prettier-ignore
    });
    // a last scrap of paper at the back
    K.add(sheet(16, 14, (u, v) => { const p = at(2.3 + u * 1.75, 0.04 + 0.62 * v * (0.8 + 0.2 * Math.sin(u * 9))); return [p[0] * 0.97, p[1], p[2] * 0.97, [0.9, 0.85, 0.75]]; }), 'skin'); // prettier-ignore
    K.leaves(5, [[0.02, 0.05], [0.24, 0], [0.4, -0.22], [0.5, -0.42]], 0.17, { y: 2.72, tint: [1, 0.85, 0.6] });
    // the sleeper: back bent, knees up, arms round them, the fan of the head folded down on them
    const C = 0xf2dfb4;
    K.vine([[-0.36, 0.52, 0], [-0.46, 0.85, 0], [-0.36, 1.2, 0], [-0.1, 1.42, 0]], [0.19, 0.12], C, { nv: 12, nu: 8, knot: 0 });
    for (const z of [-0.13, 0.13]) {
      K.vine([[-0.34, 0.5, z], [0.05, 0.85, z], [0.3, 1.02, z]], [0.1, 0.07], C, { nv: 8, knot: 0 });
      K.vine([[0.3, 1.02, z], [0.24, 0.7, z], [0.2, 0.4, z], [0.36, 0.36, z]], [0.08, 0.045], C, { nv: 9, knot: 0 });
      K.vine([[-0.24, 1.25, z * 1.7], [0.1, 0.9, z * 2.2], [0.36, 0.82, z * 0.5]], [0.06, 0.04], C, { nv: 9, knot: 0 });
    }
    K.ball(0.15, C, [0.08, 1.38, 0], [1, 1.15, 0.9]);
    K.add(new THREE.CircleGeometry(0.4, 14, 0.2, 2.6), 0xe08a3c, [0.06, 1.42, 0.02], [0, 0, 0.25]);
    K.ball(0.13, 'glow', [0.2, 2.22, 0], [1, 1.3, 1]);
    K.vine([[0, 2.72, 0], [0.16, 2.5, 0], [0.2, 2.36, 0]], [0.02, 0.015]);
  }),

  // --- the ones that stay where they grow: the pod is the bud they stand up out of
  bellnode: sk({ skin: 0xc8923c, dark: 0x5a3c2a, glow: 0x8affe6, emissive: 0x2a1804 }, (K) => {
    // a bellflower that has not opened: the bell already hangs between its two horns, shut at the lip, and the clapper has grown out through it
    for (const s of [-1, 1]) {
      K.vine([[s * 0.16, 0, -0.05], [s * 0.42, 0.8, -0.08], [s * 0.95, 1.7, -0.05], [s * 1.12, 2.5, 0], [s * 0.86, 3.0, 0], [s * 0.56, 2.86, 0], [s * 0.6, 2.62, 0]], [0.19, 0.05], 'dark', { nv: 44, nu: 8, knot: 0.1 }); // prettier-ignore
      K.vine([[s * 1.1, 2.3, 0], [s * 0.6, 2.42, 0], [0, 2.3, 0]], [0.06, 0.045], 'dark', { nv: 14 });
      for (let k = 0; k < 3; k++) K.leaves(1, [[0, 0], [0.22, 0.12], [0.44, 0.06], [0.56, -0.1]], 0.12, { turn: s * (1.57 - 0.4 * k), tint: [0.55, 0.75, 0.5] }), K.g.children.at(-1).position.set(s * (0.45 + 0.27 * k), 0.85 + 0.5 * k, 0); // prettier-ignore
    }
    const b = new THREE.Group();
    b.position.y = 2.3;
    b.rotation.z = 0.1;
    K.g.add(b);
    K.bud([[0.1, -1.62], [0.42, -1.6], [0.74, -1.42], [0.6, -1.1], [0.46, -0.7], [0.4, -0.35], [0.2, -0.08], [0.02, 0]], { n: 6, pinch: 0.12, nu: 8, nv: 26 }, [0, 0, 0], null, 1, b); // prettier-ignore
    K.ring(0.66, 0.045, -1.24, 'dark', b);
    K.ring(0.43, 0.035, -0.45, 'dark', b);
    K.each(6, (a) => K.slit(K.pol(a, 0.57, -0.92), a, 0.12, 0.38, [-0.35, 0, 0], b));
    K.leaves(6, [[0.05, 0.08], [0.24, 0], [0.42, -0.2], [0.56, -0.28]], 0.15, { tint: [0.5, 0.7, 0.45] }, 'skin', b);
    K.vine([[0, -1.55, 0], [0.02, -1.7, 0], [0, -1.86, 0]], [0.05, 0.05], 'dark', { nv: 5 }, b);
    K.ball(0.17, 'glow', [0, -1.95, 0], [1, 1.2, 1], b);
    K.leaves(7, [[0.1, 0], [0.55, 0.24], [0.95, 0.16], [1.2, 0]], 0.2, { tint: [0.45, 0.65, 0.4] });
  }),
  feeder: sk({ skin: 0xc98a9a, dark: 0x5a3c46, glow: 0xffc0b0, emissive: 0x2a1016 }, (K) => {
    K.each(3, (a) => K.vine([K.pol(a, 1.05, 0), K.pol(a, 0.95, 1.2), K.pol(a, 0.3, 2.2), [0, 2.35, 0]], [0.12, 0.07]));
    K.bud([[0.1, -0.85], [0.55, -0.6], [0.72, -0.1], [0.5, 0.4], [0.16, 0.75]], { n: 5, pinch: 0.16 }, [0, 1.55, 0]);
    K.each(5, (a, i) => { K.vine([K.pol(a, 0.42, 0.95), K.pol(a, 0.55, 0.65), K.pol(a + 0.2, 0.85, 0.25), K.pol(a + 0.3, 1.25 + 0.1 * i, 0.03)], [0.07, 0.03]); K.ball(0.09, 'glow', K.pol(a, 0.47, 0.98), [1, 1.5, 1]); }); // prettier-ignore
  }),
  vat: sk({ skin: 0x6fa060, dark: 0x3a4030, glow: 0xc8ff5a, emissive: 0x0e2006 }, (K) => {
    K.bud([[0.7, 0], [1.05, 0.7], [1.12, 1.6], [0.95, 2.6], [0.5, 3.15], [0.3, 3.2]], { n: 10, pinch: 0.22, nu: 5 });
    K.each(10, (a) => { for (let k = 0; k < 5; k++) K.add(new THREE.ConeGeometry(0.04, 0.3, 4), 0xe8dcb0, K.pol(a, 1.12 + 0.05 * Math.sin(k), 0.5 + k * 0.5), [1.57, 0, -a]); }); // prettier-ignore
    K.ball(0.42, 'glow', [0, 3.22, 0], [1, 0.45, 1]);
    K.leaves(9, [[0.35, 0], [0.55, 0.25], [0.8, 0.3], [1, 0.15]], 0.16, { y: 3.15, tint: [1.4, 0.7, 0.9] });
  }),
  reed: sk({ skin: 0xb0a060, dark: 0x5a4a2c, glow: 0x9fe8ff, emissive: 0x1c1606 }, (K) => {
    for (let i = 0; i < 19; i++) {
      const a = i * 2.4,
        r = 0.1 * Math.sqrt(i),
        h = 2.6 + 0.8 * Math.sin(i * 1.9);
      K.vine([K.pol(a, r * 1.7, 0), K.pol(a, r * 0.8, h * 0.45), K.pol(a, r * 1.5, h)], [0.075, 0.05], i % 3 ? 'dark' : 0xa89a5a, { nv: 8, knot: 0.2 });
      if (i % 2) K.add(lit(new THREE.CapsuleGeometry(0.06, 0.25, 4, 8)), 'glow', K.pol(a, r * 1.52, h + 0.1));
    }
    for (const y of [1.15, 1.3, 1.45]) K.ring(0.36, 0.06, y, 0xa8875a);
    K.leaves(6, [[0.2, 0], [0.5, 0.7], [0.9, 1], [1.3, 0.7]], 0.1, { tint: [0.7, 0.85, 0.45], cup: 0.6 });
  }),
  seal: sk({ skin: 0x7d6a9c, dark: 0x3c3450, glow: 0xffd070, emissive: 0x120c20 }, (K) => {
    K.ring(1.05, 0.2, 0, 'dark').rotation.x = Math.PI / 2;
    K.g.children.at(-1).position.y = 1.35;
    // an eye of seven lids, shut
    for (let i = 0; i < 7; i++) K.add(leafGeo([[1, 0], [0.75, 0.2], [0.35, 0.28], [-0.12, 0.2]], 0.5, { cup: -0.2, tint: [1, 0.95, 1.1], blunt: 0.5 }), 'skin', [0, 1.35, 0], [Math.PI / 2, 0, 0]).rotateY((i * T) / 7); // prettier-ignore
    K.ball(0.14, 'glow', [0, 1.35, 0.26], [1, 1, 0.6]);
    K.each(4, (a, i) => K.vine([[Math.sin(a + 0.7) * 1.1, 1.35 + Math.cos(a + 0.7) * 1.1, 0], [Math.sin(a + 0.7) * 1.5, 1 + Math.cos(a + 0.7), 0.1], [Math.sin(a + 0.7) * 1.7, 0.02, 0.3 * (i - 1.5)]], [0.12, 0.04])); // prettier-ignore
  }),
  rootanchor: sk({ skin: 0x8a5a6a, dark: 0x4e3440, glow: 0x6affd8, emissive: 0x1a0a14 }, (K) => {
    // a fist of root: the fingers have to let go before the thing in it can be shot
    K.ball(0.62, 'glow', [0, 1.7, 0], [1, 1.35, 1]);
    K.each(6, (a, i) => K.vine([K.pol(a, 1.25, 0), K.pol(a + 0.1, 0.8, 0.5), K.pol(a + 0.35, 0.86, 1.5), K.pol(a + 0.75, 0.6, 2.4), K.pol(a + 1.3, 0.15, 2.75 + 0.1 * i)], [0.34, 0.1], 'dark', { nv: 26, knot: 0.22, nu: 8 })); // prettier-ignore
  }),

  // --- the bosses: each a place, not a pod among pods
  cantor: sk({ skin: 0xa88ad8, dark: 0x463a5e, glow: 0x9ffff0, emissive: 0x140c2a }, (K) => {
    K.hang(7.2, 0.22);
    K.bud([[0.02, 1], [0.6, 1.4], [1.15, 2.6], [1.2, 4], [0.8, 5.4], [0.5, 6.2], [0.1, 7.1]], { n: 6, pinch: 0.2, twist: 0.7, nv: 34 });
    K.each(6, (a) => { for (let k = 0; k < 7; k++) { const y = 2.1 + k * 0.5, t = a + 0.523 + (0.7 * (y - 1)) / 6.1; K.slit(K.pol(t, 1.0 + 0.1 * Math.sin(k * 0.6), y), t, 0.1, 0.22 + 0.06 * (3 - Math.abs(k - 3))); } }); // prettier-ignore
    for (const [y, r] of [[2, 1.05], [3.3, 1.28], [4.6, 1.1], [5.7, 0.78]]) K.ring(r, 0.07, y, 0xc8973c); // prettier-ignore
    K.leaves(8, [[0.2, 0], [0.7, -0.3], [1.1, -1.1], [1.7, -1.4]], 0.34, { y: 6.6, tint: [0.45, 0.75, 0.7] });
  }),
  graftmother: sk({ skin: 0xd87a8a, dark: 0x5a3040, glow: 0xffb0a0, emissive: 0x301018 }, (K) => {
    K.hang(5.4, 0.18);
    [[0, 3.1, 0.1, 1.45, 0], [-0.95, 2.5, 0.15, 1.05, 0.35], [0.95, 2.35, 0.1, 1.0, -0.4], [0.15, 1.6, 0.55, 0.8, 0.1]].forEach(([x, y, z, s, r]) => { // prettier-ignore
      K.bud([[0.02, -1.1], [0.45, -0.85], [0.68, -0.1], [0.5, 0.6], [0.12, 1.15]], { n: 3, pinch: 0.14, eye: { y: -0.1, q: 0.45, h: 0.45 } }, [x, y, z], [0, 0, r], s);
      K.ball(0.34 * s, 'glow', [x, y - 0.1 * s, z + 0.4 * s], [0.9, 1.5, 0.75]);
    });
    // sewn together, and none too well
    for (const [a, b] of [[[-0.55, 3.7, 0.75], [-0.75, 1.7, 0.95]], [[0.6, 3.6, 0.75], [0.7, 1.6, 0.95]], [[-0.6, 2.05, 1.15], [0.75, 1.95, 1.15]]]) { // prettier-ignore
      K.vine([a, a.map((v, i) => (v + b[i]) / 2 + (i === 2 ? 0.12 : 0.05)), b], [0.03, 0.03]);
      for (let k = 0; k < 8; k++) { const p = a.map((v, i) => v + ((b[i] - v) * (k + 0.5)) / 8); K.vine([[p[0] - 0.16, p[1] - 0.1, p[2]], [p[0], p[1], p[2] + 0.12], [p[0] + 0.16, p[1] + 0.1, p[2]]], [0.025, 0.025], 0xe8dcc0, { nv: 4 }); } // prettier-ignore
    }
    K.leaves(6, [[0.1, 0], [0.6, -0.1], [1, -0.7], [1.5, -0.9]], 0.3, { y: 4.8, tint: [0.5, 0.65, 0.55] });
  }),
  grandcantor: sk({ skin: 0x9c2f52, dark: 0x3a4a30, glow: 0xffe08a, emissive: 0x24040e }, (K) => {
    // a corpse flower: one frilled cloak round a spire
    K.add(sheet(60, 14, (u, v) => { const a = u * T * 0.97, w = 1 + 0.13 * v * Math.cos(a * 11), r = (0.55 + 0.4 * v + 1.9 * v ** 4) * w; return [Math.sin(a) * r, 0.5 + 3.4 * v - 0.9 * v ** 6 + 0.25 * v * Math.cos(a * 11), Math.cos(a) * r, 0.6 + 0.8 * v]; }, false), 'skin'); // prettier-ignore
    K.g.children.at(-1).geometry.attributes.uv.array.forEach((v, i, l) => i % 2 || (l[i] = v * 11));
    K.bud([[0.35, 0.8], [0.5, 2.2], [0.46, 4], [0.26, 5.6], [0.03, 6.6]], { n: 7, pinch: 0.22, twist: 2.4, nv: 30, tint: [1.2, 1.5, 0.7] });
    K.each(7, (a) => { for (let k = 0; k < 6; k++) K.slit(K.pol(a + k * 0.24, 0.47 - 0.03 * k, 3.4 + k * 0.42), a + k * 0.24, 0.06, 0.2); }); // prettier-ignore
    K.leaves(8, [[0.4, 0], [1.2, 0.5], [2, 0.5], [2.7, 0]], 0.4, { tint: [0.4, 0.7, 0.4] });
    K.ball(0.75, 'glow', [0, 1.3, 0], [1, 0.5, 1]);
  }),
  gatewarden: sk({ skin: 0x9a7450, dark: 0x4c3a30, glow: 0xffc060, emissive: 0x1a1006 }, (K) => {
    // a walnut as high as a gate, and the seam of it is the way through
    for (const s of [-1, 1]) K.add(sheet(26, 22, (u, v) => { const a = (u - 0.5) * Math.PI * 0.98, h = v * Math.PI, w = 1 + 0.07 * Math.sin(a * 9 + h * 5) + 0.06 * Math.sin(h * 11 - a * 4); return [s * (0.14 + Math.cos(a) * Math.sin(h) * 2.1 * w), 3.3 - Math.cos(h) * 3.3, Math.sin(a) * Math.sin(h) * 1.5 * w, 0.7 + 0.5 * v]; }, s < 0), 'skin'); // prettier-ignore
    K.add(lit(new THREE.SphereGeometry(1, 30, 20)), 'glow', [0, 3.3, 0], undefined, [0.13, 3.15, 1.35]);
    for (const y of [1.2, 3.3, 5.4]) { const w = 2.15 * Math.sin((y / 6.6) * Math.PI); K.vine([[-w, y, 0.6], [-w * 0.6, y, 1.35], [0, y + 0.05, 1.75], [w * 0.6, y, 1.35], [w, y, 0.6]], [0.13, 0.13], 0x6a625c, { nv: 20 }); K.ball(0.26, 0xc8973c, [0, y, 1.72], [1, 1, 0.6]); } // prettier-ignore
    K.each(7, (a) => K.vine([K.pol(a, 0.9, 0.3), K.pol(a, 1.8, 0.35), K.pol(a + 0.1, 2.9, 0.02)], [0.26, 0.05]));
  }),
  subcantor: sk({ skin: 0xe0a0c8, dark: 0x3a6a5a, glow: 0xb0fff0, emissive: 0x220e1c }, (K) => {
    // a lotus on black water, shut, and the light is under it
    K.add(new THREE.CircleGeometry(3.2, 40).rotateX(-Math.PI / 2), 0x14222c, [0, 0.03, 0]);
    K.each(5, (a, i) => K.add(new THREE.CircleGeometry(0.62 + 0.12 * (i % 2), 22, 0.25, T - 0.5).rotateX(-Math.PI / 2), 'dark', K.pol(a, 2.1, 0.07), [0, i * 2, 0]));
    K.add(lit(new THREE.TorusGeometry(0.95, 0.09, 6, 30).rotateX(Math.PI / 2)), 'glow', [0, 0.1, 0]);
    [[9, 1.05, 0], [8, 0.9, 0.35], [7, 0.7, 0.7]].forEach(([n, r, t], k) => K.leaves(n, [[r * 0.5, 0], [r * 1.12, 0.7], [r * 0.95, 1.7 + k * 0.4], [r * 0.3, 2.6 + k * 0.6]], 0.46 - k * 0.06, { turn: t, y: 0.05, cup: 0.35, tint: [1 + k * 0.1, 0.9, 1], vary: 0.04 })); // prettier-ignore
    K.ball(0.2, 'glow', [0, 3.8, 0], [1, 1.6, 1]);
  }),
  hivecantor: sk({ skin: 0xf0b83c, dark: 0x3a5a48, glow: 0xffe880, emissive: 0x2e1c04 }, (K) => {
    const frond = (a, r, h, c, thick) => {
      const pts = [K.pol(a, r + 0.25, 0), K.pol(a, r + 0.55, h * 0.4), K.pol(a, r + 0.4, h * 0.8)];
      for (let i = 0; i <= 26; i++) { const q = i / 26, th = 0.5 + q * 13.2, k = c * (1 - 0.86 * q); pts.push(K.pol(a, r - 0.55 * c + Math.cos(th) * k, h + Math.sin(th) * k)); } // prettier-ignore
      K.vine(pts, [thick, thick * 0.4], 'dark', { nv: 110, nu: 7, knot: 0.05 });
      K.ball(c * 0.17, 'glow', K.pol(a, r - 0.55 * c, h));
      // the little leaves still folded along the back of it
      for (let k = 0; k < 9; k++) K.leaves(1, [[0, 0], [0.2, 0.1], [0.38, 0.04], [0.5, -0.12]], 0.11, { turn: a, tint: [0.35, 0.75, 0.45] }), K.g.children.at(-1).position.set(...K.pol(a, r + 0.3 + 0.3 * Math.sin(k * 0.4), h * (0.15 + 0.08 * k))); // prettier-ignore
    };
    for (const s of [-1, 1]) { frond(s * 1.05, 2.1, 2.1, 0.62, 0.13); frond(s * 1.6, 2.35, 3.5, 0.8, 0.17); frond(s * 2.2, 2.3, 5.0, 0.95, 0.2); } // prettier-ignore
    frond(Math.PI, 2.2, 6.3, 1.1, 0.24);
    // the one they wait for: banded, narrow at the waist, held up by nothing
    K.bud([[0.02, 0.9], [0.3, 1.35], [0.66, 2.1], [0.6, 2.75], [0.2, 3.2], [0.52, 3.7], [0.62, 4.25], [0.34, 4.85], [0.03, 5.3]], { n: 5, pinch: 0.12, twist: 0.6, nv: 44 }); // prettier-ignore
    for (const [r, y] of [[0.45, 1.6], [0.66, 2.1], [0.66, 2.55], [0.45, 2.95], [0.5, 3.6], [0.63, 4.05]]) K.ring(r, 0.075, y, 0x33203a); // prettier-ignore
    K.each(5, (a) => { K.slit(K.pol(a, 0.65, 2.33), a, 0.16, 0.3); K.slit(K.pol(a, 0.61, 4.4), a, 0.16, 0.42); }); // prettier-ignore
    K.add(new THREE.CylinderGeometry(0.8, 1.05, 0.35, 8), 0x5a3a20, [0, 0.17, 0]);
  }),
  rootbell: sk({ skin: 0xb84a58, dark: 0x4a2c3c, glow: 0x5affd8, emissive: 0x240810 }, (K) => {
    // THE HEART (the root; the flower is lastBell below): lopsided, veined, as big as a house, at the bottom of the world. What it pumps goes up one stalk, to a pier
    const at = (a, h, out = 1) => { // prettier-ignore
      const r = Math.sin(Math.acos(Math.min(1, Math.max(-1, 1 - 2 * h)))) ** 0.8 * (0.62 + 0.62 * h) * 1.75 * out,
        cut = 1 - 0.2 * Math.exp(-((Math.sin(a * 0.5 - 0.45 - 0.8 * (1 - h)) / 0.13) ** 2)) * Math.sin(h * 3.14);
      return [Math.sin(a) * r * 1.12 * cut + 0.75 * (1 - h) ** 2 - 0.15, 1.5 + 4.6 * h + 0.35 * Math.sin(a) * h, Math.cos(a) * r * 0.92 * cut];
    };
    const body = sheet(64, 40, (u, v) => { const p = at(u * T, v), s = 0.6 + 0.6 * v; return [...p, [s, s, s]]; }); // prettier-ignore
    body.attributes.uv.array.forEach((v, i, l) => i % 2 || (l[i] = v * 7));
    K.add(body, 'skin');
    // the great vessels: one arches over and down behind, one is cut off, one goes up and does not stop
    const V = 0x8a5468;
    K.vine([[0.5, 5.5, 0], [0.55, 6.9, 0], [-0.2, 7.9, -0.1], [-1.3, 7.7, -0.4], [-1.9, 6.4, -0.8], [-2.1, 4, -1.2], [-2.6, 1.6, -1.4], [-3, 0, -1.4]], [0.52, 0.26], V, { nv: 60, nu: 12, knot: 0.05 }); // prettier-ignore
    for (const [x, z, r, h] of [[-0.75, 0.35, 0.34, 6.75], [1.35, 0.1, 0.3, 6.5], [1.05, -0.6, 0.26, 7.1]]) { K.vine([[x * 0.8, 5.3, z], [x, 6, z], [x * 1.12, h, z]], [r, r * 0.95], V, { nv: 14, nu: 12, knot: 0.04 }); K.add(new THREE.TorusGeometry(r * 0.95, 0.09, 7, 18).rotateX(1.57), 'dark', [x * 1.12, h, z]); K.ball(r * 0.85, 'glow', [x * 1.12, h - 0.05, z], [1, 0.25, 1]); } // prettier-ignore
    K.vine([[-0.1, 5.6, -0.1], [-0.05, 8, -0.1], [0.1, 9, 0], [0, 10.2, 0]], [0.36, 0.26], 'dark', { nv: 40, nu: 9, knot: 0.12 });
    // the seam it beats along, and the small vessels that branch from it
    for (let k = 0; k < 13; k++) { const h = 0.16 + k * 0.057, a = 0.9 + 1.6 * (1 - h) - 1.35; K.slit(at(a, h, 1.0), a, 0.17, 0.34); } // prettier-ignore
    const line = (a0, da, h0, dh, r) => K.vine(Array.from({ length: 9 }, (_, i) => at(a0 + (da * i) / 8 + 0.09 * Math.sin(i * 1.9), h0 + (dh * i) / 8, 1.03)), [r, r * 0.25], 'dark', { nv: 32, nu: 6, knot: 0.12 }); // prettier-ignore
    [[0.55, 0.75, 0.86, -0.62, 0.11], [0.75, 0.9, 0.62, -0.3, 0.07], [0.95, 0.9, 0.45, -0.1, 0.05], [-0.35, -0.75, 0.88, -0.6, 0.12], [-0.6, -0.75, 0.62, -0.18, 0.07], [-0.75, -0.3, 0.45, -0.3, 0.05], [2.2, 0.8, 0.85, -0.6, 0.1], [-2, -0.5, 0.85, -0.6, 0.1]].forEach((l) => line(...l)); // prettier-ignore
    // it stands on its own roots
    K.each(15, (a, i) => { const p = at(a, 0.13 + 0.05 * (i % 3)), f = 2.6 + 0.8 * ((i * 7) % 4) * 0.5; K.vine([p, [p[0] * 1.35 + 0.1, p[1] - 0.45, p[2] * 1.5], K.pol(a + 0.12, f * 0.72, 0.5), K.pol(a + 0.3, f + 0.5, 0.02)], [0.24, 0.05], 'dark', { nv: 20, knot: 0.22 }); }); // prettier-ignore
  }),

};

let view = null,
  on = null,
  floor = null;
const was = GameView.prototype.render;
GameView.prototype.render = function (...a) {
  view = this;
  if (floor) this.lvl.group.visible = false;
  return was.apply(this, a);
};
/** clears the stage: the level goes, its sky stays */
export function bare() {
  const { x, y, z } = view.world.player;
  view.weaponScene.visible = false;
  floor = new THREE.Mesh(new THREE.CircleGeometry(26, 60).rotateX(-Math.PI / 2), lam({ color: 0x6d5a72 }));
  floor.position.set(x, y, z);
  view.scene.add(floor);
  const sun = new THREE.DirectionalLight(0xffd0a0, 2.4),
    sky = new THREE.HemisphereLight(0xffc8b0, 0x503a68, 1.5);
  sun.position.set(x - 6, y + 9, z + 8);
  sun.target.position.set(x, y + 1, z);
  view.scene.add(sun, sun.target, sky);
  return { x, y, z };
}
export function stage(kind, x, y, z, turn = 0) {
  if (on) view.scene.remove(on);
  view.world.enemies.length = 0;
  for (const [id, v] of [...view.enemyViews]) view.dropEnemy(id, v);
  on = PODS[kind](view.tex.pod_organic_a);
  on.position.set(x, y, z);
  on.rotation.y = turn;
  view.scene.add(on);
  on.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(on);
  return { h: b.max.y - y, w: b.max.x - b.min.x };
}

/**
 * THE LAST BOSS: the bell in the tower of Marrow Quay, awake (design/THE_LAST_BELL.md). The bronze everybody has walked under since level 1 tips up, and its mouth is a
 * flower with teeth like organ pipes and the clapper for a pupil. In its own tower, in the real level: `open` 0 = the lid shut to bronze, 1 = wide open
 */
export function lastBell(open = 1) {
  floor = null;
  if (on) on.removeFromParent();
  const b = view.lvl.quayBell,
    K = kit(view.tex.pod_organic_a, { skin: 0xd06ad0, dark: 0x3c2446, glow: 0x4affdc, emissive: 0x2a0c34 }),
    metal = (c) => veined(lam({ map: view.tex.pod_organic_a, color: c, emissive: 0x100c0a, vertexColors: true, side: THREE.DoubleSide }), 0x4affdc, 0.95),
    bronze = lam({ map: view.tex.tollbearer_atlas, color: 0xc8a86a, emissive: 0x1c2c20, side: THREE.DoubleSide }),
    old = b.pivot.children.filter((c) => c.isMesh);
  for (const c of old) c.visible = false;
  K.g.add(new THREE.Mesh(sheet(48, 16, (u, v) => { const a = u * T, p = new THREE.SplineCurve(V2([[0.05, 0], [1.2, -0.2], [1.75, -1.1], [2, -2.6], [2.4, -4], [3.15, -5.1], [3.4, -5.6]])).getPoint(v); return [Math.sin(a) * p.x, p.y, Math.cos(a) * p.x]; }, true), metal(0xd09a48))); // prettier-ignore
  K.g.children[0].geometry.attributes.uv.array.forEach((v, i, l) => i % 2 || (l[i] = v * 9));
  for (const [y, r] of [[-1.2, 1.86], [-3.9, 2.45], [-5.55, 3.42]]) K.g.add(new THREE.Mesh(new THREE.TorusGeometry(r, 0.13, 8, 48).rotateX(Math.PI / 2).translate(0, y, 0), bronze)); // prettier-ignore
  // the lid: the lip's own petals. Open they fold back over the bronze, shut they meet in the middle
  const wide = (a, c) => a + (c - a) * open;
  if (open > 0.3) rosette(K.g, metal(0xb87a34), 9, [[3.0, 0], [wide(2.9, 4.2), wide(-1, -0.55)], [wide(1.8, 5.5), wide(-1.7, 0.3)], [wide(0.02, 6.9), wide(-2.1, 2.4)]], wide(1.35, 1.75), { y: -5.4, cup: wide(0.05, -0.2), nu: 12, nv: 20, vary: open ? 0.09 : 0, blunt: 0.3, tint: [1.05, 0.9, 0.7] }); // prettier-ignore
  if (open > 0.3) {
    K.leaves(11, [[2.7, 0], [3.1, -0.8], [3.8, -1.2], [5.1, -0.7]], 0.95, { y: -5.2, turn: 0.35, cup: -0.25, nu: 8, nv: 16, vary: 0.16, blunt: 0.3, tint: [0.85, 0.42, 0.75] }); // prettier-ignore
    // teeth: a ring of pale pipes, none as long as the next
    K.each(22, (a, i) => {
      const l = 1 + 0.45 * Math.abs(Math.sin(i * 1.9)),
        t = K.add(new THREE.CylinderGeometry(0.05, 0.19, l, 8), 0xf0e4c4, K.pol(a, 2.55, -5.5));
      t.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-0.55 * Math.sin(a), -0.85, -0.55 * Math.cos(a)).normalize());
    });
    K.each(14, (a, i) => { const e = K.pol(a, 2.0 + 0.2 * (i % 2), -6.6 - 0.3 * (i % 3)); K.vine([K.pol(a, 1.6, -4.6), K.pol(a, 1.75, -5.6), e], [0.06, 0.03]); K.ball(0.11, 'glow', e, [1, 1.5, 1]); }); // prettier-ignore
    // the light, and the pupil in front of it, turned to you
    const eye = new THREE.Mesh(
      new THREE.CircleGeometry(2.45, 48).rotateX(Math.PI / 2),
      new THREE.ShaderMaterial({
        side: THREE.DoubleSide,
        vertexShader: 'varying vec2 v; void main() { v = position.xz / 2.45; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `varying vec2 v; void main() { float r = length(v), a = atan(v.y, v.x);
          float ray = 0.5 + 0.5 * sin(a * 27.0 + 3.0 * sin(r * 11.0));
          vec3 c = mix(vec3(0.86, 1.0, 0.93), vec3(0.08, 0.78, 0.66), smoothstep(0.3, 0.72, r)); c = mix(c, vec3(0.16, 0.05, 0.26), smoothstep(0.7, 0.98, r));
          gl_FragColor = vec4(c * (0.72 + 0.42 * ray * smoothstep(0.3, 0.6, r)), 1.0); }`,
      }),
    );
    eye.position.y = -4.7;
    K.g.add(eye);
    K.vine([[0, -3.6, 0], [0.1, -5, 0], [0, -6, 0]], [0.2, 0.14]);
    K.ball(0.92, 0x120c16, [0, -6.2, 0], [1, 1.12, 1]);
    K.ball(0.17, 'glow', [0.34, -7.02, 0.36]);
  }
  else {
    // shut: the bell everybody knows, and its mouth has lids. They meet in a line like a closed eye, teeth from both sides locked over it, and the light leaks out between
    const R = 3.3, seam = (x) => 0.95 * (1 - (x / R) ** 2) - 0.35, low = (x, z) => -5.6 - 1.15 * Math.sqrt(Math.max(0, 1 - (x * x + z * z) / (R * R))); // prettier-ignore
    for (const s of [-1, 1]) {
      const lid = sheet(40, 14, (u, v) => {
        const x = R * Math.sin((u * 2 - 1) * 1.57), rim = s * Math.sqrt(Math.max(0, R * R - x * x)), z = seam(x) + s * 0.24 * (1 - (x / R) ** 2) + (rim - seam(x)) * v; // prettier-ignore
        const fold = 1 - 0.3 * Math.exp(-(((v - 0.42) / 0.07) ** 2)); // (the crease of a lid)
        return [x, low(x, z) - 0.16 * Math.exp(-((v / 0.12) ** 2)), z, [1.05 * fold, 0.85 * fold, 0.62 * fold]];
      });
      lid.attributes.uv.array.forEach((v, i, l) => (l[i] = i % 2 ? 0.45 + 0.55 * v : v * 5));
      const m = metal(0xffc070);
      m.emissive.set(0x33200e);
      K.g.add(new THREE.Mesh(lid, m));
      for (let i = 0; i < 7; i++) {
        const x = -2.55 + i * 0.8 + (s > 0 ? 0.4 : 0),
          z = seam(x),
          l = 1.25 - 0.1 * Math.abs(x) ** 1.6,
          h = K.add(new THREE.ConeGeometry(0.27, l, 7), 0xfff6e0, [x, low(x, z) - 0.42, z + s * 0.02]);
        h.material = bas({ color: 0xe8d6ac }); // (they hang in their own light)
        h.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, -0.12, -s).normalize());
      }
    }
    for (let i = 0; i < 40; i++) { const x = -3.05 + i * 0.156; K.ball(0.3 * Math.sqrt(1.02 - (x / R) ** 2) + 0.05, 'glow', [x, low(x, seam(x)) - 0.03, seam(x)], [1, 0.6, 1.5]); } // prettier-ignore
  }
  // it hangs by what it grew: vines from its crown to the posts of the tower, and down the stone, with fruit on them
  const post = new THREE.Group();
  for (const [x, z, i] of [[-4.2, 4.6, 0], [4.2, 4.6, 1], [-4.6, -3.6, 2], [4.6, -3.6, 3]]) { // prettier-ignore
    const s = Math.sign(x);
    K.vine([[0, 0.3, 0], [x * 0.5, 1.3, z * 0.4], [x, 0.4, z], [x + s * 0.7, -4, z + 0.5], [x + s * 0.2, -8, z + 0.4], [x + s * 0.9, -13, z + 1], [x * 0.7, -19 + i, z + 1.4]], [0.42, 0.14], 'dark', { nv: 60, knot: 0.16 }, post); // prettier-ignore
    for (const y of [-9.5, -14]) {
      const v = makeHatchPod({ look: 'husk', n: 1, top: 3.2, y: 1.3, floor: -9, open: false }, view.tex.pod_organic_a);
      v.group.position.set(x + s * 1.1, y, z + 1.5);
      v.group.scale.setScalar(1.15);
      post.add(v.group);
    }
  }
  on = new THREE.Group();
  on.add(K.g, post);
  b.pivot.parent.updateWorldMatrix(true, true);
  b.pivot.getWorldPosition(on.position);
  K.g.position.set(0, open > 0 ? -1.2 : 0.9, open > 0 ? 3.2 : 3.4);
  K.g.rotation.x = open > 0 ? -1.02 : -0.27;
  view.scene.add(on);
  return on.position.toArray();
}

/** one of the built pods at a time `u` from its break (before it: shaking), by the game's own code; its monster from the moment it is out (shoot-pod-open.mjs) */
let film = null;
export async function opening(look, kind, u, P, fresh) {
  const { updatePods } = await import('../../src/render/podview.js'),
    { podFrom } = await import('../../src/engine/pods.js'),
    t = window.__GAME_TEST__;
  if (fresh) {
    if (film) view.scene.remove(film.v.group, film.v.still);
    if (on) view.scene.remove(on);
    view.lvl.podViews.clear();
    const S = view.map.cell,
      flat = { cell: S, floor: () => P.y, kind: () => 'outdoor', ceilingAt: () => P.y + 4.2 },
      q = podFrom(flat, { x: P.x, z: P.z, hatch: kind, n: look === 'sacs' ? 3 : 1 }),
      v = makeHatchPod(q, view.tex.pod_organic_a, { dir: 'e' });
    v.group.position.set(P.x, q.stands ? P.y : q.top, P.z);
    v.still.position.copy(v.group.position);
    view.scene.add(v.group, v.still);
    view.lvl.podViews.set('film', v);
    film = { v, q, out: false };
    const dist = look === 'heavy' ? 7.5 : 5.4;
    t.setup_teleport(P.x, P.z + dist, 0);
    t.setup_player({ yaw: 0, pitch: Math.atan2(look === 'heavy' ? 0.7 : 0.1, dist), vx: 0, vz: 0 });
    for (const [id, o] of [...view.enemyViews]) view.dropEnemy(id, o);
    view.world.enemies.length = 0;
    film.at = 50;
  }
  const w = view.world,
    s = { stir: 48.5, due: 50, open: u >= 0 ? 50 : null, out: u >= 0 ? 1 : 0 };
  w.pods = { film: s };
  if (u >= 0 && !film.out) {
    film.out = true;
    t.setup_spawnEnemy(kind, P.x, P.z, 0, 'idle');
  }
  // the film is run up to the moment, so that what is thrown is in the air
  view.world.time = 50 + u; // (and stays there: the page draws on between two pictures)
  for (let i = 0; i < 3; i++) {
    updatePods(view, w, 50 + u);
    t.render(0.016);
  }
}
