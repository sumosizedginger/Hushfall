// ONE THING AS THE PLAYER SEES IT, NEAR AND FAR: node tools/dev/look-at.mjs <out.png> <MAPID> --point=x,y,z [--size=0.4] [--dist=1.5,3,5.5,9] [--from=0] [what rast-scene takes]
// `point` = its middle and `size` = its height, in metres; `from` = degrees round it the eye stands (0 = south of it, 90 = east). Each distance is drawn by rast-scene.mjs
// at the game's own 960 pixels, ink and all, then the thing is cut out and blown up, pixel by pixel. The signal woman was a portrait close up and a skull from
// the hall (2026-12-30), because she had only been looked at close up. Node only, no browser; a few seconds.
// e.g. node tools/dev/look-at.mjs review/her.png C1E1M07 --point=34.62,1.55,33.5 --size=0.34 --power=hall
/* global process, console */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { PNG } from 'pngjs';
import { CELL } from '../../src/engine/defs.js';

const [out, id, ...rest] = process.argv.slice(2),
  flag = Object.fromEntries(rest.map((a) => a.replace(/^--/, '').split(/=(.*)/s))),
  TILE = 400,
  W = 960,
  FOV = 58; // (rast-scene's own)
if (!flag.point) throw new Error('--point=x,y,z in metres');
const [x, y, z] = flag.point.split(',').map(Number),
  size = Number(flag.size ?? 0.4),
  far = (flag.dist ?? '1.5,3,5.5,9').split(',').map(Number),
  turn = (Number(flag.from ?? 0) * Math.PI) / 180,
  focal = (W * 9) / 16 / 2 / Math.tan((FOV * Math.PI) / 360),
  pass = rest.filter((a) => !/^--(point|size|dist|from)=/.test(a)),
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'look-')),
  sheet = new PNG({ width: TILE * far.length, height: TILE });
const draw = (d, k) =>
  new Promise((done, no) => {
    const file = path.join(dir, k + '.png'),
      at = [(x + Math.sin(turn) * d) / CELL, (z + Math.cos(turn) * d) / CELL],
      p = spawn(
        process.execPath,
        [path.join(import.meta.dirname, 'rast-scene.mjs'), file, id, `--w=${W}`, `--at=${at}`, `--look=${[x / CELL, z / CELL]}`, `--ty=${y}`, ...pass],
        { stdio: ['ignore', 'ignore', 'inherit'] },
      );
    p.on('close', (code) => (code ? no(new Error(`the picture from ${d} m was not drawn`)) : done(PNG.sync.read(fs.readFileSync(file)))));
  });
try {
  const seen = await Promise.all(far.map(draw));
  for (const [k, a] of seen.entries()) {
    const eye = Number(flag.eye ?? 1.6),
      n = Math.max(8, Math.min(a.height, Math.round((size * focal) / Math.hypot(far[k], y - eye)))), // how many of the game's pixels it is high
      [u0, v0] = [(a.width - n) >> 1, (a.height - n) >> 1];
    for (let v = 0; v < TILE; v++)
      for (let u = 0; u < TILE; u++) {
        const s = ((v0 + Math.floor((v * n) / TILE)) * a.width + u0 + Math.floor((u * n) / TILE)) * 4,
          o = (v * sheet.width + k * TILE + u) * 4;
        a.data.copy(sheet.data, o, s, s + 4);
      }
    console.log(`${far[k]} m: ${n} pixels high`);
  }
  fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
  fs.writeFileSync(out, PNG.sync.write(sheet));
  console.log('wrote', out);
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
