// BAKE A LEVEL'S LIGHT WHILE THE SOURCES CHANGE: node tools/dev/bake-box.mjs <MAPID> [--jobs=8] [--quick]
// A bake reads the sources again half an hour in (every pass starts new workers), so nobody could touch them while one ran. This copies what a bake reads into
// node_modules/.bakebox-<ID> (out of git; the packages are found from there), bakes in the copy, and brings back the picture and its fingerprint.
// light-stale and lightfield (tests) then say whether the level has changed since.
/* global process, console */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { whyNoBake } from './card-stamp.mjs';

const id = process.argv[2];
if (!fs.existsSync(`maps/${id}.json`)) throw new Error('no map ' + id);
const no = process.argv.includes('--quick') ? null : whyNoBake(id);
if (no) {
  console.error('NOT BAKED: ' + no);
  process.exit(2);
}
const box = path.resolve('node_modules', '.bakebox-' + id);
fs.rmSync(box, { recursive: true, force: true });
for (const d of ['src', 'tools', 'maps', 'assets/baked', 'package.json']) fs.cpSync(d, path.join(box, d), { recursive: true });
const r = spawnSync(process.execPath, ['tools/bake-light.mjs', id, ...process.argv.slice(3)], { cwd: box, stdio: 'inherit', env: { ...process.env, CARD_SEEN: id } });
if (r.status !== 0) process.exit(r.status ?? 1);
const f = 'assets/baked/light.json',
  read = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
fs.copyFileSync(path.join(box, `assets/baked/light_${id}.png`), `assets/baked/light_${id}.png`);
const all = read(f);
all[id] = read(path.join(box, f))[id];
fs.writeFileSync(f, JSON.stringify(all, null, 2) + '\n');
fs.rmSync(box, { recursive: true, force: true });
console.log(`${id}: brought back (${all[id].hash})`);
