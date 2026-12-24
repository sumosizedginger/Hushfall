// DOES ANYTHING PILE UP? (the owner, 2026-12-23: "no memory leaks"). In the real page: the same levels loaded again and again, then one level played for a
// while. After each round the garbage is collected and what is left is counted: the page's memory, the graphics card's meshes, textures and shaders, DOM
// nodes, event listeners, sound nodes. A leak is a number that goes on rising after the second round (the first ones fill caches that are meant to stay).
// Run through tools/dev/low.ps1 on a free machine; two to four minutes.
//   GPU=1 node tools/dev/probe-leaks.mjs <out.json> [--rounds=6] [--minutes=3] [--plays=2] [ID...]
import { createServer } from 'vite';
import puppeteer from 'puppeteer';
import fs from 'node:fs';
import path from 'node:path';
import { refuseLock, reportLock } from './lockguard.mjs';

const args = process.argv.slice(2),
  opt = (k, d) => Number(args.find((a) => a.startsWith(`--${k}=`))?.split('=')[1] ?? d),
  ids = args.slice(1).filter((a) => !a.startsWith('--')),
  maps = ids.length ? ids : ['C1E1M01', 'C1E1M02', 'C1E1M03'],
  server = await createServer({
    root: path.resolve(import.meta.dirname, '../..'),
    logLevel: 'error',
    server: { port: 5294, strictPort: true, hmr: false },
  });
await server.listen();
const browser = await puppeteer.launch({
  headless: true,
  args: process.env.GPU
    ? ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=d3d11', '--mute-audio', '--autoplay-policy=no-user-gesture-required']
    : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'],
});
const rows = [];
try {
  const page = await browser.newPage(),
    errors = [];
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
  await refuseLock(page);
  await page.setViewport({ width: 1280, height: 720 });
  await page.goto('http://localhost:5294/', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction('window.__GAME_TEST__ && window.__GAME_TEST__.ready', { timeout: 120000 });
  const cdp = await page.createCDPSession();
  await cdp.send('Performance.enable');
  const count = async (what) => {
    for (let i = 0; i < 3; i++) await cdp.send('HeapProfiler.collectGarbage');
    const m = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((q) => [q.name, q.value])),
      gpu = await page.evaluate(() => window.__GAME_TEST__.gl());
    const row = {
      what,
      heapMB: +(m.JSHeapUsedSize / 1048576).toFixed(1),
      nodes: m.Nodes,
      listeners: m.JSEventListeners,
      audio: m.AudioHandlers ?? null,
      ...gpu,
    };
    rows.push(row);
    console.log(JSON.stringify(row));
  };
  await page.evaluate(() => dispatchEvent(new PointerEvent('pointerdown'))); // (what unlocks the sound: its nodes are counted too)
  await count('title');
  const round = async () => {
    for (const mapId of maps)
      await page.evaluate((mapId) => {
        const t = window.__GAME_TEST__;
        t.newGame('normal', 3, { mapId });
        for (let i = 0; i < 90; i++) {
          t.tick(1);
          if (i % 10 === 0) t.render(1 / 60);
        }
      }, mapId);
  };
  for (let r = 1; r <= opt('rounds', 6); r++) {
    await round();
    await count('round ' + r);
  }
  // one level, played: walking about, shooting, things breaking, creatures dying and coming
  const minutes = opt('minutes', 3);
  for (let n = 1; n <= opt('plays', 2); n++) {
    await page.evaluate((mapId) => window.__GAME_TEST__.newGame('normal', 3, { mapId }), maps[0]);
    await count('play 0:00');
    for (let k = 1; k <= minutes * 2; k++) {
      await page.evaluate((k) => {
        const t = window.__GAME_TEST__;
        for (let i = 0; i < 1800; i++) {
          if (i % 60 === 0)
            t.setup_player({ hp: 100, weapons: ['flare', 'scattergun'], weapon: i % 600 < 300 ? 'flare' : 'scattergun', yaw: (k * 1800 + i) / 137 });
          if (i % 50 === 5) t.press('fire');
          if (i % 50 === 9) t.release('fire');
          if (i % 240 === 0) t.press('forward');
          if (i % 240 === 160) t.release('forward');
          t.tick(1);
          if (i % 6 === 0) t.render(1 / 10);
        }
      }, k);
      await count(`play ${Math.floor(k / 2)}:${k % 2 ? '30' : '00'}`);
    }
    // and out of it again: after the first play a few things stay that are kept for good (a gun's shaders); after the next one nothing more may
    await round();
    await count('after play ' + n);
  }
  await reportLock(page);
  console.log('page errors:', errors.length, errors.slice(0, 3).join(' | '));
} finally {
  await browser.close();
  await server.close();
}
if (args[0]) fs.writeFileSync(args[0], JSON.stringify(rows, null, 1));
process.exit(0);
