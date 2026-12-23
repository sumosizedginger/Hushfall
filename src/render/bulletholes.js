// BULLET HOLES (the owner, F9, 2026-12-23: "make sure the env has cool looking bullet holes in the walls when you shoot them"). Every pellet leaves its
// own, cut to what it hit: brick and stone chip pale and crack, timber splinters along its grain, iron dents with a bright lip and glows, the Vael's
// flesh weeps light. Each one is a little painted fan of triangles, no two alike, all of them in ONE mesh: a wall shot to pieces costs one draw call.
// Drawn over the surface in painter's order (no depth written), so the ink pass never outlines them. Render only.
import * as THREE from 'three';
import { patchField } from './lightfield.js';

export const HOLES = { cap: 360, tris: 44, glow: 0.9 };
const TAU = Math.PI * 2;
const PAINT = {
  stone: { chip: 0x8e8688, low: 0x37323a, core: 0x0c0a0e, crack: 0x1e1a20 },
  brick: { chip: 0xa87458, low: 0x4a2c28, core: 0x0e090c, crack: 0x24171a },
  wood: { chip: 0xe2b478, low: 0x6a4020, core: 0x140b0a, crack: 0x2c1810 },
  metal: { chip: 0x9aa6ae, low: 0x2c343e, core: 0x0c0e14, crack: 0x59636e },
  organic: { chip: 0x8a4a7a, low: 0x3a1c40, core: 0x46f0d8, crack: 0x1a0c20 },
  earth: { chip: 0x8a7458, low: 0x3a2c22, core: 0x1a1210, crack: 0x2a2018 },
  glass: { chip: 0xfff0d0, low: 0x9a6a48, core: 0x1a1016, crack: 0x6a4030 },
  soft: { chip: 0x8c7a64, low: 0x453528, core: 0x1a1210, crack: 0x2a2018 },
};

/**
 * the triangles of one hole in its own plane (x along, y up, in metres at size 1): [[x, y] x 3, colour, glow] each, painter's order. At most
 * HOLES.tris of them
 */
export function holeShape(family, rnd) {
  const P = PAINT[family] ?? PAINT.stone,
    out = [],
    fan = (n, r, color, glow = 0, sx = 1, ox = 0, oy = 0, jag = 0.45) => {
      const a0 = rnd() * TAU,
        rim = Array.from({ length: n }, (_, i) => {
          const a = a0 + ((i + 0.35 * (rnd() - 0.5)) / n) * TAU,
            q = r * (1 - jag / 2 + jag * rnd());
          return [ox + Math.cos(a) * q * sx, oy + Math.sin(a) * q];
        });
      for (let i = 0; i < n; i++) out.push([[ox, oy], rim[i], rim[(i + 1) % n], color, glow]);
    },
    spike = (a, r0, r1, w, color) => {
      const c = Math.cos(a),
        s = Math.sin(a);
      out.push([[c * r0 - s * w, s * r0 + c * w], [c * r0 + s * w, s * r0 - c * w], [c * r1, s * r1], color, 0]);
    };
  if (family === 'wood') {
    // torn along the grain: pale splinters left and right, short ones up and down
    for (let i = 0; i < 10; i++) {
      const along = i < 7,
        a = along ? (i % 2) * Math.PI + (rnd() - 0.5) * 0.75 : (rnd() < 0.5 ? 1 : -1) * 1.57 + (rnd() - 0.5);
      spike(a, 0.015, along ? 0.09 + rnd() * 0.13 : 0.06 + rnd() * 0.03, 0.012 + rnd() * 0.012, i % 3 ? P.chip : P.low);
    }
    fan(7, 0.055, P.low, 0, 1.4);
    fan(7, 0.036, P.core, 0.5, 1.25);
  } else if (family === 'glass') {
    // a star: long cracks from the hole, broken rings of them across, and the hole itself
    const arms = Array.from({ length: 9 }, (_, i) => ((i + 0.7 * rnd()) / 9) * TAU);
    for (const a of arms) spike(a, 0.02, 0.13 + rnd() * 0.19, 0.006, rnd() < 0.4 ? P.chip : P.crack);
    arms.forEach((a, i) => {
      const b = arms[(i + 1) % 9] + (i === 8 ? TAU : 0),
        r = i % 2 ? 0.075 : 0.12,
        at = (t, q) => [Math.cos(t) * q, Math.sin(t) * q];
      out.push([at(a, r), at(b, r), at(b, r - 0.008), P.crack, 0]);
    });
    fan(8, 0.05, P.chip, 0, 1, 0, 0, 0.8);
    fan(7, 0.038, P.core, 0, 1, 0, 0, 0.8);
  } else if (family === 'metal') {
    fan(10, 0.075, P.low, 0, 1, 0, 0, 0.15);
    fan(9, 0.055, P.chip, 0.6, 1, 0, 0.006, 0.3);
    fan(8, 0.036, P.core, 1);
    for (let i = 0; i < 4; i++) spike(rnd() * TAU, 0.05, 0.09 + rnd() * 0.07, 0.006, P.crack);
  } else if (family === 'organic') {
    fan(8, 0.085, P.low);
    fan(8, 0.062, P.chip, 0, 1, 0, 0.004);
    fan(7, 0.034, P.core, 0.3);
    for (let i = 0; i < 3; i++) spike(-1.57 + (rnd() - 0.5) * 0.3, 0.02, 0.14 + rnd() * 0.12, 0.012, P.core); // it weeps
  } else {
    // a crater: cracks first, the dark ragged break, its lower lip catching the light, the black where the shot went in
    for (let i = 0, n = family === 'stone' || family === 'brick' ? 5 : 2; i < n; i++) spike(rnd() * TAU, 0.05, 0.13 + rnd() * rnd() * 0.24, 0.008, P.crack);
    for (let i = 0; i < 3; i++) spike(rnd() * TAU, 0.03, 0.085 + rnd() * 0.04, 0.03, P.chip); // flakes gone from the face
    fan(8, 0.082, P.chip, 0, 1.1, 0.003, -0.012, 0.7);
    fan(8, 0.07, P.low, 0, 1.08, 0, 0.006, 0.6);
    fan(6, 0.042, P.core, 0.7, 1, 0, 0.004, 0.5);
  }
  return out.slice(0, HOLES.tris);
}

