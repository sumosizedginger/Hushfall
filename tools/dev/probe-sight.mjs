// DOES LEAVING OUT WHAT WALLS HIDE EVER SHOW (src/render/sight.js)? The same instant is drawn with everything in it, then without what the eye cannot
// reach, then with everything again: a pixel that is the same in the first and the third must be the same in the second (some small things move by themselves: neither those pixels count nor their neighbours). It asks along the main route, then at spots picked by chance with the doors as they stand
// and with every door thrown open, looking four ways each time. To show that it can fail, it also draws with everything taken for unseen: that must differ.
// A floor has no underside and a wall no foot below its floor, so on some levels a thing showed THROUGH them from low ground. Straight lines from the eye to
// the thing are followed through the map (a check of its own, not sight.js's): when every one meets a wall, a floor or a ceiling it is counted as such a hole.
//   GPU=1 node tools/dev/probe-sight.mjs <out.json> <ID> [ID...]       (through tools/dev/low.ps1; `all` = every map; SPOTS=10)
import { createServer } from 'vite';
import puppeteer from 'puppeteer';
import fs from 'node:fs';
import path from 'node:path';
import { refuseLock, reportLock } from './lockguard.mjs';

const root = path.resolve(import.meta.dirname, '../..'),
  [out, ...asked] = process.argv.slice(2),
  every = fs
    .readdirSync(path.join(root, 'maps'))
    .filter((f) => /^C\d.*\.json$/.test(f))
    .map((f) => f.slice(0, -5)),
  ids = asked[0] === 'all' ? every : asked,
  spots = Number(process.env.SPOTS ?? 10),
  server = await createServer({ root, logLevel: 'error', server: { port: 5297, strictPort: true, hmr: false } });
await server.listen();
const browser = await puppeteer.launch({
    headless: true,
    args: process.env.GPU
      ? ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=d3d11', '--mute-audio']
      : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'],
  }),
  errors = [],
  result = fs.existsSync(out) ? JSON.parse(fs.readFileSync(out, 'utf8')) : {};
