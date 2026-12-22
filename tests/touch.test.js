// Phones and tablets, step 2: the touch controls (src/game/touch.js) driven by fake fingers, and what they do to the REAL InputState and the REAL weapon
// wheel. Node only.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { TouchDevice, TOUCH_LAYOUT, TOUCH_ACTIONS, TOUCH_SETTINGS, sanitizeTouch, resolveLayout, STICK_R } from '../src/game/touch.js';
import { InputState, ACTIONS } from '../src/engine/input.js';
import { Wheel, WHEEL_SLOTS } from '../src/game/wheel.js';
import { defaultSettings, sanitizeSettings, SETTINGS_TABS } from '../src/game/settings.js';
import { ROOT } from './helpers.js';

const W = 844,
  H = 390; // an iPhone in landscape
const mk = (s = {}) => {
  const d = new TouchDevice({ ...TOUCH_SETTINGS, ...s });
  d.resize(W, H);
  return d;
};
const btn = (d, id) => d.byId.get(id);
const down = (d, id, x, y) => d.event({ type: 'down', id, x, y });
const move = (d, id, x, y) => d.event({ type: 'move', id, x, y });
const up = (d, id, x = 0, y = 0) => d.event({ type: 'up', id, x, y });

test('the layout: plain data, every action is one the game knows, every button fits the screen, no two buttons overlap', () => {
  for (const a of TOUCH_ACTIONS) assert.ok(ACTIONS.includes(a), a);
  assert.equal(new Set(TOUCH_LAYOUT.map((b) => b.id)).size, TOUCH_LAYOUT.length);
  for (const [vw, vh] of [[844, 390], [667, 375], [1024, 768], [2796 / 3, 1290 / 3]])
    for (const size of [0.6, 1, 1.6])
      for (const leftHanded of [false, true]) {
        const L = resolveLayout(vw, vh, { ...TOUCH_SETTINGS, size, leftHanded });
        for (const b of L.buttons) {
          assert.ok(b.x - b.r >= -0.5 && b.x + b.r <= vw + 0.5 && b.y - b.r >= -0.5 && b.y + b.r <= vh + 0.5, `${b.id} on screen at ${vw}x${vh} size ${size}`);
        }
        if (size <= 1)
          for (let i = 0; i < L.buttons.length; i++)
            for (let j = i + 1; j < i + 99 && j < L.buttons.length; j++) {
              const a = L.buttons[i],
                c = L.buttons[j];
              assert.ok(Math.hypot(a.x - c.x, a.y - c.y) >= (a.r + c.r) * 0.98, `${a.id} and ${c.id} overlap at ${vw}x${vh} size ${size} ${leftHanded ? 'left' : 'right'}`);
            }
      }
});

test('right-handed: buttons on the right, the stick on the left; left-handed swaps them, sprint stays by the stick', () => {
  const R = resolveLayout(W, H, { ...TOUCH_SETTINGS, leftHanded: false }),
    L = resolveLayout(W, H, { ...TOUCH_SETTINGS, leftHanded: true });
  const get = (lay, id) => lay.buttons.find((b) => b.id === id);
  assert.ok(get(R, 'fire').x > W / 2 && get(L, 'fire').x < W / 2);
  assert.ok(get(R, 'sprint').x < W / 2 && get(L, 'sprint').x > W / 2, 'run is under the moving thumb');
  assert.equal(R.stick.side, 'l');
  assert.equal(L.stick.side, 'r');
  assert.ok(Math.abs(get(R, 'fire').x - (W - get(L, 'fire').x)) < 1, 'an exact mirror');
});

test('the safe area (a notch, the home bar) keeps buttons out of it', () => {
  const L = resolveLayout(W, H, TOUCH_SETTINGS, { left: 47, right: 47, top: 0, bottom: 21 });
  for (const b of L.buttons) assert.ok(b.x - b.r >= 47 - 0.5 && b.x + b.r <= W - 47 + 0.5 && b.y + b.r <= H - 21 + 0.5, b.id);
});

test('the floating stick: it appears where the thumb lands, gives analog -1..1, forward is up, and the centre is dead', () => {
  const d = mk(),
    R = d.layout.stick.r;
  assert.ok(R > 0 && R === STICK_R * Math.min(W, H));
  down(d, 1, 120, 250);
  assert.deepEqual(d.poll().move, [0, 0], 'just landed: no push');
  move(d, 1, 120, 250 - R * 0.5);
  let m = d.poll().move;
  assert.ok(m[1] > 0.2 && m[1] < 0.7 && m[0] === 0, 'half a radius up = about half forward, got ' + m);
  move(d, 1, 120 + R * 3, 250);
  m = d.poll().move;
  assert.ok(m[0] > 0.99 && Math.abs(m[1]) < 1e-9, 'far right, clamped to 1: ' + m);
  const f = d.fingers.get(1);
  move(d, 1, f.ox - R * 0.05, f.oy); // (the centre followed the thumb to the right, by design)
  assert.deepEqual(d.poll().move, [0, 0], 'inside the dead zone');
  up(d, 1);
  assert.deepEqual(d.poll().move, [0, 0], 'let go: stopped');
});

