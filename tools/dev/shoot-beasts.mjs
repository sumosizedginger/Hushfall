// THE MONSTERS IN THE REAL GAME (2026-12-23): each kind stood in a real level, with its light, ink and paper, at the moments that matter: waiting,
// coming at you, the top of its warning, dying, dead. Everything drawn offline before this had none of that.
// node tools/dev/shoot-beasts.mjs <outDir> <kind[,kind...]> [--map=C1E1M01] [--at=x,z] [--yaw=0] [--k=2.6]
// at = where YOU stand, in cells; yaw 0 looks north; k = how many of its own heights away it stands. GPU=1 uses the graphics card.
// One hidden Chrome: only under the machine-load rule in AGENTS.md; the pointer lock is refused and counted.
/* global process, console, window, setTimeout, clearTimeout */
import { createServer } from 'vite';
import puppeteer from 'puppeteer';
import fs from 'node:fs';
import path from 'node:path';
import { savePng } from './savepng.mjs';
import { refuseLock, reportLock } from './lockguard.mjs';
import { ENEMIES } from '../../src/engine/defs.js';

const args = process.argv.slice(2),
  flag = (n, d) => args.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? d,
  [outDir, kinds] = args.filter((a) => !a.startsWith('--')),
  out = path.resolve(outDir),
  mapId = flag('map', 'C1E1M01'),
  [cx, cz] = flag('at', '20.5,24').split(',').map(Number),
  yaw = Number(flag('yaw', 0)),
  K = Number(flag('k', 2.6));
fs.mkdirSync(out, { recursive: true });
const stop = setTimeout(() => process.exit(3), 9.5 * 60000); // the leash: ten minutes
const server = await createServer({
  root: path.resolve(import.meta.dirname, '../..'),
  logLevel: 'error',
  server: { port: 5291, strictPort: true, hmr: false },
});
await server.listen();
const browser = await puppeteer.launch({
  headless: true,
  args: process.env.GPU
    ? ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=d3d11', '--mute-audio']
    : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'],
});
const page = await browser.newPage(),
  errors = [];
await refuseLock(page);
await page.setViewport({ width: 960, height: 540 });
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 300)));
try {
  await page.goto('http://localhost:5291/', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction('window.__GAME_TEST__ && window.__GAME_TEST__.ready', { timeout: 120000 });
  for (const kind of kinds.split(',')) {
    const h = ENEMIES[kind].height + (ENEMIES[kind].hover ?? 0),
      dist = Math.max(4.5, h * K),
      px = cx * 2,
      pz = cz * 2,
      ex = px - Math.sin(yaw) * dist,
      ez = pz - Math.cos(yaw) * dist,
      pitch = Math.atan2(h * 0.5 - 1.6, dist);
    await page.evaluate(
      (o) => {
        const t = window.__GAME_TEST__;
        t.newGame('normal', 3, { mapId: o.mapId });
        t.clearOverlays();
        t.setup_clearEnemies();
        t.setup_teleport(o.px, o.pz, o.yaw);
        t.setup_player({ hp: 100000, pitch: o.pitch });
        window.__beast = t.setup_spawnEnemy(o.kind, o.ex, o.ez, o.yaw, 'idle');
        window.__go = (n) => {
          for (let i = 0; i < n; i++) {
            t.tick(1);
            t.render(1 / 60);
          }
          t.setup_teleport(o.px, o.pz, o.yaw);
          t.setup_player({ hp: 100000, pitch: o.pitch });
          t.clearOverlays();
          t.render(0.001);
        };
      },
      { mapId, px, pz, ex, ez, yaw, pitch, kind },
    );
    const shot = async (name) => savePng(page, path.join(out, `${kind}-${name}.png`));
    await page.evaluate('__go(12)');
    await shot('1wait');
    await page.evaluate("__GAME_TEST__.setup_enemy(__beast, { state: 'chase' }); __go(40)");
    await shot('2come');
    // the top of its warning: step until the sim says it has begun, then most of the way through
    const wound = await page.evaluate(() => {
      const t = window.__GAME_TEST__;
      t.drainEvents();
      for (let i = 0; i < 240; i += 4) {
        t.tick(4);
        t.render(4 / 60);
        const ev = t.drainEvents();
        t.emitView?.(ev);
        const q = ev.find((e) => /windup|snipe|charge_tell|sing|tell/.test(e.type));
        if (q) return q.type;
      }
      return null;
    });
    await page.evaluate('__go(16)');
    await shot('3warn');
    await page.evaluate((k) => window.__GAME_TEST__.setup_hurtEnemy(k, 1e6), kind);
    await page.evaluate('__go(14)');
    await shot('4dying');
    await page.evaluate('__go(110)');
    await shot('5dead');
    console.log(kind, 'at', dist.toFixed(1), 'm; warning:', wound);
  }
} catch (e) {
  errors.push(String(e));
}
console.log(JSON.stringify({ errors: [...new Set(errors)].slice(0, 8) }));
await reportLock(page);
await browser.close();
await server.close();
clearTimeout(stop);
process.exit(errors.length ? 1 : 0);
