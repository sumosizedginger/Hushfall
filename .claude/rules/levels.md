---
paths:
  - "maps/**"
  - "maps-src/**"
  - "maps-dev/**"
  - "routes/**"
  - "src/render/works_*.js"
  - "design/LEVEL_*.md"
  - "design/level-sheets.json"
  - "tools/mapkit/**"
---
# Levels

## Learned here (each cost us something once)
- What stops you is as big as what you see: give a `solid` or `post` its `body` ([[x0, z0, x1, z1]] in metres) when the piece does not fill its cell (`tests/bodies.test.js`).
- One level at a time: the drawing and the music first, the owner's yes, then building (the `level` skill). The layouts of levels 1 to 5 and 7 are liked: no wall of theirs moves.
- THE CARD COMES BEFORE THE BAKE: `level-card.mjs <ID> --all`, and only then the light (`bake-box.mjs` refuses otherwise). After ANY change, one barrel too.
- A robot hides a door that explains nothing, because it is told the way. A shut thing says what it wants.
- A test that starts in a fresh room cannot see what play has used up: play the whole route.
- The owner's own Easy run is the measure; Normal costs about 1.5 times as much, Hard 2. Sixteen robot runs are too few to tune on: `pod-balance.mjs --runs=60`.
- What is said in two places (a tower and its target) drifts apart in silence: a test compares the two.
- No waves, no last stands, nobody in closets; most monsters wait in pods; a secret is found fairly easily and shows its prize.

- A flag of a map that changes a rule (`leaps`, `edges`) is tested both ways: with it, and that every other map is as it was.
- `tower.hull` (works file): the outer faces of that ring of walls are not drawn, for a level whose outside is modelled on its own.

## Commands
- `npm run map -- <ID> [--browser]` the per-map loop (compile, plan, evidence, verify-map, validate -> one verdict); `npm run map -- --list`; `npm run map:new -- <ID>`
- `npm run verify-map -- <ID>` regenerate `validation/maps/<ID>.json` (routes x 3 difficulties, viability, gate-skip, ammo slack, robustness, source hashes)
- `npm run build-map -- <ID>` (`tools/mapkit/compile.mjs`) compile `maps-src/<ID>.level.mjs` · `npm run mapview -- <ID>` top-down plan into `review/maps/`
- `node tools/dev/fun-gates.mjs <ID...>` one map's node gates + its strict tests · `node tools/dev/map-check.mjs <ID...>` the cheap half of `tests/maps.test.js`
- `node tools/dev/fp-par.mjs save|check <file.json> --jobs=12` did any route change (save BEFORE, check AFTER; baselines in the scratchpad) · `node tools/dev/route-fingerprint.mjs save|check <file> [ID...]` the same, per map
- `HITS=1 node tools/dev/dbg-route.mjs maps/<ID>.json routes/<ID>.main.route.json normal 1` who hurt the bot
- `node tools/bake-light.mjs <ID> [--quick]` the baked bounced light of a level that has set pieces (node only, about 3 min) · `node tools/dev/bake-box.mjs <ID> [--jobs=8]` the same in a private copy, so `src` may be edited meanwhile · `node tools/dev/glsl-check.mjs [ID]` do a level's shaders compile on this machine's driver (no browser; run after any shader change)
- `node tools/dev/curve-report.mjs` the difficulty table · `node tools/dev/difficulty-ratio.mjs [ID...]` how hard Normal and Hard are against Easy (the owner's rule: 1 / 1.5 / 2) · `node tools/dev/step-cost.mjs --all` the simulation step's cost · `node tools/dev/director-audit.mjs [--write|--laws|--routes]` the level designer's numbers
- `node tools/dev/write-routes.mjs <ID>` routes from a source's `waypoints` · `node tools/dev/trap-cells.mjs [ID...]` no trap · `node tools/dev/route-story.mjs <ID>` what a route makes the player read · `node tools/dev/materials-lint.mjs` rooms without an accent

## What is where
- Content: `maps/<ID>.json` (grid + entities + doors + secrets + scenery + messages + intro/outro), `routes/<ID>.<name>.route.json` (canonical semantic routes). Engine tests use FROZEN fixtures in `tests/fixtures/`; tests of the shipped level are `tests/shipped.test.js` + `tests/story.test.js`. `src/look/` = frozen look demo; delete when redundant.
- **What every rebuilt level must be: `design/LEVEL_REQUIREMENTS.md`** (from levels 1 and 2, in the owner's words; a level never reuses the trick of the level before it). Level 3: `design/LEVEL_3_DESIGN.md` (built; how it came about is `design/LEVEL_3_PLAN.md`). Level 4: `design/LEVEL_4_DESIGN.md` (built, not played). Secrets of levels 1 to 5: `design/SECRETS_1_TO_5.md` (a drawing: nothing of it is built before the owner has looked it over). One achievement for each level (a plan, nothing built): `design/ACHIEVEMENTS.md`. Level 5: `design/LEVEL_5_DESIGN.md` (built, not played; its tune and the pod that carries you have the owner's yes). Level 7: `design/LEVEL_7_DESIGN.md` (built, played once; the operator is `src/render/operator.js`, her room and radio `listening.js`, a hole in a wall that is drawn only `holes.js`; the house without current is `src/engine/wings.js`, its look `src/render/signalkit.js` `works_signal.js` `signalview.js` `litair.js` `hunglights.js` `comfort.js`, the Mender's pod `snowdrops.js`, its tune `src/audio/theme_goahead.js`; a pod with `iron: true` opens for its key alone, whoever is in it). Level 6: `design/LEVEL_6_DESIGN.md` (built; the tide is `src/engine/springtide.js`, its look `src/render/works_ferry.js` `motorcars.js` `ferryrooms.js` `springsea.js` (the water) `shipwake.js` (the winch, and the ship that lights up); cars that blow up: `src/engine/motors.js` `src/render/motorview.js`; played once, notes of 2026-12-29 acted on; tunes kept for later levels lie in `design/music/`)
- **Every level after the first five: `design/THE_REST.md`** (a drawing: the one idea, the big fight, the monster, the gun and the prize of each of the 62; prizes lie BEFORE the fight that wants them; `node tools/dev/rest-check.mjs` = nothing left out)
- Levels and numbers: `design/FUN_CHECK.md` · `design/DIRECTOR_AUDIT.md` (generated) · `design/LEVEL_B.md` · `design/level-floors.json` · `maps-src/skill/` · `design/DIFFICULTY_CURVE.md` (generated) · `design/PERFORMANCE_PLAN.md` · `design/HARDENING.md`
