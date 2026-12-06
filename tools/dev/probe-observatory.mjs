// OBSERVATORY SCREEN PROBE: the first-run Terms + data-choice screen in a real (headless) Chrome, with the endpoint FAKE so nothing ever leaves this machine
// (every request to it is caught and counted by the page's interception; the live Worker is never contacted). Checks the words, the focus, that nothing is
// requested before an answer, that "I do not agree" keeps the player out, that "Agree and play" reaches the title and is remembered across a reload, and
// takes stills at a desktop and a phone-sized window into review/observatory/ (git-ignored; delete them when you have looked).
// One headless-Chrome job: run it through tools/dev/low.ps1 and only with the owner's named yes. The pointer lock is refused; the count must be 0.
//   node tools/dev/probe-observatory.mjs     -> JSON; exit code 1 when a check fails
import { createServer } from 'vite';
import puppeteer from 'puppeteer';
import fs from 'node:fs';
import path from 'node:path';
import { refuseLock, reportLock } from './lockguard.mjs';
const root = path.resolve(import.meta.dirname, '../..'),
  outDir = path.join(root, 'review', 'observatory'),
  FAKE = 'https://observatory.fake.invalid';
fs.mkdirSync(outDir, { recursive: true });
process.env.VITE_OBSERVATORY_URL = FAKE;
const port = 5287,
  server = await createServer({ root, logLevel: 'error', server: { port, strictPort: true } });
