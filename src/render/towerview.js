// THE ONE WHO HANGS, DRAWN (engine/choir.js says what happens): the Bell Tower's bud with him in it, his shape behind the skin always turned to you; the six bellflowers
// on the stair, shut in bronze petals until you stand before them; the root from each of them to him, with its light running along it; the thick one he hangs by; and his four
// gold bands, which come down and stay. A bell that is broken lets its root go slack, and he sags. Render only.
import * as THREE from 'three';
import { TICK } from '../engine/defs.js';
import { FALL, barred, hungOne } from '../engine/choir.js';
import { ringGeometry, ringMaterial } from './glowfx.js';
import { bas, lam, leafGeo, petalGeo, rosette, sheet, V2, veined } from './bloom.js';
import { mergeStatic } from './merge.js';
import { chance } from './props_quay.js';

const S = Math.sin,
  K = Math.cos,
  PI = Math.PI,
  mix = (a, b, k) => a + (b - a) * k,
  clamp = (v) => Math.min(1, Math.max(0, v)),
  ease = (v) => v * v * (3 - 2 * v);
export const BUD = Object.freeze({ size: 1.45, collar: 5.9, crown: 6.6, strips: 5, roof: 23.6 });
const COLOR = { skin: 0xa88ad8, dark: 0x4a3a62, glow: 0x9ffff0, gold: 0xd29a38, bronze: 0x9a6a34, bell: 0x8affe6 };

/** the bud's outline from its lowest point: [how far out, how high] */
const OUT = V2([[0.02, 0], [0.5, 0.3], [1.08, 1.4], [1.2, 2.8], [0.86, 4.3], [0.5, 5.3], [0.2, 6.1], [0.12, 6.7]]), // prettier-ignore
  TALL = 6.7;
const curve = new THREE.SplineCurve(OUT);
export const wide = (() => {
  const tab = Array.from({ length: 201 }, (_, i) => curve.getPoint(i / 200));
  return (y) => {
    const i = Math.max(
        1,
        tab.findIndex((p) => p.y >= y),
      ),
      [a, b] = [tab[i - 1], tab[i]];
    return y >= TALL ? OUT.at(-1).x : mix(a.x, b.x, clamp((y - a.y) / (b.y - a.y || 1)));
  };
})();
/** how far his shadow reaches to each side, in radians, at the height `h` 0..1 of the window it stands in: the skirt, the folded hands, the shoulders, the head, the tall hat */
const SHADOW = [
  [0, 0.62],
  [0.12, 0.6],
  [0.3, 0.46],
  [0.42, 0.5],
  [0.52, 0.66],
  [0.6, 0.7],
  [0.645, 0.52],
  [0.665, 0.2],
  [0.7, 0.26],
  [0.76, 0.3],
  [0.8, 0.27],
  [0.815, 0.38],
  [0.9, 0.34],
  [1, 0.05],
];
const shadowAt = (h) => {
  const i = Math.max(
      1,
      SHADOW.findIndex(([q]) => q >= h),
    ),
    [a, b] = [SHADOW[i - 1], SHADOW[i]];
  return mix(a[1], b[1], (h - a[0]) / (b[0] - a[0]));
};

