// WHAT IS ENGINE AND WHAT IS HUSHFALL: node tools/dev/engine-ties.mjs [--write]
// design/engine-map.json sorts every file of src into `engine` (any game could use it), `kit` (parts to build with: figures, sounds, props), `hushfall` (this game's own)
// and `mixed` (both in one file, to be split: defs.js). A TIE is a place where an engine or kit file knows this game: a level's id, a creature by name, or something
// imported from a Hushfall file. Every level built makes the engine harder to take out later (ENGINE_PROJECT.md), so the ties are written down file by file and
// tests/engine-line.test.js lets them only shrink. --write notes fewer ties; more ties it will not write.
/* global process, console */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { ENEMIES } from '../../src/engine/defs.js';

const ROOT = path.resolve(import.meta.dirname, '../..'),
  acorn = createRequire(path.join(ROOT, 'package.json'))('acorn'),
  LEVEL = /\bC[12](E\d)?[MS]\d\d\b/;
export const MAP = path.join(ROOT, 'design', 'engine-map.json');
export const sourceFiles = (dir = 'src') =>
  fs
    .readdirSync(path.join(ROOT, dir), { withFileTypes: true })
    .flatMap((d) => (d.isDirectory() ? sourceFiles(dir + '/' + d.name) : d.name.endsWith('.js') ? [dir + '/' + d.name] : []))
    .sort();

/** the ties of one file; `own` = is that file this game's own? */
export function tiesOf(file, text, own) {
  const out = [];
  let from = false;
  const all = [...acorn.tokenizer(text, { ecmaVersion: 'latest', sourceType: 'module' })];
  for (const [i, t] of all.entries()) {
    const word = t.type.label === 'string' || t.type.label === 'template' ? String(t.value) : null;
    if (word !== null && from && word.startsWith('.')) {
      const to = path.posix.normalize(path.posix.join(path.posix.dirname(file), word));
      if (own(to)) out.push('import ' + to);
    } else if (word !== null && (LEVEL.test(word) || word in ENEMIES)) out.push(word.slice(0, 40));
    else if (t.type.label === 'name' && (t.value in ENEMIES || LEVEL.test(t.value)) && all[i + 1]?.type.label === ':') out.push(t.value); // (a table by creature)
    from = (t.type.label === 'name' && t.value === 'from') || t.type.keyword === 'import' || (from && t.type.label === '(');
  }
  return out;
}
/** file -> its ties, for the engine and the kit */
export function count(map, read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8')) {
  const own = new Set(map.hushfall),
    ties = {};
  for (const f of [...map.engine, ...map.kit]) {
    const n = tiesOf(f, read(f), (q) => own.has(q)).length;
    if (n) ties[f] = n;
  }
  return ties;
}
/** where a file knows more of the game than was written down */
export const grown = (now, was) => Object.entries(now).filter(([f, n]) => n > (was[f] ?? 0)).map(([f, n]) => `${f}: ${n} ties to Hushfall, ${was[f] ?? 0} allowed`); // prettier-ignore

if (process.argv[1]?.replace(/\\/g, '/').endsWith('tools/dev/engine-ties.mjs')) {
  const map = JSON.parse(fs.readFileSync(MAP, 'utf8')),
    now = count(map),
    more = grown(now, map.ties),
    sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
  console.log(
    `engine ${map.engine.length}, kit ${map.kit.length}, hushfall ${map.hushfall.length}, mixed ${map.mixed.length} files; ${sum(now)} ties in ${Object.keys(now).length} files (${sum(map.ties)} written down)`,
  );
  for (const [f, n] of Object.entries(now).sort((a, b) => b[1] - a[1]).slice(0, 12)) console.log(String(n).padStart(5), f); // prettier-ignore
  if (more.length) {
    console.log('GROWN:\n' + more.join('\n'));
    process.exitCode = 1;
  } else if (process.argv.includes('--write')) fs.writeFileSync(MAP, JSON.stringify({ ...map, ties: now }, null, 2) + '\n');
}