export class BulletHoles {
  constructor(field = null) {
    const V = HOLES.cap * HOLES.tris * 3,
      g = (this.geometry = new THREE.BufferGeometry());
    for (const [name, n] of [
      ['position', 3],
      ['normal', 3],
      ['color', 3],
      ['aHot', 2],
    ])
      g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(V * n), n).setUsage(THREE.DynamicDrawUsage));
    g.setDrawRange(0, 0);
    this.time = { value: 0 };
    const m = (this.material = new THREE.MeshLambertMaterial({
      vertexColors: true,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    }));
    m.onBeforeCompile = (s) => {
      s.uniforms.uHoleT = this.time;
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec2 aHot;\nuniform float uHoleT;\nvarying float vHot;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>\nvHot = aHot.y * exp(-max(0.0, uHoleT - aHot.x) * ${(3.2 / HOLES.glow).toFixed(2)});`);
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vHot;')
        .replace('#include <opaque_fragment>', 'outgoingLight += vec3(2.2, 0.75, 0.16) * vHot;\n#include <opaque_fragment>');
    };
    m.customProgramCacheKey = () => 'bullet-hole';
    if (field) patchField(m, field);
    this.mesh = new THREE.Mesh(g, m);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 1.5; // after the level and the stains, so a hole is punched through both
    this.next = 0;
    this.owner = new Array(HOLES.cap).fill(null);
  }
  /** one hole at `pos` on a face with the normal `n`; `owner` = the board it is in, { prop, mesh, vert } (it goes when that goes); returns its slot */
  add(pos, n, family, rnd, size = 1, owner = null) {
    const slot = this.next++ % HOLES.cap,
      g = this.geometry,
      P = g.attributes.position.array,
      N = g.attributes.normal.array,
      C = g.attributes.color.array,
      H = g.attributes.aHot.array,
      at = slot * HOLES.tris * 3,
      flat = Math.abs(n[1]) > 0.9,
      turn = flat ? rnd() * TAU : (rnd() - 0.5) * 0.3,
      l = flat ? 1 : Math.hypot(n[0], n[2]) || 1,
      u = flat ? [1, 0, 0] : [n[2] / l, 0, -n[0] / l],
      v = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]],
      ct = Math.cos(turn) * size,
      st = Math.sin(turn) * size,
      col = new THREE.Color();
    P.fill(0, at * 3, (at + HOLES.tris * 3) * 3);
    holeShape(family, rnd).forEach(([a, b, c, color, glow], t) => {
      col.setHex(color).multiplyScalar(0.88 + 0.24 * rnd());
      [a, b, c].forEach(([x, y], i) => {
        const o = at + t * 3 + i,
          p = x * ct - y * st,
          q = x * st + y * ct;
        for (let k = 0; k < 3; k++) {
          P[o * 3 + k] = pos[k] + u[k] * p + v[k] * q + n[k] * 0.006;
          N[o * 3 + k] = n[k];
        }
        C.set([col.r, col.g, col.b], o * 3);
        H[o * 2] = this.time.value;
        H[o * 2 + 1] = glow;
      });
    });
    this.owner[slot] = owner;
    this.sent(at);
    g.setDrawRange(0, Math.min(this.next, HOLES.cap) * HOLES.tris * 3);
    return slot;
  }
  sent(at) {
    for (const a of Object.values(this.geometry.attributes)) {
      a.addUpdateRange(at * a.itemSize, HOLES.tris * 3 * a.itemSize);
      a.needsUpdate = true;
    }
  }
  /** boards that fly off take their holes with them: `gone(owner)` says which */
  drop(gone) {
    this.owner.forEach((o, slot) => {
      if (!o || !gone(o)) return;
      const at = slot * HOLES.tris * 3;
      this.geometry.attributes.position.array.fill(0, at * 3, (at + HOLES.tris * 3) * 3);
      this.owner[slot] = null;
      this.sent(at);
    });
  }
  update(dt) {
    this.time.value += dt;
  }
}
