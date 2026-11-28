// One-off cost probe (2026-11-28): the browser check's real-time sample (map 6, Normal, walking forward 6 s, 1280x720) with the post pass's
// counter-change on (?sep=1, default) and off (?sep=0), SwiftShader unless GPU=1. Pointer lock refused before any page script (count printed, must be 0).
//   node tools/dev/probe-sep-cost.mjs
import { createServer } from 'vite';
import puppeteer from 'puppeteer';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '../..');
const server = await createServer({ root, logLevel: 'error', server: { port: 5233, strictPort: false } });
await server.listen();
const port = server.config.server.port;
const browser = await puppeteer.launch({
  headless: true,
  args: process.env.GPU ? ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=d3d11'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
const out = {};
try {
  for (const q of (process.env.ORDER ?? '0,1,0,1').split(',')) {
    const page = await browser.newPage();
    await page.evaluateOnNewDocument(() => {
      navigator.getGamepads = () => [null, null, null, null];
      window.__lockAsks = 0;
      Element.prototype.requestPointerLock = function () {
        window.__lockAsks++;
        return Promise.reject(new DOMException('refused by the tool', 'NotAllowedError'));
      };
    });
    await page.setViewport({ width: 1280, height: 720 });
    await page.goto(`http://localhost:${port}/?sep=${q}`, { waitUntil: 'domcontentloaded', timeout: 0 });
    await page.waitForFunction('window.__GAME_TEST__ && window.__GAME_TEST__.ready', { timeout: 120000 });
    const T = (code) => page.evaluate(`(() => { const t = window.__GAME_TEST__; ${code.includes(';') ? code + ';' : 'return ' + code + ';'} })()`);
    await T("t.newGame('normal', 6, { realtime: true })");
    await T("t.press('forward')");
    await new Promise((r) => setTimeout(r, 6000));
    const perf = await T('t.perf()');
    const lock = await page.evaluate('window.__lockAsks');
    (out['sep' + q] ??= []).push({ frames: perf.frames, avg: +perf.avgMs.toFixed(1), p95: +perf.p95Ms.toFixed(0), worst: +perf.worstMs.toFixed(0), lock });
    console.log('sep', q, JSON.stringify(out['sep' + q].at(-1)));
    await page.close();
  }
} finally {
  await browser.close();
  await server.close();
}
console.log(JSON.stringify(out));
