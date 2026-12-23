# Marrow Quay rounds 2 and 3: where the work stopped (2026-12-23, the owner had to restart)

Approved plan: `C:\Users\sumos\.claude\plans\drifting-mapping-quilt-of-c41c227d-f4f4-43cb-b587-4c2a9fde67f6.md`. Steps 0 and 1 are done. This is steps 2 and 3, half way. Delete this file when they are finished.

**Written and tested (simulation):** `src/engine/falls.js` with its hooks in smash, weapons, world, mapformat; `tests/falls.test.js` passed 7 of 7.
**Written, NOT tested, never looked at (drawing and sound):** `paxcounter.js` (the counter), `fallsview.js` (crane load, lamps, burning barrels, the hauler's rope), `jobs.js`, the tar paint and split crane in `props_quay.js`, glass shiver and water rings in `bellring.js` / `quayworks.js`, the head that follows you in `podmodels.js` / `podview.js`, the wiring in `levelmesh.js` and `view.js`, new sounds in `synth.js` / `events.js`, captions. The new shaders are not compiled (that needs the graphics card: wait for the owner's word).
**Nothing is placed in the map yet**, so the level itself is still version 17.

Next, in order:
1. Run `tests/frame-loop`, `falls`, `smash`, `quay-bell`, `shipped`, and the audio and caption tests; fix what the wiring broke.
2. `maps/C1E1M01.json` to version 18:
   - crane (scenery 3) to about `[13, 10.5]`, yaw about 0, `load: true` (its load then hangs near cell `[18, 11]`, by the Tollbearer at `[21, 12]`)
   - `volatile: true` on the barrels at `[22,13]`, `[23,13]`, `[25,13]`, `[16,22]`, `[44,26]`; perhaps a new one at `[31,21]`. Never `[2,23]` (the secret loft)
   - `job`: Tollbearer `[21,12]` haul, Gaunt `[29,23]` scrub, Bellhand `[31,16]` count (the climb's cargo stack will stand in front of it)
   - trigger `counted`: when `["key:brass", "enter"]`, at `[39,27]`, radius 1.6, do `[{"sound": "counter_click"}]`. The wall spots in `paxcounter.js` COUNTERS are unchecked guesses, C2M23's too
3. Teach `tools/dev/rast-scene.mjs` to show the new things; three rounds of pictures each.
4. Rebake the light (`node tools/bake-light.mjs C1E1M01`), map-check, routes, difficulty over 150 seeds; commit, push `quay-bell`.
5. Then plan steps 4 (the climb), 5 (thirteen bodies), 6 (documents).
