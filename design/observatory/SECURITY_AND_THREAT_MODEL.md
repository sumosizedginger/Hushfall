# OBSERVATORY: threat model and architectural risk register (DRAFT, 2026-12-05)

Assumption stated up front: the public ingestion endpoint WILL receive forged requests and fabricated gameplay. Origin headers and any key shipped in the
page are not authentication; they only filter honest mistakes. Only the admin side is authenticated.

## Trust boundaries

| Boundary | Trusted? | Control |
|---|---|---|
| Player's browser -> Worker `/v1/batch` | NO | size/shape/consent-tier validation, idempotency, budgets, kill switch, no sensitive processing |
| Worker -> D1 | yes | parameterised statements only, one batch row, no dynamic SQL |
| Admin (`/admin/*`, used by `obs:sync`, `obs:kill`) -> Worker | authenticated | bearer secret in Worker secret store, constant-time compare, separate from the page, never in git |
| Worker config rows -> client | read-only to the client | client reads `collection`, `recordingSample`, `minPolicy` at start and obeys |
| Archive on the owner's machine | trusted | verified checksums, never deletes the only copy |

## Risk register

| # | Risk | Likelihood | Impact | Control (status in this repo) | Residual |
|---|---|---|---|---|---|
| R1 | Telemetry sent after the switch is off, or anything personal sent at all (since 2026-12-24 anonymous run numbers are on by default: `PROJECT_OBSERVATORY.md`, decision 1) | would be critical | privacy/legal | a single `canSend(kind, tier)` gate used by the queue AND the uploader; recordings default to false; test "no consent means no request" with a fake `fetch` that fails the test if called (PROPOSED) | a bug in the gate; mitigated by the test being adversarial |
| R2 | Revoked consent still uploads queued data | medium | privacy | withdrawal clears the queue and refuses any batch whose `policy`/tier no longer holds at send time (PROPOSED, tested) | a batch already received stays until a deletion request |
| R3 | Old local play log uploaded retroactively | low | privacy | separate storage key, the SDK never reads `hushfall.playlog` or `hushfall.errors` except through an explicit, tested, consented adapter that copies only sanitised fields (PROPOSED) | none if the test holds |
| R4 | Telemetry slows or breaks the game | medium | gameplay | every SDK call wrapped, all work off the hot path (batch on pause, level end, idle), queue writes via `requestIdleCallback`, hard budget of microseconds per tick, kill switch on any SDK exception (circuit breaker); failure of ALL services must leave play intact (PROPOSED; measured) | measured overhead, to be published in `TEST_REPORT.md` |
| R5 | Forged or fabricated gameplay (poisoning) | CERTAIN | dataset quality, and commercial value | cannot be prevented, only detected: label `human-unverified`; replay must reproduce claimed outcomes; plausibility statistics (reaction times, input rates, aim jitter); contributor-level anomaly flags; rate budgets per session; a bot that replays valid human-like play remains possible and is disclosed | determined adversary can submit valid fake humans |
| R6 | Endpoint DoS / quota exhaustion | CERTAIN to be tried | telemetry stops | early cheap rejection, size caps, budget counters, 503 + Retry-After, kill switch; cost to owner $0; documented in `ZERO_BUDGET_POLICY.md` | cannot be eliminated on a free public endpoint |
| R7 | Admin endpoint abused | medium | data theft, deletion | bearer secret from `wrangler secret`, 256-bit random, constant-time compare, failed-auth budget, admin routes disabled unless the secret exists, no admin action possible with the page's key (PROPOSED) | secret leak: rotate via `wrangler secret put` |
| R8 | Secrets or player data enter GitHub | medium | critical | `.gitignore` for `observatory/**/.dev.vars`, `*.sqlite`, `archive/`, `*.obs`; a test that scans tracked files for secret patterns and data extensions; archive default path is outside the repo (PROPOSED) | human error on `git add -f` |
| R9 | Re-identification from recordings | low-medium | privacy | no names, emails, IPs, UA strings or hardware fingerprints stored; random contributor id; coarse browser category only if justified; a re-identification assessment is part of every dataset card; unique play styles can be quasi-identifiers and this is stated to players | cannot be zero; disclosed |
| R10 | Children's data | medium | legal, critical | tier 3 requires an 18+ confirmation; no gameplay penalty for refusing; no precise anything; lawyer review before tier 3 is enabled in production; COPPA/GDPR Art. 8/UK Children's Code listed as open items in `PRIVACY_AND_CONSENT.md` | needs a qualified lawyer, not me |
| R11 | Promised deletion cannot be delivered after a dataset is sold | CERTAIN | legal/trust | promise ONLY: delete from our stores and exclude from future releases; state plainly that copies already delivered to licensees cannot be recalled; the license contract (future) must require licensees to honour removal where feasible | the limitation itself |
| R12 | Replay does not reproduce (nondeterminism) | medium | data value | round-trip test per map; divergence detector reports the first bad checkpoint; recordings failing replay are quarantined, not discarded | browser/engine drift between versions |
| R13 | Local queue fills the player's disk | low | player harm | byte cap (e.g. 5 MB), oldest-first eviction, quota-exceeded handling, never blocks gameplay | |
| R14 | Retry storms after an outage | medium | self-DoS | exponential backoff with jitter, a daily attempt cap, honour Retry-After, never retry 4xx, stop for the day on 503 | |
| R15 | Duplicate uploads inflate data | high | data quality | UUID batch ids, `INSERT ... ON CONFLICT DO NOTHING`, idempotent 200 | |
| R16 | Archive loses data in an interruption | medium | data loss | download to a temp name, verify SHA-256, fsync, rename, write manifest, only then (and only if retention policy approved) delete remote; never delete the only known copy | disk failure; keep a second copy |
| R17 | Zero-budget breach | low | financial | no paid APIs in code; deploy script verifies account/plan; connection has no billing scope; owner must not add a card; usage alert (email) available through the Cloudflare tool when authorised | owner action outside this repo |
| R18 | Cross-origin abuse (other sites POST to the Worker) | high | quota | Origin allowlist + `Sec-Fetch-Site`; documented as convenience only | forgeable outside browsers |
| R19 | Telemetry endpoint URL in the build breaks `check-dist`/licence tests | medium | release | endpoint comes from a runtime config constant; both tests re-run before the first build with the SDK (PROPOSED) | |
| R20 | Evidence staleness: `src` edits invalidate map evidence | certain | release process | keep `src` edits to hooks; regeneration is the owner's named-yes Chrome job | one `npm run regen` owed before release |
| R21 | The "sends nothing" promise becomes false | certain on ship | trust | all promise sites changed in the same commit; the line under the difficulty buttons says it plainly; tested by grep test of the known sentences | |
| R22 | Legal: selling gameplay data internationally | unknown | critical | not enabled until reviewed; `PRIVACY_AND_CONSENT.md` is a draft for counsel | needs counsel |

## Adversarial cases to test (phase 3, local; never against production)

Oversized body; wrong SHA; truncated body; header injection (huge or nested header JSON); batch id reuse with different bodies (must not overwrite);
unknown tier; `commercial` tier without `research`; policy mismatch; replayed old batches; 100k-batch flood against the local emulator to measure
rejection cost; admin routes with no/short/wrong secret and timing; kill switch on/off; budget exhaustion at each threshold; malformed D1 results;
a recording whose checkpoints do not match its commands (poisoned); a recording that replays but is statistically inhuman.