let bad = 0;
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 960, height: 540 });
  await refuseLock(page);
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  await page.goto('http://localhost:5297/', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction('window.__GAME_TEST__ && window.__GAME_TEST__.ready', { timeout: 120000 });
  for (const id of ids) {
    const route = JSON.parse(fs.readFileSync(path.join(root, `routes/${id}.main.route.json`), 'utf8'));
    const r = await page.evaluate(
      async (id, route, spots) => {
        const t = window.__GAME_TEST__,
          canvas = document.getElementById('c'),
          gl = canvas.getContext('webgl2'),
          W = gl.drawingBufferWidth,
          H = gl.drawingBufferHeight,
          A = new Uint8Array(W * H * 4),
          B = new Uint8Array(W * H * 4),
          C = new Uint8Array(W * H * 4),
          R = { looks: 0, away: 0, calls: [0, 0], unsteady: 0, bad: [], holes: 0, blind: 0 };
        t.newGame('normal', 1, { mapId: id });
        t.tick(2);
        t.startBot(route);
        const v = t.view(),
          w = v.world,
          draw = (off, into) => {
            v.sightOff = off;
            v.sight.age = Infinity;
            v.seed = 12345; // (the same dice for a shaken camera)
            t.render(0);
            if (into) gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, into);
          },
          differ = () => {
            const far = (P, Q, i) => Math.abs(P[i] - Q[i]) + Math.abs(P[i + 1] - Q[i + 1]) + Math.abs(P[i + 2] - Q[i + 2]) > 6,
              box = [W, H, 0, 0];
            let n = 0,
              shaky = 0;
            for (let i = 0; i < A.length; i += 4) {
              if (far(A, C, i)) shaky++;
              else if (far(A, B, i)) {
                const x = (i / 4) % W,
                  y = H - 1 - Math.floor(i / 4 / W);
                let alive = false;
                for (let b = -3; b <= 3 && !alive; b++)
                  for (let a = -3; a <= 3; a++) if (x + a >= 0 && x + a < W && far(A, C, i + (b * W + a) * 4)) alive = true;
                if (alive) continue;
                n++;
                box[0] = Math.min(box[0], x);
                box[1] = Math.min(box[1], y);
                box[2] = Math.max(box[2], x);
                box[3] = Math.max(box[3], y);
              }
            }
            return { n, shaky, box };
          },
          look = v.sight.look,
          m = w.map,
          roofed = (x, z) => ['floor', 'door', 'secret'].includes(m.kind(x, z)),
          // is there a straight line from the eye to (x, y, z) that nothing in the map stands in?
          free = (x, y, z) => {
            const e = v.cam.position,
              n = Math.ceil(Math.hypot(x - e.x, z - e.z) / 0.04);
            let was = null;
            for (let i = 0; i <= n; i++) {
              const a = Math.floor((e.x + ((x - e.x) * i) / n) / m.cell),
                b = Math.floor((e.z + ((z - e.z) * i) / n) / m.cell),
                h = e.y + ((y - e.y) * i) / n,
                k = m.kind(a, b);
              if (k === 'wall') {
                if (h < v.sight.top[b * m.w + a] && !v.sight.glass.has(b * m.w + a)) {
                  let foot = Infinity;
                  for (const [p, q] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (m.kind(a + p, b + q) !== 'wall') foot = Math.min(foot, m.floor(a + p, b + q)); // prettier-ignore
                  if (foot === Infinity || h > foot || !m.hasVoid) return false;
                }
                was = h > v.sight.top[b * m.w + a] ? null : [a, b, -1, -1]; // (over it, or under its foot)
                continue;
              }
              const side = k === 'void' || k === 'water' || m.sectorAt(a, b) >= 0 ? 0 : Math.sign(h - m.floor(a, b)),
                over = roofed(a, b) ? Math.sign(h - m.ceilingAt(a, b)) : -1;
              if (side < 0 && (!m.hasVoid || h > m.floor(a, b) - 0.8)) return false; // in the ground, or in the plate of a deck in the sky
              if (was && was[2] < 0 && side > 0) return false; // up out of the ground, through a step or a floor
              if (was && was[0] === a && was[1] === b && ((was[2] && side && was[2] !== side) || was[3] !== over)) return false; // through a floor, a ceiling
              was = [a, b, side, over];
            }
            return true;
          },
          inSight = (o) => {
            let any = false;
            o.updateMatrixWorld(true);
            o.traverse((q) => {
              const p = q.isMesh && q.visible && q.geometry?.attributes?.position;
              if (!p || any) return;
              const c = v.cam.position.clone();
              for (let i = 0; i < p.count && !any; i += Math.max(1, Math.floor(p.count / 40)))
                any = (c.fromBufferAttribute(p, i).applyMatrix4(q.matrixWorld), free(c.x, c.y, c.z));
            });
            return any;
          },
          ask = (how) => {
            const p = w.player,
              yaw = p.yaw;
            for (let k = 0; k < 4; k++) {
              p.yaw = yaw + (k * Math.PI) / 2;
              for (let i = 0; i < 30; i++) draw(true, null); // (what is on its way somewhere arrives)
              draw(true, A);
              draw(false, B);
              R.away += v.sight.gone.length;
              const gone = [...v.sight.gone];
              draw(true, C);
              let { n, shaky, box } = differ();
              // (a thing that is missing is missing every time)
              for (let i = 0; i < 4 && n; i++) {
                draw(true, A);
                draw(false, B);
                draw(true, C);
                const again = differ();
                if (again.n < n) ({ n, shaky, box } = again);
              }
              R.looks++;
              if (shaky) R.unsteady++;
              if (n) {
                // who is it?
                const who = [];
                let real = false;
                for (const o of gone) {
                  o.visible = false;
                  draw(true, B);
                  o.visible = true;
                  if (!differ().n) continue;
                  const lists = {
                    pod: v.lvl.podViews,
                    door: v.lvl.doorViews,
                    switch: v.lvl.switchViews,
                    exit: v.lvl.exitViews,
                    pickup: v.pickupViews,
                    enemy: v.enemyViews,
                  };
                  let name = '?';
                  for (const [kind, l] of Object.entries(lists))
                    for (const [key, q] of l) if ([q, q.group, q.root, q.frozen].includes(o)) name = kind + ' ' + key;
                  real ||= inSight(o);
                  who.push(name + ' y ' + o.position.y.toFixed(1));
                }
                if (!real && who.length) R.holes++;
                else R.bad.push({ how, at: [p.x, p.y, p.z, p.yaw].map((q) => +q.toFixed(2)), n, shaky, box, who });
              }
              if (k === 0) {
                v.sight.look = function () {
                  this.all = false;
                  this.seen.fill(Infinity);
                };
                draw(false, B);
                R.blind += differ().n > 0 ? 1 : 0;
                v.sight.look = look;
              }
            }
            p.yaw = yaw;
            v.sightOff = false;
          };
        for (let k = 0; k < spots; k++) {
          let ok = true;
          for (let i = 0; i < 1500 / spots && ok; i++) ok = t.perfStep(true) === 'ok';
          ask('route');
          await new Promise((f) => setTimeout(f, 0));
          if (!ok) break;
        }
        const cells = [];
        for (let z = 0; z < m.h; z++)
          for (let x = 0; x < m.w; x++) if (['floor', 'outdoor'].includes(m.kind(x, z))) cells.push([(x + 0.5) * m.cell, (z + 0.5) * m.cell]);
        let seed = 7;
        const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
        for (let k = 0; k < spots * 2; k++) {
          if (k === spots) for (const d of w.doors) d.open = 1;
          const [x, z] = cells[Math.floor(rnd() * cells.length)];
          t.setup_teleport(x, z, rnd() * 6.28);
          ask(k < spots ? 'chance' : 'doors open');
          await new Promise((f) => setTimeout(f, 0));
        }
        return R;
      },
      id,
      route,
      spots,
    );
    result[id] = r;
    bad += r.bad.length;
    console.log(
      id,
      'looks',
      r.looks,
      '| left out on average',
      (r.away / r.looks).toFixed(0),
      '| unsteady',
      r.unsteady,
      '| blind seen',
      r.blind,
      '| through a hole in the level',
      r.holes,
      '| BAD',
      r.bad.length,
    );
    for (const b of r.bad.slice(0, 6)) console.log('    ', JSON.stringify(b));
    fs.writeFileSync(out, JSON.stringify(result, null, 1));
  }
  await reportLock(page);
} catch (e) {
  errors.push(String(e));
}
console.log('errors:', JSON.stringify(errors), 'bad looks:', bad);
await browser.close();
await server.close();
process.exit(errors.length || bad ? 1 : 0);
