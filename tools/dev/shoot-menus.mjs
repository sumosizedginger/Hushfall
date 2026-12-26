// THE MENUS, AS A STRANGER GETS THEM: the title over the living harbour, its lists, the settings, the levels, the results form (three of them), the pages behind the
// pause key. Pictures only: what they say and whether they work is tests/menus.test.js. ONE headless-Chrome job (AGENTS.md "Machine load"); the pointer lock is
// refused and counted (must be 0).
//   GPU=1 powershell -File tools/dev/low.ps1 <log> tools/dev/shoot-menus.mjs <outDir> [name ...]      SIZE=1920x1080 (or 844x390, 390x844); names: see SHOTS;
//   FROM=C1E1M02 the title of somebody who stopped in that level (Continue, and that place behind it)
import { createServer } from 'vite';
import puppeteer from 'puppeteer';
import fs from 'node:fs';
import path from 'node:path';
import { refuseLock, reportLock } from './lockguard.mjs';

const root = path.resolve(import.meta.dirname, '../..'),
  [out = 'review/menus', ...only] = process.argv.slice(2),
  [width, height] = (process.env.SIZE ?? '1920x1080').split('x').map(Number),
  phone = Math.min(width, height) < 500,
  sleep = (ms) => new Promise((r) => setTimeout(r, ms));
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
  errors = [];
await refuseLock(page);
// (the game prepares nothing behind the title for a robot; these pictures are of what a person sees)
await page.evaluateOnNewDocument(() => Object.defineProperty(navigator, 'webdriver', { get: () => false }));
page.on('pageerror', (e) => errors.push(String(e.message).slice(0, 300)));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 300)));
await page.setViewport({ width, height, hasTouch: phone, isMobile: phone });
const t0 = Date.now();
const from = process.env.FROM,
  ready = () => page.waitForFunction('window.__GAME_TEST__ && window.__GAME_TEST__.ready', { timeout: 180000 });
await page.goto(`http://localhost:${server.config.server.port}/${from ? '' : '?public'}`, { waitUntil: 'domcontentloaded', timeout: 0 });
await ready();
if (from) {
  await page.evaluate((mapId) => (window.__GAME_TEST__.newGame('easy', 3, { mapId }), window.__GAME_TEST__.save()), from);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await ready();
}
await page.addStyleTag({ content: '#dev-levels{display:none!important}' });
const total = { enemies: 85, secrets: 2, items: 41 },
  form = (more = {}) => ({
    mapName: 'Marrow Quay',
    difficulty: 'easy',
    stats: { kills: 85, secrets: 1, time: 566, damageTaken: 104, items: 29, drops: 11, total },
    card: { hurt: { name: 'Bellhand' }, lowest: 72, gun: { name: 'Scattergun', accuracy: 61 }, attempts: 2, deaths: 1 },
    ride: { sent: 14, sky: 3 },
    par: 700,
    rank: 'A',
    score: 0.79,
    gain: 6,
    advice: 'Most of what you lost: a secret not found.',
    record: null,
    lean: null,
    progress: { salvage: 9, upgrades: { ammo: 1, armor: 0 }, records: {} },
    mods: ['choke'],
    hasNext: true,
    nextName: 'Customs Hall',
    outro: '',
    ...more,
  }),
  show = (name, data) => page.evaluate((n, d) => window.__GAME_TEST__.showScreen(n, d), name, data),
  click = (id) => page.evaluate((i) => document.getElementById(i).click(), id),
  title = (more = {}) => (from ? null : show('title', { canContinue: false, ...more })); // (somebody who comes back sees the real one)
/** name -> what is done before the picture is taken */
const SHOTS = {
  // (these two need a level under them)
  pause: async () => (await page.evaluate(() => (window.__GAME_TEST__.newGame('easy', 3, { mapId: 'C1E1M01' }), window.__GAME_TEST__.pause())), sleep(400)),
  journal: async () => (await SHOTS.pause(), click('btn-pause-journal')),
  card: () => page.evaluate(() => window.__GAME_TEST__.newGame('easy', 3, { mapId: 'C1E1M01' })),
  painting: () => title(),
  title: async () => {
    await title();
    await page.waitForFunction("document.body.classList.contains('harbour')", { timeout: 120000 });
    console.log('the harbour is up after', ((Date.now() - t0) / 1000).toFixed(1), 's');
    await sleep(2200);
  },
  chosen: async () => (await title(), page.focus('#btn-play')),
  play: async () => (await title(), await click('btn-play'), page.hover('#btn-hard')),
  offer: async () => (await title(), await click('btn-play'), click('btn-easy')),
  extras: async () => (await title(), click('btn-extras')),
  settings: async () => (await title(), click('btn-settings-title')),
  video: async () => (await title(), await click('btn-settings-title'), page.evaluate(() => document.querySelector('.set-tab-btn[data-tab=video]').click())),
  licences: async () => (await title(), click('btn-licences-title')),
  levels: async () => (await title(), click('btn-maps')),
  terms: async () => (await title(), click('btn-terms')),
  record: async () => (await title(), click('btn-record-title')),
  stats: async () => (await title(), click('btn-stats-title')),
  credits: async () => (await title(), await click('btn-credits-title'), sleep(5000)),
  loading: () => show('loading', { name: 'Customs Hall' }),
  dead: () => show('dead', { canLoad: true, canCheck: true, deathLine: 'Killed by a Bellhand after 4:12. Your first death on this level (attempt 1).' }),
  results: () => show('complete', form()),
  soon: () =>
    show(
      'complete',
      form({
        mapName: 'Customs Hall',
        rank: 'S',
        advice: '',
        gain: 12,
        hasNext: false,
        soon: { name: 'Fishmarket Rows', kept: true },
        lean: { items: 9 },
        ride: null,
        line: { n: 3 },
      }),
    ),
  saved: () => show('saved', { result: { ok: false, why: 'the disk is full' }, nextName: 'Customs Hall' }),
  ending: () => page.evaluate(() => window.__GAME_TEST__.setup_epilogue('tally', 1)),
  hard: () =>
    show(
      'complete',
      form({
        mapName: "The Lighthouse Keeper's Cellar",
        rank: 'C',
        difficulty: 'hard',
        gain: 0,
        record: { rank: 'B' },
        outro: 'The stair goes down further than the tide does.',
        mods: [],
        ride: null,
      }),
    ),
};
process.stdout.write('');
for (const name of only.length
  ? only
  : Object.keys(SHOTS).sort((a, b) => ['pause', 'journal', 'card'].includes(a) - ['pause', 'journal', 'card'].includes(b))) {
  await SHOTS[name]();
  await sleep(name === 'title' ? 0 : 1500);
  await page.screenshot({ path: path.join(out, `${name}.png`) });
  const spill = await page.evaluate(() => {
    const p = document.querySelector('.screen:not(.hidden) .panel');
    return p ? `${p.scrollHeight} px of page in ${p.clientHeight}` : '';
  });
  console.log(name, spill);
}
await reportLock(page);
console.log('errors', JSON.stringify(errors.slice(0, 6)));
await browser.close();
await server.close();
process.exit(errors.length ? 1 : 0);