await server.listen();
const browser = await puppeteer.launch({
  headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
const out = { checks: [], errors: [], endpointRequests: [] },
  ok = (name, pass, detail = null) => out.checks.push({ name, pass: !!pass, ...(detail != null ? { detail } : {}) });
const page = await browser.newPage();
await refuseLock(page);
await page.setRequestInterception(true);
page.on('request', (r) => {
  if (r.url().startsWith(FAKE)) {
    out.endpointRequests.push(r.method() + ' ' + r.url().replace(FAKE, ''));
    r.respond({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"collection":true,"recordingSample":0}' });
  } else r.continue();
});
page.on('pageerror', (e) => out.errors.push(String(e)));
page.on('console', (m) => m.type() === 'error' && out.errors.push(m.text()));
const url = `http://localhost:${port}/`;
const shown = (id) => page.evaluate((i) => !document.getElementById(i).classList.contains('hidden'), id);
const visible = (sel) =>
  page.evaluate((s) => {
    const e = document.querySelector(s);
    if (!e) return false;
    const r = e.getBoundingClientRect(),
      cs = getComputedStyle(e);
    return cs.display !== 'none' && r.width > 0 && r.height > 0;
  }, sel);
const fitsWindow = () =>
  page.evaluate(() => {
    const p = document.getElementById('obs-panel').getBoundingClientRect();
    return { top: p.top, bottom: p.bottom, left: p.left, right: p.right, h: innerHeight, w: innerWidth, scrolls: document.getElementById('obs-panel').scrollHeight > document.getElementById('obs-panel').clientHeight };
  });

await page.setViewport({ width: 1280, height: 720 });
await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 0 });
await page.waitForFunction("!document.getElementById('screen-observatory').classList.contains('hidden')", { timeout: 120000 });
const text = await page.evaluate(() => document.getElementById('obs-panel').innerText);
ok('the first run shows the Terms and data screen, not the title', (await shown('screen-observatory')) && !(await shown('screen-title')));
ok('NO PERSONAL DATA IS COLLECTED is on the screen', text.includes('NO PERSONAL DATA IS COLLECTED'));
ok('the terms are there', /TERMS OF PLAY/i.test(text) && /free to play/.test(text));
ok('the never-collected list names the IP address', /IP address/.test(text));
ok('the focused element is the one-click Yes', (await page.evaluate(() => document.activeElement?.id)) === 'btn-obs-yes');
const inView = (id) => page.evaluate((i) => { const b = document.getElementById(i).getBoundingClientRect(); return b.top >= 0 && b.bottom <= innerHeight + 1; }, id);
ok('all three answers are visible AND on screen without scrolling (sticky bar)', (await inView('btn-obs-yes')) && (await inView('btn-obs-no')) && (await inView('btn-obs-decline')));
ok('the plain "Agree and play" (no data question) is hidden when the data question is shown', !(await visible('#btn-obs-agree')));
ok('NOTHING was requested from the endpoint before an answer', out.endpointRequests.length === 0, out.endpointRequests);
ok('nothing is stored before an answer', (await page.evaluate(() => [localStorage.getItem('hushfall.agreement'), localStorage.getItem('hushfall.observatory')])).every((v) => v === null));
await page.screenshot({ path: path.join(outDir, 'desktop-1280x720.png') });
const fit = await fitsWindow();
ok('desktop: the panel fits inside the window (or scrolls inside itself)', fit.top >= 0 && fit.bottom <= fit.h + 1, fit);

// a phone-sized window
await page.setViewport({ width: 390, height: 780, isMobile: true });
await new Promise((r) => setTimeout(r, 400));
await page.screenshot({ path: path.join(outDir, 'phone-390x780.png') });
const fitP = await fitsWindow();
ok('phone: the panel stays inside the window, and scrolls within itself if it is taller', fitP.left >= 0 && fitP.right <= fitP.w + 1 && fitP.top >= 0 && fitP.bottom <= fitP.h + 1, fitP);
await page.evaluate(() => (document.getElementById('obs-panel').scrollTop = 99999));
ok('phone: the answers stay on screen', (await inView('btn-obs-yes')) && (await inView('btn-obs-decline')));
await page.setViewport({ width: 1280, height: 720 });

// I do not agree
await page.click('#btn-obs-decline');
ok('"I do not agree" keeps the player on the screen with the explanation', (await shown('screen-observatory')) && !(await shown('screen-title')) && /cannot be played without agreeing/.test(await page.evaluate(() => document.getElementById('obs-declined').textContent)));
ok('declining stores nothing and requests nothing', out.endpointRequests.length === 0 && (await page.evaluate(() => localStorage.getItem('hushfall.agreement'))) === null);

// Agree, without sharing
await page.click('#btn-obs-no');
await page.waitForFunction("!document.getElementById('screen-title').classList.contains('hidden')", { timeout: 20000 });
const st1 = await page.evaluate(() => ({ a: JSON.parse(localStorage.getItem('hushfall.agreement')), o: JSON.parse(localStorage.getItem('hushfall.observatory')) }));
ok('"Agree and play, without sharing" reaches the title', await shown('screen-title'));
ok('the agreement is stored as a version and a day only', st1.a && Object.keys(st1.a).sort().join() === 'at,version', st1.a);
ok('the data choice is "decided, nothing granted, no random id"', st1.o?.decided === true && st1.o.consent.contributor === null && !Object.values(st1.o.consent.tiers).some(Boolean), st1.o);
await new Promise((r) => setTimeout(r, 1200));
ok('still nothing requested from the endpoint after a No', out.endpointRequests.length === 0, out.endpointRequests);
ok('the Settings row for sharing exists and is unchecked', await page.evaluate(() => document.getElementById('set-observatory').checked === false));

// the answer is remembered across a reload: no screen, straight to the title
await page.reload({ waitUntil: 'domcontentloaded' });
await page.waitForFunction("!document.getElementById('screen-title').classList.contains('hidden') || !document.getElementById('screen-observatory').classList.contains('hidden')", { timeout: 120000 });
ok('after a reload the title shows and the screen does not come back', (await shown('screen-title')) && !(await shown('screen-observatory')));

// a fresh profile, Yes
await page.evaluate(() => localStorage.clear());
await page.reload({ waitUntil: 'domcontentloaded' });
await page.waitForFunction("!document.getElementById('screen-observatory').classList.contains('hidden')", { timeout: 120000 });
await page.keyboard.press('Enter'); // the focused one-click answer
await page.waitForFunction("!document.getElementById('screen-title').classList.contains('hidden')", { timeout: 20000 });
const st2 = await page.evaluate(() => JSON.parse(localStorage.getItem('hushfall.observatory')));
ok('Enter on the focused button = "Agree and play, and share": basic granted, research and commercial not', st2?.consent.tiers.basic === true && !st2.consent.tiers.research && !st2.consent.tiers.commercial, st2?.consent.tiers);
ok('the random id is made and is not derived from anything readable', /^c_[0-9a-f]{16}$/.test(st2?.consent.contributor || ''));
ok('the Settings row now reads checked', await page.evaluate(() => document.getElementById('set-observatory').checked === true));
// Settings off: forgets
await page.evaluate(() => { const c = document.getElementById('set-observatory'); c.checked = false; c.dispatchEvent(new Event('change')); });
await new Promise((r) => setTimeout(r, 400));
const st3 = await page.evaluate(() => JSON.parse(localStorage.getItem('hushfall.observatory')));
ok('turning it off in Settings forgets the id and the grant', st3.consent.contributor === null && !st3.consent.tiers.basic, st3.consent);
ok('no page errors', out.errors.length === 0, out.errors.slice(0, 5));
await reportLock(page);
ok('the pointer lock was never requested', (await page.evaluate('window.__lockAsks')) === 0);
console.log(JSON.stringify(out, null, 1));
await browser.close();
await server.close();
process.exit(out.checks.every((c) => c.pass) ? 0 : 1);
