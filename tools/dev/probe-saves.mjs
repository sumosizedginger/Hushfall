// A ROBOT THAT TRIES TO LOSE ITS PROGRESS, with real keys and clicks on the running game: F5 in play, held, and on the pause page; a new game over an old one; a level
// played on its own; the page closed in the middle of a run. Every line it prints is a promise kept or broken; exit 1 if one is broken. ONE headless-Chrome job
// (AGENTS.md "Machine load"); the pointer lock is refused and counted (must be 0).
//   GPU=1 powershell -File tools/dev/low.ps1 <log> tools/dev/probe-saves.mjs
import { createServer } from 'vite';
import puppeteer from 'puppeteer';
import path from 'node:path';
import { refuseLock, reportLock } from './lockguard.mjs';
import { defaultSettings } from '../../src/game/settings.js';

const server = await createServer({
  root: path.resolve(import.meta.dirname, '../..'),
  logLevel: 'error',
  server: { port: 5800 + (process.pid % 90), strictPort: false, hmr: false },
});
await server.listen();
const browser = await puppeteer.launch({
    headless: true,
    args: process.env.GPU
      ? ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=d3d11']
      : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  }),
  page = await browser.newPage(),
  errors = [],
  asked = [];
let bad = 0;
const say = (ok, what) => {
  if (!ok) bad++;
  console.log((ok ? 'kept    ' : 'BROKEN  ') + what);
};
await refuseLock(page);
// Exercise the human-only close prompt while keeping the game's automation lock guard enabled during play.
await page.evaluateOnNewDocument(() => Object.defineProperty(navigator, 'webdriver', { get: () => !window.__testBeforeUnload }));
if (process.env.CHECK_POINTER_BINDINGS) {
  const settings = defaultSettings();
  for (const action of Object.keys(settings.bindings)) settings.bindings[action] = settings.bindings[action].filter((code) => code !== 'WheelUp');
  Object.assign(settings.bindings, { weaponLast: ['Mouse3'], photo: ['Mouse4'], bug: ['WheelUp'] });
  await page.evaluateOnNewDocument((settings) => {
    if (!localStorage.getItem('hushfall.settings')) localStorage.setItem('hushfall.settings', JSON.stringify(settings));
  }, settings);
}
page.on('pageerror', (e) => errors.push(String(e.message).slice(0, 300)));
page.on('dialog', (d) => (asked.push(d.type()), d.accept()));
await page.setViewport({ width: 1280, height: 720 });
const click = (id) => page.evaluate((i) => document.getElementById(i).click(), id),
  slot = (name) => page.evaluate((n) => localStorage.getItem('hushfall.save.' + n), name),
  mode = () => page.evaluate(() => window.__GAME_TEST__.state().mode),
  screen = () => page.evaluate(() => document.body.dataset.screen),
  alive = () => page.evaluate(() => window.__alive === true),
  wait = (ms) => new Promise((r) => setTimeout(r, ms)),
  playing = async () => {
    for (let i = 0; i < 120; i++) {
      if ((await screen()) === '' && (await mode()) === 'playing') return wait(400);
      if (['cinematic', 'epilogue'].includes(await mode())) await page.keyboard.press('Escape');
      await wait(250);
    }
    throw new Error('never came to play: ' + (await screen()) + ' ' + (await mode()));
  };