test('a stick thumb dragged far past the rim drags the stick centre along (no re-grab on a long run)', () => {
  const d = mk(),
    R = d.layout.stick.r;
  down(d, 1, 100, 300);
  move(d, 1, 100 + R * 6, 300);
  const f = d.fingers.get(1);
  assert.ok(f.ox > 100, 'the centre followed');
  move(d, 1, 100 + R * 6 - R * 1.5, 300); // pull back by 1.5 R: past the centre now, so it reverses at once
  assert.ok(d.poll().move[0] <= 0.05);
});

test('look: a swipe off any button turns the view; right = turn right (negative yaw: positive is LEFT in the sim), up = look up; invert and sensitivity work', () => {
  const d = mk();
  down(d, 2, 600, 200);
  move(d, 2, 700, 200);
  let o = d.poll();
  assert.ok(o.look[0] < 0 && o.look[1] === 0, 'swipe right = turn right = negative yaw: ' + o.look);
  move(d, 2, 700, 150); // finger up 50 px
  o = d.poll();
  assert.ok(o.look[1] > 0, 'finger up = look up = positive pitch');
  assert.deepEqual(d.poll().look, [0, 0], 'consumed: nothing the next frame');
  const inv = mk({ invertY: true });
  down(inv, 2, 600, 200);
  move(inv, 2, 600, 150);
  assert.ok(inv.poll().look[1] < 0, 'inverted');
  const slow = mk({ lookSens: 0.5 }),
    fast = mk({ lookSens: 2 });
  for (const t of [slow, fast]) {
    down(t, 2, 600, 200);
    move(t, 2, 640, 200);
  }
  assert.ok(Math.abs(fast.poll().look[0] / slow.poll().look[0] - 4) < 1e-9, 'sensitivity is a plain multiplier');
});
test('the look scale (the sights, aim assist) multiplies a swipe', () => {
  const a = mk(),
    b = mk();
  for (const t of [a, b]) {
    down(t, 2, 600, 200);
    move(t, 2, 640, 200);
  }
  assert.ok(Math.abs(b.poll(0.5).look[0] * 2 - a.poll(1).look[0]) < 1e-12);
});

test('MULTI-TOUCH: move + look + fire at the same moment, each with its own role, and none steals another', () => {
  const d = mk(),
    fire = btn(d, 'fire');
  down(d, 1, 110, 250); // left thumb: stick
  move(d, 1, 110, 200);
  down(d, 3, fire.x, fire.y); // right thumb on FIRE
  down(d, 2, 560, 120); // another finger: look
  move(d, 2, 600, 120);
  move(d, 3, fire.x + 5, fire.y + 5); // the fire thumb wobbles: still holding fire, never looks
  const o = d.poll();
  assert.ok(o.move[1] > 0.3, 'moving');
  assert.ok(o.look[0] < 0, 'looking');
  assert.deepEqual(o.actions.pressed, ['fire'], 'firing (once)');
  assert.deepEqual(d.poll().actions.pressed, [], 'and held, not re-pressed');
  assert.ok(d.view().buttons.find((b) => b.id === 'fire').down);
  up(d, 2);
  assert.ok(d.poll().move[1] > 0.3, 'lifting the look finger leaves the stick alone');
  up(d, 3);
  assert.deepEqual(d.poll().actions.released, ['fire']);
  assert.ok(d.poll().move[1] > 0.3, 'still moving');
});

test('a second finger in the stick zone while the stick is taken looks instead; a finger on a button never starts a stick or a look', () => {
  const d = mk();
  down(d, 1, 100, 250);
  down(d, 2, 200, 300);
  assert.equal(d.fingers.get(2).role, 'look');
  const aim = btn(d, 'aim');
  down(d, 3, aim.x, aim.y);
  assert.equal(d.fingers.get(3).role, 'button');
  move(d, 3, aim.x - 80, aim.y);
  assert.deepEqual(d.poll().look, [0, 0], 'a finger holding AIM that wanders does not look');
});

