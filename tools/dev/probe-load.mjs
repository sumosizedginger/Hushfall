// HOW LONG DOES A LEVEL TAKE TO LOAD, AND WHAT TAKES IT? (the owner, 2026-12-23: "level 1 and 2 load slow"). In the real page: opening the site, building
// the level (one long call), its first frames (the graphics driver compiles the shaders then), and the level again. Twice: a browser that has never seen
// the game (cold) and the same one opened again (warm: Chrome keeps compiled shaders). One hidden Chrome after the other, so tools/dev/low.ps1 and a free
// machine; about a minute.
//   GPU=1 node tools/dev/probe-load.mjs <out.json> [ID...] [--profile]     (--profile: the slowest functions of each load, cold)
import { createServer } from 'vite';
import puppeteer from 'puppeteer';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { refuseLock, reportLock } from './lockguard.mjs';

const args = process.argv.slice(2),
  ids = args.slice(1).filter((a) => !a.startsWith('--')),
  maps = ids.length ? ids : ['C1E1M01', 'C1E1M02', 'C1E1M03'],
  server = await createServer({
    root: path.resolve(import.meta.dirname, '../..'),
    logLevel: 'error',
    server: { port: 5293, strictPort: true, hmr: false },
  });
await server.listen();
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hush-load-')),
  out = {};

/** a CPU profile's slowest functions, own time and with what they call, in ms */
function slowest(p) {
  const node = new Map(p.nodes.map((n) => [n.id, n])),
    up = new Map(),
    own = {},
    all = {};
  for (const n of p.nodes) for (const c of n.children ?? []) up.set(c, n.id);
  const name = (n) => `${n.callFrame.functionName || '(anonymous)'} ${n.callFrame.url.split('/').pop().split('?')[0]}:${n.callFrame.lineNumber + 1}`;
  p.samples.forEach((s, i) => {
    const ms = p.timeDeltas[i] / 1000,
      seen = new Set();
    own[name(node.get(s))] = (own[name(node.get(s))] ?? 0) + ms;
    for (let k = s; k; k = up.get(k)) seen.add(name(node.get(k)));
    for (const m of seen) all[m] = (all[m] ?? 0) + ms;
  });
  const top = (o, n) =>
    Object.entries(o)
      .sort((a, b) => b[1] - a[1])
      .slice(0, n)
      .map(([k, v]) => `${Math.round(v)} ${k}`);
  return { own: top(own, 16), all: top(all, 50) };
}

try {
  for (const pass of ['cold', 'warm']) {
    const browser = await puppeteer.launch({
      headless: true,
      userDataDir: dir,
      args: process.env.GPU
        ? ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=d3d11', '--mute-audio']
        : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'],
    });
    try {
      const page = await browser.newPage();
      await refuseLock(page);
      await page.setViewport({ width: 1920, height: 1080 });
      const t0 = Date.now();
      await page.goto('http://localhost:5293/', { waitUntil: 'domcontentloaded', timeout: 60000 });
      await page.waitForFunction('window.__GAME_TEST__ && window.__GAME_TEST__.ready', { timeout: 120000 });
      const r = (out[pass] = { open: Date.now() - t0 }),
        cdp = await page.createCDPSession(),
        profile = args.includes('--profile') && pass === 'cold';
      if (profile) await cdp.send('Profiler.enable');
      for (const id of [...maps, maps[0]]) {
        if (profile) await cdp.send('Profiler.start');
        const m = await page.evaluate((mapId) => {
          const t = window.__GAME_TEST__,
            now = () => performance.now(),
            gl = document.querySelector('canvas').getContext('webgl2'),
            a = now();
          t.newGame('easy', 3, { mapId });
          const build = now() - a,
            frames = [];
          for (let i = 0; i < 6; i++) {
            const f = now();
            t.tick(1);
            t.render(1 / 60);
            gl?.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); // (waits until the card has really drawn it)
            frames.push(Math.round(now() - f));
          }
          return { build: Math.round(build), frames, total: Math.round(now() - a), programs: t.gl().programs };
        }, id);
        if (profile) m.slowest = slowest((await cdp.send('Profiler.stop')).profile);
        r[r[id] ? id + ' again' : id] = m;
      }
      await reportLock(page);
    } finally {
      await browser.close();
    }
  }
} finally {
  await server.close();
  fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
}
if (args[0]) fs.writeFileSync(args[0], JSON.stringify(out, null, 1));
for (const [pass, r] of Object.entries(out)) {
  console.log(`${pass}: the site opens in ${r.open} ms`);
  for (const [id, m] of Object.entries(r)) if (m.total) console.log(`  ${id}: ${m.total} ms = building ${m.build}, frames ${m.frames.join(' ')}`);
}
process.exit(0);
