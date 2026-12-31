---
paths:
  - "src/game/**"
  - "index.html"
  - "pad.html"
  - "public/**"
  - "assets/type/**"
  - "observatory/**"
---
# The shell: menus, HUD, controls, saves, numbers (src/game)

## Learned here (each cost us something once)
- Nothing sits on what the player is shooting at. A menu carries information or it goes.
- No question, no account and no legal text before the title.
- A gun or hand animation is judged with the HUD over it, at the owner's difficulty.
- A test that feeds a part by hand proves the part, not the wiring: go the way `main.js` goes.
- The browser console and a black screen hide audio crashes: `tests/frame-loop.test.js`.
- `public/googleeac0a64b052ad35f.html` is Google's proof that the site is the owner's: never remove it.

## What is where
- `game/` runtime shell: state machine, DOM UI, settings, dev-only `testhook.js`. PT-013 added three PURE modules the shell drives (and node tests cover with fake snapshots): `gamepad.js` (a pad snapshot in, actions / analog move / look out: PS5 and Xbox through the browser's standard mapping, glyphs by vendor id, dead zone + curve, aim assist, rebinding, rumble shapes), `wheel.js` (the weapon wheel: segments, tap-or-hold, the clock scale: Easy 0 / Normal 0.15 / Hard 0.05 fed to `FixedLoop.advance`, never into the sim; the SVG string), `padmenu.js` (focus movement in menus). `main.js` owns the DOM, the pad polling and the clock.
- **Clips, reloads, salvage, the Locker and mods, the whole system with every number: `design/GUNS_AND_UPGRADES.md`** (its tables are held to the code by `tests/upgrades-doc.test.js`)
- Lettering and menus: `assets/type/` our four typefaces, made by `tools/type/marrow.mjs` (`--check` in the suite; change a letter there, never the files) · `src/game/hud.css` the HUD's look (rules in `ART_BIBLE.md` "The HUD"; `tools/dev/gun-shapes.mjs` traces the guns' flat shapes from their models into `src/game/gunshapes.js`, run it after a gun changes; tests `tests/hud-look.test.js`) · `src/game/menus.css` every menu's look, rules in `ART_BIBLE.md` "The menus and the lettering", held by `tests/menus.test.js` · pictures of every page: `tools/dev/shoot-menus.mjs` (`SIZE=844x390`, `FROM=C1E1M02`); a robot with real keys on them: `tools/dev/probe-menus.mjs`; a robot that tries to lose its progress: `tools/dev/probe-saves.mjs`
- Phones and tablets: `design/MOBILE_PLAN.md` what is built, what only a real phone can answer, the owner's checklist; code in `src/game/mobile.js` (what to offer on which device, fullscreen), `touch.js` (pure: fingers -> the pad's move/look/actions), `touchui.js` (DOM), tests `tests/mobile.test.js` `tests/touch.test.js`
- Telemetry: `observatory/` (root folder) PROJECT OBSERVATORY (anonymous numbers about each run, ON by default with a switch, tied to nobody, the owner 2026-12-24; opt-in replay later: reusable SDK `contracts/ replay/ adapters/`, the ingestion Worker `worker/` on Cloudflare Free; plan and status in `design/observatory/PROJECT_OBSERVATORY.md`; budget $0, never commit data or secrets)
- A level played again from the Levels page: `src/game/purse.js` (your upgrades and parts come along, a better run pays the campaign's saves, the Locker spends there), tests `tests/purse.test.js`
- **Which levels a stranger can enter: `OUT` in `src/game/release.js`** (the owner, 2026-12-24: one a week, the rest say "Being refined and reworked, to be released soon"; only the owner's word adds one; http://localhost:5173/?public shows that game)
