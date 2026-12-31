// THE LIT AIR UNDER A WINDOW: thin sheets of light between the glazing bars, and the dust in them (quayworks.js puts them up). Added light, drawn last.
import * as THREE from 'three';

/** a soft round speck (a point is a hard square otherwise) */
function speck() {
  const n = 16,
    d = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i++) {
    const r = Math.hypot((i % n) - 7.5, Math.floor(i / n) - 7.5) / 7.5,
      k = Math.round(255 * Math.max(0, 1 - r) ** 1.4);
    d.set([k, k, k, k], i * 4);
  }
  const t = new THREE.DataTexture(d, n, n);
  t.needsUpdate = true;
  return t;
}
export function air(windows, sun, uniforms) {
  const pos = [],
    col = [],
    idx = [],
    dust = [],
    c = sun.color;
  let s = 91;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (const w of windows) {
    const len = ((w.p[1] - (w.foot ?? 0) + w.h / 2) / -w.dir[1]) * 0.98,
      at = (u, v, d) => [0, 1, 2].map((k) => w.p[k] + w.t[k] * u * w.w + (k === 1 ? v * w.h : 0) + w.dir[k] * d);
    // (`soft`: a slit has one sheet and no glass to cut it: it swells out of nothing at its top and its foot, or it stands across the stair like a grey board)
    if (w.soft) {
      const rows = [-0.5, -0.2, 0.2, 0.5],
        steps = [0.03, 0.12, 0.35, 0.62].map((q, i) => [i ? q * len : q, [0.5, 1, 0.5, 0][i]]),
        b = pos.length / 3;
      for (const [d, much] of steps)
        for (const [j, v] of rows.entries()) {
          pos.push(...at(0, v, d));
          for (let q = 0; q < 3; q++) col.push(c[q] * 0.045 * much * (j % 3 ? 1 : 0));
        }
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) idx.push(...[0, 1, 5, 0, 5, 4].map((q) => b + i * 4 + j + q));
    }
    // thin sheets between the glazing bars, brightest at the glass, gone before the floor
    for (let i = 0; !w.soft && i < w.bars[0]; i++) {
      const u = (i + 0.5) / w.bars[0] - 0.5,
        b = pos.length / 3;
      pos.push(...at(u, -0.5, 0.03), ...at(u, 0.5, 0.03), ...at(u, 0.5, len), ...at(u, -0.5, len * 0.42));
      for (const k of [0.05, 0.05, 0, 0]) col.push(c[0] * k, c[1] * k, c[2] * k);
      idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
    for (let i = 0; i < 26; i++) {
      const d = rnd() * len * 0.8;
      dust.push(...at(rnd() - 0.5, rnd() - 0.5, d));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false };
  const sheet = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ ...add, vertexColors: true, side: THREE.DoubleSide }));
  sheet.renderOrder = 3;
  const dg = new THREE.BufferGeometry();
  dg.setAttribute('position', new THREE.Float32BufferAttribute(dust, 3));
  const pts = new THREE.Points(dg, new THREE.PointsMaterial({ ...add, color: new THREE.Color(...c).multiplyScalar(0.55), size: 0.05, map: speck() }));
  pts.material.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;')
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\ntransformed += 0.16 * vec3(sin(uTime * 0.31 + position.z * 9.0), sin(uTime * 0.23 + position.x * 7.0), cos(uTime * 0.27 + position.y * 8.0));',
      );
  };
  pts.material.customProgramCacheKey = () => 'dust';
  pts.renderOrder = 3;
  return [sheet, pts];
}
