// THE RUNNING GAME AT CHOSEN SPOTS, AFTER CHOSEN DEEDS: a list of steps says where to stand (cells), what to look at, what to do there (press, shoot, wait), and
// when to take the picture. rast-scene.mjs shows what a level is made of; this shows what the player gets, HUD and all. ONE headless-Chrome job (AGENTS.md
// "Machine load"); the pointer lock is refused and counted (must be 0).
//   GPU=1 powershell -File tools/dev/low.ps1 <log> tools/dev/shoot-spots.mjs <outDir> <steps.json>        SIZE=1280x720
// steps.json: [{ map, go: [x, z], look: [x, z], ty: metres over the player's floor, set: { player fields }, press: 'use' | 'fire', hold: ticks, walk: [[x, z], ...] (been there), js: 'code for the page', tick: ticks,
//                quiet: true (nobody else on the level), shot: 'name' }, ...]; every field is optional, the steps run in order
import { createServer } from 'vite';
import puppeteer from 'puppeteer';
import fs from 'node:fs';
import path from 'node:path';
import { refuseLock, reportLock } from './lockguard.mjs';

const root = path.resolve(import.meta.dirname, '../..'),
  [out, list] = process.argv.slice(2),
  [width, height] = (process.env.SIZE ?? '1280x720').split('x').map(Number),
  EYE = 1.6;
if (!out || !list) {
  console.error('usage: shoot-spots.mjs <outDir> <steps.json>');
  process.exit(2);
}
fs.mkdirSync(out, { recursive: true });
const server = await createServer({ root, logLevel: 'error', server: { port: 5900 + (process.pid % 90), strictPort: false, hmr: false } });
await server.listen();
const browser = await puppeteer.launch({
    headless: true,
    args: process.env.GPU
      ? ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=d3d11']
      : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  }),
  page = await browser.newPage(),
  errors = [],
  T = (code) => page.evaluate(`(() => { const t = window.__GAME_TEST__; ${code} })()`);
await refuseLock(page);
page.on('pageerror', (e) => errors.push(String(e.message).slice(0, 300)));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 300)));
await page.setViewport({ width, height });
await page.goto(`http://localhost:${server.config.server.port}/`, { waitUntil: 'domcontentloaded', timeout: 0 });
await page.waitForFunction('window.__GAME_TEST__ && window.__GAME_TEST__.ready', { timeout: 180000 });
let at = [0, 0];
for (const s of JSON.parse(fs.readFileSync(list, 'utf8'))) {
  if (s.map) {
    await T(`t.newGame('easy', 3, { mapId: '${s.map}' }); t.clearOverlays(); t.setup_player({ godMode: true });`);
    await T('t.tick(2); t.render(0.03);');
  }
  if (s.quiet) await T("for (const e of t.state().enemies) t.setup_enemy(e.id, { hp: 0, state: 'dead' });");
  if (s.go) at = s.go;
  const [x, z] = at.map((v) => v * 2);
  if (s.go) await T(`t.setup_teleport(${x}, ${z}, 0);`);
  if (s.look) {
    const [dx, dz] = [s.look[0] * 2 - x, s.look[1] * 2 - z];
    await T(`t.setup_player({ yaw: ${Math.atan2(-dx, -dz)}, pitch: ${Math.atan2((s.ty ?? EYE) - EYE, Math.hypot(dx, dz))}, vx: 0, vz: 0 });`);
  }
  if (s.walk) for (const [a, b] of s.walk) await T(`t.setup_teleport(${a * 2}, ${b * 2}, 0); t.tick(8);`); // (a map somebody has walked: the chart is drawn as they go)
  if (s.js) await page.evaluate(s.js);
  if (s.set) await T(`t.setup_player(${JSON.stringify(s.set)});`);
  if (s.press) await T(`t.press('${s.press}'); t.tick(${s.hold ?? 3}); t.release('${s.press}');`);
  // (a second of the game at a time, drawn as it goes: what falls, falls)
  for (let n = s.tick ?? 2; n > 0; n -= 4) await T(`t.tick(${Math.min(4, n)}); t.render(${Math.min(4, n) / 60});`);
  if (s.shot) {
    for (let i = 0; i < 3; i++) await T('t.render(0.02);');
    await page.screenshot({ path: path.join(out, s.shot + '.png') });
    console.log(
      'shot',
      s.shot,
      JSON.stringify(await page.evaluate('(({ secretsFound, messagesSeen }) => ({ secretsFound, messagesSeen }))(window.__GAME_TEST__.state())')),
    );
  }
}
console.log(JSON.stringify({ errors: [...new Set(errors)] }));
await reportLock(page);
await browser.close();
await server.close();
process.exit(errors.length ? 1 : 0);
