# STACKED FLOORS (planned 2026-12-23; nothing is built)

**What it is.** Today every spot of a level has exactly one floor. You can stand on a crate or a terrace, but nobody can walk *under* a bridge while somebody else walks *over* it. Stacked floors change that: catwalks, bridges, balconies, a second storey.

**Who asked.** The owner, 2026-12-23: "We need to make a plan for this, as other games I want to build will want this as well. And honestly, the hope at the end ... is to be able to offer others our engine to use." So it is a promised feature of the engine (`design/ENGINE_PROJECT.md`, E8a), not a trick for one level.

**When.** After Marrow Quay is finished and after the engine is separated from Hushfall's own content (E1), so that it is built once. If the owner wants a real catwalk sooner, stages 1 and 2 can go first; nothing in them would be thrown away.

## The idea: decks

A level keeps its ground exactly as it is. On top of that a spot may carry **decks**: thin platforms, each with a height, a thickness and a paint. You can walk on a deck, walk under it, shoot past its edge and fall off it. A deck is not a wall and not a second map.

```json
"decks": [
  { "id": "gantry", "cells": [12, 9, 20, 10], "y": 3.4, "thick": 0.18, "skin": "iron_grate", "rail": ["n", "s"], "seeThrough": true }
]
```

- **At most two decks on a spot** (ground + 2 storeys). More has no use in a shooter this fast, and it keeps every search small.
- **Headroom rule, checked by the validator:** at least 2.4 m clear between any floor and the deck above it, or the spot below counts as closed.
- **Ways up are ordinary ground:** stairs, ramps, stacked cargo, lifts that end level with a deck. The step rule (what you can walk up without a hop) stays one rule everywhere.
- **A level with no decks must cost nothing extra.** `map.decks` empty means the old code path, the same way `isFlat(map)` works now.

## What stands in the way (measured 2026-12-23)

- "How high is the floor here?" is `floorAt(w, x, z)` in `src/engine/terrain.js`. It takes no height, so it can only have one answer. 12 other engine files call it; the most are `gravity.js`, `weapons.js`, `enemies.js` and `simcore.js`.
- `nav.js` (how monsters find you) stores one distance per spot. Two floors need two.
- The corner map and the automap draw the level flat.
- The baked light stores its light per spot and height; under a deck there is a ceiling it has never heard of.
- `reach.js` (can the player get there) and `traps.js` (can the player get out) both think in spots.

## The five stages

| Stage | What gets built | It is done when |
|---|---|---|
| **1. Ask with a height** | `floorAt(w, x, z, y)`: the highest floor at or below somebody at height `y`. Same for `groundAt` and the ceiling. Every caller passes the height of whoever is asking. No decks exist yet. | `fp-par.mjs save` before, `check` after: every recorded robot run on all 68 levels is identical, step for step |
| **2. Decks you can stand on** | Decks in the map file and the validator; walking, falling, hopping, sliding, headroom; shots, blasts and sight stopped by a deck; things dropped on a deck stay there | A small test level in `maps-dev/`: one bridge, crossed and passed under, shot from above and below. `reach.js` and `traps.js` understand it |
| **3. Monsters use them** | `nav.js` searches (spot, storey) instead of spot, with links where storeys meet: stairs, drops, lifts. A monster under you walks to the stairs instead of standing beneath you | Robots chase each other over two storeys for 1,000 random starts and nobody stands stuck for more than 3 s |
| **4. It looks right** | Undersides, edges, railings, the shadow a deck throws, baked light under it, the corner map shows your storey bright and the other one faint | Pictures drawn by `rast-scene.mjs`, then the owner's eyes |
| **5. The first real one** | The catwalk along Marrow Quay's crane, with one fight that uses it | The owner plays it |

**Order inside a stage:** the test first, then the code. Each stage is its own commit and can be shipped alone.

## The risks, honestly

1. **Stage 3 is the hard one.** Everything the monsters do (surround you, keep their distance, get unstuck) was tuned on a flat plan. Expect it to take as long as the other four together.
2. **Speed.** Two storeys on every spot would double the search. Only spots with decks get a second entry, and `nav-bench.mjs` must show no change on today's levels.
3. **Fairness.** A deck is a strong place to stand. Every deck needs a second way up, or something that can shoot you there. That is a rule for the level lint, not a hope.
4. **Old recordings and saves.** Stage 1 must not change one number. If a robot run differs, stage 1 is wrong.

## What Marrow Quay does until then

Its high ground is solid: cargo stacks up to a stone terrace (map version 18). Nobody walks under it, so today's engine is enough.
