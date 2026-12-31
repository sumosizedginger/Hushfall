---
paths:
  - "src/engine/**"
---
# The simulation (src/engine)

## Learned here (each cost us something once)
- Pure and deterministic: no DOM, no Three.js, no clock, no `Math.random`; `dmath.js` instead of `Math.sin` and its kind (browsers differ in the last digit, and then replays do too).
- No NEW tie to Hushfall in a file that `design/engine-map.json` calls `engine`: no level id, no creature by name. `tests/engine-line.test.js` counts them; the number only shrinks.
- What a save holds is a number, a text or a list, never `true` where a number is meant: load back what a new state can save.
- A list that grows here (`PICKUPS`, `ENEMIES`) needs a test that walks the whole list on the drawing and the sound side.
- An experiment that gives the same numbers to the last digit has changed nothing. Look for the copy nobody reads.
- Never the formatter over `mapformat.js` or `falls.js` as whole files (`.prettierignore`).

## What is where
- `engine/` pure JS, no DOM/Three (Gate 2 added `terrain.js` heights/ceilings/step rules, `nav.js` BFS distance field for enemies, `script.js` switches/triggers/actions/sector movement, `viability.js` the shared viability + quality gates): `world.js` fixed-step deterministic sim (plain-data state, seeded RNG, event queue), `mapformat.js` + `reach.js` (ASCII grid + entity list, validation, reachability with keys), `input.js` (devices -> actions -> per-tick cmd, tap latch, toggle mode), `automap.js` (sim-saved exploration + drawable model), `loop.js` (fixed-step accumulator), `save.js` (versioned, migrations, explicit invalidation), `bot.js` + `harness.js` (route bot acting only through InputState), `progress.js` (campaign progression, owner decision PT-008: rank per map, salvage, the Locker's upgrade tiers and the ammunition/armour caps they raise; the sim reads only the tiers, the shell owns salvage/records/buying; every number is an unplayed first guess), `defs.js` (all tunables; the gun parts in `moddefs.js`; PT-013: each weapon's identity block `hit` / `burn` / `charge` / `water` / `vael`, the melee `swing` tables, `GUARD`, `BASH`, `MELEE_ORDER`, an enemy's `poise`), `hitvolume.js` (the volume a SHOT tests: `height` is the drawn height, optional `hitRadius`/`hitForward`; `radius` stays the movement collider).
- Doors that say what they want: `src/engine/doorrules.js`, the goal that comes back `src/game/goal.js`. The Mender's glass shell: `src/engine/shell.js` `forks.js`, `src/render/shellfx.js`, `src/audio/synth_shell.js`. Melee weapons are taken by hand, everything else is walked over: `src/engine/taking.js`, `src/render/stuckweapon.js`. Tests `stuck-at-the-door` `shell` `taking` `listening`
