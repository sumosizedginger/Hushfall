# Attack prompts for the movement kit (jump, crouch, slide)

Hand one prompt (or all of them, one agent each) to an outside coding agent. They are written to be pasted as they are. Each one asks the agent to
**break** the movement kit, with a script, and to report only what it can reproduce. Branch: `claude/movement-kit` of the HUSHFALL repository.

Plain-words summary for the owner: the kit adds three moves. A **hop** (about 0.9 m high, 0.6 s in the air, keeps your running speed, can climb a
ledge up to 1.0 m). A **crouch** (eye 1.0 m, walk at 55%). A **slide** (sprint, then crouch: keep your speed in a straight line for 0.75 s, then a
0.6 s wait). The risk is not that they feel bad (only a person can say that) but that they let a player **skip something the maps were built to
stop**, **go faster than the game allows**, **end up inside a wall**, **dodge something that cannot be dodged**, or **break saves**. These prompts
send agents after exactly that.

## The shared brief (put this at the top of every prompt)

```
You are attacking a game feature. Your job is to BREAK it, not to praise or fix it. Be an adversarial player: a speedrunner who wants to skip
the level, a griefer who wants to be unkillable, a tester who feeds the game nonsense. You win by finding a way to do something the design says
should be impossible, and by proving it with a script someone else can run.

Project: HUSHFALL, a browser first-person shooter (Three.js, Vite, plain JavaScript). Repository root = your working directory (branch
claude/movement-kit). READ AGENTS.md FIRST and obey it. Facts you need:
- The simulation (src/engine) is headless, deterministic and fixed-step; it never touches the DOM. You can run it from node with no browser.
- The feature under attack: src/engine/player.js (moveKit, slideMove, airMove with A.jump, startHop), MOVE in src/engine/defs.js, tooHigh in
  src/engine/terrain.js, the input actions `jump` and `crouch` in src/engine/input.js (cmd.jump, cmd.crouch, cmd.crouchEdge). Read
  design/MOVEMENT_PLAN.md for the intended rules and numbers.
- Intended rules: no jump on a map with vents or open sky (void). A hop climbs a ledge of at most STEP + MOVE.jump.climb = 1.0 m. Speed never
  exceeds PLAYER.speed * PLAYER.sprintMult (9.92 m/s). A slide lasts MOVE.slide.time and then waits MOVE.slide.cooldown. A crouched body stays
  crouched under a low roof. Water, walls, closed doors and solid props still block you in the air.
- Existing tests to learn from: tests/movement.test.js (the kit), tests/air.test.js (the vent arc), tests/harness helpers in src/engine/harness.js
  (runRoute, loadMapFile), tests/hop-skips.test.js.

HARD RULES (the owner's machine is shared; breaking them is a failure of the whole task):
1. NODE ONLY. Do NOT start a browser, puppeteer, a vite server, a bake or any screenshot job.
2. Run every node job at idle priority, one at a time:  powershell -File tools/dev/low.ps1 <outfile> <node args>
3. Do NOT edit anything under src/, maps/, routes/, validation/, package.json or package-lock.json. Do NOT run npm install.
4. Put your scripts and your report under attack/<your-name>/ (create it). Nothing else.
5. Never kill processes by name; only stop processes you started.
6. Do not claim anything you did not run. A finding without a reproduction script is not a finding.

HOW TO REPORT: write attack/<your-name>/REPORT.md with, for every finding: a one-line title; severity (BLOCKER = a level can be skipped, a wall
escaped, a save corrupted or the speed cap broken; MAJOR = a fight or a hazard can be trivially dodged; MINOR = looks wrong or is only awkward);
the exact command that reproduces it (a node script in your folder that exits non-zero when the bug is present); the map id and the numbers
(position, tick, speed); and a one-line suggested fix. End with a table of everything you TRIED THAT HELD (so nobody repeats it).
```

## Prompt 1: the level skipper (static and dynamic)

```
[shared brief above]

TASK: find every place a hop, crouch or slide lets a player reach somewhere, or finish a level, without the key, switch, fight or route the
level was built around. There are 68 maps in maps/*.json and 133 canonical routes in routes/*.route.json.
1. Run `node tools/dev/skip-hunt.mjs` (static: it re-runs the reachability analysis with a hop's 1.0 m ledge limit and lists newly reachable
   cells, items, secrets and key-gated exits). Read its output critically: is anything on its list a real skip? Is anything MISSING from its
   model (moving floors, sectors, cars, doors that close, props, triggers, secret panels, water)?
2. Go beyond it. Write a dynamic hunter: a bot that plays the REAL sim (src/engine/world.js step) with hops, and tries to reach the exit of each
   map having picked up as FEW keys / killed as few enemies as possible. A simple approach: BFS over a grid of (x, z) positions with the
   movement actions as edges, using step(w, cmd) on a copy of the world (see src/engine/bot.js and harness.js for how bots drive it).
3. For each skip you find, report the map, the shortest sequence of inputs, and how many seconds it saves compared with the canonical route's
   time (routes record their tick counts).
Pay special attention to: lifts and moving sectors (a hop onto a rising floor), doors that shut behind you, secret panels, the key-gated exits of
the first 8 maps, boss arenas whose exit unlocks on a kill, and any ledge of exactly 1.0 m.
```