try {
  await page.goto(`http://localhost:${server.config.server.port}/?public`, { waitUntil: 'domcontentloaded', timeout: 0 });
  await page.waitForFunction('window.__GAME_TEST__ && window.__GAME_TEST__.ready', { timeout: 120000 });
  // (a hidden browser does not reload on F5 whatever the page says: so it is asked whether the game took every one of those keys away from the browser)
  await page.evaluate(() => {
    window.__alive = true;
    addEventListener('keydown', (e) => e.code === 'F5' && setTimeout(() => (window.__alive &&= e.defaultPrevented)), true);
  });
  await click('btn-easy');
  if (await page.evaluate(() => !document.getElementById('training-offer').classList.contains('hidden'))) await click('btn-offer-skip');
  await playing();
  await page.keyboard.press('F5');
  await wait(300);
  say((await alive()) && !!(await slot('quick')), 'F5 in play saves, and the page stays');
  for (let i = 0; i < 6; i++) await page.keyboard.down('F5'); // (held: the browser repeats it)
  await page.keyboard.up('F5');
  await wait(300);
  say(await alive(), 'F5 held down does not reload the page');
  await page.keyboard.press('KeyP');
  await wait(300);
  const before = await slot('quick');
  await wait(50);
  await page.keyboard.press('F5');
  await wait(300);
  say((await alive()) && (await screen()) === 'pause' && (await slot('quick')) !== before, 'F5 on the pause page saves, and the page stays');
  await click('btn-quit');
  await wait(300);
  const quick = await slot('quick'),
    auto = await slot('auto');
  await click('btn-hard');
  await wait(300);
  say(
    (await screen()) === 'title' &&
      (await page.evaluate(() => !document.getElementById('fresh-start').classList.contains('hidden'))) &&
      (await slot('auto')) === auto,
    'a new game asks before it takes the place of the old one: "' + (await page.evaluate(() => document.querySelector('#fresh-start p').textContent)) + '"',
  );
  await page.evaluate(() => document.querySelector('#fresh-start .back').click());
  const check = await page.evaluate(() => {
    const slot = 'hushfall.save.check';
    localStorage.setItem(slot, localStorage.getItem('hushfall.save.quick'));
    return localStorage.getItem(slot);
  });
  await click('btn-extras');
  await click('btn-training');
  await playing();
  await page.keyboard.press('F5');
  await wait(300);
  say(
    !!(await slot('training')) && (await slot('quick')) === quick && (await slot('auto')) === auto && (await slot('check')) === check,
    'training saves separately from the campaign',
  );
  // Isolate the rest of the checks from a training regression.
  await page.evaluate((previous) => localStorage.setItem('hushfall.save.quick', previous), quick);
  await page.keyboard.press('KeyP');
  await wait(300);
  await click('btn-quit');
  await wait(300);
  await click('btn-maps');
  await page.evaluate(() => document.querySelector('#maps-list button[data-replay=C1E1M01][data-diff=easy]').click());
  await playing();
  await page.keyboard.press('F5');
  await wait(300);
  say(
    !!(await slot('solo')) && (await slot('quick')) === quick && (await slot('auto')) === auto,
    'a level played on its own saves in a place of its own; the campaign is untouched',
  );
  await page.keyboard.press('F6');
  await playing();
  say(await alive(), 'and F6 brings that level back');
  await page.keyboard.press('KeyP');
  await wait(300);
  await click('btn-quit');
  await wait(300);
  await page.evaluate(() => document.getElementById('btn-continue').click());
  await playing();
  await page.keyboard.press('F5');
  await wait(300);
  say((await slot('quick')) !== quick, 'Continue is the campaign again');
  await page.evaluate(() => {
    const later = JSON.parse(localStorage.getItem('hushfall.save.quick'));
    later.world.tick += 1800;
    later.world.time += 30;
    localStorage.setItem('hushfall.save.check', JSON.stringify(later));
  });
  await page.keyboard.press('F6');
  await playing();
  say(!(await slot('check')), 'quick-loading before a checkpoint retires the abandoned checkpoint');
  await page.keyboard.press('KeyP');
  await page.evaluate(() => { window.__testBeforeUnload = true; });
  await reportLock(page);
  await page.reload({ waitUntil: 'domcontentloaded' });
  say(asked.includes('beforeunload'), 'the browser asks before it closes a run');
  await page.waitForFunction('window.__GAME_TEST__?.ready');
  await click('btn-hard');
  await click('btn-fresh');
  await playing();
  say(!(await slot('quick')) && !(await slot('check')), 'starting over retires the previous campaign quick save and checkpoint');
  if (process.env.CHECK_POINTER_BINDINGS) {
    const mouse = (name, button) => page.evaluate((type, button) => {
      document.getElementById('c').dispatchEvent(new MouseEvent(type, { bubbles: true, button }));
    }, name, button);
    await mouse('mousedown', 3);
    await wait(450);
    say(await page.evaluate(() => document.body.classList.contains('wheel-open')), 'holding a rebound mouse button opens the weapon wheel');
    await mouse('mouseup', 3);
    await mouse('mousedown', 4);
    say((await mode()) === 'photo', 'a rebound mouse button opens Photo Mode');
    if ((await mode()) === 'photo') await page.keyboard.press('Escape');
    await page.evaluate(() => document.getElementById('c').dispatchEvent(new WheelEvent('wheel', { bubbles: true, deltaY: -120 })));
    say(await page.evaluate(() => !document.getElementById('screen-bug').classList.contains('hidden')), 'a rebound scroll notch opens Report a Bug');
  }
} catch (e) {
  say(false, 'the robot stopped: ' + e.message);
}
say(errors.length === 0, 'no errors ' + JSON.stringify(errors));
await reportLock(page);
await browser.close();
await server.close();
process.exit(bad ? 1 : 0);