/** him in his bud: { group, turn (what faces you), strips, bands, heart } */
export function makeBud(tex) {
  const g = new THREE.Group(),
    turn = new THREE.Group(),
    strips = new THREE.Group(),
    live = { heart: { value: 0.5 }, thru: { value: 0.35 } },
    skin = veined(lam({ map: tex, color: COLOR.skin, emissive: 0x180e30, vertexColors: true, side: THREE.DoubleSide }), COLOR.glow, 0.9, live),
    heart = bas({ color: COLOR.glow, vertexColors: true }),
    black = bas({ color: 0x10081c }),
    eyes = bas({ color: 0xf4fff8 }),
    gold = lam({ color: COLOR.gold, emissive: 0x4a2c08, side: THREE.DoubleSide, vertexColors: true });
  // the light he sleeps in, under the skin
  g.add(
    new THREE.Mesh(
      sheet(28, 22, (u, v) => {
        const y = 0.12 + v * 5.4,
          r = wide(y) * 0.9,
          a = u * 2 * PI,
          k = 0.3 + 0.75 * Math.exp(-(((y - 3.2) / 2.1) ** 2)) + 0.07 * S(a * 9 + y * 5);
        return [S(a) * r, y, K(a) * r, [k * 0.62, k, k * 0.94]];
      }),
      heart,
    ),
  );
  // his shape in it, and what he sees you with
  const lo = 0.95,
    hi = 4.6;
  turn.add(
    new THREE.Mesh(
      sheet(10, 60, (u, v) => {
        const y = mix(lo, hi, v),
          a = (u * 2 - 1) * shadowAt(v) * 0.86,
          r = wide(y) * 0.93;
        return [S(a) * r, y, K(a) * r];
      }),
      black,
    ),
  );
  for (const s of [-1, 1]) {
    const y = mix(lo, hi, 0.735),
      e = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), eyes);
    e.position.set(S(s * 0.11) * wide(y) * 0.95, y, K(0.11) * wide(y) * 0.95);
    e.scale.set(1.5, 0.75, 0.4);
    turn.add(e);
  }
  // the skin over it: strips with a long gap between two, wound a little
  for (let k = 0; k < BUD.strips; k++)
    strips.add(
      new THREE.Mesh(
        sheet(8, 30, (u, v) => {
          const y = v * TALL,
            q = u * 2 - 1,
            shut = 1 - 0.74 * Math.exp(-(((y - 3.1) / 1.6) ** 6)), // (widest open where he is)
            a = ((k + 0.5 * q * shut * 1.04) * 2 * PI) / BUD.strips + (0.75 * y) / TALL,
            r = wide(y) * (1 + 0.07 * (1 - q * q)) + 0.035 * Math.abs(q) ** 6,
            c = (0.5 + 0.7 * v) * (1 - 0.3 * Math.abs(q) ** 4);
          return [S(a) * r, y, K(a) * r, c];
        }),
        skin,
      ),
    );
  // leaves at the neck
  const top = new THREE.Group();
  rosette(top, skin, 8, [[0.16, 0], [0.6, -0.15], [1.05, -0.9], [1.65, -1.25]], 0.34, { y: 5.75, tint: [0.45, 0.75, 0.7] }); // prettier-ignore
  strips.add(...top.children);
  const bands = [5.0, 4.6, 1.62, 0.9].map((y, i) => {
    const b = new THREE.Mesh(hoop(y, i), gold);
    b.userData.y = y;
    return b;
  }); // (the top one goes first)
  g.add(turn, strips, ...bands);
  g.scale.setScalar(BUD.size);
  return { group: g, turn, strips, bands, live, heart };
}
/** a gold band round the bud at height `y`: a rim above and below, studs between */
function hoop(y, i) {
  const h = 0.3,
    n = 56;
  return sheet(n, 8, (u, v) => {
    const a = u * 2 * PI,
      rim = v < 0.2 || v > 0.8 ? 0.05 : 0,
      stud = rim ? 0 : 0.035 * Math.max(0, S(u * 14 * 2 * PI + i)) ** 3 * S((v - 0.2) * 5.2),
      yy = y + (v - 0.5) * h,
      r = Math.max(wide(y - h / 2), wide(y + h / 2), wide(y)) * 1.075 + 0.02 + rim + stud,
      k = 0.75 + (rim ? 0.4 : 0) + stud * 9 + 0.12 * S(a * 7 + v * 3);
    return [S(a) * r, yy, K(a) * r, k];
  });
}
/** a band as it stands where it fell, torn open at the top: it fills the cell it blocks, `S2` metres wide and `H` high. Rims, studs and lozenges raised on dark gold */
export function fallenBand(seed, S2 = 2, H = 3) {
  const g = new THREE.Group(),
    gold = lam({ color: 0xffffff, emissive: 0x120a04, side: THREE.DoubleSide, vertexColors: true }),
    half = S2 / 2 - 0.05,
    paint = (hex, k) => new THREE.Color(hex).multiplyScalar(k).toArray(),
    // old bronze: brown where hands and water have been, green where the damp ran down from every rim
    aged = (a, v, k) => {
      const run = clamp(1.5 * chance(Math.floor(a * 5.1 + seed), 3) - 0.75) * clamp(1.2 - Math.abs(((v * 3.03) % 1) - 0.75) * 2.2);
      return new THREE.Color(0x6e4420).lerp(new THREE.Color(0x2f6a58), run).multiplyScalar(k).toArray();
    },
    round = (a) => half / (Math.abs(S(a)) ** 6 + Math.abs(K(a)) ** 6) ** (1 / 6), // (nearly square: what stops you is what you see)
    top = (a) => H - 0.12 - 0.42 * Math.max(0, S(a * 3 + seed * 2)) - 0.2 * chance(Math.floor(((a + 9) * 9) / PI), seed),
    dent = (a, v) => 0.09 * Math.max(0, S(a * 2 + seed * 3 + v * 4)) ** 5,
    at = (a, v, out = 0) => {
      const r = round(a) + out - 0.05 - (v > 0.08 ? dent(a, v) : 0) + (v > 0.86 ? 0.1 * (v - 0.86) * S(a * 7 + seed) : 0);
      return [S(a) * r, v * top(a), K(a) * r];
    };
  const put = (geo) => g.add(new THREE.Mesh(geo, gold));
  put(
    sheet(96, 12, (u, v) => [
      ...at(u * 2 * PI, v),
      v > 0.94 ? paint(0xd8a050, 0.8) : aged(u * 2 * PI, v, 0.42 + 0.42 * v + 0.2 * S(u * 31) * S(v * 9 + u * 12)),
    ]),
  );
  put(sheet(48, 12, (u, v) => [...at(u * 2 * PI, v, -0.09), paint(0x4a2c10, 0.4 + 0.5 * v)], true)); // the inside
  for (const v of [0.035, 0.31, 0.38, 0.64, 0.71, 0.95]) {
    const w = v < 0.1 || v > 0.9 ? 0.06 : 0.035;
    put(
      sheet(96, 6, (u, q) => {
        const a = u * 2 * PI,
          c = q * PI,
          p = at(a, v, w * S(c) + 0.004);
        return [p[0], p[1] - w * 1.25 * K(c), p[2], paint(0xb07c38, 0.4 + 0.75 * q)];
      }),
    );
  }
  const stud = [];
  for (let i = 0; i < 28; i++) {
    const a = ((i + 0.5) / 28) * 2 * PI;
    for (const v of [0.345, 0.675]) stud.push(new THREE.SphereGeometry(0.036, 6, 5).translate(...at(a, v, 0.01)));
    if (i % 2) continue;
    // lozenges, one in each field: what was written on it nobody can read
    for (const v of [0.18, 0.51, 0.81]) {
      const n = Math.abs(S(a)) > Math.abs(K(a)) ? [Math.sign(S(a)), 0] : [0, Math.sign(K(a))];
      stud.push(new THREE.OctahedronGeometry(0.115).scale(1, 1.55, 0.3).rotateY(Math.atan2(n[0], n[1])).translate(...at(a, v, 0.008))); // prettier-ignore
    }
  }
  for (const s of stud) {
    const s1 = s.index ? s.toNonIndexed() : s,
      y0 = s1.attributes.position;
    s1.computeBoundingBox();
    const { min, max } = s1.boundingBox;
    s1.setAttribute(
      'color',
      new THREE.Float32BufferAttribute(
        Array.from({ length: y0.count }, (_, i) => paint(0xb88440, 0.4 + (0.8 * (y0.getY(i) - min.y)) / (max.y - min.y))).flat(),
        3,
      ),
    );
    put(s1);
  }
  put(sheet(24, 1, (u, v) => [S(u * 2 * PI) * half * 0.86 * v, H - 0.7, K(u * 2 * PI) * half * 0.86 * v, paint(0x2a1808, 0.5)]));
  mergeStatic(g);
  return g;
}

