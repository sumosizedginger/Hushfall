// THE CARD COMES BEFORE THE BAKE. A level's light takes about 25 minutes to bake and is worthless the moment a wall, a lamp or a pod's stalk moves; twice a level
// was changed after its bake because the level card was only asked then (2026-12-30). So level-card.mjs --all leaves a stamp, and no full bake starts without it.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { lightHash } from '../bake-light.mjs';

const ROOT = path.resolve(import.meta.dirname, '../..'),
  fileOf = (id, dir) => path.join(dir, id + '.json');
/** out of git: it says what was asked on this machine */
export const CARDS = path.join(ROOT, 'node_modules', '.cards');
/** the row that says "the light is out of date": before a bake it is, and that alone may fail */
export const LIGHT_ROW = 24;

/** the level as it is: its map, and everything the light meets */
export const levelPrint = (id) =>
  createHash('sha256')
    .update(fs.readFileSync(path.join(ROOT, `maps/${id}.json`), 'utf8').replace(/\r\n/g, '\n') + lightHash(id))
    .digest('hex')
    .slice(0, 16);
/** `failed` = the numbers of the rows that failed, every question asked; a card with a fault takes an older stamp away */
export function stamp(id, failed, print = levelPrint(id), dir = CARDS) {
  const good = failed.every((n) => n === LIGHT_ROW);
  fs.mkdirSync(dir, { recursive: true });
  if (good) fs.writeFileSync(fileOf(id, dir), JSON.stringify({ print }));
  else fs.rmSync(fileOf(id, dir), { force: true });
  return good;
}
/** why this level may not be baked yet, or null */
export function whyNoBake(id, print = levelPrint(id), dir = CARDS) {
  const f = fileOf(id, dir),
    ask = `run \`node tools/dev/level-card.mjs ${id} --all\` first (--quick bakes a trial without it)`;
  if (!fs.existsSync(f)) return `${id} has no level card without a fault: ${ask}`;
  return JSON.parse(fs.readFileSync(f, 'utf8')).print === print ? null : `${id} has changed since its level card: ${ask}`;
}
