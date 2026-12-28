// EVERY MONSTER'S POD BESIDE THE MONSTER (pod-sketch.mjs, design/PODS.md), in the running game's own light, ink and paper, on a bare floor. One hidden Chrome under the
// machine-load rule of AGENTS.md; the pointer lock is refused and counted (must be 0).
//   GPU=1 powershell -File tools/dev/low.ps1 <log> tools/dev/shoot-pods.mjs <outDir> [kind,kind,...]
/* global process, console */
import { createServer } from 'vite';
import puppeteer from 'puppeteer';
import fs from 'node:fs';
import path from 'node:path';
import { refuseLock, reportLock } from './lockguard.mjs';
import { ENEMIES } from '../../src/engine/defs.js';

const root = path.resolve(import.meta.dirname, '../..'),
  [out, only] = process.argv.slice(2),
  kinds = only ? only.split(',') : Object.keys(ENEMIES);
fs.mkdirSync(out, { recursive: true });
const server = await createServer({ root, logLevel: 'error', server: { port: 5900 + (process.pid % 90), strictPort: false, hmr: false } });
await server.listen();
const browser = await puppeteer.launch({
    headless: true,
    args: process.env.GPU ? ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=d3d11'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  }),
  page = await browser.newPage(),
  errors = [];
await refuseLock(page);
page.on('pageerror', (e) => errors.push(String(e.message).slice(0, 300)));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 300)));
await page.setViewport({ width: 900, height: 900 });
await page.goto(`http://localhost:${server.config.server.port}/`, { waitUntil: 'domcontentloaded', timeout: 0 });
await page.waitForFunction('window.__GAME_TEST__ && window.__GAME_TEST__.ready', { timeout: 180000 });
await page.evaluate(`(async () => {
  window.S = await import('/tools/dev/pod-sketch.mjs');
  const t = window.__GAME_TEST__;
  t.newGame('easy', 3, { mapId: 'C1E1M01' }); t.clearOverlays(); t.setup_player({ godMode: true }); t.setup_clearEnemies(); t.setup_teleport(38, 40, 0); t.tick(2); t.render(0.03);
  window.P = window.S.bare();
  const st = document.createElement('style'); st.textContent = 'body *:not(canvas):not(:has(canvas)) { visibility: hidden !important }'; document.head.append(st);
  for (const c of document.querySelectorAll('canvas')) if (c.clientWidth < 600) c.style.display = 'none';
})()`);
for (const k of kinds) {
  try {
    const r = await page.evaluate(
      `(() => { const t = window.__GAME_TEST__, P = window.P; const b = window.S.stage(${JSON.stringify(k)}, P.x, P.y, P.z), H = Math.max(b.h, ${ENEMIES[k].height});
        const dist = Math.max(4.2, H * 1.75, b.w * 1.5), side = b.w / 2 + ${ENEMIES[k].radius} + 0.35;
        t.setup_teleport(P.x + side * 0.55, P.z + dist, 0);
        t.setup_player({ yaw: 0, pitch: Math.atan2(H * 0.47 - 1.6, dist), vx: 0, vz: 0 });
        t.setup_spawnEnemy(${JSON.stringify(k)}, P.x + side, P.z, Math.PI, 'idle');
        t.tick(1); for (let i = 0; i < 4; i++) t.render(0.03);
        return b; })()`,
    );
    await page.screenshot({ path: path.join(out, k + '.png') });
    console.log(k, JSON.stringify(r));
  } catch (e) {
    console.log(k, 'FAILED', String(e.message).slice(0, 200));
  }
}
console.log(JSON.stringify({ errors: [...new Set(errors)].slice(0, 6) }));
await reportLock(page);
await browser.close();
await server.close();
