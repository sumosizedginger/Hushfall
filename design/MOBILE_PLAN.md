# HUSHFALL on phones and tablets

Written 2026-12-06 on branch `claude/mobile-play-bedab0`. **Nothing here has been seen on a real phone, or in any browser.** Every claim below is
marked BUILT (the code exists), TESTED (a node test runs it with fake fingers / a fake browser) or UNSEEN (only a real device can answer it).

## What it does, in plain words

1. **Play fullscreen.** The title screen has a "Play fullscreen" button. It asks the browser for fullscreen, then asks the screen to stay sideways
   (landscape). Where the browser has no fullscreen at all (iPhone Safari) the button is hidden and a short "Add to Home Screen" note shows instead.
2. **Install it like an app.** A web manifest (`public/manifest.webmanifest`) and the iOS meta tags make "Add to Home Screen" open HUSHFALL
   fullscreen with no browser bars.
3. **Touch controls.** Left thumb: a floating stick (appears wherever you touch on the left half). Right side: drag anywhere that is not a button to
   look. Buttons: FIRE, AIM (both held), USE, MELEE, LOAD (cycles ammunition loads, the game's "reload"), LAMP, GUNS (tap = last weapon, hold = the
   weapon wheel, slide the thumb to pick), RUN (tap on, tap off; it also ends when you let go of the stick), pause and map at the top.
   There is **no jump** in HUSHFALL, so there is no jump button.
4. They show only on a touch device, hide when you use a mouse, keyboard or pad, and can be forced On or Off in Settings, Mouse and pad.
   Settings: size, opacity, look speed, invert, left-handed layout. Menus and the HUD got phone-size CSS and safe-area (notch) padding.
5. A finger never asks for the mouse lock, and the pointer-lock policy (`lockpolicy.js`) still refuses it in script-driven browsers.

## How it fits the game (so nobody breaks the rules)

The simulation is untouched. `touch.js` is pure: finger events in, the same things the pad produces out (analog move, look, actions pressed and
released). `main.js` feeds those to the same `InputState` the keyboard and pad use, one call per frame (`pollTouch`, right after `pollPad`). The
weapon wheel is the existing `Wheel`; the touch button just presses and releases "last weapon" and slides the wheel's vector. No telemetry.

| File | What |
|---|---|
| `src/game/mobile.js` | pure: what to offer on which device, fullscreen + landscape, when the buttons show, the lock rule |
| `src/game/touch.js` | pure: layout data, fingers to actions, settings |
| `src/game/touchui.js` | DOM: draws the buttons, forwards pointer events (no rules in it) |
| `public/manifest.webmanifest` | the install manifest (Vite copies it to `dist/` root) |
| `tests/mobile.test.js`, `tests/touch.test.js` | the node tests |

## Status

| Item | State |
|---|---|
| Fullscreen button + landscape lock logic, platform decisions | BUILT, TESTED (fake browsers: iPhone, installed iPhone, Android, desktop) |
| Manifest + iOS meta tags + manifest link | BUILT; the manifest's contents are TESTED; that a browser accepts it is UNSEEN |
| **App icons** | **A drawn bell (SVG) since 2026-12-27, in the manifest and the browser's tab; the PNG ones are NOT DONE.** Chrome will not offer "Install" without square 192 and 512 px PNG icons, and iOS wants an apple-touch-icon. The only existing art (`assets/baked/ui_title_art.png`) is 1280x720, so icons need a square crop: an image job. I did not run it (no bake without a yes). Until then the browser picks its own fallback icon. |
| Touch device: stick, look, buttons, latch, wheel, multi-touch, left-handed, safe area | BUILT, TESTED (fake fingers into the real `InputState` and `Wheel`) |
| Overlay drawing (`touchui.js`), CSS, button placement at real sizes | BUILT; **UNSEEN** (a node test checks the buttons fit and do not overlap at four screen sizes, not that it looks good) |
| Settings (6 controls, saved, repaired, in a tab) | BUILT, TESTED |
| Menu / HUD readability on a phone | BUILT as CSS only; **UNSEEN** |
| `npm run build`, `check-dist` | **NOT RUN.** This worktree has no `node_modules`, so Vite cannot run, and I was told not to install. The manifest is a plain `public/` file and `index.html` uses only relative paths, so I expect both to pass, but that is an expectation. |
| The type-check test (`K5`) | cannot run here for the same reason (no TypeScript installed); every other test I ran passed |
| Map evidence in `validation/` | now stale because `src/` changed; expected, not regenerated |

## Only a real phone can answer

- **Performance.** The quality governor (`src/game/quality.js`) steps the pixel width down when frames are slow; the default is 960 px wide since
  2026-12-22 (it was 480), it may fall to 400, and that should help, but no one has measured a phone's frame rate. Check it on one cheap Android and one iPhone.
- **The controls themselves (2026-12-22).** The owner's mother could not move or turn on her phone. Two causes found and fixed: a level start asked
  for the mouse lock before the thumb controls were up, and a phone part that reports itself as a gamepad (or a volume key) could take the controls
  away. Which one she met is not known, and her phone has not been tried again.
- **Thumb comfort.** Button positions are a first guess from the layout rules, not from holding a phone. Reach, size, and whether FIRE and the
  look-swipe fight each other (a right thumb that fires cannot also look: the design expects look with the left-over finger or fire with the left)
  are the main unknowns. A second fire button on the stick side is the obvious fix if it is awkward.
- **iOS audio unlock.** The game unlocks audio on the first `pointerdown`/`keydown`; iOS wants a touch gesture that ends in a `touchend`/`click`. A
  tap on a title button is a click, so it likely works, but it is unproven.
- **Orientation lock.** `screen.orientation.lock` only works in fullscreen and not in every browser; a phone held upright shows a squashed game.
- **Battery and heat.** A 3D game at 60 fps on a phone gets warm; the governor does not look at temperature.
- **Pause on notifications.** The game already pauses when the page is hidden; whether a pulled-down notification shade counts depends on the browser.
- **iOS fullscreen.** iPhone Safari has none in a normal tab; only "Add to Home Screen" gives it. iPad Safari does have fullscreen.
- **Cinematics** skip with a tap (added), the Journal and the Locker are ordinary buttons: all unseen.

## Owner checklist (10 minutes, on the phone)

1. Open the game URL on the phone. Do the title buttons feel big enough? Does the notch cover anything?
2. Tap **Play fullscreen** (Android) or **Share, Add to Home Screen** (iPhone) and open it from the icon. Is it fullscreen and sideways?
3. Start the **Training yard**. Can you walk (left thumb), look (right thumb), fire, aim, use a door, open the weapon wheel by holding GUNS?
4. Is anything covered by your thumbs? Is the health/ammo bar readable between them? Say which button you reach badly.
5. Settings, Mouse and pad: try the left-handed layout, bigger buttons, and the look speed.
6. Does it run smoothly? Does the picture get chunkier by itself? Does the phone get hot after five minutes?
7. Do you hear sound after the first tap?
8. Plug in a Bluetooth pad or keyboard: do the buttons hide?

## Next steps once a phone has been tried

1. Square icons (a bake job: needs a named yes). 2. Run `npm ci`, `npm run build`, `node tools/dev/check-dist.mjs` and the K5 type check.
3. Adjust the layout from your thumb report (`TOUCH_LAYOUT` in `touch.js` is plain numbers). 4. A real-phone pass with the governor's numbers.
5. When the consent screen on `feature/observatory` lands, the CSS here is generic (`.screen`/`.panel`, safe-area padding), so it should fit.