const SEG = 26,
  RND = 14;
/** a root whose way changes: `lay(f)` puts it along f(s) -> [x, y, z], s 0..1 */
class Root {
  constructor(mat, r0, r1, seed) {
    this.r0 = r0;
    this.r1 = r1;
    this.seed = seed;
    const idx = [];
    for (let j = 0; j < SEG; j++)
      for (let i = 0; i < RND; i++) {
        const a = j * (RND + 1) + i;
        idx.push(a, a + 1, a + RND + 2, a, a + RND + 2, a + RND + 1);
      }
    const g = (this.geo = new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((SEG + 1) * (RND + 1) * 3), 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array((SEG + 1) * (RND + 1) * 3), 3).setUsage(THREE.DynamicDrawUsage));
    g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, mat);
    this.mesh.frustumCulled = false;
  }
  lay(f) {
    const P = this.geo.attributes.position,
      N = this.geo.attributes.normal,
      at = Array.from({ length: SEG + 1 }, (_, j) => f(j / SEG));
    let side = null;
    for (let j = 0; j <= SEG; j++) {
      const a = at[Math.max(0, j - 1)],
        b = at[Math.min(SEG, j + 1)],
        d = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
      side = norm(cross(cross(d, side ?? (Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), d)); // (carried along, or a root wrings itself)
      const up = cross(d, side),
        s = j / SEG,
        r = mix(this.r0, this.r1, s) * (1 + 0.16 * S(s * 41 + this.seed) + 0.08 * S(s * 90));
      for (let i = 0; i <= RND; i++) {
        // four strands wound round one another: smooth, it was a garden hose
        const w = (i / RND) * 2 * PI,
          t = w * 4 + s * 34 + this.seed,
          n = [0, 1, 2].map((q) => side[q] * K(w) + up[q] * S(w)),
          k = j * (RND + 1) + i,
          R = r * (0.98 + 0.13 * K(t));
        P.setXYZ(k, at[j][0] + n[0] * R, at[j][1] + n[1] * R, at[j][2] + n[2] * R);
        N.setXYZ(k, ...norm([0, 1, 2].map((q) => n[q] + 0.7 * S(t) * (up[q] * K(w) - side[q] * S(w)))));
      }
    }
    P.needsUpdate = N.needsUpdate = true;
  }
}
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  norm = (v) => {
    const l = Math.hypot(...v) || 1;
    return v.map((q) => q / l);
  };
