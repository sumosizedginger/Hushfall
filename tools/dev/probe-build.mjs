// WHAT A STRANGER WAITS FOR (2026-12-23): the finished build in dist/, not the development page, opened by a browser that has never seen the game, at three
// speeds of connection. Prints when the title can be read, how much was fetched by then and in all, and how long the button takes: from the click on a
// difficulty to the opening picture, and from skipping that to the level. Run `npm run build` first; through tools/dev/low.ps1 on a free machine; about a minute.
//   GPU=1 node tools/dev/probe-build.mjs <out.json> [--fast] [--hurry]      (--hurry: somebody who presses at once, half a second after the title)
import puppeteer from 'puppeteer';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { makeServer } from './serve-dist.mjs';
import { refuseLock, reportLock } from './lockguard.mjs';

const only = process.argv.includes('--fast'), // (this computer's own speed alone)
  LINES = { 'this computer': null, 'home (50 Mbit/s)': [50, 20], 'phone (10 Mbit/s)': [10, 60] },
  READ = process.argv.includes('--hurry') ? 500 : 8000, // ms somebody looks at the title before they press
  OUT = process.argv[2],
  server = makeServer(),
  out = {};
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
try {
  for (const [name, line] of Object.entries(LINES)) {
    if (only && line) continue;
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hush-build-')),
      browser = await puppeteer.launch({
        headless: true,
        userDataDir: dir,
        args: [
          ...(process.env.GPU ? ['--enable-gpu', '--use-angle=d3d11'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']),
          '--ignore-gpu-blocklist',
          '--mute-audio',
        ],
      });
    try {
      const page = await browser.newPage(),
        errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await refuseLock(page);
      await page.setViewport({ width: 1920, height: 1080 });
      // the game builds the next level behind the title for a person, not for a script: while a menu is up it takes this browser for a person's. From the
      // loading page on it knows better, so it never asks for the mouse
      await page.evaluateOnNewDocument(() => {
        Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => ['loading', ''].includes(document.body?.dataset.screen ?? 'title') });
        window.__at = {};
        const look = () => {
          const s = document.body?.dataset.screen;
          if (s && !(s in window.__at)) window.__at[s] = performance.now();
          requestAnimationFrame(look);
        };
        requestAnimationFrame(look);
      });
      const cdp = await page.createCDPSession();
      let bytes = 0;
      await cdp.send('Network.enable');
      cdp.on('Network.loadingFinished', (e) => (bytes += e.encodedDataLength));
      if (line)
        await cdp.send('Network.emulateNetworkConditions', {
          offline: false,
          latency: line[1],
          downloadThroughput: (line[0] * 1e6) / 8,
          uploadThroughput: 1e6,
        });
      await page.goto(`http://127.0.0.1:${server.address().port}/`, { waitUntil: 'domcontentloaded', timeout: 90000 });
      await page.waitForFunction('window.__at.title || window.__at.observatory', { timeout: 90000 });
      const r = (out[name] = { title: await page.evaluate(() => Math.round(Math.min(...Object.values(window.__at)))), titleMB: +(bytes / 1e6).toFixed(1) });
      await new Promise((ok) => setTimeout(ok, READ));
      r.allMB = +(bytes / 1e6).toFixed(1);
      r.start = await page.evaluate(
        () =>
          new Promise((ok) => {
            const screen = () => document.body.dataset.screen,
              key = (type) => window.dispatchEvent(new KeyboardEvent(type, { code: 'Escape', key: 'Escape', bubbles: true }));
            document.getElementById('btn-easy').click();
            if (!document.getElementById('training-offer').classList.contains('hidden')) document.getElementById('btn-offer-skip').click();
            const r = { picture: null, level: null, longest: 0 };
            let from = performance.now(), // since the press: first the opening picture a new player gets, then (skipped after a second) the level
              last = from,
              skipped = false;
            const turn = () => {
              const now = performance.now();
              if (screen() === 'ending') {
                r.picture ??= Math.round(now - from);
                if (!skipped && now - from > 1000) {
                  skipped = true;
                  from = last = now;
                  key('keydown');
                  key('keyup');
                }
              } else if (skipped && !screen()) {
                // (no page over it any more: the loading page does not count as the level)
                r.level ??= Math.round(now - from);
                if (now - from - r.level > 200) r.longest = Math.max(r.longest, Math.round(now - last)); // the longest frame once it runs
              }
              last = now;
              if (r.level !== null && now - from - r.level > 3000) ok(r);
              else if (now - from > 40000) ok(r);
              else requestAnimationFrame(turn);
            };
            requestAnimationFrame(turn);
          }),
      );
      r.errors = errors;
      if (OUT) await page.screenshot({ path: OUT.replace(/\.json$/, `-${Object.keys(out).length}.png`) });
      await reportLock(page);
    } finally {
      await browser.close();
      fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
    }
  }
} finally {
  server.close();
}
if (OUT) fs.writeFileSync(OUT, JSON.stringify(out, null, 1));
for (const [name, r] of Object.entries(out))
  console.log(
    `${name}: title at ${r.title} ms (${r.titleMB} MB), ${r.allMB} MB in all; opening picture ${r.start.picture} ms after the button, the level itself ${r.start.level} ms after that is skipped, longest frame in its first 3 s ${r.start.longest} ms; errors ${r.errors.length}`,
  );
process.exit(0);
