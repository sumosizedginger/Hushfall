// WHAT MAKES ONE FRAME SLOW (2026-12-24). The route bot plays a level in the real game at the screen's own pace; every frame is timed, and what the page asked of the
// card during it is counted: shaders made and waited for, pictures and shapes sent, bytes; the heap before and after (a drop = the collector ran). The slowest frames
// are printed with their cause, so a hitch is a fact with a name and not a feeling. One hidden Chrome, lock refused and counted (must be 0).
//   GPU=1 powershell -File tools/dev/low.ps1 <out.txt> tools/dev/probe-hitch.mjs <ID> [seconds, 90] [difficulty, easy]
/* global process, console, window, performance, WebGL2RenderingContext, setTimeout */
import { createServer } from 'vite';
import puppeteer from 'puppeteer';
import fs from 'node:fs';
import path from 'node:path';
import { refuseLock, reportLock } from './lockguard.mjs';

const root = path.resolve(import.meta.dirname, '../..'),
  [id = 'C1E1M01', secs = '90', difficulty = 'easy'] = process.argv.slice(2),
  route = JSON.parse(fs.readFileSync(path.join(root, `routes/${id}.main.route.json`), 'utf8'));
setTimeout(() => process.exit(3), 9 * 60000);
const server = await createServer({ root, logLevel: 'error', server: { port: 5300 + (process.pid % 90), hmr: false } });
await server.listen();
const browser = await puppeteer.launch({
  headless: true,
  args: [
    '--ignore-gpu-blocklist',
    '--enable-gpu',
    '--use-angle=d3d11',
    '--mute-audio',
    '--enable-precise-memory-info',
    '--autoplay-policy=no-user-gesture-required',
  ],
});
const page = await browser.newPage(),
  errors = [];
