// THE HUD'S LOOK AND ITS MANNERS (hud.css, ui.js). The owner held three pieces of the old one up on 2026-12-26: "do these look professional, do they fit our game?" They
// did not: dark boxes with a bright bar down the left, everything as loud as the health. Held here: that look does not come back, and in a quiet moment there is next to nothing.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './helpers.js';
import { QUIET, goalShown } from '../src/game/ui.js';
import { GUN_SHAPES } from '../src/game/gunshapes.js';
import { SLOT_KEYS, MELEE_ORDER } from '../src/engine/defs.js';

const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\r\n/g, '\n'),
  css = read('src/game/hud.css').replace(/\/\*[\s\S]*?\*\//g, ''),
  html = read('index.html');
/** the old look, as things a style sheet can be caught at */
const old = (sheet) =>
  [
    ['a bar down the left', /border-left:\s*(?!0)[2-9]px/],
    ['letters set wide apart', /letter-spacing:\.(?!0[0-7])\d/],
    ['the teal of the Hush', /#3fffe0|var\(--teal\)/i],
    ['a rounded card', /border-radius:\s*(?!0)/],
    ['small print', /(?:font-size:|font:[^;}]*?)(?:clamp\()?\b(?:[1-9]|1[0-2])px/],
  ]
    .filter(([, r]) => r.test(sheet))
    .map(([n]) => n);

test('the old look does not come back, and this can see it when it does', () => {
  assert.deepEqual(old(css), []);
  assert.equal(old('#x{border-left:3px solid var(--teal);letter-spacing:.14em;border-radius:4px;font-size:11px}').length, 5);
  for (const id of ['#hud', '#comms', '#objective', '#use-hint', '#toasts'])
    for (const l of html.split('\n').filter((q) => q.startsWith(id) && !q.startsWith('#toasts{')))
      assert.ok(!/border-left:[2-9]px/.test(l), 'in the page: ' + l.slice(0, 80));
});
test('the goal hangs there when it is new, goes, and comes back for a moment for whoever has lost the thread', () => {
  assert.ok(goalShown(0) && goalShown(QUIET.goal - 0.1) && !goalShown(QUIET.goal + 1));
  let on = 0;
  for (let t = 0; t < 600; t += 1) on += goalShown(t);
  assert.ok(on > 30 && on < 120, on + ' of 600 seconds');
  assert.ok(goalShown(QUIET.goal + QUIET.again - 1));
});
test('every gun and everything found has its own shape, traced from its model', () => {
  const all = [...SLOT_KEYS.filter((k) => k !== 'melee'), ...MELEE_ORDER];
  for (const id of all) assert.match(GUN_SHAPES[id]?.[0] ?? '', /^M[\d. M\-z]+z$/, id);
  assert.equal(new Set(all.map((id) => GUN_SHAPES[id][0])).size, all.length);
});
test('armour, a load, the oil, the log and the stamp are not on the page until there is something to say', () => {
  for (const id of ['hud-load', 'hud-lamp', 'hud-noise', 'hud-log']) assert.match(html, new RegExp('class="stat[^"]*hidden" id="' + id + '"'), id);
  assert.match(html, /<div class="stat hidden"><b id="hud-armor">/);
  assert.match(css, /#hud-weapons\{[^}]*opacity:0/);
  assert.match(css, /#found\{[^}]*opacity:0/);
  assert.match(html, /body\.in-cine #found/, 'and a scene owns its picture');
});

test('a plate that turns red or goes away is the plate itself: every element the HUD marks through its parent has the plate as its parent', () => {
  const page = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'),
    code = fs.readFileSync(path.join(ROOT, 'src/game/ui.js'), 'utf8'),
    marked = [...new Set([...code.matchAll(/\$\('(hud-[a-z-]+)'\)\.parentElement/g)].map((m) => m[1]))],
    parentOf = (id) => /<(\w+)([^<>]*)>\s*(?:<\w+[^<>]*>[^<]*<\/\w+>\s*)*$/.exec(page.slice(0, page.indexOf(`<b id="${id}"`)))?.[2] ?? '';
  assert.ok(marked.length >= 1);
  for (const id of marked) assert.match(parentOf(id), /class="stat/, `${id} sits in something that is not a plate`);
  assert.doesNotMatch(parentOf('hud-ammo'), /class="stat/, 'the rounds sit one deeper: the mark goes on #hud-ammo-box');
  for (const mark of ['hidden', 'low']) assert.ok(code.includes(`$('hud-ammo-box').classList.toggle('${mark}'`), mark);
});