## Prompt 2: the wall escaper

```
[shared brief above]

TASK: get the player's body INTO a wall, a closed door, a prop, a creature, the void, or out of the map, using hops, crouches and slides alone
(plus anything the world does to you: knockback, belts, currents, lifts, cars, doors closing, enemies pushing).
Ideas: slide at 9.9 m/s into a corner, into a door that is closing, along a diagonal wall (tryMove slides along walls in 0.25 m sub-steps);
hop into a ceiling of every height; crouch under a roof that then rises; stand up under a roof that came down (a sector); slide onto a lift that
is moving; hop while a car carries you; land on a prop's edge; slide while a creature knocks you back; the frame in which a slide ends and a hop
begins. Use blockedCircle(w, x, z, PLAYER.radius, null) after every tick as the oracle (tests/movement.test.js does exactly this with a seeded
mash: extend it with far nastier inputs and with every map in maps/ instead of one corridor).
Report any tick where the player's centre is inside a solid cell or outside the map grid, or p.y is below the floor, or NaN appears anywhere.
```

## Prompt 3: the speed cheat

```
[shared brief above]

TASK: make the player move faster than PLAYER.speed * PLAYER.sprintMult (9.92 m/s) for more than one tick, or gain speed from nothing, or keep
a slide's speed forever. The kit promises: no chain of hop, crouch and slide ever exceeds the sprint speed.
Ideas: slide start speed taken from a knockback or a belt (startSlide uses |p.vx, p.vz| capped at the sprint); drift floors (FX 'd', grip 0.1
in src/engine/defs.js: you keep your velocity); flowing water and currents (flowPush adds to tryMove, not to p.vx); conveyor belts and moving
cars (carryRider); hop on a slope of steps; slide-hop-slide-hop timing against the slide cooldown and the jump buffer (MOVE.jump.buffer);
speed gained at the landing (air_land); toggling crouch in toggle mode (InputState.setToggle('crouch', true)); diagonal input (the move vector is
clamped to length 1: check 1.0, 1.0 and NaN, Infinity, -0).
Measure DISTANCE COVERED per second, not just p.vx (flowPush and tryMove move the body without changing p.vx): compare the position change per
tick with the cap. A seeded fuzz over every map's first floor cells, with a cap check per tick, is the best proof.
```

## Prompt 4: the unkillable player

```
[shared brief above]

TASK: find damage the kit lets a player dodge when it was never meant to be dodgeable, or make enemies unable to hit a crouched player.
The kit changes three things the enemies read: the eye height (eyeY), the aim point (enemies aim at p.y + aimHeight - duckAim), and the
projectile hit band (src/engine/enemies.js, q.y < p.y + 1.9 - duck). A hop also raises p.y.
Audit EVERY source of damage in src/engine (grep hurtPlayer, strikePlayer, and each caller): melee strikes, projectiles, hitscan, shock pulses
and rings on the floor (jump over them?), sweeps and beams (sweep.js, beams.js: Math.abs(p.y + 0.9 - beamY)), the Root Bell crush (rootbell.js),
saw (saw.js), falling loads and presses (place.js, `!p.air`), burning ground, spikes, vacuum, toxic floors, the mortar, mender, hive tide,
airlock doors. For each: does it compare heights? Is the player's NEW height range (feet 0..0.9 m up in a hop; eye 1.0 m or 0.85 m crouched or
sliding) handled sensibly, or can a hop or a crouch make the player untouchable? Then PROVE each suspected hole with a node script that sets
up a world with that enemy or hazard and the right inputs, and compares damage taken with and without the move.
Also: can the player slide-fire (guns work in a slide) so long that a melee enemy (Tollbearer, Gaunt dash) can never reach them? Quantify:
damage taken and kills per minute for a scripted slide-kiter vs a scripted stand-and-shoot player, on every difficulty. Use
node tools/dev/curve-report.mjs and node tools/dev/hurt-by.mjs for reference.
```

## Prompt 5: the save breaker

