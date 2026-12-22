// Phones and tablets: every text that names a control follows what the player is holding. On the touch controls the hints, the first-run line
// and the Use prompts name the on-screen buttons ("the AIM button"), never a mouse button or a key.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { keyNamer, nextHint, HINTS, withKeys } from '../src/game/hints.js';
import { firstRunLine } from '../src/game/firstrun.js';
import { touchName, TOUCH_LAYOUT } from '../src/game/touch.js';
import { DEFAULT_BINDINGS } from '../src/engine/input.js';

const DESKTOP = /Mouse|Shift|Ctrl|Space|Tab|Esc|Key[A-Z]|\bL-|\bR\b/;

test('touchName: a button that exists is named by its label, the weapon keys go through GUNS, pause has a plain name', () => {
  assert.equal(touchName('aim'), 'the AIM button');
  assert.equal(touchName('jump'), 'the JUMP button');
  assert.equal(touchName('crouch'), 'the DUCK button');
  assert.equal(touchName('weapon3'), 'the GUNS button');
  assert.equal(touchName('pause'), 'the pause button');
  for (const b of TOUCH_LAYOUT) assert.ok(touchName(b.action).length > 3, b.action);
});

test('the same namer gives keys, pad glyphs or touch buttons, and says which', () => {
  const kb = keyNamer({ bindings: DEFAULT_BINDINGS }),
    touch = keyNamer({ bindings: DEFAULT_BINDINGS, touch: true });
  assert.ok(DESKTOP.test(kb('aim')), kb('aim'));
  assert.equal(touch('aim'), 'the AIM button');
  assert.equal(touch.touch, true);
  assert.equal(kb.touch, false);
});

test('on touch, no hint text and no first-run line names a mouse button or a key', () => {
  const k = keyNamer({ bindings: DEFAULT_BINDINGS, touch: true });
  for (const h of HINTS) {
    const t = h.text(k);
    assert.ok(!DESKTOP.test(t), h.id + ': ' + t);
  }
  const run = HINTS.find((h) => h.id === 'run').text(k);
  assert.match(run, /^Tap the RUN button/, 'RUN is a tap on a phone, not a hold');
  const line = firstRunLine({ bindings: DEFAULT_BINDINGS, touch: true });
  assert.ok(!DESKTOP.test(line), line);
  assert.match(line, /The MAP button opens the Journal/);
  assert.equal(withKeys('press {key:use}', k), 'press the USE button');
  assert.equal(typeof nextHint, 'function');
});

test('the shell asks one place what the player holds: hints, the first-run line and every Use prompt', () => {
  const main = fs.readFileSync(new URL('../src/game/main.js', import.meta.url), 'utf8');
  assert.ok(main.includes('function naming()') && main.includes('function useName()'));
  assert.ok(main.includes('keyOf: keyNamer(naming())') && main.includes('firstRunLine(naming())'));
  assert.ok(!main.includes('`[${g.padActive ?'), 'no Use prompt decides on its own');
});
