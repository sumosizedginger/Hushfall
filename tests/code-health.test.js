// PT-083 K1, K2, K3, K4, K5: the code stays readable. These hold what the mechanical pass made true.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { ROOT } from './helpers.js';

const require = createRequire(path.join(ROOT, 'package.json'));
const acorn = require('acorn');
const walkFiles = (dir) =>
  fs
    .readdirSync(path.join(ROOT, dir), { withFileTypes: true })
    .flatMap((d) => (d.isDirectory() ? walkFiles(dir + '/' + d.name) : d.name.endsWith('.js') ? [dir + '/' + d.name] : []));
const SRC = walkFiles('src');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');

test('K1: no line of the source runs past 180 characters, except one that holds a text or a template the formatter cannot break', () => {
  const bad = [];
  const holdsText = (l) => l.includes('`') || (l.match(/'[^']*'|"[^"]*"/g) ?? []).reduce((n, s) => n + s.length, 0) > l.length * 0.25;
  for (const f of SRC) {
    let ticks = 0;
    read(f)
      .split('\n')
      .forEach((l, i) => {
        if (l.length > 180 && ticks % 2 === 0 && !holdsText(l)) bad.push(`${f}:${i + 1} (${l.length})`);
        ticks += (l.match(/`/g) ?? []).length;
      });
  }
  assert.deepEqual(bad, []);
});

// the longest functions of the simulation, by name. A function may leave this list or get shorter; it may not grow, and no other function may pass
// 150 lines.
const LONG = { validateKit: 570, updateEnemy: 347, tick: 270, validateMapChecks: 248, brainStep: 200, createWorld: 163 };
test('K2: no function of the simulation is over 150 lines but the few named here, and none of those grows; a tick is the ordered list of calls', () => {
  const bad = [];
  for (const f of SRC.filter((x) => x.startsWith('src/engine/'))) {
    const ast = acorn.parse(read(f), { ecmaVersion: 'latest', sourceType: 'module', locations: true });
    (function walk(n, name) {
      if (!n || typeof n !== 'object') return;
      if (Array.isArray(n)) return n.forEach((x) => walk(x, name));
      if (typeof n.type !== 'string') return;
      if (/Function/.test(n.type)) {
        const lines = n.loc.end.line - n.loc.start.line + 1,
          who = n.id?.name ?? name ?? '?';
        if (lines > (LONG[who] ?? 150)) bad.push(`${f} ${who}: ${lines} lines`);
      }
      for (const k of Object.keys(n))
        if (k !== 'loc')
          walk(
            n[k],
            n.type === 'VariableDeclarator' ? (n.id?.name ?? name) : n.type === 'Property' || n.type === 'MethodDefinition' ? (n.key?.name ?? name) : name,
          );
    })(ast);
  }
  assert.deepEqual(bad, []);
  const world = read('src/engine/world.js'),
    step = world.slice(world.indexOf('export function step('), world.indexOf('/** A fresh run'));
  assert.ok(step.split('\n').length < 80, 'step() stays a list of calls');
});

// the files that were over 1,000 lines on 2026-12-29, by name ("we don't want them getting bigger, and we want to try to keep no monolithic files", the
// owner). When this fails: move a piece that stands on its own into a new file with its own test (as GhostRace left main.js). Never raise a number here;
// lower it when a piece has left, and take the name out when the file is under the line.
const ROOMY = 1000;
const BIG = {
  'src/game/main.js': 2906,
  'src/render/view.js': 2725,
  'src/engine/defs.js': 2299,
  'src/audio/synth.js': 2117,
  'src/render/models_choir.js': 1062,
  'src/render/levelmesh.js': 1635,
  'src/audio/foundry/second.js': 1658,
  'src/engine/bot.js': 1546,
  'src/render/props_quay.js': 1528,
  'src/render/models_great.js': 1450,
  'src/engine/enemies.js': 1364,
  'src/audio/score.js': 1387,
  'src/engine/weapons.js': 1357,
  'src/game/ui.js': 1362,
  'src/render/models_melee.js': 1282,
  'src/engine/mapformat.js': 1201,
  'src/audio/foundry/work.js': 1184,
  'src/render/ines.js': 1173,
  'src/audio/themes_e1.js': 1105,
  'src/render/models_kept.js': 1093,
  'src/render/quayworks.js': 1088,
  'src/audio/foundry/fifth.js': 1084,
};
const tooBig = (sizes) =>
  Object.entries(sizes)
    .filter(([f, n]) => n > (BIG[f] ?? ROOMY))
    .map(([f, n]) => `${f}: ${n} lines, room for ${BIG[f] ?? ROOMY}`);

test('K6: no file of the source is over 1,000 lines but the few named here, and none of those grows', () => {
  const sizes = Object.fromEntries(SRC.map((f) => [f, read(f).split('\n').length - 1]));
  assert.deepEqual(tooBig(sizes), [], 'move a piece into its own file');
  const done = Object.keys(BIG).filter((f) => !(sizes[f] > ROOMY));
  assert.deepEqual(done, [], 'under the line (or gone): take it off the list, so it cannot grow back');
  // it can fail: one line more in the biggest file, and a new file that is too long
  assert.equal(tooBig({ 'src/game/main.js': BIG['src/game/main.js'] + 1, 'src/new.js': ROOMY + 1, 'src/small.js': ROOMY }).length, 2);
});

test('K3: every field of the shell state main.js and the hook use is declared and described in state.js', () => {
  const state = read('src/game/state.js'),
    declared = new Set([...state.matchAll(/^\s{4}([a-zA-Z]+)[:,]/gm)].map((m) => m[1])),
    used = new Set([...(read('src/game/main.js') + read('src/game/testhook.js')).matchAll(/\bg\.([a-zA-Z_]+)/g)].map((m) => m[1]));
  const missing = [...used].filter((n) => !declared.has(n));
  assert.deepEqual(missing, []);
});

test('K4: the history lives in design/history/CODE_NOTES.md, not in the source', () => {
  const bad = SRC.filter((f) => /\bPT-\d{3}\b/.test(read(f)));
  assert.deepEqual(bad, []);
  assert.ok(read('design/history/CODE_NOTES.md').length > 1000);
});

test('K5: the linter passes over the source, the tools and the tests', async () => {
  const { ESLint } = require('eslint');
  const results = await new ESLint({ cwd: ROOT }).lintFiles(['.']);
  const found = results.flatMap((r) => r.messages.map((m) => `${path.relative(ROOT, r.filePath)}:${m.line} ${m.ruleId} ${m.message}`));
  assert.deepEqual(found, []);
});

test('K5: the type checker passes over the simulation', () => {
  const tsc = path.join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc'),
    r = spawnSync(process.execPath, [tsc, '-p', 'tsconfig.json'], { cwd: ROOT, encoding: 'utf8' });
  assert.equal(r.status, 0, (r.stdout + r.stderr).slice(0, 2000));
});

// K7 (2026-12-30): outside src/engine the type checker complains about 1,089 places. Four fifths are noise (a field hung on an object, TS2339 and TS2353); of the rest
// (a wrong number of arguments, a text where a number is meant) there may only be fewer.
const COMPLAINTS = { 'src/audio': 16, 'src/game': 26, 'src/render': 178 };
const complaints = (out) => {
  const n = Object.fromEntries(Object.keys(COMPLAINTS).map((d) => [d, 0]));
  for (const [, d, code] of out.matchAll(/^(src\/\w+)\/.*?error (TS\d+)/gm)) if (d in n && code !== 'TS2339' && code !== 'TS2353') n[d]++;
  return n;
};
test('K7: the type checker finds nothing new to say about the picture, the sound and the menus', () => {
  const tsc = path.join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc'),
    r = spawnSync(process.execPath, [tsc, '-p', 'tools/tsconfig.game.json', '--pretty', 'false'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }),
    hint = 'more: `node node_modules/typescript/bin/tsc -p tools/tsconfig.game.json` says where; fewer: write the new number down here';
  assert.deepEqual(complaints(r.stdout), COMPLAINTS, hint);
  assert.equal(complaints('src/game/x.js(1,2): error TS2554: Expected 0\nsrc/game/x.js(3,2): error TS2339: no')['src/game'], 1);
});
