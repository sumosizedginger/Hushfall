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
    ignoreDefaultArgs: ['--hide-scrollbars'],
    args: process.env.GPU
      ? ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=d3d11']
      : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  }),
  page = await browser.newPage(),
  errors = [];
await refuseLock(page);
// Keep the live harbour, but never file the photographer's scripted runs as local playtest evidence.
await page.evaluateOnNewDocument(() => {
  Object.defineProperty(navigator, 'webdriver', { get: () => false });
  const fetchPage = window.fetch.bind(window);
  window.fetch = (url, options) => url === '/__bug'
    ? Promise.resolve(Response.json({ ok: true }))
    : fetchPage(url, options);
});
page.on('pageerror', (e) => errors.push(String(e.message).slice(0, 300)));
page.on('console', (m) => m.type() === 'error' && errors.push([m.text(), m.location().url].filter(Boolean).join(' ').slice(0, 300)));
await page.setViewport({ width, height, hasTouch: phone, isMobile: phone });
// PLAYED=1: somebody who has been here before (made-up runs on the levels that are out)
if (process.env.PLAYED)
  await page.evaluateOnNewDocument(() => {
    const run = (rank, time, secrets, ...done) => ({ rank, time, kills: 31, secrets, done: Object.fromEntries(done.map((k) => [k, true])) });
    localStorage.setItem(
      'hushfall.profile',
      JSON.stringify({
        version: 1,
        maps: {
          C1E1M01: {
            byDiff: { easy: run('S', 148, 2, 'allSecrets', 'allKills', 'underPar', 'gold'), hard: run('B', 271, 1, 'underPar') },
            docs: ['hut-log', 'net-loft'],
            secrets: ['net-loft', 'rope-store'],
          },
          C1E1M02: { byDiff: { easy: run('A', 324, 1, 'underPar') }, docs: ['bond', 'heavy', 'notice'], secrets: ['lost-property'] },
        },
      }),
    );
  });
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
const total = { enemies: 31, secrets: 2, items: 14 },
  shots = {
    shots: 511,
    accuracy: 47,
    guns: [
      { name: 'Rivet driver', shots: 462, accuracy: 44 },
      { name: 'Scattergun', shots: 37, accuracy: 72 },
      { name: 'Flare cannon', shots: 12, accuracy: 67 },
      { name: 'Boat hook', shots: 76, accuracy: 63, melee: true },
    ],
  },
  form = (more = {}) => ({
    mapName: 'Marrow Quay',
    difficulty: 'easy',
    stats: { kills: 31, secrets: 1, time: 266, damageTaken: 41, items: 9, drops: 11, total },
    pods: { of: 16, left: 0 },
    docs: { found: 2, total: 3 },
    best: 291,
    marks: ['Every creature', 'Under par'],
    card: { hurt: { name: 'Bellhand' }, lowest: 72, gun: { name: 'Scattergun', accuracy: 61 }, shots, attempts: 2, deaths: 1 },
    ride: { sent: 14, sky: 3 },
    par: 300,
    rank: 'A',
    score: 0.79,
    gain: 6,
    advice: 'Most of what you lost: a secret not found.',
    record: null,
    lean: null,
    progress: { salvage: 9, upgrades: { ammo: 1, armor: 0 }, records: {} },
    guns: ['flare', 'scattergun', 'rivet', 'carbine'],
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
  fresh: async () => (await SHOTS.pause(), await click('btn-quit'), await click('btn-play'), click('btn-easy')),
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
  dead: () => show('dead', { canLoad: true, canCheck: true, deathLine: 'Killed by a Bellhand after 4:12. Your first death on this level.' }),
  results: () => show('complete', form()),
  replay: () => show('complete', form({ replay: true, hasNext: false })),
  retry: () => show('complete', form({
    mapName: 'Customs Hall',
    hasNext: false,
    soon: { name: 'Fishmarket Rows', kept: false },
    carrySaveFailed: true,
    lockerNote: 'Progress could not be saved: browser storage is full.',
  })),
  soon: () =>
    show(
      'complete',
      form({
        mapName: 'Customs Hall',
        stats: { kills: 73, secrets: 2, time: 292, damageTaken: 46, items: 6, drops: 3, total: { enemies: 73, secrets: 2, items: 25 } },
        par: 600,
        pods: { of: 57, left: 3 },
        docs: { found: 7, total: 7 },
        best: 0,
        marks: ['Every secret', 'Under par', 'Gold time'],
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
        guns: ['flare', 'scattergun', 'rivet', 'carbine'],
        mods: [],
        ride: null,
      }),
    ),
};
process.stdout.write('');
for (const name of only.length
  ? only
  : Object.keys(SHOTS).sort((a, b) => ['pause', 'journal', 'card', 'fresh'].includes(a) - ['pause', 'journal', 'card', 'fresh'].includes(b))) {
  await SHOTS[name]();
  await sleep(name === 'title' ? 0 : 1500);
  await page.screenshot({ path: path.join(out, `${name}.png`) });
  const spill = await page.evaluate(() => {
    const p = document.querySelector('.screen:not(.hidden) .panel');
    return p ? `${p.scrollHeight} px of page in ${p.clientHeight}` : '';
  });
  console.log(name, spill);
  if (process.env.CHECK_LAYOUT) {
    const issue = await page.evaluate((name) => {
      const bounds = (id) => document.getElementById(id)?.getBoundingClientRect();
      if (name === 'card' && document.getElementById('turn-phone').offsetHeight &&
          [bounds('objective'), bounds('minimap')].some((rect) => rect.top < bounds('turn-phone').bottom)) return 'rotation banner overlaps the HUD';
      if (name === 'retry' && !(bounds('result-save-note')?.height > 0)) return 'the retry button has no visible save failure status';
      if (name === 'video' && innerWidth <= 480) {
        const tab = document.querySelector('.set-tab.on');
        if ([...tab.querySelectorAll('select')].some((select) => select.getBoundingClientRect().right > tab.getBoundingClientRect().right))
          return 'a video control crosses the right edge of the settings pane';
      }
      if (name === 'levels' && getComputedStyle(document.getElementById('maps-list')).scrollbarColor === 'auto')
        return 'the Levels scroller has no styled scroll cue';
      if (['pause', 'results', 'replay'].includes(name)) {
        const panel = document.querySelector('.screen:not(.hidden) .panel');
        if (panel?.scrollHeight > panel.clientHeight && getComputedStyle(panel).scrollbarColor === 'auto')
          return 'the panel scrolls without a styled scroll cue';
      }
      return '';
    }, name);
    if (issue) errors.push(issue);
  }
}
await reportLock(page);
console.log('errors', JSON.stringify(errors.slice(0, 6)));
await browser.close();
await server.close();
process.exit(errors.length ? 1 : 0);
