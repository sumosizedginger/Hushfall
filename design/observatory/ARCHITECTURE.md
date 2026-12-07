# OBSERVATORY: architecture and data contracts (v1 DRAFT, nothing here is built yet)

## Flow

```
HUSHFALL (browser)
  -> observatory/sdk        reusable; knows nothing about HUSHFALL except an adapter file
  -> consent gate           three independent tiers, all OFF until the player says yes
  -> local bounded queue    IndexedDB, cap in bytes and batches, oldest dropped first
  -> POST /v1/batch         Cloudflare Worker (free), separate project, validates only the envelope
  -> D1 (temporary)         one row per batch, compressed blob stored as received
  -> obs:sync               the owner's Windows machine, authenticated, resumable, checksummed
  -> D:\HushfallObservatory permanent: immutable originals, derived datasets kept apart
  -> validate -> replay -> analyse -> dashboards, agent reports, dataset exports
```

Cloudflare is a mailbox. Nothing in the permanent archive depends on Cloudflare, and the Worker can be replaced by any server that accepts the
same envelope (the contract below is provider-independent).

## Layout (proposed, new top-level folder `observatory/`, added to the layout test and AGENTS.md)

```
observatory/
  contracts/   JSON-schema-like validators + version constants, pure JS, shared by client, worker, archive, tests
  sdk/         recorder, encoder, queue, consent, uploader (no DOM, no HUSHFALL imports)
  adapters/hushfall.js   the only file that imports the game: maps sim events + InputState commands to the SDK
  worker/      Cloudflare Worker + wrangler.toml + schema.sql (separate project, own package.json, not shipped in the game)
  archive/     sync tool, manifest, dedupe, Parquet/NDJSON writers
  replay/      deterministic replayer, divergence detector, validation report
  dash/        local dashboard (static HTML + generated JSON; no server needed)
  tools/       obs:* command entry points
```

The game's own `src/` changes are limited to a few hook lines in `src/game/main.js` plus a Settings/first-run screen. Everything else is new.

## Contract 1: consent record (kept on the device, copied into each batch envelope)

```json
{ "policy": "2026-12-05.1", "tiers": { "basic": true, "research": false, "commercial": false },
  "grantedAt": { "basic": "2026-12-05T20:11:03Z" }, "ageConfirmed18": false, "contributor": "c_<16 random hex>" }
```

- Default is all false. No tier implies another. `commercial` can only be true when `research` is true AND `ageConfirmed18` is true; the UI does not
  offer it otherwise.
- `contributor` is random, created locally when the first tier is granted, rotatable, and deleted on withdrawal. It is NOT a hardware fingerprint, not
  derived from anything about the device, and not shared across games.
- The consent record has its own version. A new policy version means every tier must be granted again; old grants stop applying.
- Withdrawal sets tiers to false, clears the unsent queue immediately, stops collection, and keeps a one-line local note of the withdrawal time.

## Contract 2: batch envelope (what the Worker sees)

```
POST /v1/batch      Content-Type: application/octet-stream
Headers:  X-Obs-Batch: <uuid v4>   X-Obs-Sha256: <hex of body>   X-Obs-Len: <bytes>
Body:     [ header JSON (UTF-8, <= 2 KB) ] \n [ payload bytes (deflate or zstd) ]
```

Header JSON: `{ v:1, game:"hushfall", build:"<commit>", kind:"summary|recording|perf|error", tier:"basic|research|commercial",
policy:"2026-12-05.1", contributor:"c_...", session:"s_...", seq:n, label:"human|bot|synthetic|test", partial:bool, events:n }`

Worker rules: reject if size > 256 KB, header > 2 KB, `v` unknown, `tier` not granted-able for that `kind` (a `recording` needs tier research or commercial;
a `summary` needs any tier), `policy` not a currently accepted policy, SHA-256 mismatch, batch id already present (return 200, idempotent), collection off,
or budget exhausted (503 + Retry-After). It stores: batch id, received day, header columns, the blob. It never stores IP, user agent, or Cf headers.

## Contract 3: recording (the payload of a `recording` batch)

A recording is a sequence of batches belonging to one session; each carries `seq`, so a partial session is recoverable and marked `partial`.

- Preamble (first batch only): game build, map id, map content hash, seed, difficulty, loads/mods tier, initial-state kind (`level-start` or a save
  snapshot hash), start tick.
- Command stream: one record per tick, delta-coded against the previous tick, then run-length encoded, then deflated. Fields: `move[2]` quantised
  to 1/8, `yaw` and `pitch` deltas quantised, buttons as a bitmask, `weapon`, `weaponStep`. Idle ticks cost about a bit.
- Checkpoints every 60 ticks: `hashWorld`. A checkpoint hash lets the replayer say WHERE a recording diverged, not just that it did.
- Observation stream (separate, optional, labelled): what the player could see, not privileged state: coarse position (quantised to 0.25 m), view
  direction, visible enemy kinds and distances (only those with line of sight), health/armour/ammo, current weapon. Privileged state (hidden enemies,
  secret locations, RNG state) lives only in the replay and is NEVER in the observation stream. This separation is what makes later imitation learning
  valid: a policy trained on privileged state would cheat.
- Outcomes: deaths (cause, position), kills by kind, secrets found, level end status and time.

Quantising yaw/pitch changes the replay! The command stream must be the exact commands the sim received, so quantisation applies only to the
observation stream and to analytics. The command stream is stored losslessly (doubles delta-coded; compression comes from run-length and deflate).
Whether a lossless human stream is small enough is the first thing the benchmark measures (a human's mouse yaw is noisy; the bot's is not).

## Contract 4: summary (the payload of a `summary` batch, small JSON)

Per-level start/complete/death/restart with durations, deaths by cause and quantised location, weapon use and accuracy, secrets, difficulty, frame-time
histogram (reuses `FrameHistogram` bins), quality setting, load time, and a sanitised error list (message class + build + map, no paths, no URLs).

## Labels and partitions

Every record carries `label` (`human` claimed, `bot`, `synthetic`, `test`) and `tier`. The archive stores `human` as `human-unverified` until the replay
validator and plausibility checks promote it to `human-verified-plausible`. Splits (train/validation/test) are assigned by contributor, then by session,
so near-identical trajectories from one contributor never straddle a split.

## Determinism risks to resolve before trusting replays

1. Browser vs node trig and `Math` differences (the sim uses `dmath.js`; to be proven by a real browser recording replayed in node: first test of phase 2).
2. Anything outside the sim that touches it: `FixedLoop` catch-up drops (`dropped` steps) are not recorded; a dropped tick must be recorded as a
   gap or the recording marked `partial`. To be checked in `FixedLoop` and `main.js`.
3. Save-loaded runs need the save as initial state (a snapshot hash plus the snapshot in the preamble, size permitting), else only level-start runs
   are recorded in v1.
4. Game version drift: a recording is replayable only on the same `build`. The archive keeps the build's commit; the replayer checks out or refuses.
5. `hashWorld` uses JSON rounding to 1e-5; platform float differences below that would not be seen, above it would. Observed: none in node.