await refuseLock(page);
await page.setViewport({ width: 1280, height: 720 });
page.on('pageerror', (e) => errors.push(String(e)));
await page.evaluateOnNewDocument(() => {
  const n = (window.__gl = {}),
    P = WebGL2RenderingContext.prototype,
    wrap = (names, key, size) => {
      for (const f of names) {
        const was = P[f];
        P[f] = function (...a) {
          const t = performance.now(),
            r = was.apply(this, a),
            o = (n[key] ??= { n: 0, ms: 0, kb: 0 });
          o.n++;
          o.ms += performance.now() - t;
          if (size) o.kb += (size(a) || 0) / 1024;
          return r;
        };
      }
    };
  // the game's own frame: every callback the page asked for, timed
  const ask = window.requestAnimationFrame.bind(window);
  window.__ask = ask;
  window.__page = 0;
  window.requestAnimationFrame = (f) =>
    ask((now) => {
      const t = performance.now();
      f(now);
      window.__page += performance.now() - t;
    });
  wrap(['linkProgram', 'compileShader'], 'shader');
  wrap(['getProgramParameter', 'getProgramInfoLog', 'getShaderInfoLog', 'getShaderParameter'], 'wait');
  wrap(['texImage2D', 'texSubImage2D', 'texImage3D', 'texStorage2D', 'generateMipmap'], 'picture');
  wrap(['bufferData', 'bufferSubData'], 'shape', (a) =>
    a.length === 5 ? a[4] * (a[2].BYTES_PER_ELEMENT ?? 1) : (a[a.length === 3 && typeof a[1] === 'number' ? 2 : 1]?.byteLength ?? 0),
  );
  wrap(['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'multiDrawElementsWEBGL'], 'draw');
});
await page.goto(`http://localhost:${server.config.server.port}/`, { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForFunction('window.__GAME_TEST__ && window.__GAME_TEST__.ready', { timeout: 120000 });
await page.evaluate((id, d) => window.__GAME_TEST__.newGame(d, 1, { mapId: id, realtime: true }), id, difficulty);
await page.waitForFunction('document.body.dataset.screen === ""', { timeout: 60000 });
const cdp = await page.createCDPSession(),
  HEAP = { samplingInterval: 8192, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true };
await cdp.send('HeapProfiler.startSampling', HEAP);
await cdp.send('Profiler.enable');
await cdp.send('Profiler.setSamplingInterval', { interval: 500 });
await cdp.send('Profiler.start');
const res = await page.evaluate(
  async (route, secs) => {
    const t = window.__GAME_TEST__,
      out = [];
    t.realtime(false);
    t.startBot(route);
    const V = t.view(),
      heard = V.handleEvents,
      R = V.renderer,
      had = new Set(R.info.programs),
      // which things wear the shaders that were not there a frame ago
      late = () => {
        const fresh = R.info.programs.filter((p) => !had.has(p));
        if (!fresh.length) return [];
        const by = new Map();
        for (const [name, sc] of [
          ['level', V.scene],
          ['gun', V.weaponScene],
          ['post', V.post.scene],
        ])
          sc.traverse((o) => {
            for (const m of [o.material].flat())
              if (m && fresh.includes(R.properties.get(m).currentProgram)) {
                let q = o,
                  way = '';
                for (; q; q = q.parent) if (q.name) way = q.name + '/' + way;
                by.set(
                  R.properties.get(m).currentProgram,
                  `${name}:${way}${m.type}${o.isInstancedMesh ? '(many)' : ''}#${m.color?.getHexString?.() ?? ''}${m.name ?? ''} ${o.geometry?.type}`,
                );
              }
          });
        // (and what sets it apart from the nearest one there was: three.js names a shader by all that went into it)
        const apart = (p) => {
          const k = String(p.cacheKey).split(',');
          let best = null;
          for (const o of had) {
            const j = String(o.cacheKey).split(','),
              d = k.map((v, i) => (v === j[i] ? '' : `${i}:${String(j[i]).slice(0, 40)}>${v.slice(0, 40)}`)).filter(Boolean);
            if (!best || d.length < best.length) best = d;
          }
          return `{${best?.slice(0, 5).join(' ')}}`;
        };
        const list = fresh.map((p) => 'LATE ' + (by.get(p) ?? p.name + '?') + apart(p));
        for (const p of fresh) had.add(p);
        return list;
      };
    let said = [],
      view = 0;
    V.handleEvents = function (ev) {
      const at = performance.now();
      for (const e of ev) said.push(e.type);
      heard.call(this, ev);
      view += performance.now() - at;
    };
    const T0 = performance.now(),
      frame = () => new Promise((ok) => window.__ask(ok));
    let last = T0,
      heap = performance.memory.usedJSHeapSize,
      sim = 0,
      state = 'ok';
    while (performance.now() - T0 < secs * 1000 && state === 'ok') {
      await frame(); // what the last frame did is all there now: the bot's step, then the game's own picture
      const at = performance.now(),
        h = performance.memory.usedJSHeapSize;
      out.push({
        t: at - T0,
        gap: at - last,
        sim,
        view,
        draw: window.__page,
        heap: (h - heap) / 1e6,
        gl: JSON.parse(JSON.stringify(window.__gl)),
        said: [...said, ...late()],
      });
      last = at;
      heap = h;
      said = [];
      view = window.__page = 0;
      for (const k in window.__gl) window.__gl[k] = { n: 0, ms: 0, kb: 0 };
      state = t.perfStep(false);
      sim = performance.now() - at;
    }
    return { out, end: state, pos: t.state().player };
  },
  route,
  +secs,
);
const { profile: made } = await cdp.send('HeapProfiler.stopSampling'),
  { profile: spent } = await cdp.send('Profiler.stop');
const f = res.out.slice(30),
  q = (k, p) => {
    const a = f.map((x) => (typeof k === 'function' ? k(x) : x[k])).sort((x, y) => x - y);
    return a[Math.min(a.length - 1, Math.floor(a.length * p))].toFixed(1);
  },
  work = (x) => x.sim + x.draw;
console.log(`${id} ${difficulty}: ${f.length} frames, ended ${res.end}`);
for (const [n, k] of [
  ['between two frames', 'gap'],
  ['the rules, sound and sparks', 'sim'],
  ['of that the view', 'view'],
  ['drawing (the processor part)', 'draw'],
  ['both', work],
])
  console.log(n.padEnd(30), 'half', q(k, 0.5), ' 95%', q(k, 0.95), ' 99%', q(k, 0.99), ' 99.9%', q(k, 0.999), ' worst', q(k, 1), 'ms');
console.log(
  'frames over 20 ms apart:',
  f.filter((x) => x.gap > 20).length,
  ' work over 8 ms:',
  f.filter((x) => work(x) > 8).length,
  ' over 16 ms:',
  f.filter((x) => work(x) > 16).length,
);
const line = (x) =>
  `${(x.t / 1000).toFixed(2)}s gap ${x.gap.toFixed(1)} rules ${x.sim.toFixed(1)} (view ${x.view.toFixed(1)}) draw ${x.draw.toFixed(1)} heap ${x.heap.toFixed(1)}MB ` +
  ['shader', 'wait', 'picture', 'shape', 'draw']
    .filter((k) => x.gl[k]?.n)
    .map((k) => `${k} ${x.gl[k].n}/${x.gl[k].ms.toFixed(1)}ms${x.gl[k].kb > 1 ? '/' + Math.round(x.gl[k].kb) + 'KB' : ''}`)
    .join(', ') +
  (x.said.length ? ' [' + [...new Set(x.said)].join(' ') + ']' : '');
console.log('THE SLOWEST WORK');
for (const x of [...f].sort((a, b) => work(b) - work(a)).slice(0, 25)) console.log(' ', line(x));
console.log('SHADERS MADE DURING PLAY');
for (const x of f.filter((y) => y.gl.shader?.n).slice(0, 40)) console.log(' ', line(x));
// who makes the garbage, and who takes the time: a function by itself, and with all it calls
const place = (c) => `${c.functionName || '(nameless)'} ${c.url.split('/').pop().split('?')[0]}:${c.lineNumber + 1}`,
  table = (title, self, all, unit, per) => {
    const top = (m) => [...m].sort((a, b) => b[1] - a[1]).slice(0, 26);
    const a = top(self),
      b = top(all);
    console.log(title);
    a.forEach((x, i) => console.log(' ', (x[1] / per).toFixed(2).padStart(7), unit, x[0].padEnd(58), (b[i][1] / per).toFixed(2).padStart(7), unit, b[i][0]));
  };
const bump = (m, k, v) => m.set(k, (m.get(k) ?? 0) + v);
{
  const self = new Map(),
    all = new Map(),
    walk = (n, on) => {
      const k = place(n.callFrame),
        fresh = !on.has(k);
      if (fresh) on.add(k);
      let sum = n.selfSize;
      bump(self, k, n.selfSize);
      for (const c of n.children) sum += walk(c, on);
      if (fresh) (on.delete(k), bump(all, k, sum));
      return sum;
    };
  walk(made.head, new Set());
  table('GARBAGE, KB a frame: by itself | with what it calls', self, all, 'KB', 1024 * res.out.length);
}
{
  const by = new Map(spent.nodes.map((n) => [n.id, n])),
    time = new Map(),
    self = new Map(),
    all = new Map();
  spent.samples.forEach((id, i) => bump(time, id, spent.timeDeltas[i] / 1000));
  const walk = (n, on) => {
    const k = place(n.callFrame),
      fresh = !on.has(k);
    if (fresh) on.add(k);
    let sum = time.get(n.id) ?? 0;
    bump(self, k, sum);
    for (const c of n.children ?? []) sum += walk(by.get(c), on);
    if (fresh) (on.delete(k), bump(all, k, sum));
    return sum;
  };
  walk(spent.nodes[0], new Set());
  table('TIME, ms a frame: by itself | with what it calls', self, all, 'ms', res.out.length);
}
console.log('errors', JSON.stringify(errors.slice(0, 5)));
await reportLock(page);
await browser.close();
await server.close();
process.exit(0);
