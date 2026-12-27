// 1.0.1: settings saved by 1.0.0 must not leave the new Jump with no key (the owner, 2026-12-07: "Jump is not working"). In 1.0.0 Space was on Use
// and A / Cross was Use on the pad; a returning player's stored bindings kept both, and the new Jump found its default taken.
import test from 'node:test';
import assert from 'node:assert/strict';
import { sanitizeSettings, defaultSettings, fromBeforeMovementKit } from '../src/game/settings.js';
import { DEFAULT_BINDINGS } from '../src/engine/input.js';
import { defaultPadBindings } from '../src/game/gamepad.js';

/** settings as 1.0.0 saved them: every action of that day stored, no jump or crouch, Space on Use, A on Use, B on the lamp, X on the load */
function saved100(custom = {}) {
  const d = defaultSettings(),
    bindings = { ...DEFAULT_BINDINGS, use: ['KeyE', 'Space'], ...custom.keys };
  delete bindings.jump;
  delete bindings.crouch;
  const pad = { ...defaultPadBindings(), use: ['Pad0'], lamp: ['Pad1'], load: ['Pad2'], ...custom.pad };
  delete pad.jump;
  delete pad.crouch;
  return JSON.parse(JSON.stringify({ ...d, bindings, padBindings: pad }));
}

test('a returning 1.0.0 player gets Space on Jump, E on Use, and the 1.0.1 pad layout', () => {
  const { settings: s } = sanitizeSettings(saved100());
  assert.deepEqual(s.bindings.jump, ['Space']);
  assert.deepEqual(s.bindings.use, ['KeyE']);
  assert.deepEqual(s.bindings.crouch, DEFAULT_BINDINGS.crouch);
  const pad = defaultPadBindings();
  for (const a of ['jump', 'crouch', 'use', 'lamp', 'load']) assert.deepEqual(s.padBindings[a], pad[a], a);
});

test('a control the player changed in 1.0.0 stays theirs; Jump then gets Space only if it is free', () => {
  const kept = sanitizeSettings(saved100({ keys: { use: ['KeyH'] } })).settings;
  assert.deepEqual(kept.bindings.use, ['KeyH']);
  assert.deepEqual(kept.bindings.jump, ['Space'], 'Space is free, so Jump has it');
  const spaceFire = sanitizeSettings(saved100({ keys: { fire: ['Space'] } })).settings;
  assert.deepEqual(spaceFire.bindings.fire, ['Space'], 'a player who put Space on fire keeps it');
  assert.ok(!spaceFire.bindings.jump.includes('Space'));
});

test('settings saved by 1.0.1 (Jump already stored) are left exactly as they are', () => {
  const now = JSON.parse(JSON.stringify({ ...defaultSettings(), bindings: { ...DEFAULT_BINDINGS, use: ['KeyE', 'KeyQ'] } }));
  assert.deepEqual(fromBeforeMovementKit(now).bindings, now.bindings);
  assert.deepEqual(sanitizeSettings(now).settings.bindings.use, ['KeyE', 'KeyQ']);
});

test('crouch on left Ctrl, never changed, becomes C once; a key the player chose stays, and so does Ctrl chosen after that', () => {
  const at = (crouch, more = {}) => {
    const { safeCrouch, ...old } = JSON.parse(JSON.stringify(defaultSettings()));
    assert.equal(safeCrouch, true);
    return sanitizeSettings({ ...old, ...more, bindings: { ...old.bindings, crouch } }).settings;
  };
  assert.deepEqual(at(['ControlLeft', 'KeyC']).bindings.crouch, ['KeyC']);
  assert.deepEqual(at(['KeyZ', 'KeyC']).bindings.crouch, ['KeyZ', 'KeyC']);
  assert.deepEqual(at(['ControlLeft', 'KeyC'], { safeCrouch: true }).bindings.crouch, ['ControlLeft', 'KeyC']);
  assert.equal(at(['KeyC']).safeCrouch, true, 'asked once');
});

test('reloading settings does not give a rebound wheel notch back to its original action', () => {
  const settings = defaultSettings();
  settings.bindings.weaponPrev = [];
  settings.bindings.bug = ['WheelUp'];
  const { bindings } = sanitizeSettings(settings).settings;
  assert.deepEqual(bindings.bug, ['WheelUp']);
  assert.deepEqual(bindings.weaponPrev, []);
});
