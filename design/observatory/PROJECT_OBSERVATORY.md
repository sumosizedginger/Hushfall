# PROJECT OBSERVATORY: plan, status and decisions (branch `feature/observatory`)

Started 2026-12-05. This file is the front door. Everything else in this folder is linked from here.
Status words used below, and nowhere else with a looser meaning: **IMPLEMENTED** (code exists), **TESTED** (a test or a measurement
shows it works, named), **PARTIAL**, **PROPOSED** (nothing built). Nothing is marked TESTED without a test named beside it.

## What this is, in one paragraph

An opt-in system that lets a player hand HUSHFALL's developers (and, only if they separately agree, outside buyers) a recording of how they
played, so the game can be balanced from real play, bugs can be replayed exactly, and one day a bot can be taught from human behaviour.
The game keeps working if every part of it is switched off. Cloudflare's free tier is a temporary mailbox; the permanent copy lives on the
owner's own computer.

## Where we are (2026-12-05)

| Phase | What | Status |
|---|---|---|
| 0 | Audit of the repo, privacy promises, Cloudflare account and free-tier limits | **DONE**: `IMPLEMENTATION_AUDIT.md`, `ZERO_BUDGET_POLICY.md` |
| 0 | Risk register and threat model | **DONE (draft)**: `SECURITY_AND_THREAT_MODEL.md` |
| 0 | Proof that a recorded command stream replays to the same world | **TESTED in node** on 3 maps (probe, below); the test file comes with phase 1 |
| 1 | Data contract v1 (batch envelope, recording format, consent record) | PROPOSED, designed in `ARCHITECTURE.md` |
| 1 | Recorder + replayer + divergence report (`observatory/`), pure, no network | PROPOSED, next |
| 2 | Consent screens and settings, local queue, upload client | PROPOSED, needs decision 1 below |
| 3 | Worker + D1 (separate project, `observatory/worker/`), local emulation tests | PROPOSED |
| 4 | Archive tool, dataset exports, dashboard, agent reports | PROPOSED |
| 5 | Provision on Cloudflare, deploy the game with the SDK | **NOT AUTHORISED**: needs the owner's yes |

Nothing has been created on Cloudflare. Nothing under `src/` has been changed. The account is empty (no Workers, no D1 databases) and the
connection cannot read billing (403 on subscriptions), so it cannot be used to turn on a paid plan by accident.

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

## Decisions I need from the owner (in order; the first one blocks the most)

1. **Consent and the existing promise.** HUSHFALL currently tells players it sends nothing anywhere (`index.html`, `design/store/AGE_RATING.md`,
   `design/store/TESTERS.md`, the play-log setting). Shipping this changes that sentence, so every one of those must change on the same day,
   and the existing local play log must never be uploaded retroactively (it is not: separate store, separate key). Do you accept that the
   first-run screen asks the question, defaulting to NO on all three tiers?
2. **Commercial tier gating.** My recommendation: build all three tiers, but ship the third (commercial licensing of recordings) switched off
   by a remote flag and a build flag until a qualified lawyer has read `PRIVACY_AND_CONSENT.md`. Reasons: you will be selling behavioural data
   of people who may be minors in many countries (COPPA, GDPR Art. 8 and the UK Children's Code are the first things a lawyer will raise), and
   the game has a teen rating. Collection for tiers 1 and 2 can start sooner. OK?
3. **Age handling.** Recommendation: tier 3 is offered only after an explicit "I am 18 or older" confirmation; below that, tiers 1 and 2 only,
   and tier 2 only where the region's digital-consent age is met (default: ask for 16+ for tier 2 until a lawyer says otherwise). OK?
4. **Provisioning.** Creating one Worker and one D1 database on the free plan is reversible and costs $0. I will not do it until you say so.
5. **Where the permanent archive lives.** Default proposed: `D:\HushfallObservatory\` (outside the repo so data can never be committed).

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
