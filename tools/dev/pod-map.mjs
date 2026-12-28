// WHICH POD GOES ON WHICH LEVEL: read out of the level files themselves (whoever is on a level, stands in a pod there or is sent in by its script) and written into
// design/PODS.md.   node tools/dev/pod-map.mjs [--write]        tests/pod-plan.test.js holds the document to it.
/* global process, console */
import fs from 'node:fs';
import path from 'node:path';
import { ENEMIES } from '../../src/engine/defs.js';

const root = path.resolve(import.meta.dirname, '../..'),
  DOC = path.join(root, 'design/PODS.md');
/** monster -> the name of its pod; its number is its place in this list */
export const PLAN = {
  tollbearer: 'Husk',
  gaunt: 'Clutch',
  bellhand: 'Trumpet',
  bulwark: 'Strongbox',
  sexton: 'Grave',
  marksman: 'Spear',
  gill: 'Float',
  mender: 'Snowdrops',
  chorister: 'Pipes',
  wardengraft: 'Ribcage',
  acolyte: 'Censer',
  weeping: 'Willow',
  zealot: 'Candle',
  resonant: 'Geode',
  vaelfolk: 'Lantern',
  bellnode: 'Bellflower',
  feeder: 'Udder',
  vat: 'Barrel cactus',
  reed: 'Sheaf',
  seal: 'Shut eye',
  rootanchor: 'Fist',
  cantor: 'Chrysalis',
  graftmother: 'Sewn womb',
  grandcantor: 'Corpse flower',
  gatewarden: 'Walnut',
  subcantor: 'Drowned lotus',
  hivecantor: 'Fiddleheads',
  rootbell: 'Heart',
  quaybell: 'The flower',
};
/** the last boss is the bell in the tower on Marrow Quay (THE_LAST_BELL.md). Its level is not rebuilt yet, so the level file does not name it */
const PLANNED = { C2M30: ['quaybell'] };
const order = Object.keys(PLAN);

function kindsOf(map) {
  const found = new Set();
  // (only where a level file names a creature: a switch called 'seal' and a bell that is scenery are none)
  (function dig(o) {
    for (const [k, v] of Object.entries(o)) {
      if (v && typeof v === 'object') dig(v);
      for (const x of [v].flat())
        if (typeof x === 'string' && ENEMIES[x] && ['kind', 'hatch', 'iced', 'spawns'].includes(k) && !(k === 'kind' && o.type === 'prop')) found.add(x);
    }
  })(map);
  return order.filter((k) => found.has(k));
}
export function levels() {
  const list = JSON.parse(fs.readFileSync(path.join(root, 'CAMPAIGN_MANIFEST.json'), 'utf8')),
    { maps } = list;
  return maps.map((m) => ({ id: m.id, name: m.name, kinds: [...kindsOf(JSON.parse(fs.readFileSync(path.join(root, 'maps', m.id + '.json'), 'utf8'))), ...(PLANNED[m.id] ?? [])] }));
}
export function table() {
  const met = new Set(),
    out = ['| Level | Pods on it (bold: seen here for the first time) |', '|---|---|'];
  for (const l of levels()) {
    const cells = l.kinds.map((k) => {
      const s = `${order.indexOf(k) + 1} ${PLAN[k]}`;
      return met.has(k) ? s : (met.add(k), `**${s}**`);
    });
    out.push(`| ${l.id} ${l.name} | ${cells.join(', ') || 'nobody'} |`);
  }
  return out.join('\n');
}
export const MARK = ['<!-- levels: tools/dev/pod-map.mjs --write -->', '<!-- end -->'];
if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) {
  if (process.argv.includes('--write')) {
    const t = fs.readFileSync(DOC, 'utf8').replaceAll('\r\n', '\n'),
      [a, b] = [t.indexOf(MARK[0]) + MARK[0].length, t.indexOf(MARK[1])];
    fs.writeFileSync(DOC, t.slice(0, a) + '\n' + table() + '\n' + t.slice(b));
  } else console.log(table());
}
