# PROJECT OBSERVATORY: plan, status and decisions (branch `feature/observatory`)

Started 2026-12-05. This file is the front door. Everything else in this folder is linked from here.
Status words used below, and nowhere else with a looser meaning: **IMPLEMENTED** (code exists), **TESTED** (a test or a measurement
shows it works, named), **PARTIAL**, **PROPOSED** (nothing built). Nothing is marked TESTED without a test named beside it.

## What this is, in one paragraph

Two things. **Today:** a few anonymous numbers about each finished run, on by default, with a switch (decision 1). **Later, opt-in only:** a player may hand
HUSHFALL's developers (and, only if they separately agree, outside buyers) a recording of how they played, so the game can be balanced from real play, bugs can be replayed exactly, and one day a bot can be taught from human behaviour.
The game keeps working if every part of it is switched off. Cloudflare's free tier is a temporary mailbox; the permanent copy lives on the
owner's own computer.

## Where we are (2026-12-06)

| Phase | What | Status |
|---|---|---|
| 0 | Audit, privacy promises, Cloudflare account and free-tier limits, risk register | **DONE**: `IMPLEMENTATION_AUDIT.md`, `ZERO_BUDGET_POLICY.md`, `SECURITY_AND_THREAT_MODEL.md` |
| 1 | Recording codec (lossless), recorder, deterministic replayer, divergence locator (`observatory/replay`, `adapters`) | **IMPLEMENTED + TESTED in node**: `tests/observatory-replay.test.js`, 9 tests, 3 maps replay exactly |
| 3 | Ingestion Worker + D1 schema (`observatory/worker`) | **IMPLEMENTED + TESTED**: `tests/observatory-worker.test.js`, 17 tests incl. adversarial cases; three safeguards mutation-checked |
| 3 | Provisioned on Cloudflare Free (Worker, D1, workers.dev address) and smoke-tested live | **DONE 2026-12-06**: `CLOUD_DEPLOYMENT.md` |
| 2 | The small print, the terms page, the switch, the uploader; the hook lines in `src/game/main.js` | **IMPLEMENTED + TESTED** 2026-12-24: `tests/observatory-game.test.js`, and in the real page by `tools/dev/probe-observatory.mjs` |
| 2 | One real browser recording replayed in node (proves cross-engine determinism) | PROPOSED; needs a Chrome job and the owner's named yes |
| 4 | Archive tool (`obs:sync`), dataset exports, dashboard, agent reports | PROPOSED |
| 5 | Ship the SDK in the public game | The version with the first-run screen is public (`main`); the default-on version waits for the owner's push |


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

1. **On by default, tied to nobody (the owner, 2026-12-24; replaces the first-run screen of 2026-12-06).** Their words: "Legal walls make some impatient
   browser players bounce", then "No, on by default, I'm offering free, and I am only collecting anonymous data", "For improving the game". This is not
   consent and does not pretend to be. It rests on there being nothing personal to consent to, so it was made true first:
   - no id is made; every row carries the same `contributor` (`c_0000000000000000`), its own random `session` and `seq` 0, so two runs cannot be linked;
   - nothing is stored on the player's device except the switch, once they touch it; what could not be sent waits in memory and dies with the page;
   - the line under the difficulty buttons says so before a run can start; the page behind it names every number (a test compares it with `summaryOf`);
   - the switch is on that page and in Settings > Gameplay; whoever said No to the old screen stays off; an old Yes loses its random id.
   **A row whose contributor is all zeros was NOT opted in: it may be counted, never sold or licensed.** Recordings still need a real yes. The network
   (Cloudflare) sees a visitor's address, as with any website, and the page says that. No lawyer has read this.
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
