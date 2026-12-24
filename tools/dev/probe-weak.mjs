// WHAT WOULD A WEAK LAPTOP DO (2026-12-24)? There is none here, so the frame is taken apart instead: how long the graphics card itself works on it (its own
// clock: EXT_disjoint_timer_query_webgl2), whole and with one thing off at a time and at each quality rung; and how long the processor works on it when it is
// made slower on purpose (x1, x4, x6: a cheap laptop is about 4). A rough guide, to be read as an order of size and not as a promise: a laptop without a
// graphics card of its own draws 10 to 20 times slower than the RTX 3060 Ti this was written on.
//   GPU=1 node tools/dev/probe-weak.mjs <out.json> <ID> [ID...]       (through tools/dev/low.ps1, on a free machine, about a minute a map)
import { createServer } from 'vite';
import puppeteer from 'puppeteer';
import fs from 'node:fs';
import path from 'node:path';
import { refuseLock, reportLock } from './lockguard.mjs';

const root = path.resolve(import.meta.dirname, '../..'),
  [out, ...ids] = process.argv.slice(2),
  server = await createServer({ root, logLevel: 'error', server: { port: 5296, strictPort: true, hmr: false } });
await server.listen();
const browser = await puppeteer.launch({
    headless: true,
    args: process.env.GPU
      ? ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=d3d11', '--mute-audio']
      : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'],
  }),
  errors = [],
  result = {};
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080 });
  await refuseLock(page);
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  await page.goto('http://localhost:5296/', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction('window.__GAME_TEST__ && window.__GAME_TEST__.ready', { timeout: 120000 });
  for (const id of ids) {
    const route = JSON.parse(fs.readFileSync(path.join(root, `routes/${id}.main.route.json`), 'utf8'));
    // walk the route, remember the spot that costs the card most
    await page.evaluate(
      async (id, route) => {
        const t = window.__GAME_TEST__,
          canvas = document.getElementById('c'),
          gl = canvas.getContext('webgl2'),
          ext = gl.getExtension('EXT_disjoint_timer_query_webgl2'),
          sleep = () => new Promise((r) => setTimeout(r, 0));
        if (!ext) throw new Error('this browser hides the card’s clock');
        window.__gpu = async (n = 24) => {
          const all = [];
          for (let i = 0; i < n; i++) {
            const q = gl.createQuery();
            gl.beginQuery(ext.TIME_ELAPSED_EXT, q);
            t.render(0.016);
            gl.endQuery(ext.TIME_ELAPSED_EXT);
            gl.flush();
            for (let k = 0; k < 400 && !gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE); k++) await sleep();
            if (!gl.getParameter(ext.GPU_DISJOINT_EXT)) all.push(gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6);
            gl.deleteQuery(q);
          }
          all.sort((a, b) => a - b);
          return +(all[Math.floor(all.length / 2)] ?? NaN).toFixed(2);
        };
        t.newGame('normal', 1, { mapId: id });
        t.tick(2);
        t.startBot(route);
      },
      id,
      route,
    );
    const spots = [];
    for (let k = 0; k < 7; k++) {
      spots.push(
        await page.evaluate(async () => {
          const t = window.__GAME_TEST__;
          for (let i = 0; i < 150; i++) if (t.perfStep(true) !== 'ok') break;
          const p = t.view().world.player;
          return { ms: await window.__gpu(14), calls: t.measureFrame().calls, at: [p.x, p.y, p.z, p.yaw].map((v) => +v.toFixed(2)) };
        }),
      );
    }
    const worst = spots.reduce((a, b) => (b.ms > a.ms ? b : a));
    // back to that spot: one thing off at a time
    const layers = await page.evaluate(async ([x, , z, yaw]) => {
      const t = window.__GAME_TEST__,
        view = t.view(),
        g = window.__gpu,
        out = {};
      t.setup_teleport(x, z, yaw);
      t.clearOverlays?.();
      const off = async (name, list) => {
        const l = list.filter(Boolean),
          was = l.map((o) => o.visible);
        l.forEach((o) => (o.visible = false));
        out[name] = await g();
        l.forEach((o, i) => (o.visible = was[i]));
      };
      out.all = await g(40);
      await off('no level', [view.lvl.group]);
      await off(
        'no creatures',
        [...view.enemyViews.values()].flatMap((v) => [v.root, v.frozen]),
      );
      await off('no sky', [view.sky, view.skyBelow]);
      await off('nothing but the paint pass', [view.scene, view.weaponScene]);
      const h = (w) => Math.round((w * 1080) / 1920);
      for (const w of [1280, 960, 800, 640, 480, 400]) {
        view.post.resize(w, h(w), 1920, 1080);
        out['width ' + w] = await g();
      }
      for (const fx of [1, 2]) {
        view.setEffects(fx);
        out['width 400, effects -' + fx] = await g();
      }
      view.post.resize(960, 540, 1920, 1080);
      out['width 960, effects -2'] = await g();
      view.setEffects(0);
      await g(4);
      out['again, all'] = await g(40);
      return out;
    }, worst.at);
    const cpu = {};
    for (const slow of [1, 4, 6]) {
      await page.emulateCPUThrottling(slow);
      cpu['x' + slow] = await page.evaluate(async () => {
        const t = window.__GAME_TEST__,
          med = (a) => +a.sort((p, q) => p - q)[Math.floor(a.length / 2)].toFixed(1),
          draw = [],
          sim = [];
        for (let i = 0; i < 60; i++) {
          const a = performance.now();
          t.perfStep(false);
          const b = performance.now();
          t.render(0.016);
          sim.push(b - a);
          draw.push(performance.now() - b);
          if (i % 4 === 3) await new Promise((r) => setTimeout(r, 0));
        }
        return { sim: med(sim), draw: med(draw), worst: +Math.max(...draw.slice(20)).toFixed(1) };
      });
    }
    await page.emulateCPUThrottling(1);
    result[id] = { spots, layers, cpu };
    console.log(id, 'card ms at seven spots', spots.map((s) => s.ms).join(' '), '| calls', spots.map((s) => s.calls).join(' '));
    for (const [k, v] of Object.entries(layers)) console.log('   ', k.padEnd(30), v);
    console.log('    processor ms (one step, one picture):', JSON.stringify(cpu));
  }
  await reportLock(page);
} catch (e) {
  errors.push(String(e));
}
fs.writeFileSync(out, JSON.stringify(result, null, 1));
console.log('errors:', JSON.stringify(errors));
await browser.close();
await server.close();
process.exit(errors.length ? 1 : 0);