test('hold buttons press on touch and release on lift; tap buttons press once; a cancelled touch releases too', () => {
  const d = mk();
  for (const [id, action] of [['fire', 'fire'], ['aim', 'aim'], ['use', 'use'], ['melee', 'melee'], ['load', 'load'], ['lamp', 'lamp'], ['pause', 'pause'], ['map', 'map']]) {
    const b = btn(d, id);
    down(d, 7, b.x, b.y);
    assert.deepEqual(d.poll().actions.pressed, [action], id);
    d.event({ type: 'cancel', id: 7 });
    assert.deepEqual(d.poll().actions.released, [action], id + ' cancel releases');
  }
});

test('sprint is a latch: tap on, tap off; it ends by itself when the stick is let go after being pushed (like the pad)', () => {
  const d = mk(),
    s = btn(d, 'sprint');
  down(d, 5, s.x, s.y);
  up(d, 5);
  let o = d.poll();
  assert.deepEqual(o.actions.pressed, ['sprint']);
  assert.deepEqual(o.actions.released, [], 'lifting the finger does not end a latch');
  assert.ok(d.view().buttons.find((b) => b.id === 'sprint').latched);
  down(d, 6, 150, 300);
  assert.deepEqual(d.poll().actions.released, [], 'a neutral stick does not end it before it was pushed');
  move(d, 6, 150, 300 - d.layout.stick.r);
  d.poll();
  up(d, 6);
  o = d.poll();
  assert.deepEqual(o.actions.released, ['sprint'], 'stick let go: the run ends');
  // tap off by hand
  down(d, 5, s.x, s.y);
  up(d, 5);
  assert.deepEqual(d.poll().actions.pressed, ['sprint']);
  down(d, 5, s.x, s.y);
  up(d, 5);
  assert.deepEqual(d.poll().actions.released, ['sprint'], 'the second tap ends it');
});

test('into the REAL InputState: the same calls the pad makes give a move, a look, a held fire and an edge use', () => {
  const d = mk(),
    inp = new InputState(),
    fire = btn(d, 'fire'),
    use = btn(d, 'use');
  const frame = () => {
    const o = d.poll();
    for (const a of o.actions.released) inp.release(a);
    for (const a of o.actions.pressed) inp.press(a);
    inp.setAnalog(o.move[0], o.move[1]);
    inp.addYaw(o.look[0]);
    inp.addPitch(o.look[1]);
  };
  down(d, 1, 100, 300);
  move(d, 1, 100, 300 - d.layout.stick.r);
  down(d, 2, 600, 200);
  move(d, 2, 640, 180);
  down(d, 3, fire.x, fire.y);
  down(d, 4, use.x, use.y);
  frame();
  let cmd = inp.sample();
  assert.ok(cmd.move[1] > 0.9 && cmd.fire && cmd.use && cmd.yaw < 0 && cmd.pitch > 0, JSON.stringify(cmd));
  frame();
  cmd = inp.sample();
  assert.ok(cmd.fire && !cmd.use, 'fire is held, use was one edge');
  up(d, 3);
  frame();
  assert.equal(inp.sample().fire, false);
  // fire-toggle accessibility setting still works through touch: one tap holds the trigger
  inp.setToggle('fire', true);
  down(d, 3, fire.x, fire.y);
  up(d, 3);
  frame();
  assert.equal(inp.sample().fire, true);
  assert.equal(inp.sample().fire, true, 'trigger stays down');
});

test('the weapon wheel: a tap is "last weapon"; a hold opens the REAL Wheel and sliding the thumb picks a segment; lifting equips it', () => {
  const d = mk(),
    w = new Wheel(),
    b = btn(d, 'weapon');
  assert.equal(b.action, 'weaponLast');
  // tap
  down(d, 1, b.x, b.y);
  assert.deepEqual(d.poll().actions.pressed, ['weaponLast']);
  w.press(0);
  up(d, 1);
  assert.deepEqual(d.poll().actions.released, ['weaponLast']);
  assert.deepEqual(w.release(), { tap: true, pick: -1 }, 'a short press is a tap');
  // hold: opens after the hold time, then the finger slides right to segment 90 degrees clockwise from the top
  down(d, 1, b.x, b.y);
  d.poll();
  w.press(1000);
  assert.ok(w.tick(1300), 'opens after the hold time');
  const reach = 0.22 * Math.min(W, H);
  move(d, 1, b.x + reach, b.y); // straight right
  const v = d.poll().wheel;
  assert.deepEqual(v.map((x) => Math.round(x * 100) / 100), [1, 0]);
  w.stick(v[0], v[1]);
  const slot = WHEEL_SLOTS[w.sel];
  assert.ok(w.sel >= 0 && slot, 'a segment is chosen');
  // 10 segments, 36 degrees each: 90 degrees falls between 2 (72) and 3 (108); the nearest rounding picks one of them
  assert.ok([2, 3].includes(w.sel), 'right of centre = the third or fourth segment, got ' + w.sel);
  up(d, 1);
  const r = w.release();
  assert.equal(r.tap, false);
  assert.equal(r.pick, slot.slot);
  assert.equal(d.poll().wheel, null, 'no finger, no vector');
});