/** what the thick root ends in: fingers that hold the box of the switch from above and from both sides. `n` = toward its wall */
function claw(mat, /** @type {any} */ [x, y, z], n) {
  const g = new THREE.Group(),
    side = [n[1], -n[0]];
  for (let i = 0; i < 6; i++) {
    const a = (i / 5 - 0.5) * 2.5,
      out = S(a) * (0.36 + 0.06 * (i % 2)),
      low = -0.62 - 0.55 * K(a * 0.7) * (i % 2 ? 1 : 0.72),
      at = (s, h, w) => new THREE.Vector3(x + side[0] * s + n[0] * w, y + h, z + side[1] * s + n[1] * w),
      c = new THREE.CatmullRomCurve3([at(out * 0.25, -0.3, 0.05), at(out * 0.95, -0.5, 0.18), at(out * 1.1, low * 0.82, 0.4), at(out * 0.8, low, 0.72)]);
    const t = new THREE.TubeGeometry(c, 14, 0.085, 7),
      P = t.attributes.position;
    for (let j = 0; j <= 14; j++) {
      const m = c.getPointAt(j / 14),
        k = 1.25 - 0.95 * (j / 14) + 0.14 * S(j * 2.1 + i);
      for (let q = 0; q <= 7; q++) {
        const v = j * 8 + q;
        P.setXYZ(v, m.x + (P.getX(v) - m.x) * k, m.y + (P.getY(v) - m.y) * k, m.z + (P.getZ(v) - m.z) * k);
      }
    }
    g.add(new THREE.Mesh(t, mat));
  }
  mergeStatic(g);
  return g;
}
/** a way from `a` to `b` that hangs through by `sag`, never under `floor` */
const slack =
  (a, b, sag, floor, sway = 0) =>
  (s) => [
    mix(a[0], b[0], s) + sway * S(s * PI) * S(s * 5),
    Math.max(floor + 0.1, mix(a[1], b[1], s) - sag * 4 * s * (1 - s)),
    mix(a[2], b[2], s) + sway * S(s * PI) * K(s * 4),
  ];

