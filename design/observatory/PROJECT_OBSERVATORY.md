# PROJECT OBSERVATORY: plan, status and decisions (branch `feature/observatory`)

Started 2026-12-05. This file is the front door. Everything else in this folder is linked from here.
Status words used below, and nowhere else with a looser meaning: **IMPLEMENTED** (code exists), **TESTED** (a test or a measurement
shows it works, named), **PARTIAL**, **PROPOSED** (nothing built). Nothing is marked TESTED without a test named beside it.

## What this is, in one paragraph

An opt-in system that lets a player hand HUSHFALL's developers (and, only if they separately agree, outside buyers) a recording of how they
played, so the game can be balanced from real play, bugs can be replayed exactly, and one day a bot can be taught from human behaviour.
The game keeps working if every part of it is switched off. Cloudflare's free tier is a temporary mailbox; the permanent copy lives on the
owner's own computer.

## Where we are (2026-12-06)

| Phase | What | Status |
|---|---|---|
| 0 | Audit, privacy promises, Cloudflare account and free-tier limits, risk register | **DONE**: `IMPLEMENTATION_AUDIT.md`, `ZERO_BUDGET_POLICY.md`, `SECURITY_AND_THREAT_MODEL.md` |
| 1 | Recording codec (lossless), recorder, deterministic replayer, divergence locator (`observatory/replay`, `adapters`) | **IMPLEMENTED + TESTED in node**: `tests/observatory-replay.test.js`, 9 tests, 3 maps replay exactly |
| 3 | Ingestion Worker + D1 schema (`observatory/worker`) | **IMPLEMENTED + TESTED**: `tests/observatory-worker.test.js`, 17 tests incl. adversarial cases; three safeguards mutation-checked |
| 3 | Provisioned on Cloudflare Free (Worker, D1, workers.dev address) and smoke-tested live | **DONE 2026-12-06**: `CLOUD_DEPLOYMENT.md` |
| 2 | Consent screens, settings, local queue, uploader; the hook lines in `src/game/main.js` | PROPOSED, **next** (decisions below are settled) |
| 2 | One real browser recording replayed in node (proves cross-engine determinism) | PROPOSED; needs a Chrome job and the owner's named yes |
| 4 | Archive tool (`obs:sync`), dataset exports, dashboard, agent reports | PROPOSED |
| 5 | Ship the SDK in the public game | **NOT AUTHORISED** until the consent screens exist and the owner says so |

Nothing under `src/` has been changed. The public game does not call the Worker.

## The proof that makes the replay half possible

`scratchpad/replay-probe.mjs` (to become `tests/observatory-replay.test.js`): a route bot plays a map, every per-tick command is captured, then
a fresh world with the same seed is stepped with only those commands. Result on 2026-12-05, node 24:

| map | ticks | final world hash equal | first divergence | raw command JSON |
|---|---|---|---|---|
| C1E1M01 | 4,469 | yes | none (hash checked every 60 ticks) | 974 KB |
| C1E3M04 | 4,776 | yes | none | 1,052 KB |
| C2M21 | 5,810 | yes | none | 1,270 KB |

What this proves: the sim is a pure function of (map, seed, difficulty, per-tick commands). What it does NOT prove: that a recording made in
a browser replays in node, or in another browser. The sim uses `dmath.js` to keep trig portable and AGENTS.md says Chrome and Node differ
otherwise, so it should hold, but it is unproven until a real browser recording is replayed. That is the first test of phase 2.
A human's commands are noisier than a bot's, so the real size and compression ratio are unknown until a human session is recorded.

## Decisions (settled by the owner, 2026-12-06)

1. **Consent default.** The owner asked for default-yes. A pre-ticked box, or collecting before any click, is not valid consent (GDPR, ePrivacy and
   the brief's own rule), so the build does this instead: the first-run screen asks in plain words and the **"Yes, share"** button is the highlighted
   primary choice (one click, nothing to find); nothing is collected, queued or sent until that click, and "No thanks" is equally visible and costs the
   player nothing. Tiers are separate: one Yes covers `basic` and `research`; `commercial` is never offered while its flag is off. Withdrawal is one
   click in Settings. Dropping this to silent opt-out would also change the sentence the game tells players, and I will not do that without being told twice.
2. **Commercial tier.** Built, switched OFF (`commercialEnabled = '0'` in D1, and the client never offers it). For now the data is the owner's own
   research data. Turning it on later needs the lawyer review in `PRIVACY_AND_CONSENT.md`.
3. **Age gate.** None, by the owner's decision: nothing personal is collected, everything is anonymous. Caveat recorded for the later legal review:
   anonymous is not the same as non-personal under GDPR/COPPA (a persistent random contributor id plus behaviour can count), so the contributor id is
   rotatable, never derived from the device, and the commercial tier stays off. No age question is asked in v1.
4. **Provisioning.** Done: see `CLOUD_DEPLOYMENT.md`.
5. **Archive location.** `D:\HushfallObservatory\` (outside the repo).

## Commands (they exist when their phase lands; none exist yet)

| Need | Command (proposed) |
|---|---|
| Record + replay a bot run, show divergence | `npm run obs:replay -- <ID>` |
| Run the Observatory tests | `node --test tests/observatory-*.test.js` |
| Run the Worker locally against emulated D1 | `npm run obs:worker:dev` |
| Deploy the Worker (owner's yes first) | `npm run obs:worker:deploy` |
| Sync from Cloudflare to the archive | `npm run obs:sync -- [--dry-run]` |
| Open the local dashboard | `npm run obs:dash` |
| Validate a dataset | `npm run obs:validate -- <dataset>` |
| Export a commercial dataset | `npm run obs:export -- --tier=commercial` |
| EMERGENCY: stop all collection | `npm run obs:kill` (flips the remote flag; the game obeys within one page load) |

## Files in this folder

`IMPLEMENTATION_AUDIT.md` what the repo already has and where this plugs in · `ARCHITECTURE.md` the contracts and the data flow ·
`ZERO_BUDGET_POLICY.md` verified free-tier numbers and how every design choice stays under them · `SECURITY_AND_THREAT_MODEL.md` the risk
register · `PRIVACY_AND_CONSENT.md`, `COMMERCIAL_DATASETS.md` (drafts for a lawyer, not legal documents) come in phase 2. The other deliverables
named in the brief (`EVENT_CATALOG`, `DATA_DICTIONARY`, `CLOUD_DEPLOYMENT`, `LOCAL_ARCHIVE`, `BOT_TRAINING_ROADMAP`, `TEST_REPORT`,
`START_HERE`) are written as their code lands, so that none of them describes something that does not exist.
