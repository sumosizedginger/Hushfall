# OBSERVATORY: zero-budget policy

Rule: additional operating cost is $0.00. No paid plan, no card on file for this, no R2, no Workers Paid, no paid API. If a design needs any of
those, the design changes, not the rule.

## Free-tier numbers (quoted from developers.cloudflare.com, retrieved 2026-12-05 through the Cloudflare MCP `docs` tool)

| Resource (Workers Free / D1 Free) | Limit | What happens at the limit | Source page |
|---|---|---|---|
| Worker requests | 100,000 per day, resets 00:00 UTC | Cloudflare returns Error 1027 (route fail-open / fail-closed applies to zone routes) | workers/platform/limits |
| Worker CPU time | 10 ms per request | request is cut off | workers/platform/limits |
| Subrequests | 50 per request | fails | workers/platform/limits |
| D1 rows written | 100,000 per day | since 2026-09-01 queries FAIL until 00:00 UTC; stored data unaffected; no overage billing on Free | d1/platform/pricing, changelog 2026-09-01 |
| D1 rows read | 5,000,000 per day | same | d1/platform/pricing |
| D1 storage | 5 GB total across all databases | inserts/creates fail until data is deleted | d1/platform/pricing, d1/reference/faq |
| D1 databases | 10 | | d1/platform/pricing |
| KV (NOT USED) | 1,000 writes per day | | kv/platform/pricing |
| Alerts | email when a D1 daily limit is hit | | changelog 2026-09-01 |

**Not verified:** D1's maximum row/blob size and maximum statement size (the docs search returned nothing for it). The design caps a batch at 256 KB
and the first local test must insert one to prove it, and the first remote test (after the owner's yes) must prove it on the real service.
**Not verified:** that a Free-plan account can never be moved to a paid plan by something other than the owner. The connection used here has no
billing scope (403 on `/subscriptions`), and the owner must not add a card for this project.

## What each limit means for the design

1. **Rows written is the binding limit, not requests or bytes.** 100,000 rows a day, and secondary indexes count as extra rows, and DELETEs count as
   rows written. So: ONE row per uploaded batch (the batch is a compressed blob, never one row per event or tick), the batch table is
   `WITHOUT ROWID` with the batch id as the primary key (one b-tree, one row written, idempotency for free), no other indexes. The daily budget
   counter is a second write per accepted batch, so accepted batches cost about 2 rows. Archive deletes cost 1 row each, so a day's capacity is
   split: default cap 20,000 accepted batches/day (40,000 writes) leaving 60,000 for the archive tool's deletes and headroom.
2. **CPU 10 ms.** The Worker does no decompression of recordings. It validates a small header, the size, and a SHA-256 over the body, then stores the
   blob as it arrived. Deep validation happens on the owner's computer.
3. **Storage 5 GB, no R2.** At 100 KB a recording batch that is 50,000 batches. The archive tool empties D1 daily after verified download, so
   the 5 GB is a buffer for outages, not the warehouse. A storage-used counter drives the thresholds below.
4. **Worker requests 100,000 a day** includes forged and rejected requests. Rejecting early and cheaply matters more than rejecting politely.
5. **No KV** (1,000 writes a day is too few for counters). Budgets live in D1 rows.

## Capacity model (arithmetic, not measured; the local synthetic load test in phase 3 checks it)

Assume a session of 30 minutes uploads 1 summary batch and 2 recording batches, so 3 requests and 3 accepted batches (about 6 rows written).

| daily sessions | requests | rows written (accepted + counter) | % of 100,000 writes | verdict |
|---|---|---|---|---|
| 100 | 300 | 600 | 0.6% | easy |
| 1,000 | 3,000 | 6,000 | 6% | easy |
| 10,000 | 30,000 | 60,000 | 60% | works, no room for archive deletes: sampling must drop to summaries for most sessions |
| 100,000 | 300,000 | 600,000 | 600% | impossible on Free. At this scale the system degrades to summary-only with sampling, or switches off. A hard design fact, not a bug. |

Only the sessions that opted in count, so real load is a fraction of plays. The thresholds below make the degradation automatic.

## Automatic degradation (all in D1 config rows, readable by the client at start)

| used today (writes) or storage | action |
|---|---|
| < 50% | normal |
| 50% to 80% | recordings sampled down (a config `recordingSample` from 1.0 toward 0.1); summaries unaffected |
| 80% to 95% | recordings suspended; summaries only |
| >= 95% or D1 storage >= 80% of 5 GB | everything suspended (`collection: off`); the Worker answers 503 + `Retry-After` until 00:00 UTC |
| owner flips the kill switch | `collection: off` at once |

The client obeys `Retry-After`, stops retrying that day, and never retries a 4xx. No retry storms.

## What the tooling must never do

Create a Workers Paid subscription, enable R2, add a payment method, raise a limit through a paid add-on, or deploy anything not covered by the free
plan. `npm run obs:worker:deploy` refuses unless `wrangler whoami` shows the expected account and a plan check passes. Nothing is provisioned until the
owner says yes (decision 4 in `PROJECT_OBSERVATORY.md`).

## Residual risks of a public, zero-budget endpoint (cannot be removed, only bounded)

- Anyone can send junk and burn the 100,000 daily requests. The result is the game's telemetry stops until 00:00 UTC. **The game is unaffected.**
- There is no WAF rate-limit rule on a `workers.dev` hostname without a domain, so per-IP limiting is best-effort in-isolate memory only.
- Cloudflare itself sees client IP addresses at the edge. The Worker neither reads, stores nor logs them. That edge processing is Cloudflare's and is
  disclosed in `PRIVACY_AND_CONSENT.md`.
- A determined attacker can fill the daily budget in minutes. The cost to the owner is $0 and the cost to players is nothing.
