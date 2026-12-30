// EACH POD OPENING, FRAME BY FRAME (src/render/podopen.js), in the running game on a bare floor: one row a pod, the time under the shake and after the break. One hidden
// Chrome under the machine-load rule of AGENTS.md; the pointer lock is refused and counted (must be 0).
//   GPU=1 powershell -File tools/dev/low.ps1 <log> tools/dev/shoot-pod-open.mjs <outDir> [look,look,...]
/* global process, console */
import { createServer } from 'vite';
import puppeteer from 'puppeteer';
import fs from 'node:fs';
import path from 'node:path';
import { refuseLock, reportLock } from './lockguard.mjs';

const root = path.resolve(import.meta.dirname, '../..'),
  [out, only] = process.argv.slice(2),
  WHO = { husk: 'tollbearer', sacs: 'gaunt', amber: 'bellhand', heavy: 'bulwark', grave: 'sexton', spear: 'marksman', float: 'gill', ribcage: 'wardengraft', snowdrops: 'mender' },
  looks = only ? only.split(',') : Object.keys(WHO),
  AT = (process.env.AT ?? '-0.9,-0.25,0.06,0.16,0.32,0.6,1.1,5').split(',').map(Number);
fs.mkdirSync(out, { recursive: true });
const server = await createServer({ root, logLevel: 'error', server: { port: 5900 + (process.pid % 90), strictPort: false, hmr: false } });
await server.listen();
const browser = await puppeteer.launch({ headless: true, args: process.env.GPU ? ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=d3d11'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), // prettier-ignore
  page = await browser.newPage(),
  errors = [];
await refuseLock(page);
page.on('pageerror', (e) => errors.push(String(e.message).slice(0, 300)));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 300)));
await page.setViewport({ width: 560, height: 700 });
await page.goto(`http://localhost:${server.config.server.port}/`, { waitUntil: 'domcontentloaded', timeout: 0 });
await page.waitForFunction('window.__GAME_TEST__ && window.__GAME_TEST__.ready', { timeout: 180000 });
await page.evaluate(`(async () => {
  window.S = await import('/tools/dev/pod-sketch.mjs');
  const t = window.__GAME_TEST__;
  t.newGame('easy', 3, { mapId: 'C1E1M01' }); t.clearOverlays(); t.setup_player({ godMode: true }); t.setup_clearEnemies(); t.setup_teleport(38, 40, 0); t.tick(2); t.render(0.03);
  window.P = window.S.bare();
  const st = document.createElement('style'); st.textContent = 'body *:not(canvas):not(:has(canvas)) { visibility: hidden !important }'; document.head.append(st);
  for (const c of document.querySelectorAll('canvas')) if (c.clientWidth < 500) c.style.display = 'none';
})()`);
for (const look of looks) {
  const film = [];
  try {
    for (const [i, u] of AT.entries()) {
      await page.evaluate(`window.S.opening(${JSON.stringify(look)}, ${JSON.stringify(WHO[look])}, ${u}, window.P, ${i === 0})`);
      const f = path.join(out, `${look}-${i}.png`);
      await page.screenshot({ path: f });
      film.push(f);
    }
    console.log(look, film.length);
  } catch (e) {
    console.log(look, 'FAILED', String(e.message).slice(0, 400));
  }
}
console.log(JSON.stringify({ errors: [...new Set(errors)].slice(0, 6) }));
await reportLock(page);
await browser.close();
await server.close();
