// DO THE SHADERS COMPILE? (2026-12-23): node tools/dev/glsl-check.mjs [MAPID]
// No node test can compile GLSL, and Chrome needs the owner's yes. This builds the real level view, lets three write every shader it would send to the
// graphics card (into a stand-in WebGL context that only takes notes), and hands them to this machine's own driver to compile and link, through a hidden
// window (tools/dev/glsl_compile.py, plain Python on Windows). Nothing is drawn, no browser starts, the mouse is never touched.
/* global process, console */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import * as THREE from 'three';
import { PNG } from 'pngjs';

/** a WebGL2 context that says yes to everything and keeps the shader sources: { gl, programs } */
export function noteTaker() {
  const programs = [],
    C = {};
  let n = 1;
  const num = (k) => (C[k] ??= 0x9000 + n++);
  const params = { VERSION: 'WebGL 2.0', SHADING_LANGUAGE_VERSION: 'WebGL GLSL ES 3.00', VENDOR: 'x', RENDERER: 'x' };
  const fns = {
    getContextAttributes: () => ({ alpha: true, depth: true, stencil: false, antialias: false }),
    getExtension: (e) => (/float|anisotropic|parallel/.test(e) ? {} : null),
    getSupportedExtensions: () => [],
    getShaderPrecisionFormat: () => ({ precision: 23, rangeMin: 127, rangeMax: 127 }),
    getParameter: (p) => {
      const k = Object.keys(C).find((x) => C[x] === p) ?? '';
      if (k in params) return params[k];
      if (/SCISSOR_BOX|VIEWPORT/.test(k)) return new Int32Array([0, 0, 960, 540]);
      return /MAX_/.test(k) ? (/TEXTURE_SIZE/.test(k) ? 16384 : /UNIFORM_VECTORS/.test(k) ? 1024 : /IMAGE_UNITS/.test(k) ? 16 : 64) : 0;
    },
    createShader: (type) => ({ type }),
    shaderSource: (s, src) => (s.src = src),
    createProgram: () => ({ shaders: [] }),
    attachShader: (p, s) => p.shaders.push(s),
    linkProgram: (p) =>
      programs.push({ vert: p.shaders.find((s) => s.type === num('VERTEX_SHADER')).src, frag: p.shaders.find((s) => s.type !== num('VERTEX_SHADER')).src }),
    getProgramParameter: (p, k) => (k === C.LINK_STATUS ? true : 0),
    getShaderParameter: () => true,
    getProgramInfoLog: () => '',
    getShaderInfoLog: () => '',
    checkFramebufferStatus: () => num('FRAMEBUFFER_COMPLETE'),
    isContextLost: () => false,
    getError: () => 0,
    getUniformBlockIndex: () => 0,
    getAttribLocation: () => 0,
  };
  const gl = new Proxy(
    {},
    {
      get: (_, k) => {
        if (typeof k !== 'string') return undefined;
        if (fns[k]) return fns[k];
        if (/^[A-Z0-9_]+$/.test(k)) return num(k);
        return k.startsWith('create') ? () => ({}) : () => undefined;
      },
    },
  );
  return { gl, programs };
}

async function main() {
  const id = process.argv[2] ?? 'C1E1M01',
    { gl, programs } = noteTaker(),
    canvas = { width: 960, height: 540, style: {}, addEventListener() {}, removeEventListener() {}, getContext: () => gl };
  const { GameView } = await import('../../src/render/view.js'),
    { createWorld } = await import('../../src/engine/world.js'),
    { loadMapFile } = await import('../../src/engine/harness.js'),
    { nodeTextures } = await import('./raytrace.mjs');
  const renderer = new THREE.WebGLRenderer({ canvas, context: gl }),
    map = loadMapFile(`maps/${id}.json`),
    tex = nodeTextures(),
    f = `assets/baked/light_${id}.png`,
    look = { light: null };
  if (fs.existsSync(f)) look.light = PNG.sync.read(fs.readFileSync(f));
  const texs = new Proxy(tex, {
    get: (t, k) => (k === 'light_' + id ? look.light : (t[k] ?? (typeof k === 'string' && !k.startsWith('light_') ? (t[k] = new THREE.Texture()) : undefined))),
  });
  const world = createWorld(map, { seed: 1 }),
    view = new GameView(renderer, texs, map, world);
  view.resize?.(960, 540);
  // everything in the scene, wherever the eye is; as the game compiles it
  view.scene.traverse((o) => ((o.frustumCulled = false), (o.visible = o.isLight ? o.visible : true)));
  view.post.resize(960, 540);
  renderer.setRenderTarget(view.post.rt);
  renderer.render(view.scene, view.cam);
  // and what she holds: every gun, every found weapon, their ink (gunink.js). (Until 2026-12-27 nobody asked: "all compile" said nothing of them)
  for (const s of [view.weaponScene]) s.traverse((o) => ((o.frustumCulled = false), (o.visible = true)));
  for (const r of Object.values(view.rigs)) for (const m of [r.sleeveMat, r.sleeveInk]) if (m) m.visible = true;
  renderer.render(view.weaponScene, view.weaponCam);
  if (!programs.some((p) => p.vert.includes('inkLine'))) throw new Error('the held weapons were not looked at');
  // the ghost of the best run (ghostview.js), drawn the way the game draws her: alone, then laid over the picture
  const { GhostRun } = await import('../../src/game/ghost.js');
  view.race(new GhostRun({ rows: [0, 1, 2].map((i) => [0, 0, -i, 0, i, 0]), marks: [], time: 9 }));
  view.ghost.ready = true;
  view.ghost.update(0.1, { x: 9, z: 0 }, 0.016);
  view.ghost.ines.root.traverse((o) => (o.frustumCulled = false));
  view.ghost.draw(renderer, view.cam, view.post.rt);
  if (programs.filter((p) => p.frag.includes('tGhost') || p.frag.includes('uFeet')).length !== 2) throw new Error('the ghost was not looked at');
  renderer.setRenderTarget(null);
  renderer.render(view.post.scene, view.post.cam);
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'glsl-')), 'programs.json');
  fs.writeFileSync(out, JSON.stringify(programs));
  const r = spawnSync('python', ['tools/dev/glsl_compile.py', out], { encoding: 'utf8' });
  process.stdout.write(r.stdout);
  process.stderr.write(r.stderr);
  console.log(`${id}: ${programs.length} programs, ${programs.filter((p) => p.frag.includes('tLfLight')).length} of them read the baked light (${out})`);
  process.exit(r.status ?? 1);
}
if (process.argv[1]?.replace(/\\/g, '/').endsWith('glsl-check.mjs')) await main();