/** the bronze petals a bell is shut in: { group, petals, live } */
const FLOWER = V2([[0.5, 0], [0.86, 0.5], [0.98, 1.3], [0.82, 2.1], [0.4, 2.72], [0.05, 3.0]]); // prettier-ignore
export function makeBellflower(tex, seed) {
  const g = new THREE.Group(),
    live = { heart: { value: 0.4 }, thru: { value: 0.2 } },
    skin = veined(lam({ map: tex, color: COLOR.bronze, emissive: 0x120a04, vertexColors: true, side: THREE.DoubleSide }), COLOR.bell, 0.9, live),
    petals = [],
    n = 6;
  for (let i = 0; i < n; i++) {
    const a = new THREE.Group(),
      p = new THREE.Mesh(petalGeo(FLOWER, i, n, { foot: true, rag: 0.22, curl: 0.25, lap: 1.2, nv: 14 }), skin);
    p.geometry.translate(0, 0, -0.5);
    p.position.z = 0.5;
    a.rotation.y = (i / n) * 2 * PI + seed;
    a.add(p);
    g.add(a);
    petals.push(p);
  }
  rosette(g, skin, 7, [[0.4, 0.02], [0.85, 0.22], [1.15, 0.14], [1.4, 0.03]], 0.2, { tint: [0.5, 0.7, 0.45], turn: seed }); // prettier-ignore
  return { group: g, petals, live, open: 0 };
}

