// the title's small print, the terms page and the data switch in the REAL page (a hidden Chrome, a FAKE endpoint: nothing is ever sent to the real one).
// It checks what node cannot: that the title is the first thing a new player sees, that nothing is requested or stored before a run ends, that a finished run
// sends one batch, and that the switch stops it and is remembered. Stills go to <outDir> (default review/observatory/, git-ignored; delete them after looking).
//   node tools/dev/probe-observatory.mjs [outDir]     -> JSON; exit code 1 when a check fails
/* global process, console, window, document, localStorage, setTimeout, Event, URL */
import { createServer } from 'vite';
import puppeteer from 'puppeteer';
import fs from 'node:fs';
import path from 'node:path';
import { refuseLock, reportLock } from './lockguard.mjs';

const root = path.resolve(import.meta.dirname, '..', '..'),
  outDir = path.resolve(process.argv[2] ?? path.join(root, 'review', 'observatory')),
  FAKE = 'https://observatory.fake.invalid',
  port = 5287;
fs.mkdirSync(outDir, { recursive: true });
setTimeout(() => process.exit(3), 8 * 60000);
process.env.VITE_OBSERVATORY_URL = FAKE;
const server = await createServer({ root, logLevel: 'error', server: { port, strictPort: true, hmr: false } });
await server.listen();
const gpu = process.env.GPU ? ['--enable-gpu', '--use-angle=d3d11'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
const browser = await puppeteer.launch({ headless: true, args: ['--ignore-gpu-blocklist', '--mute-audio', ...gpu] });
const out = { checks: [], errors: [], sent: [] },
  ok = (name, pass, detail = null) => out.checks.push({ name, pass: !!pass, ...(detail != null ? { detail } : {}) }),
  wait = (ms) => new Promise((r) => setTimeout(r, ms));
const page = await browser.newPage();
await refuseLock(page);
await page.setRequestInterception(true);
page.on('request', (r) => {
  if (!r.url().startsWith(FAKE)) return r.continue();
  if (r.method() !== 'OPTIONS') out.sent.push(r.method() + ' ' + new URL(r.url()).pathname);
  const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
  r.respond({ status: 200, contentType: 'application/json', headers, body: '{"ok":true,"collection":true,"recordingSample":0}' });
});
page.on('pageerror', (e) => out.errors.push(String(e)));
page.on('console', (m) => m.type() === 'error' && out.errors.push(m.text()));
const screen = () => page.evaluate(() => document.body.dataset.screen),
  text = (id) => page.evaluate((i) => document.getElementById(i).innerText, id),
  stored = () => page.evaluate(() => localStorage.getItem('hushfall.observatory')),
  shot = (n) => page.screenshot({ path: path.join(outDir, n + '.png') }),
  batches = () => out.sent.filter((s) => s === 'POST /v1/batch').length;
const inView = (id) =>
  page.evaluate((i) => {
    const b = document.getElementById(i).getBoundingClientRect();
    return b.height > 0 && b.top >= 0 && b.bottom <= window.innerHeight + 1;
  }, id);
const open = async () => {
  await page.goto(`http://localhost:${port}/`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction('window.__GAME_TEST__ && window.__GAME_TEST__.ready && document.body.dataset.screen', { timeout: 120000 });
  await wait(1500);
};
/** start a level and leave it again: a run that ended */
const run = async () => {
  await page.evaluate(() => window.__GAME_TEST__.newGame('easy', 3, { mapId: 'C1E1M01', realtime: true }));
  await page.waitForFunction('document.body.dataset.screen === ""', { timeout: 90000 });
  await wait(1500);
  await page.evaluate(() => document.getElementById('btn-quit').click());
  await wait(1500);
};
try {
  await page.setViewport({ width: 1280, height: 720 });
  await open();
  ok('a new player sees the title first', (await screen()) === 'title', await screen());
  const line = await text('small-print');
  ok(
    'the small print names the terms and the data, on screen without scrolling',
    /accept the terms/.test(line) && /anonymous play data/.test(line) && (await inView('small-print')),
    line,
  );
  ok('nothing is requested or stored by opening the page', out.sent.length === 0 && (await stored()) === null, [...out.sent]);
  await shot('1-title');
  await page.click('#btn-terms');
  ok('the terms page opens, with Back in view', (await screen()) === 'terms' && (await inView('btn-terms-back')));
  ok('its switch is on', await page.evaluate(() => document.getElementById('terms-share').checked));
  await shot('2-terms');
  await page.setViewport({ width: 390, height: 780 });
  await wait(300);
  await shot('3-terms-phone');
  await page.click('#btn-terms-back');
  await wait(300);
  ok('phone: Back reaches the title and the small print is in view', (await screen()) === 'title' && (await inView('small-print')));
  await shot('4-title-phone');
  await page.setViewport({ width: 1280, height: 720 });
  await run();
  ok('one finished run sends one batch, and stores nothing', batches() === 1 && (await stored()) === null, out.sent);
  await page.evaluate(() => {
    const c = document.getElementById('terms-share');
    c.checked = false;
    c.dispatchEvent(new Event('change'));
  });
  await wait(300);
  ok(
    'switched off: remembered, and the settings and the small print say so',
    (await stored()) === '{"share":false}' &&
      /off/.test(await text('small-print')) &&
      !(await page.evaluate(() => document.getElementById('set-observatory').checked)),
    await text('small-print'),
  );
  const before = out.sent.length;
  await run();
  await open();
  await run();
  ok('off means off: two more runs and a reload send nothing at all', out.sent.length === before, out.sent.slice(before));
} catch (e) {
  out.errors.push('SCRIPT ' + e.message);
}
ok('no page errors', out.errors.length === 0, out.errors.slice(0, 5));
await reportLock(page);
ok('the pointer lock was never requested', (await page.evaluate('window.__lockAsks')) === 0);
console.log(JSON.stringify(out, null, 1));
await browser.close();
await server.close();
process.exit(out.checks.every((c) => c.pass) ? 0 : 1);
