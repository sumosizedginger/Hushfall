// WOULD ANYBODY NOTICE IT? (the owner, 2026-12-25: "make sure it's something I would notice"). The robot walks a level's own route; ten times a second this looks from its
// eye at the places that are meant to tease (a hatch, a lit window, a crack), through the real level mesh and past doors that are still shut, and says for how long each
// one was on the screen, how near, how large, and how much of that was in peace (nobody awake within 25 m). Node only, about 20 s a level.
//   node tools/dev/notice.mjs <targets.json> <ID> [main|secret]
// targets: { "<ID>": [{ name, at: [x, y, z] (metres), n: [nx, nz] the way it faces (or none), h: its height in metres }] }
/* global process, console */
import fs from 'node:fs';
import { loadMapFile, loadRouteFile, runRoute } from '../../src/engine/harness.js';
import { cellSolid } from '../../src/engine/simcore.js';
import { inPane } from '../../src/engine/panes.js';
import { VIEW } from '../../src/engine/defs.js';
import { buildLevel } from '../../src/render/levelmesh.js';
import { buildTree, nodeTextures, tracer } from './raytrace.mjs';

export const EYE = 1.6,
  FAR = 30, // metres: past that a thing of a metre and a half is a smudge
  LOOK = { h: 38, v: 24 }, // degrees either side of the crosshair: the middle of a 16:9 picture, where a player looks
  EVERY = 6; // ticks

/** the solid triangles of a level, without what moves or breaks (doors, loads) */
function solids(group) {
  const P = [];
  group.updateMatrixWorld(true);
  const walk = (o, live) => {
    if (o.visible === false) return;
    live ||= !!o.userData.swing;
    const m = o.material;
    if (o.isMesh && !o.isInstancedMesh && !Array.isArray(m) && !live && !m.transparent && !m.isShaderMaterial && o.geometry.attributes.position) {
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry,
        p = g.attributes.position.clone().applyMatrix4(o.matrixWorld);
      for (let i = 0; i < p.count; i++) P.push(p.getX(i), p.getY(i), p.getZ(i));
    }
    for (const c of o.children) walk(c, live);
  };
  walk(group, false);
  return Float32Array.from(P);
}

export function notice(map, route, targets, { seed = 1, difficulty = 'easy' } = {}) {
  const lvl = buildLevel(map, nodeTextures(), { field: false, lampBake: false });
  for (const d of lvl.doorViews?.values?.() ?? lvl.doorViews ?? []) {
    const g = d.group ?? d.mesh ?? d.root ?? d;
    if (g.isObject3D) g.visible = false;
  }
  const hit = tracer(buildTree(solids(lvl.group))),
    S = map.cell,
    rad = 180 / Math.PI,
    rows = targets.map((t) => ({ ...t, clear: 0, screen: 0, calm: 0, near: Infinity, px: 0, first: null, from: null }));
  const shut = (w, a, b) => {
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) / 0.3);
    for (let i = 1; i < n; i++) {
      const p = [0, 1, 2].map((k) => a[k] + ((b[k] - a[k]) * i) / n);
      if (cellSolid(w, Math.floor(p[0] / S), Math.floor(p[2] / S)) && !inPane(map, ...p)) return true;
    }
    return false;
  };
  const run = runRoute(map, route, {
    seed,
    difficulty,
    onTick(w, tick) {
      if (tick % EVERY) return;
      const p = w.player,
        eye = [p.x, p.y + EYE, p.z],
        quiet = !w.enemies.some((e) => e.state !== 'dead' && e.state !== 'idle' && Math.hypot(e.x - p.x, e.z - p.z) < 25);
      for (const r of rows) {
        const [dx, dy, dz] = [0, 1, 2].map((k) => r.at[k] - eye[k]),
          flat = Math.hypot(dx, dz),
          d = Math.hypot(flat, dy);
        if (d > FAR || d < 0.3 || (r.n && -(dx * r.n[0] + dz * r.n[1]) / d < 0.2)) continue;
        if (hit(...eye, dx / d, dy / d, dz / d, d - 0.25, true) >= 0 || shut(w, eye, r.at)) continue;
        const dt = EVERY / 60;
        r.clear += dt;
        r.first ??= Math.round(tick / 60);
        const px = ((r.h ?? 1) / (2 * d * Math.tan((VIEW.fov / 2) / rad))) * 1080,
          side = Math.atan2(-dx, -dz) - p.yaw,
          h = Math.abs(Math.atan2(Math.sin(side), Math.cos(side))) * rad,
          v = Math.abs(Math.atan2(dy, flat) - p.pitch) * rad;
        if (d < r.near) [r.near, r.from] = [d, [p.x / S, p.z / S].map((q) => Math.round(q * 10) / 10)];
        if (h > LOOK.h || v > LOOK.v) continue;
        r.screen += dt;
        if (quiet) r.calm += dt;
        r.px = Math.max(r.px, px);
      }
    },
  });
  lvl.dispose();
  return { rows, result: run.result, seconds: Math.round(run.ticks / 60) };
}

if (process.argv[1]?.endsWith('notice.mjs')) {
  const [file, id, which = 'main', dir = '.'] = process.argv.slice(2),
    map = loadMapFile(`${dir}/maps/${id}.json`),
    { rows, result, seconds } = notice(map, loadRouteFile(`${dir}/routes/${id}.${which}.route.json`), JSON.parse(fs.readFileSync(file, 'utf8'))[id]);
  console.log(`${id} ${which}: ${result}, ${seconds} s`);
  for (const r of rows)
    console.log(
      `  ${r.name.padEnd(34)} can be seen ${r.clear.toFixed(1).padStart(5)} s  on screen ${r.screen.toFixed(1).padStart(5)} s  in peace ${r.calm.toFixed(1).padStart(5)} s  largest ${String(Math.round(r.px)).padStart(4)} px  nearest ${r.near === Infinity ? '  -' : r.near.toFixed(1)} m from ${r.from ?? '-'}  first at ${r.first ?? '-'} s`,
    );
}
