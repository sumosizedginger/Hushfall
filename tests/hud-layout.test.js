// FREEZE F2 and F3 (round 1: Grok's "the oil count sits on the weapon bar" and "the corner map is a dark box", Gemini's and Codex's "the labels are
// small at 1080p"). tools/dev/probe-hud.mjs (a real-page job) found the real fault: with the lantern,
// the noise tell, a load, ten guns, three keys and the log badge all on, the HUD ran off the right edge of a 1280 or 1366 wide window (the kills
// panel and the keys were cut off); it was clean from 1600 up. The fix is CSS, so a browser decides what it
// looks like (the probe: clean at seven sizes from 1024 x 600 to 2560 x 1440); this holds the rules that make it so, and the corner map's drawing,
// which node can run.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { drawMinimap, MINIMAP } from '../src/game/minimap.js';
import { ROOT } from './helpers.js';

const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\r\n/g, '\n'),
  html = read('index.html'),
  css = read('src/game/hud.css');
const rule = (sel) => {
  const i = css.indexOf('\n' + sel + '{');
  assert.ok(i >= 0, sel + ' has a rule');
  return css.slice(i + 1, css.indexOf('}', i) + 1);
};
/** the least size of a font in a rule, in px */
const least = (r) => +r.match(/font:[^;]*?(?:clamp\()?(\d+)px/)[1];

test("the HUD wraps instead of running off the window, the strip of guns wraps inside its own width, and everything grows with the window's height", () => {
  assert.match(rule('#hud'), /flex-wrap:wrap/);
  assert.match(rule('#hud-weapons'), /flex-wrap:wrap/);
  assert.match(rule('#hud-weapons'), /max-width:100%/);
  for (const s of ['#hud .stat b', '#hud .stat small', '#hud-keys small', '#hud .side', '#comms', '#objective']) {
    assert.match(rule(s), /clamp\(\d+px,[\d.]+vh,\d+px\)/, s + ' grows');
    assert.ok(least(rule(s)) >= 13, s + ' is never under 13 px');
  }
  assert.match(rule('#hud .stat.big b'), /font-size:clamp\(42px,/, 'what keeps you alive is the largest thing there');
  assert.match(rule('#hud .stat'), /background:var\(--gauge\)/, 'each reading on its own plate: the held lantern sits behind them');
  assert.match(html, /--ui:"Bahnschrift"/);
});

test('with larger text (the owner plays so) what hangs under the corner map still hangs there: zoom multiplies a distance too, so each is divided by it', () => {
  for (const l of [...css.matchAll(/#hud \.side\{[^}]*top:(calc[^;}]*)/g), ...html.matchAll(/#toasts\{top:(calc\(\([^;}]*)/g)])
    assert.match(l[1], /\/var\(--ui-scale\)/, l[0].slice(0, 90));
});
test('the message box sits top left under the objective, never over the gun, and its text grows with the window', () => {
  assert.match(rule('#comms'), /left:16px;top:calc\(var\(--obj-b,0px\) \+ 14px\)/);
  assert.ok(!/bottom:/.test(rule('#comms')), 'not anchored to the bottom of the picture any more');
  assert.match(read('src/game/ui.js'), /setProperty\?\.\('--obj-b'/);
});

test('the corner map grows with the window and the toast column keeps clear of it, in both sizes', () => {
  assert.match(html, /#minimap\{[^}]*width:clamp\(147px,16\.5vh,240px\)/);
  assert.match(html, /body\[data-minimap=large\] #minimap\{width:clamp\(203px,24vh,340px\)\}/);
  assert.match(html, /body\[data-minimap=small\] #toasts\{top:calc\(\(clamp\(147px,16\.5vh,240px\) \+ 34px\)\/var\(--ui-scale\) \+ 22px\)\}/);
  assert.match(html, /body\[data-minimap=large\] #toasts\{top:calc\(\(clamp\(203px,24vh,340px\) \+ 38px\)\/var\(--ui-scale\) \+ 22px\)\}/);
  assert.equal((2 * MINIMAP.sizes.small.r + 1) * MINIMAP.sizes.small.s, 147, 'the small map is 147 px in its own pixels: the clamp starts at its natural size');
  assert.equal((2 * MINIMAP.sizes.large.r + 1) * MINIMAP.sizes.large.s, 203);
});

test('the corner map draws a faint dot grid on unexplored ground, brighter floor than before, and nothing on a cell that is explored', () => {
  const calls = [],
    ctx = new Proxy(
      {},
      {
        get: (o, k) =>
          k in o
            ? o[k]
            : (...a) => {
                calls.push([k, a, o.fillStyle]);
              },
        set: (o, k, v) => {
          o[k] = v;
          return true;
        },
      },
    );
  const canvas = { width: 0, height: 0, getContext: () => ctx };
  const model = {
    cell: 2,
    player: { x: 20, z: 20, yaw: 0 },
    cells: [
      { cx: 10, cz: 10, kind: 'floor' },
      { cx: 11, cz: 10, kind: 'floor' },
      { cx: 12, cz: 10, kind: 'wall' },
    ],
    doors: [],
    exits: [],
    switches: [],
  };
  assert.equal(drawMinimap(canvas, model, 'small'), true);
  const { r, s } = MINIMAP.sizes.small,
    side = 2 * r + 1;
  assert.equal(canvas.width, side * s);
  const dots = calls.filter(([k, a, fs]) => k === 'fillRect' && a[2] === 1 && a[3] === 1 && /rgba\(226,211,168,0\.15/.test(String(fs)));
  assert.ok(dots.length > (side * side) / 9 && dots.length < (side * side) / 3, 'a quarter of the unexplored cells carry a dot: ' + dots.length);
  const explored = new Set(model.cells.map((c) => c.cx - 10 + r + ',' + (c.cz - 10 + r))); // cell offsets from the player's cell (10, 10)
  for (const [, a] of dots) assert.ok(!explored.has(Math.floor(a[0] / s) + ',' + Math.floor(a[1] / s)), 'no dot on an explored cell');
  const floor = calls.find(([k, , fs]) => k === 'fillRect' && String(fs).toLowerCase() === '#cdb988');
  assert.ok(floor, 'explored floor is drawn as paper');
  assert.equal(drawMinimap(canvas, model, 'off'), false, 'off draws nothing');
});
