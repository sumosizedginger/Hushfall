// A HAND ON THE MENUS: real key presses, a real mouse and Escape, on the page as a stranger gets it. Every word leads somewhere and every page back to where it was
// opened from; nothing moves under a pointer; the level starts from the view that stood behind the title, with the player's own eyes; and what the living title costs.
// Prints PASS / FAIL lines, exits 1 on a FAIL. ONE headless-Chrome job (AGENTS.md "Machine load"); the pointer lock is refused and counted (must be 0).
//   GPU=1 powershell -File tools/dev/low.ps1 <log> tools/dev/probe-menus.mjs
import fs from 'node:fs';
import { createServer } from 'vite';
import puppeteer from 'puppeteer';
import path from 'node:path';
import { refuseLock, reportLock } from './lockguard.mjs';

const root = path.resolve(import.meta.dirname, '../..'),
  sleep = (ms) => new Promise((r) => setTimeout(r, ms)),
  server = await createServer({ root, logLevel: 'error', server: { port: 5900 + (process.pid % 90), strictPort: false, hmr: false } });
await server.listen();
const browser = await puppeteer.launch({
    headless: true,
    args: process.env.GPU
      ? ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=d3d11']
      : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  }),
  page = await browser.newPage(),
  errors = [];
let bad = 0;
if (process.argv[2]) fs.mkdirSync(process.argv[2], { recursive: true });
const check = (what, ok, saw = '') => {
  if (!ok) bad++;
  console.log(ok ? 'PASS' : 'FAIL', what, ok ? '' : saw);
};
await refuseLock(page);
// a robot is shown no harbour (main.js lookAhead), so it says it is a person until that stands; then it owns up, and the game never asks a robot for the mouse
await page.evaluateOnNewDocument(() => Object.defineProperty(navigator, 'webdriver', { get: () => !!window.__ownUp }));
page.on('pageerror', (e) => errors.push(String(e.message).slice(0, 300)));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 300)));
await page.setViewport({ width: 1600, height: 900 });
await page.goto(`http://localhost:${server.config.server.port}/?public`, { waitUntil: 'domcontentloaded', timeout: 0 });
await page.waitForFunction('window.__GAME_TEST__ && window.__GAME_TEST__.ready', { timeout: 120000 });
const on = () => page.evaluate(() => document.activeElement?.id || document.activeElement?.textContent?.trim() || ''),
  screen = () => page.evaluate(() => document.querySelector('.screen:not(.hidden)')?.id ?? 'none'),
  list = () => page.evaluate(() => [...document.querySelectorAll('#screen-title .signs')].find((e) => !e.classList.contains('hidden'))?.id),
  key = async (...ks) => {
    for (const k of ks) (await page.keyboard.press(k), await sleep(120));
  },
  mode = () => page.evaluate(() => window.__GAME_TEST__.state().mode);
