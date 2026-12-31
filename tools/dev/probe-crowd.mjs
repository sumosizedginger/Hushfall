// WHAT DOES A CROWD COST (2026-12-30)? The sculpted creatures (flesh.js) have ten times the triangles of the boxes they replaced. This stands twelve and twenty-four of them
// before the camera in the real game, draws the same picture again and again and reads two clocks: the graphics card's own (GPU=1), and how long the processor needs to hand
// the picture over. Give it another checkout to compare with:  CROWD_ROOT=<folder> ... and lay the two results side by side. It leaves a picture of the crowd as well.
//   GPU=1 node tools/dev/probe-crowd.mjs <outDir> <name> [--map=C1E1M01] [--at=20.5,24] [--kinds=tollbearer,gaunt,bellhand]
// One hidden Chrome, a minute: only under the machine-load rule in AGENTS.md; the pointer lock is refused and counted.
/* global process, console, window, setTimeout, clearTimeout, performance, document */
import { createServer } from 'vite';
import puppeteer from 'puppeteer';
import fs from 'node:fs';
import path from 'node:path';
import { savePng } from './savepng.mjs';
import { refuseLock, reportLock } from './lockguard.mjs';

const args = process.argv.slice(2),
  flag = (n, d) => args.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? d,
  [outDir, name = 'now'] = args.filter((a) => !a.startsWith('--')),
  out = path.resolve(outDir),
  mapId = flag('map', 'C1E1M01'),
  [cx, cz] = flag('at', '20.5,24').split(',').map(Number),
  kinds = flag('kinds', 'tollbearer,gaunt,bellhand').split(','),
  root = path.resolve(process.env.CROWD_ROOT ?? path.resolve(import.meta.dirname, '../..'));
fs.mkdirSync(out, { recursive: true });
const stop = setTimeout(() => process.exit(3), 5 * 60000),
  server = await createServer({ root, logLevel: 'error', server: { port: 5293, strictPort: true, hmr: false, fs: { strict: false } } });
await server.listen();
const browser = await puppeteer.launch({
    headless: true,
    args: process.env.GPU
      ? ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=d3d11', '--mute-audio']
      : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'],
  }),
  page = await browser.newPage(),
  errors = [];
await refuseLock(page);
await page.setViewport({ width: 960, height: 540 });
page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
try {
  await page.goto('http://localhost:5293/', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction('window.__GAME_TEST__ && window.__GAME_TEST__.ready', { timeout: 120000 });
  const result = {};
  for (const n of [0, 12, 24]) {
    result[n] = await page.evaluate(
      async (o) => {
        const t = window.__GAME_TEST__,
          px = o.cx * 2,
          pz = o.cz * 2;
        t.newGame('normal', 3, { mapId: o.mapId });
        t.clearOverlays();
        t.setup_clearEnemies();
        t.setup_teleport(px, pz, 0);
        t.setup_player({ hp: 100000, pitch: -0.08 });
        for (let i = 0; i < o.n; i++) {
          const row = Math.floor(i / 6);
          t.setup_spawnEnemy(o.kinds[i % o.kinds.length], px + ((i % 6) - 2.5) * 1.25 + (row % 2) * 0.5, pz - 4 - row * 2.1, 0, 'chase');
        }
        for (let i = 0; i < 6; i++) {
          t.tick(1);
          t.render(1 / 60);
        }
        t.setup_teleport(px, pz, 0);
        t.clearOverlays();
        for (let i = 0; i < 6; i++) t.render(0.001);
        const gl = document.getElementById('c').getContext('webgl2'),
          ext = gl.getExtension('EXT_disjoint_timer_query_webgl2'),
          card = [],
          hand = [];
        for (let i = 0; i < 40; i++) {
          const q = ext && gl.createQuery(),
            t0 = performance.now();
          if (q) gl.beginQuery(ext.TIME_ELAPSED_EXT, q);
          t.render(0.001);
          if (q) gl.endQuery(ext.TIME_ELAPSED_EXT);
          hand.push(performance.now() - t0);
          gl.flush();
          for (let k = 0; q && k < 400 && !gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE); k++) await new Promise((r) => setTimeout(r, 0));
          if (q && gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) card.push(gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6);
        }
        const mid = (l) => (l.length ? +l.sort((a, b) => a - b)[l.length >> 1].toFixed(2) : null),
          f = t.measureFrame();
        return { cardMs: mid(card), handMs: mid(hand), calls: f.calls, triangles: f.triangles };
      },
      { n, mapId, cx, cz, kinds },
    );
    console.log(name, n, 'of them:', JSON.stringify(result[n]));
    if (n === 24) await savePng(page, path.join(out, name + '.png'));
  }
  fs.writeFileSync(path.join(out, name + '.json'), JSON.stringify(result, null, 1));
} catch (e) {
  errors.push(String(e).slice(0, 400));
}
console.log(JSON.stringify({ errors }));
await reportLock(page);
await browser.close();
await server.close();
clearTimeout(stop);
process.exit(errors.length ? 1 : 0);