export class TowerView {
  constructor(scene, map, lvl, { tex, impacts, rnd }) {
    const M = map.choir,
      C = map.cell,
      skin = tex.pod_organic_a;
    this.map = map;
    this.M = M;
    this.impacts = impacts;
    this.rnd = rnd;
    this.group = new THREE.Group();
    this.bud = makeBud(skin);
    this.t = 0;
    this.snapped = 0;
    this.landed = false;
    const he = (this.he = map.entities.find((e) => e.type === 'enemy' && e.group === M.group));
    this.x = he.x;
    this.z = he.z;
    this.floor = map.floor(Math.floor(he.x / C), Math.floor(he.z / C));
    this.dark = lam({ color: COLOR.dark, emissive: 0x0c0618 });
    this.bells = M.bells.map((b, i) => {
      const x = (b.at[0] + 0.5) * C,
        z = (b.at[1] + 0.5) * C,
        y = map.floor(...b.at),
        flower = makeBellflower(skin, i * 1.3),
        root = new Root(this.dark, 0.13, 0.24, i * 2.1);
      flower.group.position.set(x, y, z);
      this.group.add(flower.group, root.mesh);
      return { x, y, z, flower, root, loose: 0, long: Math.hypot(x - this.x, z - this.z) };
    });
    // the one he hangs by: up over the roof beam, down through the arch, to where it is cut
    const sw = map.switches.find((s) => s.id === M.cut),
      n = sw.wall ? { north: [0, -1], south: [0, 1], east: [1, 0], west: [-1, 0] }[sw.wall] : [0, 0],
      cx = Math.floor(sw.x / C),
      cz = Math.floor(sw.z / C);
    this.end = [sw.x + n[0] * 0.8, map.floor(cx, cz) + 2.1, sw.z + n[1] * 0.8];
    this.main = new Root(this.dark, 0.3, 0.42, 9);
    this.claw = claw(this.dark, this.end, n);
    this.group.add(this.bud.group, this.main.mesh, this.claw);
    // the light that runs down every root to him
    this.beads = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.2, 10, 8),
      bas({ color: COLOR.bell, transparent: true, opacity: 0.9 }),
      this.bells.length * 4,
    );
    this.beads.frustumCulled = false;
    this.group.add(this.beads);
    // his bands where they will stand: the plain blocks of the level go
    this.bands = M.bands.map((id, i) => {
      const k = map.sectors.findIndex((s) => s.id === id),
        [cell] = map.sectors[k].cells,
        [bx, bz] = Array.isArray(cell) ? cell : [cell % map.w, Math.floor(cell / map.w)],
        g = fallenBand(i * 1.7, C, map.sectors[k].high - map.sectors[k].low);
      for (const o of lvl.sectorViews[k].children) if (!o.userData.floor) o.visible = false;
      g.position.set((bx + 0.5) * C, map.sectors[k].low, (bz + 0.5) * C);
      g.visible = false;
      this.group.add(g);
      return { g, y0: map.sectors[k].low };
    });
    // what is left of the bud on the floor when he is out of it
    this.husk = new THREE.Group();
    const wet = this.bud.strips.children[0].material;
    for (let i = 0; i < BUD.strips; i++) {
      const p = new THREE.Mesh(leafGeo([[1.1, 0.35], [2.2, 0.5], [3.8, 0.16], [5.4, 0.06]], 0.85, { cup: 0.16, nv: 12, nu: 6, tint: [0.8, 0.7, 0.95] }), wet); // prettier-ignore
      p.rotation.y = (i / BUD.strips) * 2 * PI + 0.2 * S(i * 3);
      p.scale.setScalar(0.85 + 0.2 * S(i * 2.3));
      this.husk.add(p);
    }
    this.husk.position.set(this.x, this.floor + 0.02, this.z);
    mergeStatic(this.husk);
    this.husk.visible = false;
    this.group.add(this.husk);
    // (the ring of his song and of the bells': made ready with the level, or the first toll stops the picture for a moment)
    const ring = new THREE.Mesh(ringGeometry(12), ringMaterial(0xbafff2, 0.8));
    ring.visible = false;
    this.group.add(ring);
    this.group.traverse((o) => (o.userData.dressing = true)); // (nothing here is ground)
    scene.add(this.group);
    this.O = new THREE.Object3D();
  }
  update(w, dt, alpha = 0, calm = false) {
    this.t += dt;
    const t = this.t,
      C = w.choir,
      he = hungOne(w),
      hangs = !he || he.hang !== undefined || !C, // (before its first tick nobody has hung him yet)
      y = hangs ? (he?.hang ?? this.M.hang) : this.floor,
      since = C?.cut === undefined ? -1 : (w.tick - C.cut) * TICK + alpha * TICK,
      off = since < 0 ? 0 : Math.min(this.M.bands.length, Math.floor(since / FALL.snap)),
      B = this.bud,
      swing = calm || since >= 0 ? 0 : 0.012;
    B.group.visible = hangs;
    if (hangs) {
      const shake = since < 0 ? 0 : 0.05 * (off + 1);
      B.group.position.set(this.x + shake * S(t * 47), y, this.z + shake * K(t * 39));
      B.group.rotation.set(swing * S(t * 0.6), 0, swing * K(t * 0.47));
      B.turn.rotation.y = he?.yaw ?? 0; // (yaw 0 looks along +z, like every creature)
      B.strips.rotation.y = B.turn.rotation.y + PI / BUD.strips - 0.4; // (the widest gap goes round with him: his face is never behind a strip)
      const loose = 1 + 0.05 * off + 0.012 * S(t * 1.3);
      B.strips.scale.set(loose, 1, loose);
      B.live.heart.value = 0.45 + 0.2 * S(t * 1.3) + 0.2 * off;
      B.heart.color.set(COLOR.glow).multiplyScalar(0.72 + 0.14 * S(t * 1.3) + 0.16 * off);
      B.bands.forEach((b, i) => (b.visible = i >= off));
    }
    if (off > this.snapped) this.snapped = off;
    this.bands.forEach((b, i) => {
      const at = since - (i + 1) * FALL.snap;
      b.g.visible = at >= 0;
      if (at < 0) return;
      const k = clamp(at / 0.25);
      b.g.position.y = b.y0 + (1 - k * k) * 9;
      b.g.rotation.z = (1 - k) * 0.7;
    });
    if (!hangs && !this.landed) {
      this.landed = true;
      this.husk.visible = true;
      for (let i = 0; i < 5; i++) this.impacts?.burst?.(this.x + S(i * 1.26) * 1.5, this.floor + 1 + i * 0.4, this.z + K(i * 1.26) * 1.5, COLOR.glow, 14, 5);
    }
    this.roots(w, dt, t, y, hangs, he, since);
  }
  roots(w, dt, t, y, hangs, he, since) {
    const collar = y + BUD.collar * BUD.size,
      dead = he?.state === 'dead',
      him = hangs ? [this.x, collar, this.z] : [he.x, this.floor + (dead ? 0.4 : 2.7), he.z];
    let n = 0;
    this.bells.forEach((b, i) => {
      const s = w.choir?.bells[i],
        gone = s?.gone !== undefined,
        e = s ? w.enemies.find((q) => q.id === s.id) : null,
        F = b.flower,
        want = gone ? 1.35 : e && !barred(w, e) ? 1 : 0;
      F.open += Math.max(-dt * 1.4, Math.min(dt * 1.9, want - F.open));
      const k = ease(clamp(F.open));
      F.petals.forEach((p, j) => {
        p.rotation.x = k * (1.5 + 0.12 * S(j * 2.4)) + Math.max(0, F.open - 1) * 0.5 + 0.02 * S(t * 1.7 + j) * k + (k ? 0 : 0.012 * S(t * 2.1 + j));
        p.scale.y = 1 - 0.25 * k;
      });
      F.live.heart.value += ((gone ? 0 : 0.4 + 0.35 * k + 0.15 * S(t * 2 + i)) - F.live.heart.value) * Math.min(1, dt * 4);
      F.live.thru.value = gone ? 0.02 : 0.2;
      // its root
      b.loose += Math.max(-1, Math.min(dt * 0.9, (gone || dead ? 1 : 0) - b.loose));
      const l = ease(clamp(b.loose)),
        foot = [b.x + (this.x - b.x) * 0.03, b.y + 0.35, b.z + (this.z - b.z) * 0.03];
      let A = foot,
        Z = him,
        sag = 1.2 + 0.25 * S(t * 0.8 + i * 2);
      if (l > 0 && hangs) {
        // it lets go of the stair, and hangs down from him
        const d = norm([b.x - this.x, 0, b.z - this.z]),
          low = Math.max(this.floor + 2.8 + 0.7 * (i % 3), collar - b.long);
        A = [mix(foot[0], this.x + d[0] * 1.9, l), mix(foot[1], low, l), mix(foot[2], this.z + d[2] * 1.9, l)];
        sag *= 1 - l;
      } else if (l > 0) {
        Z = [mix(him[0], mix(foot[0], this.x, 0.55), l), mix(him[1], this.floor + 0.1, l), mix(him[2], mix(foot[2], this.z, 0.55), l)];
        sag = mix(sag, 3, l);
      }
      const way = slack(A, Z, sag, Math.min(this.floor, A[1]), 0.25 + 0.4 * l);
      b.root.lay(way);
      for (let q = 0; q < 4; q++) {
        const u = (t * 0.22 + q / 4 + i * 0.13) % 1,
          sz = gone || dead ? 0 : (0.7 + 0.5 * S(u * PI)) * (1.05 + 0.25 * S(t * 5 + q));
        const p = way(u);
        this.O.position.set(p[0], p[1] + (sz ? 0.1 : 0), p[2]);
        this.O.scale.setScalar(sz);
        this.O.updateMatrix();
        this.beads.setMatrixAt(n++, this.O.matrix);
      }
    });
    this.beads.instanceMatrix.needsUpdate = true;
    // the thick one
    this.main.mesh.visible = hangs;
    this.claw.visible = hangs && since < 0;
    if (!hangs) return;
    const cut = since < 0 ? 0 : ease(clamp(since * 1.6)),
      top = [this.x, BUD.roof, this.z],
      crown = [this.x, y + BUD.crown * BUD.size, this.z],
      E = this.end,
      arch = [mix(this.x, E[0], 0.8), E[1] + 1.35, mix(this.z, E[2], 0.8)],
      c = new THREE.CatmullRomCurve3(
        [
          [E[0], E[1] - 0.5, E[2]],
          [...E],
          arch,
          [mix(this.x, E[0], 0.42), 19.5, mix(this.z, E[2], 0.42)],
          [top[0] + 1.4, top[1] - 0.3, top[2] + 0.9],
          [top[0], top[1] - 1.1, top[2]],
          crown,
        ].map((p) => new THREE.Vector3(...p)),
        false,
        'centripetal',
      );
    this.main.lay((s) => {
      const p = c.getPoint(s),
        f = cut * (1 - s) ** 1.2; // (cut: its end swings back over the well and hangs)
      return [mix(p.x, this.x + (E[0] - this.x) * 0.25, f), mix(p.y, 15 - 6 * (1 - s), f), mix(p.z, this.z + (E[2] - this.z) * 0.25, f)];
    });
  }
}
