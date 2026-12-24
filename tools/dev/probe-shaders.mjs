// WHICH SHADER IS SLOW TO PREPARE? A level's first frame waits while the graphics driver turns every shader into the card's own language. This opens the real
// level, then hands each of its shaders to the driver again, one at a time and changed by a hair (so nothing comes from a cache), and prints how long each
// takes, with what makes it different. Run through tools/dev/low.ps1 on a free machine; under two minutes.
//   GPU=1 node tools/dev/probe-shaders.mjs <out.json> [ID]
import { createServer } from 'vite';
import puppeteer from 'puppeteer';
import fs from 'node:fs';
import path from 'node:path';
import { refuseLock, reportLock } from './lockguard.mjs';

const args = process.argv.slice(2),
  id = args[1] ?? 'C1E1M01',
  server = await createServer({
    root: path.resolve(import.meta.dirname, '../..'),
    logLevel: 'error',
    server: { port: 5295, strictPort: true, hmr: false },
  });
await server.listen();
const browser = await puppeteer.launch({
  headless: true,
  args: process.env.GPU
    ? ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=d3d11', '--mute-audio']
    : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'],
});
try {
  const page = await browser.newPage();
  await refuseLock(page);
  await page.setViewport({ width: 1280, height: 720 });
  // every program the page links is noted, with its two sources
  await page.evaluateOnNewDocument(() => {
    const P = WebGL2RenderingContext.prototype,
      src = new Map(),
      link = P.linkProgram;
    window.__LINKED__ = src;
    P.linkProgram = function (p) {
      const s = this.getAttachedShaders(p).map((x) => [this.getShaderParameter(x, this.SHADER_TYPE), this.getShaderSource(x)]);
      src.set(p, s);
      return link.call(this, p);
    };
  });
  await page.goto('http://localhost:5295/', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction('window.__GAME_TEST__ && window.__GAME_TEST__.ready', { timeout: 120000 });
  const rows = await page.evaluate((mapId) => {
    const t = window.__GAME_TEST__;
    t.newGame('easy', 3, { mapId });
    t.tick(1);
    t.render(1 / 60);
    const gl = document.createElement('canvas').getContext('webgl2');
    gl.getExtension('EXT_color_buffer_float');
    let n = 0;
    return [...window.__LINKED__.values()].map((s) => {
      const p = gl.createProgram(),
        hair = `${(0.1234 + ++n * 1e-5).toFixed(6)}`;
      for (const [type, text] of s) {
        const sh = gl.createShader(type),
          i = text.lastIndexOf('}');
        gl.shaderSource(sh, type === gl.VERTEX_SHADER ? text.slice(0, i) + ` if (gl_Position.x == ${hair}) gl_Position.x = 0.;}` : text);
        gl.compileShader(sh);
        gl.attachShader(p, sh);
      }
      const a = performance.now();
      gl.linkProgram(p);
      const ok = gl.getProgramParameter(p, gl.LINK_STATUS),
        ms = Math.round(performance.now() - a),
        frag = s.find((q) => q[0] === gl.FRAGMENT_SHADER)[1],
        vert = s.find((q) => q[0] === gl.VERTEX_SHADER)[1],
        defs = [...frag.matchAll(/^#define (\w+)/gm), ...vert.matchAll(/^#define (USE_\w+)/gm)].map((m) => m[1]);
      return {
        ms,
        ok,
        name: /SHADER_NAME (\S+)/.exec(frag)?.[1],
        len: frag.length,
        defs: [...new Set(defs)].filter((d) => /USE_|FOG|SIDED|FLIP/.test(d)).join(' '),
        frag,
      };
    });
  }, id);
  await reportLock(page);
  rows.sort((a, b) => b.ms - a.ms);
  console.log(`${id}: ${rows.length} shaders, ${rows.reduce((n, r) => n + r.ms, 0)} ms one after the other`);
  for (const r of rows) console.log(`${String(r.ms).padStart(5)} ms ${r.ok ? '' : 'FAILED '}${r.name} ${r.len} ${r.defs}`);
  if (args[0]) fs.writeFileSync(args[0], JSON.stringify(rows));
} finally {
  await browser.close();
  await server.close();
}
process.exit(0);
