// Phones and tablets, step 1: what to offer on which device (src/game/mobile.js), fullscreen, the install manifest and the lock policy. Node only: a
// fake browser, no DOM.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  isIos,
  detectCaps,
  planFor,
  goFullscreen,
  leaveFullscreen,
  touchUiVisible,
  lockWanted,
  isPlayKey,
  padTakesOver,
  IOS_HINT,
} from '../src/game/mobile.js';
import { ROOT } from './helpers.js';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1';
const ANDROID = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36';
const DESKTOP = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';
const fakeEnv = ({
  ua,
  platform = '',
  touchPoints = 0,
  fullscreen = false,
  coarse = false,
  hover = true,
  standalone = false,
  lock = true,
  iosStandalone,
} = {}) => ({
  navigator: { userAgent: ua, platform, maxTouchPoints: touchPoints, standalone: iosStandalone },
  document: { fullscreenEnabled: fullscreen },
  screen: { orientation: lock ? { lock: async () => {} } : {} },
  matchMedia: (q) => ({
    matches: q === '(pointer: coarse)' ? coarse : q === '(hover: hover)' ? hover : q === '(display-mode: standalone)' ? standalone : false,
  }),
});

test('iOS detection: an iPhone, an iPad that calls itself a Mac, and not a Mac or a PC', () => {
  assert.equal(isIos(IPHONE, 'iPhone', 5), true);
  assert.equal(isIos('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 'MacIntel', 5), true, 'iPadOS 13+ reports a Mac with a touch screen');
  assert.equal(isIos('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 'MacIntel', 0), false, 'a real Mac');
  assert.equal(isIos(DESKTOP, 'Win32', 0), false);
  assert.equal(isIos(ANDROID, 'Linux armv8l', 5), false);
});

test('iPhone Safari: no fullscreen button (the browser has none), the Add to Home Screen hint instead', () => {
  const caps = detectCaps(fakeEnv({ ua: IPHONE, platform: 'iPhone', touchPoints: 5, coarse: true, fullscreen: false, lock: false }));
  assert.equal(caps.ios, true);
  const plan = planFor(caps);
  assert.equal(plan.fullscreenButton, false);
  assert.equal(plan.installHint, 'ios');
  assert.equal(plan.touchDevice, true);
  assert.equal(planFor(caps, true).installHint, null, 'dismissed once: it stays away');
  assert.match(IOS_HINT, /Add to Home Screen/);
});

test('iPhone installed to the home screen: nothing to offer, it is already fullscreen', () => {
  const caps = detectCaps(fakeEnv({ ua: IPHONE, platform: 'iPhone', touchPoints: 5, coarse: true, iosStandalone: true }));
  assert.equal(caps.standalone, true);
  const plan = planFor(caps);
  assert.equal(plan.fullscreenButton, false);
  assert.equal(plan.installHint, null);
});

test('Android Chrome: the fullscreen button, no iOS hint; the desktop gets the button but is not a touch device', () => {
  const a = planFor(detectCaps(fakeEnv({ ua: ANDROID, platform: 'Linux armv8l', touchPoints: 5, coarse: true, fullscreen: true })));
  assert.deepEqual(a, { fullscreenButton: true, installHint: null, touchDevice: true });
  const d = planFor(detectCaps(fakeEnv({ ua: DESKTOP, platform: 'Win32', fullscreen: true })));
  assert.deepEqual(d, { fullscreenButton: true, installHint: null, touchDevice: false });
});

test('detectCaps never throws on a bare or hostile environment', () => {
  assert.doesNotThrow(() => detectCaps({}));
  assert.doesNotThrow(() =>
    detectCaps({
      matchMedia: () => {
        throw new Error('no');
      },
      navigator: null,
    }),
  );
  assert.equal(detectCaps({}).fullscreenEnabled, false);
});

test('fullscreen then landscape lock, each in its own try/catch', async () => {
  const calls = [];
  const env = {
    document: { fullscreenEnabled: true, documentElement: { requestFullscreen: async (o) => calls.push(['fs', o.navigationUI]) } },
    screen: { orientation: { lock: async (m) => calls.push(['lock', m]) } },
  };
  assert.deepEqual(await goFullscreen(env), { fullscreen: true, locked: true });
  assert.deepEqual(
    calls,
    [
      ['fs', 'hide'],
      ['lock', 'landscape'],
    ],
    'fullscreen first, then the lock',
  );
  // the lock refused (a desktop): still fullscreen, no error
  const r = await goFullscreen({
    ...env,
    screen: {
      orientation: {
        lock: async () => {
          throw new Error('NotSupportedError');
        },
      },
    },
  });
  assert.deepEqual(r, { fullscreen: true, locked: false });
  // fullscreen refused: no lock attempted
  const asked = [];
  const r2 = await goFullscreen({
    document: {
      fullscreenEnabled: true,
      documentElement: {
        requestFullscreen: async () => {
          throw Object.assign(new Error('x'), { name: 'TypeError' });
        },
      },
    },
    screen: { orientation: { lock: async () => asked.push('lock') } },
  });
  assert.equal(r2.fullscreen, false);
  assert.deepEqual(asked, []);
  // no fullscreen at all (iPhone): nothing happens
  assert.deepEqual(await goFullscreen({ document: { fullscreenEnabled: false }, screen: {} }), { fullscreen: false, locked: false });
  // leaving never throws
  await assert.doesNotReject(
    leaveFullscreen({
      document: {
        fullscreenElement: {},
        exitFullscreen: async () => {
          throw new Error('x');
        },
      },
      screen: {},
    }),
  );
});

test('the on-screen controls: shown on a phone, hidden for a real mouse, key or pad, forced on or off by the setting', () => {
  const phone = { touch: true, coarse: true },
    desk = { touch: false, coarse: false },
    touchLaptop = { touch: true, coarse: false };
  assert.equal(touchUiVisible('auto', phone, null), true);
  assert.equal(touchUiVisible('auto', phone, 'touch'), true);
  assert.equal(touchUiVisible('auto', phone, 'pad'), false, 'a pad is plugged into the phone');
  assert.equal(touchUiVisible('auto', phone, 'mouse'), false);
  assert.equal(touchUiVisible('auto', phone, 'key'), false);
  assert.equal(touchUiVisible('auto', desk, null), false);
  assert.equal(touchUiVisible('auto', touchLaptop, null), false, 'a touch laptop uses its mouse until a finger is used');
  assert.equal(touchUiVisible('auto', touchLaptop, 'touch'), true, 'then it follows the finger');
  assert.equal(touchUiVisible('on', desk, 'mouse'), true, 'forced on (a tester on a desktop)');
  assert.equal(touchUiVisible('on', desk, 'pad'), false, 'a pad still wins');
  assert.equal(touchUiVisible('off', phone, 'touch'), false);
});

test('the pointer lock is for a mouse: never asked on a touch screen, never in a script-driven browser', () => {
  assert.equal(lockWanted({}), true);
  assert.equal(lockWanted({ touchUi: true }), false);
  assert.equal(lockWanted({ automated: true }), false);
  const main = fs.readFileSync(path.join(ROOT, 'src/game/main.js'), 'utf8');
  assert.ok(main.includes('lockWanted('), 'main.js asks lockpolicy through lockWanted before requestPointerLock');
  assert.ok(!/canvas\.requestPointerLock|document\.body\.requestPointerLock/.test(main));
});

test('a phone never asks for a mouse at the start of a level, before the thumb controls are drawn', () => {
  const main = fs.readFileSync(path.join(ROOT, 'src/game/main.js'), 'utf8'),
    fn = main.slice(main.indexOf('function requestLock('), main.indexOf('askLock(canvas'));
  assert.ok(fn.includes('touchUi: touchUiVisible(settings.touch.ui, g.caps, g.lastInput)'), 'decided from the device and the last input');
  assert.ok(!fn.includes('touchUi: g.touchOn'), 'not from what is on the screen now');
  // a phone, and a phone whose browser calls its pointer a fine one (a stylus phone, a "desktop site" page) once it has been tapped
  for (const [caps, last] of [
    [{ touch: true, coarse: true }, null],
    [{ touch: true, coarse: false }, 'touch'],
  ])
    assert.equal(lockWanted({ touchUi: touchUiVisible('auto', caps, last) }), false);
  assert.equal(lockWanted({ touchUi: touchUiVisible('auto', { touch: true, coarse: false }, 'mouse') }), true, 'a touch laptop with its mouse still locks');
});

test('a phone part that calls itself a gamepad, or a volume key, does not take the thumb controls away', () => {
  const ghost = { active: true, pressed: [] },
    real = { active: true, pressed: ['Pad0'] };
  assert.equal(padTakesOver(ghost, 'touch'), false);
  assert.equal(padTakesOver(real, 'touch'), true, 'a button on a real pad takes over');
  assert.equal(padTakesOver(ghost, 'mouse'), true, 'on a computer a stick alone still does');
  for (const code of ['AudioVolumeUp', 'BrowserBack', 'MediaPlayPause', 'Unidentified', '']) assert.equal(isPlayKey({ code }), false, code);
  for (const code of ['KeyW', 'Space', 'ArrowUp', 'F9']) assert.equal(isPlayKey({ code }), true, code);
});

test('the install manifest: fullscreen, landscape, the game palette, relative paths, linked from index.html, no invented icons', () => {
  const mf = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/manifest.webmanifest'), 'utf8'));
  assert.equal(mf.name, 'HUSHFALL');
  assert.equal(mf.display, 'fullscreen');
  assert.equal(mf.orientation, 'landscape');
  assert.deepEqual(mf.display_override, ['fullscreen', 'standalone']);
  assert.ok(mf.start_url.startsWith('./') || mf.start_url === '.', 'relative: the game is served under a sub-folder on GitHub Pages and itch.io');
  assert.equal(mf.theme_color.toLowerCase(), '#0d0f14', 'the game ink');
  assert.equal(mf.background_color.toLowerCase(), '#07080c');
  const page = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  for (const i of mf.icons ?? []) {
    if (i.src.startsWith('data:')) {
      // drawn in the manifest itself: it cannot go missing, but it must be a drawing, and the one the browser's tab shows
      assert.equal(i.type, 'image/svg+xml');
      assert.match(decodeURIComponent(i.src), /^data:image\/svg\+xml,<svg xmlns='http:\/\/www\.w3\.org\/2000\/svg' viewBox='[^']+'>(<path [^>]*\/>)+<\/svg>$/);
      assert.ok(page.includes(`<link rel="icon" type="image/svg+xml" href="${i.src}">`), 'the same bell in the tab and on the phone');
      continue;
    }
    assert.ok(!i.src.startsWith('/'), 'relative icon path');
    assert.ok(fs.existsSync(path.join(ROOT, i.src.replace(/^\.\//, ''))), i.src + ' exists');
  }
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert.ok(html.includes('<link rel="manifest" href="./manifest.webmanifest">'));
  assert.ok(html.includes('name="apple-mobile-web-app-capable" content="yes"'));
  assert.ok(html.includes('name="apple-mobile-web-app-status-bar-style" content="black-translucent"'));
  assert.ok(html.includes('name="theme-color"'));
  assert.ok(/viewport-fit=cover/.test(html), 'the picture reaches under the notch; the HUD keeps to the safe area');
  assert.ok(html.includes('id="btn-fullscreen"') && html.includes('id="a2hs-hint"'));
});