test('a menu or a pause releases everything and reports nothing; a held finger cannot fire later', () => {
  const d = mk(),
    f = btn(d, 'fire');
  down(d, 1, f.x, f.y);
  down(d, 2, 100, 250);
  d.poll();
  const o = d.poll(1, false);
  assert.ok(o.actions.released.includes('fire'));
  assert.deepEqual(o.move, [0, 0]);
  assert.equal(d.fingers.size, 0);
  assert.deepEqual(d.poll().actions, { pressed: [], released: [] });
  up(d, 1); // the late lift of a finger that is no longer known: harmless
  assert.deepEqual(d.poll().actions, { pressed: [], released: [] });
});

test('a lost "up" (the same finger id lands again) is tidied: the old press is released first', () => {
  const d = mk(),
    f = btn(d, 'fire');
  down(d, 1, f.x, f.y);
  d.poll();
  down(d, 1, f.x, f.y);
  const o = d.poll();
  assert.deepEqual(o.actions.released, ['fire']);
  assert.deepEqual(o.actions.pressed, ['fire']);
});

test('settings: defaults, clamping, hostile input, and a tab for the key', () => {
  assert.deepEqual(sanitizeTouch(undefined), TOUCH_SETTINGS);
  const s = sanitizeTouch({ ui: 'banana', size: 99, opacity: -1, leftHanded: 'yes', lookSens: NaN, invertY: true, deadzone: 5 });
  assert.equal(s.ui, 'auto');
  assert.equal(s.size, 1.6);
  assert.equal(s.opacity, 0.2);
  assert.equal(s.leftHanded, false);
  assert.equal(s.lookSens, 1);
  assert.equal(s.invertY, true);
  assert.equal(s.deadzone, 0.4);
  const d = defaultSettings();
  assert.deepEqual(d.touch, TOUCH_SETTINGS);
  assert.ok(Object.values(SETTINGS_TABS).some((t) => t.keys.includes('touch')), 'touch has a tab');
  assert.deepEqual(sanitizeSettings({ ...d, touch: { ui: 'on', size: 1.2 } }).settings.touch.ui, 'on');
  assert.deepEqual(sanitizeSettings({ ...d, touch: 7 }).settings.touch, TOUCH_SETTINGS, 'a damaged touch block falls back');
  const old = { ...d };
  delete old.touch;
  assert.deepEqual(sanitizeSettings(old).settings.touch, TOUCH_SETTINGS, 'a save from before touch existed');
});

test('the panel has a control for every touch setting, ids the panel test can find', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  for (const id of ['set-touchui', 'set-touchsize', 'set-touchopacity', 'set-touchlook', 'set-touchinvert', 'set-touchhand']) assert.ok(html.includes(`id="${id}"`), id);
  assert.ok(html.includes('id="touch-ui"'));
  const ui = fs.readFileSync(path.join(ROOT, 'src/game/ui.js'), 'utf8');
  for (const id of ['set-touchui', 'set-touchsize', 'set-touchopacity', 'set-touchlook', 'set-touchinvert', 'set-touchhand']) assert.ok(ui.includes(`$('${id}')`), id + ' wired');
});

test('main.js: touch is polled after the pad, never asks for the lock, and never feeds the simulation directly', () => {
  const main = fs.readFileSync(path.join(ROOT, 'src/game/main.js'), 'utf8');
  assert.ok(/pollPad\(dt\);\s*pollTouch\(\);/.test(main));
  assert.ok(/canvas\.addEventListener\('mousedown', \(e\) => \{\s*if \(g\.mode !== 'playing' \|\| g\.touchOn\) return;/.test(main), 'an emulated mouse press from a finger is ignored');
  const touchSrc = fs.readFileSync(path.join(ROOT, 'src/game/touch.js'), 'utf8');
  assert.ok(!/from '\.\.\/engine\/world/.test(touchSrc), 'touch.js never imports the sim');
  assert.ok(!/requestPointerLock/.test(touchSrc + fs.readFileSync(path.join(ROOT, 'src/game/touchui.js'), 'utf8')));
});
