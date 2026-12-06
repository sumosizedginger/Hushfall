# OBSERVATORY: what is deployed on Cloudflare, and how to operate it

Provisioned 2026-12-06 at the owner's word, through the Cloudflare API (the Cloudflare MCP connection), on the Workers Free plan. Total cost: $0.

## What exists

| Thing | Name / address | Notes |
|---|---|---|
| Account | the owner's, one account, "standard" | the connection cannot read billing, so it cannot enable a paid plan |
| workers.dev subdomain | `hushfall.workers.dev` | account-wide; created because the account had none |
| Worker | `hushfall-observatory` at `https://hushfall-observatory.hushfall.workers.dev` | endpoints: `POST /v1/batch`, `GET /v1/config`; nothing else; no admin routes |
| D1 database | `hushfall-observatory`, id `ddfbb34e-0564-4307-8121-bd55816320a2` | tables `batches`, `budget`, `config`; schema in `observatory/worker/schema.sql` |
| Bindings | `DB` (D1), `ALLOWED_ORIGINS` = `https://sumosizedginger.github.io` | no secrets exist anywhere in this deployment |
| Not created | R2, KV, Queues, Durable Objects, paid plans | by policy |

The game on GitHub Pages is untouched: it does not contain the SDK yet and makes no request to this Worker.

## Verified live (2026-12-06, `node scratchpad/smoke.mjs`; a one-off script, not kept)

| Request | Answer |
|---|---|
| `GET /v1/config` from the Pages origin | 200, `collection: true`, `recordingSample: 1`, `commercialEnabled: false` |
| the same from `https://evil.example`, or with no Origin | 403 `origin` |
| valid `summary` batch, tier basic, label test | 200; one row in `batches`, budget `batches = 1` |
| the same batch id again | 200 `dup: true`; still one row, budget still 1 |
| wrong SHA-256 | 400 `checksum`, nothing stored |
| `recording` with tier basic | 400 `tier_not_allowed_for_kind` |
| tier `commercial` | 403 `tier_disabled` (flag off) |

The test row was deleted afterwards (`DELETE ... WHERE build = 'smoke'`). The smoke batch cost 2 rows written, as the zero-budget policy states.

## Is the deployed code the tested code?

The Worker was uploaded through the API, with the bundle text typed into the request (no file upload path exists in this connection). To check that no
character differed, Cloudflare's stored copy was downloaded and both it and the local bundle (`node observatory/worker/build.mjs`) were reduced to
code only (comments and whitespace removed) and hashed: both give `b3c230f2...d0038` (recorded in `observatory/worker/DEPLOYED.json`). The 17 node
tests (`tests/observatory-worker.test.js`) run the same source against node:sqlite with the same schema. NOT proven: that D1 behaves exactly like
node:sqlite in every edge case (the live smoke test above covers the main paths: `RETURNING`, `ON CONFLICT`, BLOB storage, `meta`).

## Operating it

There are no admin endpoints on purpose: nothing a stranger can reach can read or change data. The owner reaches D1 through Cloudflare's own sign-in.

| Need | How (until the `obs:*` commands exist) |
|---|---|
| Emergency stop | in the Cloudflare dashboard: Workers & Pages > D1 > `hushfall-observatory` > Console: `UPDATE config SET value='off' WHERE key='collection';` The Worker caches config for 15 s, so it obeys within about 15 s. Back on: `...='on'`. Or ask Claude, which can run it through the Cloudflare tool. |
| Read what has arrived | Console: `SELECT received_day, kind, tier, label, COUNT(*) FROM batches GROUP BY 1,2,3,4;` |
| Change the daily cap | `UPDATE config SET value='5000' WHERE key='dailyBatchCap';` |
| Enable the commercial tier (NOT before legal review) | `UPDATE config SET value='1' WHERE key='commercialEnabled';` |
| Take the Worker down completely | delete the Worker `hushfall-observatory` in the dashboard (the D1 data stays) |
| Usage and limits | dashboard > Workers & Pages > Overview, and D1 > Metrics; Cloudflare emails when a D1 daily limit is hit |

## Free-tier watch

Real limits and what happens at each are in `ZERO_BUDGET_POLICY.md`. The one to remember: D1 allows 100,000 rows written a day; each accepted batch
uses 2. The default cap is 20,000 batches a day, leaving room for the archive tool's deletes.

## Known gaps in this deployment

- No automated `obs:sync` yet (the permanent archive tool is phase 4). Until then data waits in D1 and is capped by the 5 GB limit.
- Per-IP rate limiting does not exist (no WAF on a bare workers.dev address); only the daily cap, the per-isolate session limit and the Origin filter.
- The page's Content-Security-Policy and `check-dist` have not been tested with the endpoint URL in a build yet (nothing ships it).
