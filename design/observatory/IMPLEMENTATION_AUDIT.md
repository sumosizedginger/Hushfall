# OBSERVATORY: audit of what HUSHFALL already has (2026-12-05)

Method: read the files named; ran the probe described in `PROJECT_OBSERVATORY.md`; queried the Cloudflare account read-only. File paths and
line facts below were checked in this session. Where I did not check something it says so.

## What already exists, and what Observatory does with it

| Existing piece | Path | What it is | Observatory's use |
|---|---|---|---|
| Fixed-step deterministic sim | `src/engine/world.js` (`step(w, cmd)`, `createWorld(map, {seed, difficulty})`, `hashWorld`) | One command object per 1/60 s tick; seeded mulberry32 in `rng.js`; portable trig in `dmath.js` | The recording is `(build, map, seed, difficulty, commands[])`. No new nondeterminism needs fixing so far: replay matched on 3 maps. |
| Input abstraction | `src/engine/input.js` (`InputState.sample()` -> cmd: move[2], yaw, pitch, fire, aim, sprint, use, melee, lamp, load, weapon, weaponStep, weaponLast, map, pause) | Devices -> actions -> one command per tick. Already semantic (no raw keycodes in the command) | Record the command, never the key. This is already the "semantic actions rather than raw keystrokes" the brief asks for. |
| Headless harness + bot | `src/engine/harness.js` (`runRoute`, `stepper` hook), `bot.js`, `brain.js` | Bot plays a route through `InputState`; `stepper` option lets a recorder see each command | Labels `bot` data; the human-vs-bot comparison reuses it; the replay runner is a thin copy of the loop. |
| World hash | `world.js:306 hashWorld` (FNV-1a over rounded JSON) | Whole-state hash | The "periodic state verification hash" every N ticks. Cost grows with state size: measure before using at 1 Hz in a browser. |
| Event queue | `drainEvents(w)` | Sim events (hits, kills, pickups, ...) | Source for combat, secret, pickup telemetry. Read-only. |
| Local stats database | `src/game/stats/` (sql.js in IndexedDB, `recorder.js` listens to events) | Runs, kills, hits taken, per-weapon accuracy, per level | Telemetry summaries read from it; do not duplicate. Its saves are separate from anything Observatory writes. |
| Opt-in play log | `src/game/playlog.js` | Local only, 300 entries, five survey questions, frame-time histogram, export by file | Stays local forever. Never uploaded retroactively. Observatory uses a different storage key. |
| Error log | `src/game/errorlog.js` (`hushfall.errors`, max 20) | Crash reports kept on the device, copy and send by hand | Crash context for tier 1 comes from here, sanitised. |
| Quality governor, frame timings | `src/game/quality.js`, `FrameHistogram` in `playlog.js` | Frame-time bins | Performance telemetry source. |
| Saves | `src/engine/save.js` (versioned, migrations, strict loader) | Mid-level saves | A recording of a save-loaded run needs the save as its initial state. Phase 2 option: record only from level start. |
| Network code | none: `grep fetch(|sendBeacon|XMLHttpRequest src` finds nothing | | Observatory adds the first outbound request the game has ever made. |

## What the game has promised players (these must change on the day this ships)

- `design/store/AGE_RATING.md`: "It sends nothing anywhere: no analytics, no telemetry, no account, no server of its own."
- `index.html:498`: "Keep a play log on this device (nothing is sent: you export it and send it yourself)".
- `design/store/TESTERS.md:18`, `src/game/settings.js:31` (`playLog` comment), `src/game/playlog.js` header.
- The README and the launch posts say the game plays free in the browser. That stays true.

## Constraints that bite

1. **GitHub Pages is a static host.** The SDK is plain JS in the same bundle; it POSTs to a separate `*.workers.dev` origin. The Worker must allow
   the Pages origin (`https://sumosizedginger.github.io`). That is a convenience, not security.
2. **`tools/dev/check-dist.mjs`** fails the build on an outside `http(s)://` address in `index.html` or CSS (lines 32, 44), and `npm run licences`
   fails on a page loading from another host. The endpoint URL must therefore come from a build-time constant in a script (check-dist scans script
   strings for media files only; to be confirmed by running it), or from a runtime config file, and the licence test (`tests/licences.test.js`) must be
   read again before the first build with the SDK.
3. **Changing `src/` stales validation evidence.** AGENTS.md: edits under `src/` stale `validation/maps/*.json`; a full `npm run regen` (a Chrome job,
   53 min last time) is owed after any `src` change. Keep the SDK outside `src/` (a new `observatory/` folder, reusable across games) and touch
   `src/game/main.js` only for the few hook lines. Even those lines stale the evidence hash if the hash covers `src`; confirm with `npm run validate`
   before and after the first hook.
4. **New top-level folder** needs `tests/repo-layout.test.js` ROOT_ALLOWED and a line in AGENTS.md "Persistent files" (as `media/` did).
5. **Machine-load rule** (AGENTS.md): no Chrome job without the owner's fresh yes. Everything in phases 1 to 4 is node-only except the final
   browser round-trip (record in Chrome, replay in node) which needs one named yes.
6. **Never touch the existing evidence of play.** `src/game/stats` and `playlog` storage keys are read-only to Observatory.

## Cloudflare account, read-only checks (2026-12-05)

- Authenticated as the owner's account; one account, type standard.
- Workers scripts: none. D1 databases: none. Nothing to disturb.
- `GET /subscriptions` returns 403: this connection has no billing scope, so it cannot enable a paid plan. Good for the $0 rule.
- Workers Free and D1 Free limits are in `ZERO_BUDGET_POLICY.md`, quoted from Cloudflare's own docs as retrieved today.

## Baseline

- Test suite baseline: started 2026-12-05 at idle priority (`node --test "tests/*.test.js"`); result recorded in `TEST_REPORT.md` when it finishes.
- Performance baseline for a game frame and a sim tick: `node tools/dev/step-cost.mjs --all` (node-only) is the sim number; the browser frame cost
  needs a real-GPU probe (`probe-perf-steady`, a Chrome job). Both are taken BEFORE the first hook goes in, so the overhead can be measured, not guessed.