```
[shared brief above]

TASK: corrupt, desync or crash saves, checkpoints, level transitions and the shell state, using the kit.
Cases: save in mid-hop, mid-slide and mid-crouch and load it (tests/movement.test.js does one each: go wider); load a save made on this branch
into a world made by the old code path (simulate it: delete player.duck / slide / slideCd / jumpBuf / air.jump from the save); save during a slide
and load on a map WITH vents (hops are refused there, but p.air.jump may be present); die while sliding or in the air and respawn at a checkpoint
(src/game/checkpoints.js, src/engine/save.js, world.js carry-over): is p.duck / p.slide / p.air still on the new player? Finish a level in the
air (the exit trigger) and start the next: what carries over (src/game/main.js startLevel, progress carry)? Pause mid-hop (the shell releases all
inputs: g.input.releaseAll()): is a slide left running? Save-version migration (src/engine/save.js): does a save from before this branch still load?
Also hashWorld determinism: the same inputs must give the same hash across two runs, across a save/load cut at EVERY tick of a hop and a slide
(not just two cut points), and in the same order of events.
```

## Prompt 6: the input and controls breaker

```
[shared brief above]

TASK: break the controls layer for jump and crouch. Files: src/engine/input.js (ACTIONS, DEFAULT_BINDINGS, InputState, sample), src/game/bindings.js,
src/game/settings.js (sanitizeSettings, the migration of old saved bindings: Space used to be Use), src/game/gamepad.js (PAD_DEFAULTS: jump Pad0,
crouch Pad1, use Pad2, lamp Pad17, load unbound), src/game/main.js (padPress, pollPad, the keydown path).
Cases: settings saved before this branch (use: ['KeyE','Space']) load with Space on BOTH use and jump, or neither, or crash; two actions bound to
one key; rebinding jump to a pad code and back; Ctrl+W / Ctrl+T browser shortcuts while crouch is on Ctrl; crouch in toggle mode plus a pause plus
a resume (is it stuck on?); jump held down (key repeat) versus the edge; contradictory inputs in one tick (jump + crouch + sprint + back);
NaN / Infinity / strings in cmd.move, cmd.jump, cmd.crouch; the pad sprint toggle (g.padSprint) combined with a slide; the first-run hint and the
controls legend text (legendText, padLegend) naming keys that are not bound. Write node tests only: you may drive InputState and the pure
modules directly, and read src/game/main.js as text.
```

## Prompt 7: the determinism and replay auditor

```
[shared brief above]

TASK: prove or disprove that the kit left every existing route exactly as it was, and that the simulation is still deterministic.
1. Pick a spread of at least 20 maps. On the branch point (git merge-base claude/movement-kit main) and on this branch, run
   FP_QUICK=1 node tools/dev/route-fingerprint.mjs save <file> <ids> and then check; any difference is a BLOCKER (the kit is meant to be lazy:
   a route that never presses jump or crouch must replay identically). Use `git worktree add` into a NEW folder under attack/<name>/ for the old
   code; remove it when done.
2. Look for a place where the kit touches state for a player who never uses it: any new field written every tick, any changed floating-point
   order (p.y + PLAYER.eye is now eyeY(p) = p.y + PLAYER.eye - (p.duck || 0); enemy aim; the crouch speed factor in movePlayer), any Math.random
   or Date or performance.now.
3. The portable maths rule (src/engine/dmath.js): does anything new call Math.sin / cos / atan2 / pow / sqrt in a way that could differ between
   node and Chrome? (slideMove uses Math.hypot, and the old engine already does: is it exactly specified across engines? Math.pow and Math.hypot are NOT guaranteed bit-exact. Find out
   and report; suggest replacing with multiplication.)
```

## Prompt 8: the speedrunner (the bot that hops)

```
[shared brief above]

TASK: build a route bot that USES the kit (hops over 1.0 m ledges, slides to keep speed through corridors) and measure how much faster it clears
maps than the canonical routes (routes/*.route.json; their tick counts and the par times in validation/ evidence). Start from
src/engine/bot.js and harness.js. For 10 maps of your choice (include C1E1M01, one boss map, one map with a lift) report: canonical time,
kit time, and every shortcut the bot took that the level designer would call a skip. Then say plainly whether par times (the owner's rank
system, src/engine/progress.js) would need to be re-tuned, and by how much.
```

## What to do with the reports

Put each agent's `attack/<name>/REPORT.md` in front of the builder session. BLOCKER findings with a reproduction get a test in
`tests/movement.test.js` (or `tests/hop-skips.test.js`) and a fix before anything else. Nothing here replaces playing it: the feel of the three
moves is for a person to judge in the Training yard.