try {
  await page.waitForFunction("document.body.classList.contains('harbour')", { timeout: 60000 });
  await page.evaluate(() => ((window.__ownUp = true), (document.getElementById('dev-levels').style.display = 'none')));
  // ---- keys
  await key('ArrowDown');
  check('the first arrow lands on the first word', (await on()) === 'btn-play', await on());
  await key('ArrowDown', 'ArrowDown');
  check('down, down: Settings', (await on()) === 'btn-settings-title', await on());
  await key('Enter');
  check('Enter opens it', (await screen()) === 'screen-settings', await screen());
  await key('Escape');
  check(
    'Esc goes back to the word it was opened from',
    (await screen()) === 'screen-title' && (await on()) === 'btn-settings-title',
    `${await screen()} ${await on()}`,
  );
  await key('ArrowDown', 'Enter');
  check('Extras is a list of its own', (await list()) === 'tm-extras', await list());
  await page.click('#btn-licences-title');
  await sleep(150);
  check('the licences open', (await screen()) === 'screen-licences');
  await page.click('#btn-licences-back');
  await sleep(150);
  check('and go back to Extras, not to the start', (await list()) === 'tm-extras' && (await on()) === 'btn-licences-title', `${await list()} ${await on()}`);
  await key('Escape');
  check('Esc leaves Extras', (await list()) === 'tm-main', await list());
  for (const [id, to, back] of [
    ['btn-maps', 'screen-maps', 'Escape'],
    ['btn-terms', 'screen-terms', 'Escape'],
  ]) {
    await page.click('#' + id);
    await sleep(200);
    check(`${id} opens ${to}`, (await screen()) === to, await screen());
    await key(back);
    check('and Esc leaves it', (await screen()) === 'screen-title', await screen());
  }
  // ---- the mouse on the difficulties
  await page.click('#btn-play');
  await sleep(200);
  const spots = () =>
      page.evaluate(() =>
        [...document.querySelectorAll('#tm-play button, #btn-terms')].map((b) => Math.round(b.getBoundingClientRect().top * 10) / 10).join(' '),
      ),
    lit = () => page.evaluate(() => [...document.querySelectorAll('#tm-play button')].filter((b) => getComputedStyle(b).backgroundImage !== 'none').length),
    rest = await spots();
  for (const d of ['easy', 'normal', 'hard']) {
    await page.hover('#btn-' + d);
    await sleep(150);
    check(
      `pointing at ${d}: nothing moves, one word is lit`,
      (await spots()) === rest && (await lit()) === 1,
      `${rest} -> ${await spots()}, ${await lit()} lit`,
    );
  }
  // ---- what it costs
  const cost = await page.evaluate(
    () =>
      new Promise((ok) => {
        const at = [];
        const f = (t) => (
          at.push(t),
          at.length < 240
            ? requestAnimationFrame(f)
            : ok(
                at
                  .slice(1)
                  .map((v, i) => v - at[i])
                  .sort((a, b) => a - b),
              )
        );
        requestAnimationFrame(f);
      }),
  );
  console.log(`the title: a frame every ${cost[cost.length >> 1].toFixed(1)} ms (half of them), slowest ${cost.at(-1).toFixed(1)} ms`);
  // ---- into the level and back
  await page.click('#btn-easy');
  await sleep(200);
  check('a new player is offered the training yard', (await list()) === 'training-offer', await list());
  await page.click('#btn-offer-skip');
  for (let i = 0; i < 40 && (await mode()) !== 'playing'; i++) {
    if ((await mode()) === 'epilogue') await key('Escape');
    await sleep(250);
  }
  check('the level starts', (await mode()) === 'playing', await mode());
  check('the painting and the harbour are both gone from the page', !(await page.evaluate(() => document.body.classList.contains('harbour'))));
  await sleep(1500);
  if (process.argv[2]) await page.screenshot({ path: path.join(process.argv[2], 'walk-level.png') });
  await key('Escape');
  check('Esc pauses', (await mode()) === 'paused' && (await screen()) === 'screen-pause', `${await mode()} ${await screen()}`);
  await page.click('#btn-settings');
  await sleep(200);
  check('settings from the pause menu', (await screen()) === 'screen-settings');
  await key('Escape');
  check(
    'Esc goes back to the pause menu, not into the game',
    (await screen()) === 'screen-pause' && (await mode()) === 'paused' && (await on()) === 'btn-settings',
    `${await screen()} ${await mode()} ${await on()}`,
  );
  await page.click('#btn-quit');
  await sleep(600);
  check(
    'quit: the title, on its first list, with Continue',
    (await screen()) === 'screen-title' &&
      (await list()) === 'tm-main' &&
      (await page.evaluate(() => document.getElementById('btn-continue').offsetParent !== null)),
    `${await screen()} ${await list()}`,
  );
  check(
    'Continue says where',
    (await page.evaluate(() => document.getElementById('continue-where').textContent)).includes('Marrow Quay'),
    await page.evaluate(() => document.getElementById('continue-where').textContent),
  );
  if (process.argv[2]) await page.screenshot({ path: path.join(process.argv[2], 'walk-back.png') });
} catch (e) {
  bad++;
  console.log('FAIL the walk stopped:', String(e.message).slice(0, 300));
}
check('nothing went wrong on the page', errors.length === 0, errors.join(' | '));
await reportLock(page);
await browser.close();
await server.close();
process.exit(bad ? 1 : 0);
