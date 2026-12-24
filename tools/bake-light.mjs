// THE LIGHT BAKE (2026-12-23): node tools/bake-light.mjs <MAPID> [--quick] [--jobs=8]
// Works out how light travels round a level and writes assets/baked/light_<ID>.png (the layout and what reads it: src/render/lightfield.js). No browser and
// no graphics card: rays in node, at idle priority. The light comes from the sky, the sun (its bounces only: its own shadow is live), every lamp, the
// windows (quayworks.js) and whatever glows; it bounces PASSES times. The same map gives the same picture. `assets/baked/light.json` records the
// fingerprint of what it was made from; tests/lightfield.test.js says when it is out of date.
/* global process, console */
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import { PNG } from 'pngjs';
import * as THREE from 'three';
import { AIR, FIELD, SWING, fieldLayout, roomBox } from '../src/render/lightfield.js';
import { pictureLamps } from '../src/render/pictures.js';
import { throughWindow, windowsOf, WORKS } from '../src/render/quayworks.js';
import { buildLevel } from '../src/render/levelmesh.js';
import { lookOf } from '../src/engine/defs.js';
import { loadMapFile } from '../src/engine/harness.js';
import { buildTree, gather, nodeTextures, tracer } from './dev/raytrace.mjs';

const PASSES = process.argv.includes('--quick') ? 2 : 3;
/** the files only one level's pieces come from */
const OWN = { C1E1M02: ['src/render/works_customs.js', 'src/render/props_customs.js'] };
/** the parts of a map that are words, or say when a thing happens: they throw no light */
const WORDS = ['messages', 'intro', 'outro', 'objective', 'triggers', 'par', 'bones', 'bell', 'castoff', 'freight'];
/** a thing of the map without what throws no light: who is in a pod, how many, and what opens it */
const lit = (e) => ({ ...e, waits: 0, hatch: 0, n: 0 });
/** what a map's light depends on: the map without its monsters and its words (they are not in the light: tests/light-stale.test.js), the set pieces and this tool */
export const lightHash = (id, map = JSON.parse(fs.readFileSync('maps/' + id + '.json', 'utf8'))) =>
  createHash('sha256')
    .update(
      [
        'src/render/quayworks.js',
        'src/render/props_quay.js',
        'src/render/pictures.js',
        'src/render/trim.js',
        'src/engine/panes.js',
        'tools/bake-light.mjs',
        ...(OWN[id] ?? []),
      ]
        .map((f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n'))
        .join('\n') +
        JSON.stringify({
          ...map,
          ...Object.fromEntries(WORDS.map((k) => [k, 0])),
          version: 0,
          entities: map.entities.filter((e) => e.type !== 'enemy').map(lit),
        }),
    )
    .digest('hex')
    .slice(0, 16);

if (!isMainThread) work(workerData);
else if (process.argv[1]?.replace(/\\/g, '/').endsWith('tools/bake-light.mjs')) await main();

async function main() {
  const id = process.argv[2],
    quick = process.argv.includes('--quick'),
    jobs = Number(process.argv.find((a) => a.startsWith('--jobs='))?.slice(7) ?? 8),
    t0 = Date.now();
  if (!WORKS[id]) throw new Error('no set pieces (and so no windows) for ' + id);
  try {
    os.setPriority(19);
  } catch {
    /* (not allowed: it runs at the ordinary priority) */
  }
  const map = loadMapFile(`maps/${id}.json`),
    look = lookOf(map.atmosphere),
    lvl = buildLevel(map, nodeTextures(), { field: false, lampBake: false }),
    L = fieldLayout(map);
  const tris = gather(lvl.group, { skip: (o) => o.userData.swing || o.isInstancedMesh }),
    tree = buildTree(tris.P);
  const share = (a) => {
    const s = new a.constructor(new SharedArrayBuffer(a.byteLength));
    s.set(a);
    return s;
  };
  const S = map.cell,
    grid = share(
      Int8Array.from(
        { length: map.w * map.h },
        (_, i) => ({ wall: 0, floor: 2, door: 2, secret: 2, water: 3 })[map.kind(i % map.w, Math.floor(i / map.w))] ?? 1,
      ),
    ),
    height = share(Float32Array.from({ length: map.w * map.h }, (_, i) => map.floor(i % map.w, Math.floor(i / map.w))));
  const col = (c) => {
    const k = new THREE.Color(c);
    return [k.r, k.g, k.b];
  };
  const hung = new Set(lvl.swing?.lamps.map((l) => l.light) ?? []),
    lamps = lvl.lights
      .filter((l) => l.userData.flicker !== 'pod' && !l.userData.live)
      .map((l) => {
        const p = l.getWorldPosition(new THREE.Vector3());
        return {
          p: [p.x, p.y, p.z],
          c: [l.color.r, l.color.g, l.color.b],
          i: (l.userData.base ?? 60) * SWING.power,
          reach: Math.min(16, l.distance || 16),
          hung: hung.has(l),
        };
      });
  for (const l of pictureLamps(WORKS[id].pictures)) lamps.push({ ...l, i: l.i * SWING.power, hung: false });
  const sl = Math.hypot(...look.sun[2]);
  const shared = {
    id,
    L,
    S,
    w: map.w,
    h: map.h,
    grid,
    height,
    tris: Object.fromEntries(['N', 'A', 'E'].map((k) => [k, share(tris[k])])),
    tree: Object.fromEntries(Object.entries(tree).map(([k, v]) => [k, share(v)])),
    lamps: lamps.map((l) => ({ ...l, box: l.hung ? roomBox(map, l.p[0], l.p[2]) : null })),
    windows: windowsOf(map),
    beam: WORKS[id].sun,
    sky: [col(look.hemi[0]), col(look.hemi[1])].map((c) => c.map((v, k) => (v * look.hemi[2] * 0.84 * AIR.sky[k]) / Math.PI)),
    sun: { dir: look.sun[2].map((v) => v / sl), c: col(look.sun[0]).map((v) => v * look.sun[1] * 0.88 * AIR.sun) },
    rays: quick ? 64 : 320,
    fine: quick ? 24 : 96,
    next: new Int32Array(new SharedArrayBuffer(4)),
    prev: new Float32Array(new SharedArrayBuffer(L.nx * L.ny * L.nz * 6 * 4)),
    out: new Float32Array(new SharedArrayBuffer(L.nx * L.ny * L.nz * 6 * 4)),
    ok: new Uint8Array(new SharedArrayBuffer(L.nx * L.ny * L.nz)),
    floor: new Float32Array(new SharedArrayBuffer(L.fx * L.fz * 3 * 4)),
  };
  console.log(`${id}: ${tris.N.length / 3} triangles, ${lamps.length} lamps, ${shared.windows.length} windows, ${jobs} workers`);
  const pass = (mode, last = false) => {
    Atomics.store(shared.next, 0, 0);
    return Promise.all(
      Array.from(
        { length: jobs },
        () =>
          new Promise((res, rej) => {
            const w = new Worker(new URL(import.meta.url), { workerData: { ...shared, mode, last } });
            w.on('error', rej).on('exit', res);
          }),
      ),
    );
  };
  for (let i = 0; i < PASSES; i++) {
    // `prev` holds bounced light only; the last pass adds the straight light of what never moves, for the picture
    await pass('probes', i === PASSES - 1);
    settle(shared);
    if (i < PASSES - 1) shared.prev.set(shared.out);
    console.log(`bounce ${i + 1}: ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  }
  await pass('floor');
  const png = write(shared, map);
  fs.writeFileSync(`assets/baked/light_${id}.png`, png);
  const f = 'assets/baked/light.json',
    all = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {};
  all[id] = { hash: lightHash(id), quick };
  fs.writeFileSync(f, JSON.stringify(all, null, 2) + '\n');
  console.log(`assets/baked/light_${id}.png ${(png.length / 1024).toFixed(0)} KB in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
}

/** points inside a wall take the light of their free neighbours, so a surface never reads the dark of the wall behind it */
function settle({ L, out, ok }) {
  const { nx, nz } = L,
    ny = L.ny,
    at = (x, y, z) => (z * ny + y) * nx + x;
  let good = Uint8Array.from(ok);
  for (let r = 0; r < 3; r++) {
    const now = Uint8Array.from(good);
    for (let z = 0; z < nz; z++)
      for (let y = 0; y < ny; y++)
        for (let x = 0; x < nx; x++) {
          const i = at(x, y, z);
          if (good[i]) continue;
          const s = [0, 0, 0, 0, 0, 0];
          let n = 0;
          for (const [a, b, c] of [
            [1, 0, 0],
            [-1, 0, 0],
            [0, 0, 1],
            [0, 0, -1],
            [0, 1, 0],
            [0, -1, 0],
          ]) {
            const X = x + a,
              Y = y + b,
              Z = z + c;
            if (X < 0 || Y < 0 || Z < 0 || X >= nx || Y >= ny || Z >= nz || !good[at(X, Y, Z)]) continue;
            for (let k = 0; k < 6; k++) s[k] += out[at(X, Y, Z) * 6 + k];
            n++;
          }
          if (!n) continue;
          for (let k = 0; k < 6; k++) out[i * 6 + k] = s[k] / n;
          now[i] = 1;
        }
    good = now;
  }
}

/** nobody reads the light more than a metre over a roof: does this point lie there? */
function overRoof(map, L, x, y, z) {
  let top = 0;
  for (const a of [-1, 0, 1])
    for (const b of [-1, 0, 1]) {
      const cx = Math.floor((x * FIELD.step + a) / map.cell),
        cz = Math.floor((z * FIELD.step + b) / map.cell);
      if (cx < 0 || cz < 0 || cx >= map.w || cz >= map.h || map.kind(cx, cz) === 'wall') continue;
      top = Math.max(top, map.kind(cx, cz) === 'floor' ? map.ceilingAt(cx, cz) : 99);
    }
  return y * FIELD.step > top + 0.8;
}

function write({ L, out, floor, grid, S, w }, map) {
  // a tall level has twice the layers: a coarser direction, one step in two of light, and nothing at all over the low roofs, or it is too big for the web
  const tall = L.ny > FIELD.ny,
    fine = tall ? 8 : 2,
    dim = tall ? 2 : 1;
  const img = new PNG({ width: L.width, height: L.height }),
    enc = (e) => Math.round(255 * Math.sqrt(Math.min(1, Math.max(0, e) / FIELD.max))),
    put = (x, y, c) => img.data.set([...c, 255], (y * L.width + x) * 4);
  for (let i = 3; i < img.data.length; i += 4) img.data[i] = 255;
  for (let z = 0; z < L.nz; z++)
    for (let y = 0; y < L.ny; y++)
      for (let x = 0; x < L.nx; x++) {
        const o = ((z * L.ny + y) * L.nx + x) * 6,
          px = (y % FIELD.cols) * L.nx + x,
          py = Math.floor(y / FIELD.cols) * L.nz + z,
          s = [3, 4, 5].map((k) => out[o + k]),
          l = Math.max(1, Math.hypot(...s)),
          dead = tall && overRoof(map, L, x, y, z);
        put(
          px,
          py,
          [0, 1, 2].map((k) => (dead ? 0 : Math.min(255, Math.round(enc(out[o + k]) / dim) * dim))),
        );
        put(
          px,
          L.vol + py,
          s.map((v) => (dead ? 128 : Math.min(255, Math.round(((v / l) * 127 + 127) / fine) * fine))),
        ); // (seven bits are plenty for a direction, and pack better)
      }
  // the ground, its noise taken out without softening the shadows' edges, and walls filled in from the floor beside them
  const { fx, fz } = L,
    src = Float32Array.from(floor),
    open = (x, z) => x >= 0 && z >= 0 && x < fx && z < fz && grid[Math.floor((z * FIELD.fine) / S) * w + Math.floor((x * FIELD.fine) / S)] % 3 !== 0;
  for (let z = 0; z < fz; z++)
    for (let x = 0; x < fx; x++) {
      const i = (z * fx + x) * 3,
        me = open(x, z),
        c = [0, 0, 0];
      let n = 0;
      const R = me ? 1 : 2,
        lum = Math.sqrt(src[i] + src[i + 1] + src[i + 2]);
      for (let b = -R; b <= R; b++)
        for (let a = -R; a <= R; a++) {
          if (!open(x + a, z + b)) continue;
          const j = ((z + b) * fx + x + a) * 3,
            k = me ? Math.exp(-(((Math.sqrt(src[j] + src[j + 1] + src[j + 2]) - lum) / 0.22) ** 2)) : 1;
          for (let h = 0; h < 3; h++) c[h] += src[j + h] * k;
          n += k;
        }
      put(x, L.vol * 2 + z, n ? c.map((v) => enc(v / n)) : [0, 0, 0]);
    }
  return PNG.sync.write(img, { colorType: 2, deflateLevel: 9, filterType: 4, deflateStrategy: 1 }); // (the same picture a tenth smaller than with the usual settings)
}

function work(D) {
  const { L, S, w: MW, h: MH, grid, height, tris, lamps, windows, beam, sky, sun, prev, out, ok, floor } = D,
    { N, A, E } = tris,
    hit = tracer(D.tree),
    ny = L.ny,
    { nx, nz } = L;
  let seed = 1;
  const rnd = () => {
    seed = Math.imul(seed ^ (seed >>> 15), 2246822519) + 0x9e3779b9;
    seed ^= seed >>> 13;
    return (seed >>> 0) / 4294967296;
  };
  const clear = (p, q, far) => hit(p[0], p[1], p[2], q[0], q[1], q[2], far, true) < 0;
  const skyAt = (dy, o) => {
    const k = Math.min(1, Math.max(0, 0.5 + dy * 1.5));
    for (let i = 0; i < 3; i++) o[i] = sky[1][i] + (sky[0][i] - sky[1][i]) * k;
    return o;
  };
  /** the light that arrives straight from its source at p: each(direction, colour * strength). `n` null = from every side; `own` = the hanging lamps too */
  const direct = (p, n, own, sunToo, each) => {
    const face = (d) => (n ? d[0] * n[0] + d[1] * n[1] + d[2] * n[2] : 1);
    if (sunToo) {
      const f = face(sun.dir);
      if (f > 0 && clear(p, sun.dir, 300)) each(sun.dir, sun.c, f);
    }
    for (const l of lamps) {
      if (l.hung && !own) continue;
      if (l.box && (p[0] < l.box[0] || p[2] < l.box[1] || p[0] > l.box[2] || p[2] > l.box[3])) continue;
      const q = [l.p[0] + (rnd() - 0.5) * 0.24 - p[0], l.p[1] + (rnd() - 0.5) * 0.16 - p[1], l.p[2] + (rnd() - 0.5) * 0.24 - p[2]],
        d = Math.hypot(...q);
      if (d > l.reach) continue;
      for (let k = 0; k < 3; k++) q[k] /= d;
      const f = face(q);
      if (f <= 0) continue;
      let e = (l.i * f * (1 - (d / l.reach) ** 4) ** 2) / (d * d + SWING.near);
      if (l.shade) e *= 0.16 + Math.min(1, Math.max(0, q[1] + 0.1) / 0.35);
      if (l.hung) {
        const t = Math.min(1, Math.max(0, (q[1] - SWING.edge[0]) / (SWING.edge[1] - SWING.edge[0])));
        e *= SWING.spill + (1 - SWING.spill) * t * t * (3 - 2 * t);
      }
      if (e > 0.002 && clear(p, q, d - 0.3)) each(q, l.c, e);
    }
    for (const W of windows) {
      const v = [W.p[0] - p[0], W.p[1] - p[1], W.p[2] - p[2]],
        far = Math.hypot(...v);
      if (far > W.far || v[0] * W.n[0] + v[2] * W.n[2] >= -0.05) continue;
      // the sun through the panes
      const q = W.dir.map((x) => -x),
        f = face(q);
      if (f > 0 && throughWindow(W, p) && clear(p, q, Math.max(0.05, (v[0] * W.n[0] + v[2] * W.n[2]) / (q[0] * W.n[0] + q[2] * W.n[2]) - 0.25)))
        each(q, beam.color, beam.power * f);
      // and the sky's glow from the whole pane
      const u = (rnd() - 0.5) * W.w,
        g = (rnd() - 0.5) * W.h,
        r = [v[0] + W.t[0] * u + W.n[0] * 0.12, v[1] + g, v[2] + W.t[2] * u + W.n[2] * 0.12],
        d = Math.hypot(...r);
      for (let k = 0; k < 3; k++) r[k] /= d;
      const a = -(r[0] * W.n[0] + r[2] * W.n[2]),
        b = face(r),
        e = (beam.glow * W.w * W.h * a * b) / (d * d + 0.3);
      if (a > 0 && b > 0 && e > 0.002 && clear(p, r, d - 0.1)) each(r, beam.sky, e);
    }
  };
  /** the light already in the field at p on a face n (the bounces so far) */
  const field = (p, n, o) => {
    const x = Math.floor((p[0] + n[0] * 0.25) / FIELD.step),
      y = Math.min(ny - 1, Math.max(0, Math.floor((p[1] + n[1] * 0.25) / FIELD.step))),
      z = Math.floor((p[2] + n[2] * 0.25) / FIELD.step);
    if (x < 0 || z < 0 || x >= nx || z >= nz) {
      o[0] = o[1] = o[2] = 0;
      return o;
    }
    const i = ((z * ny + y) * nx + x) * 6,
      k = Math.max(0.12, 1 + 2 * (prev[i + 3] * n[0] + prev[i + 4] * n[1] + prev[i + 5] * n[2]));
    for (let c = 0; c < 3; c++) o[c] = prev[i + c] * k;
    return o;
  };
  const rad = [0, 0, 0],
    tmp = [0, 0, 0],
    q = [0, 0, 0],
    n = [0, 0, 0];
  const first = D.mode === 'probes' && !prev.some((v) => v);
  let back = 0;
  /** what is seen from p along d: radiance into `rad`. The straight light of sun and lamps on what is hit, and the field's own */
  const see = (p, d) => {
    const t = hit(p[0], p[1], p[2], d[0], d[1], d[2], 200, false);
    if (t < 0) return skyAt(d[1], rad);
    const i = hit.tri * 3;
    let f = N[i] * d[0] + N[i + 1] * d[1] + N[i + 2] * d[2];
    if (f > 0) back++;
    const s = f > 0 ? -1 : 1;
    for (let k = 0; k < 3; k++) {
      n[k] = N[i + k] * s;
      q[k] = p[k] + d[k] * t + n[k] * 0.02;
      rad[k] = 0;
    }
    if (rnd() < 0.5) {
      // (half the rays ask for the straight light, at twice the strength: the same answer for half the work)
      direct(q, n, true, true, (_, c, e) => {
        for (let k = 0; k < 3; k++) rad[k] += c[k] * e * 2;
      });
    }
    if (!first) {
      field(q, n, tmp);
      for (let k = 0; k < 3; k++) rad[k] += tmp[k];
    }
    for (let k = 0; k < 3; k++) rad[k] = Math.min(8, (rad[k] * A[i + k]) / Math.PI + E[i + k] * 0.35);
    return rad;
  };
  const dirs = (count, k, up, o) => {
    const v = (k + 0.5) / count,
      a = k * 2.399963 + o;
    if (up) {
      const r = Math.sqrt(v);
      return [Math.cos(a) * r, Math.sqrt(1 - v), Math.sin(a) * r];
    }
    const y = 1 - 2 * v,
      r = Math.sqrt(1 - y * y);
    return [Math.cos(a) * r, y, Math.sin(a) * r];
  };
  const rows = D.mode === 'probes' ? nz : L.fz;
  for (let z; (z = Atomics.add(D.next, 0, 1)) < rows;)
    if (D.mode === 'probes') probes(z);
    else ground(z);
  parentPort.close();

  function probes(z) {
    for (let x = 0; x < nx; x++) {
      const cell = grid[Math.floor((z * FIELD.step) / S) * MW + Math.floor((x * FIELD.step) / S)];
      // (inside a block of wall nobody reads the light)
      const wx = Math.floor((x * FIELD.step) / S),
        wz = Math.floor((z * FIELD.step) / S);
      let deep = cell === 0;
      for (let a = -1; a <= 1 && deep; a++) for (let b = -1; b <= 1 && deep; b++) deep = (grid[(wz + b) * MW + wx + a] ?? 0) === 0;
      if (deep) {
        for (let y = 0; y < ny; y++) (out.fill(0, ((z * ny + y) * nx + x) * 6, ((z * ny + y) * nx + x) * 6 + 6), (ok[(z * ny + y) * nx + x] = 0));
        continue;
      }
      for (let y = 0; y < ny; y++) {
        const i = (z * ny + y) * nx + x,
          p = [(x + 0.5) * FIELD.step, (y + 0.5) * FIELD.step, (z + 0.5) * FIELD.step],
          e = [0, 0, 0],
          v = [0, 0, 0];
        out.fill(0, i * 6, i * 6 + 6);
        ok[i] = 0;
        seed = i * 7919 + 13;
        const spin = rnd() * 6.283,
          rays = cell === 2 ? D.rays : D.rays >> 2; // (rooms are where the light is worth the wait)
        back = 0;
        for (let k = 0; k < rays; k++) {
          const d = dirs(rays, k, false, spin);
          see(p, d);
          const lum = rad[0] * 0.3 + rad[1] * 0.59 + rad[2] * 0.11;
          for (let c = 0; c < 3; c++) {
            e[c] += rad[c];
            v[c] += d[c] * lum;
          }
          if (k === 24 && back > 14) break;
        }
        if (back > rays * 0.3 || (rays > 25 && back > 14 && back >= 25)) continue;
        ok[i] = 1;
        for (let c = 0; c < 3; c++) {
          e[c] *= (4 * Math.PI) / rays;
          v[c] *= (4 * Math.PI) / rays;
        }
        store(i, p, e, v);
      }
    }
  }
  /** the light of every ray (e, summed over the sphere, and v its lean) into the field, the straight light of what is still added on top */
  function store(i, p, e, v) {
    const T = 4;
    for (let t = 0; D.last && t < T; t++)
      direct(p, null, false, false, (d, c, s) => {
        const lum = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11;
        for (let k = 0; k < 3; k++) {
          e[k] += (c[k] * s) / T;
          v[k] += (d[k] * lum * s) / T;
        }
      });
    const lum = Math.max(1e-6, e[0] * 0.3 + e[1] * 0.59 + e[2] * 0.11);
    for (let k = 0; k < 3; k++) {
      out[i * 6 + k] = e[k] / 4;
      out[i * 6 + 3 + k] = v[k] / lum;
    }
  }
  function ground(z) {
    const cz = Math.floor((z * FIELD.fine) / S);
    for (let x = 0; x < L.fx; x++) {
      const cx = Math.floor((x * FIELD.fine) / S),
        kind = grid[cz * MW + cx],
        o = (z * L.fx + x) * 3;
      if (kind === 0 || kind === 3 || cz >= MH) continue;
      const p = [(x + 0.5) * FIELD.fine, height[cz * MW + cx] + 0.03, (z + 0.5) * FIELD.fine],
        up = [0, 1, 0],
        e = [0, 0, 0];
      seed = (z * L.fx + x) * 6151 + 7;
      const spin = rnd() * 6.283,
        rays = kind === 2 ? D.fine : D.fine >> 1;
      for (let k = 0; k < rays; k++) {
        see(p, dirs(rays, k, true, spin));
        for (let c = 0; c < 3; c++) e[c] += (rad[c] * Math.PI) / rays;
      }
      const T = 6;
      for (let t = 0; t < T; t++) {
        const j = [p[0] + (rnd() - 0.5) * 0.1, p[1], p[2] + (rnd() - 0.5) * 0.1];
        direct(j, up, false, false, (_, c, s) => {
          for (let k = 0; k < 3; k++) e[k] += (c[k] * s) / T;
        });
      }
      floor.set(e, o);
    }
  }
}
