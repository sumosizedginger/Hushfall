// THE BLOCK, TAUGHT IN PLAY (the owner, 2026-12-29: "it's in the tutorial, but nothing else really teaches it", and "Include a way to click that on or off in the
// settings"). A white star says NOW to somebody with a melee weapon in hand; a hint names the key, fight after fight, until one blow has been parried.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ENEMIES, GUARD } from '../src/engine/defs.js';
import { TELL, tellOf } from '../src/render/tells.js';
import { HINTS, nextHint } from '../src/game/hints.js';
import { SETTINGS_TABS, defaultSettings, sanitizeSettings } from '../src/game/settings.js';

const keyOf = (a) => '[' + a + ']',
  A = ENEMIES.tollbearer.attack,
  lands = A.duration * A.windup,
  foe = (attackT) => ({ kind: 'tollbearer', state: 'chase', x: 0, z: -2, attackT, stunT: 0 });

test('the white star: whoever raises the guard a fifth to two fifths of a second after it appears parries', () => {
  let from = null;
  for (let t = 0; t < lands; t += 1 / 60) if (from === null && tellOf(foe(t), 2, true)?.now) from = t;
  assert.ok(from !== null, 'it is shown');
  for (const react of [0.21, 0.3, 0.38]) {
    const left = lands - (from + react);
    assert.ok(left > 0 && left <= GUARD.window, `${react} s: ${left.toFixed(2)} s before the blow`);
  }
  assert.ok(!tellOf(foe(lands - 0.1), 2, false).now, 'not with a gun in hand, or with the setting off');
  assert.ok(!tellOf(foe(lands - 0.1), TELL.now.near + 1, true).now, 'nor from one who is out of reach');
  assert.ok(!tellOf(foe(0.01), 2, true).now, 'nor as soon as he starts');
});

const world = (over = {}, attackT = 0.1) => ({
  time: 100,
  map: {},
  enemies: [foe(attackT)],
  player: { x: 0, y: 0, z: 0, yaw: 0, weapon: 'mallet', weapons: ['mallet'], ammo: {}, sprinting: false, swingT: -1, ads: 0, meleeWeapon: 'mallet', ...over },
});
const seen = Object.fromEntries(HINTS.filter((h) => h.id !== 'parry').map((h) => [h.id, true]));

test('the hint: when a blow is coming at a melee weapon, again in a later fight, and never after one parry', () => {
  const said = (w, more = {}) => nextHint({ world: w, seen, keyOf, ...more });
  assert.equal(said(world())?.id, 'parry');
  assert.match(said(world()).text, /\[aim\]/);
  assert.ok(said(world()).again, 'the shell does not cross it off');
  assert.equal(said(world({}, -1)), null, 'nobody is swinging');
  assert.equal(said(world({ weapon: 'scattergun' })), null, 'a gun in hand');
  assert.equal(said(world(), { last: { parry: 80 } }), null, 'just said');
  assert.equal(said(world(), { last: { parry: 40 } })?.id, 'parry', 'a later fight');
  const done = said(world({ parries: 1 }));
  assert.ok(done === null || done.silent, 'they have it');
});

test('the setting: on unless turned off, on the Gameplay page, and off takes away both', () => {
  assert.equal(defaultSettings().blockHelp, true);
  const old = defaultSettings();
  delete old.blockHelp;
  assert.equal(sanitizeSettings(old).settings.blockHelp, true, 'an older save');
  assert.equal(sanitizeSettings({ ...old, blockHelp: false }).settings.blockHelp, false);
  assert.ok(SETTINGS_TABS.gameplay.keys.includes('blockHelp'));
  assert.equal(nextHint({ world: world(), seen, blockHelp: false, keyOf }), null);
  const read = (f) => fs.readFileSync(f, 'utf8');
  assert.match(read('index.html'), /id="set-blockhelp" type="checkbox"/);
  assert.match(read('src/game/ui.js'), /setSetting\('blockHelp', e\.target\.checked\)/);
  assert.match(read('src/game/main.js'), /blockHelp: settings\.blockHelp !== false/);
  assert.match(read('src/render/view.js'), /this\.blockHelp !== false/);
});
