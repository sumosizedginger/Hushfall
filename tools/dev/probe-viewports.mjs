// THE VIEWPORT MATRIX (PT-071, R21 stability): the game's own screens at the window sizes a player has, in the real page: does anything run past the
// edge (a panel wider than the window, a button below the fold of a screen that cannot scroll),
// do two boxes of the playing picture ever lie on one another when everything speaks at once (a radio message, a hint, a card, a prompt, three notes),
// and is the canvas the shape of the window. One headless-Chrome job (run it through tools/dev/low.ps1 with absolute paths; the pointer lock is
// refused before any page script runs and the count is printed: it must be 0).
// node tools/dev/probe-viewports.mjs <outFile.json> sizes: 800x600 1024x768 1280x720 1366x768 1600x900 1920x1080 2560x1440 3440x1440, and a portrait
// tablet 768x1024
import { createServer } from 'vite';
import puppeteer from 'puppeteer';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '../..'),
  outFile = path.resolve(process.argv[2] ?? 'viewports.json');
const SIZES = [
  [800, 600],
  [1024, 768],
  [1280, 720],
  [1366, 650], // (what a browser leaves of a 1366 x 768 laptop; and of the commonest one, 1920 x 1080 at 125%)
  [1536, 730],
  [1366, 768],
  [1600, 900],
  [1920, 1080],
  [2560, 1440],
  [3440, 1440],
  [768, 1024],
];
const SCREENS = ['title', 'pause', 'dead', 'record', 'credits', 'crash'];
const server = await createServer({ root, logLevel: 'error', server: { port: 5600 + (process.pid % 90), strictPort: false } });
await server.listen();
const port = server.config.server.port;
const browser = await puppeteer.launch({ headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage();
await page.evaluateOnNewDocument(() => {
  window.__lockCalls = 0;
  navigator.getGamepads = () => [null, null, null, null];
  Element.prototype.requestPointerLock = function () {
    window.__lockCalls++;
    return Promise.reject(new DOMException('refused by the tool', 'NotAllowedError'));
  };
});
const errors = [];
page.on('pageerror', (e) => errors.push('pageerror: ' + e));
page.on('console', (m) => {
  if (m.type() === 'error') errors.push('console: ' + m.text().slice(0, 200));
});
await page.setViewport({ width: 1280, height: 720 });
await page.goto(`http://localhost:${port}/`, { waitUntil: 'domcontentloaded', timeout: 0 });
await page.waitForFunction('window.__GAME_TEST__ && window.__GAME_TEST__.ready', { timeout: 180000 });

const result = { sizes: {}, errors, lockCalls: 0 };
for (const [w, h] of SIZES) {
  await page.setViewport({ width: w, height: h });
  const rows = {};
  for (const name of SCREENS) {
    const r = await page.evaluate(async (screen) => {
      try {
        window.__GAME_TEST__.showScreen(
          screen,
          screen === 'title'
            ? { canContinue: true }
            : screen === 'pause'
              ? { canLoad: true }
              : screen === 'dead'
                ? { canLoad: true }
                : screen === 'crash'
                  ? { text: 'x' }
                  : screen === 'record'
                    ? { view: [], counts: { all: 0, docs: 0 }, current: null, scenes: [] }
                    : {},
        );
      } catch (e) {
        return { error: String(e).slice(0, 120) };
      }
      await new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)));
      const el = document.getElementById('screen-' + screen);
      if (!el || el.classList.contains('hidden')) return { hidden: true };
      for (const d of el.querySelectorAll('details')) d.open = true; // the worst case: every fold open
      await new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)));
      const W = innerWidth,
        H = innerHeight,
        bad = [];
      const scrollable = (n) => {
        for (let p = n; p && p !== document.body; p = p.parentElement) {
          const oy = getComputedStyle(p).overflowY;
          if ((oy === 'auto' || oy === 'scroll') && p.scrollHeight > p.clientHeight) return true;
        }
        return false;
      };
      for (const n of el.querySelectorAll('button, input, select, h1, h2, .panel')) {
        const s = getComputedStyle(n);
        // (the level picker is a dev-build feature)
        if (s.display === 'none' || s.visibility === 'hidden' || n.closest('.hidden') || (n.id || '').startsWith('dev-') || n.closest('#dev-levels')) continue;
        const b = n.getBoundingClientRect();
        if (b.width === 0 || b.height === 0) continue;
        if (b.left < -1 || b.right > W + 1)
          bad.push(`${n.tagName.toLowerCase()}#${n.id || n.className || ''} runs past the side (${Math.round(b.left)}..${Math.round(b.right)} of ${W})`);
        else if ((b.top < -1 || b.bottom > H + 1) && !scrollable(n))
          bad.push(
            `${n.tagName.toLowerCase()}#${n.id || n.className || ''} is off the bottom or top and nothing scrolls (${Math.round(b.top)}..${Math.round(b.bottom)} of ${H})`,
          );
      }
      return { bad: bad.slice(0, 8), docScrollsSideways: document.documentElement.scrollWidth > W + 1 };
    }, name);
    rows[name] = r;
  }
  // the busiest moment of a level: every box that can be up together, with the longest words they carry
  rows.playing = await page.evaluate(async () => {
    const t = window.__GAME_TEST__,
      $ = (id) => document.getElementById(id);
    t.newGame('easy', 3, { mapId: 'C1E1M01' });
    t.clearOverlays();
    t.tick(2);
    t.render(1 / 60);
    const up = (id, html) => {
      $(id).classList.remove('hidden');
      if (html) $(id).innerHTML = html;
    };
    up(
      'comms',
      '<b>PILOT&#39;S LOG</b><span>They stopped running when the tone started, like they were called in to supper. The loft wall sounds hollow when you knock. Always did.</span>',
    );
    up('tips', 'A new gun. The bar at the bottom shows what you carry: 1 to 0 pick one, Q swaps back.');
    up('use-hint', '[E] open');
    up('captions', '<div>[bell, far]</div><div class="danger">[Tollbearer wakes, left]</div><div>[splash]</div>');
    $('toasts').innerHTML = '<div class="toast">Shotgun shells (+6) x2</div><div class="toast">New objective</div><div class="toast">Checkpoint</div>';
    $('pickup-card').innerHTML = '<i></i><div><b>Tidewarden scattergun</b><span>Key 2. A close burst; it empties fast.</span></div>';
    $('pickup-card').classList.add('show');
    await new Promise((ok) => setTimeout(ok, 500));
    const ids = ['objective', 'comms', 'tips', 'use-hint', 'captions', 'toasts', 'pickup-card', 'minimap', 'hud'],
      box = {},
      bad = [];
    for (const id of ids) {
      const s = getComputedStyle($(id)),
        b = $(id).getBoundingClientRect();
      if (s.display === 'none' || s.visibility === 'hidden' || s.opacity === '0' || !b.width || !b.height) continue;
      // (the bar at the bottom is as wide as the window; what counts is what stands in it)
      const kids =
        id === 'hud' || id === 'toasts' || id === 'captions'
          ? [...$(id).children].map((k) => k.getBoundingClientRect()).filter((k) => k.width && k.height)
          : [b];
      box[id] = kids;
      for (const k of kids) if (k.left < -1 || k.right > innerWidth + 1 || k.top < -1 || k.bottom > innerHeight + 1) bad.push(`${id} runs out of the picture`);
    }
    const meet = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1,
      names = Object.keys(box),
      r = innerHeight * 0.05,
      aim = { left: innerWidth / 2 - r, right: innerWidth / 2 + r, top: innerHeight / 2 - r, bottom: innerHeight / 2 + r };
    names.forEach((a, i) => {
      for (const b of names.slice(i + 1)) if (box[a].some((p) => box[b].some((q) => meet(p, q)))) bad.push(`${a} lies on ${b}`);
      if (box[a].some((p) => meet(p, aim))) bad.push(`${a} covers what you aim at`);
    });
    return { bad: [...new Set(bad)], up: names };
  });
  if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}/v${w}x${h}.png` });
  const canvas = await page.evaluate(() => {
    const c = document.querySelector('canvas');
    const b = c?.getBoundingClientRect();
    return b ? { w: Math.round(b.width), h: Math.round(b.height), cover: b.width >= innerWidth - 1 && b.height >= innerHeight - 1 } : null;
  });
  result.sizes[`${w}x${h}`] = { screens: rows, canvas };
}
result.lockCalls = await page.evaluate(() => window.__lockCalls);
const problems = [];
for (const [size, v] of Object.entries(result.sizes)) {
  if (v.canvas && !v.canvas.cover) problems.push(`${size}: the canvas does not cover the window (${v.canvas.w}x${v.canvas.h})`);
  for (const [name, r] of Object.entries(v.screens)) {
    if (r?.error) problems.push(`${size} ${name}: ${r.error}`);
    if (r?.docScrollsSideways) problems.push(`${size} ${name}: the page scrolls sideways`);
    for (const b of r?.bad ?? []) problems.push(`${size} ${name}: ${b}`);
  }
}
result.problems = problems;
fs.writeFileSync(outFile, JSON.stringify(result, null, 1));
console.log(
  `viewport matrix: ${SIZES.length} sizes x ${SCREENS.length + 1} screens, ${problems.length} problem(s), pointer-lock requests ${result.lockCalls}, page errors ${errors.length}`,
);
for (const p of problems.slice(0, 30)) console.log('  ' + p);
await browser.close();
await server.close();
