-- PROJECT OBSERVATORY: the D1 schema (design/observatory/ZERO_BUDGET_POLICY.md).
-- D1 Free allows 100,000 rows written a day, and secondary indexes and deletes count as rows written. So: three tables, all WITHOUT ROWID (one
-- b-tree each, no hidden rowid index), no other indexes, and ONE row per uploaded batch (a compressed blob, never one row per event or tick).

CREATE TABLE IF NOT EXISTS batches (
  batch_id    TEXT PRIMARY KEY,   -- uuid v4 from the client: a retried upload is the same row (idempotent)
  received_day TEXT NOT NULL,     -- YYYY-MM-DD UTC
  received_at INTEGER NOT NULL,   -- unix seconds
  game        TEXT NOT NULL,
  build       TEXT NOT NULL,
  kind        TEXT NOT NULL,      -- summary | recording | perf | error
  tier        TEXT NOT NULL,      -- basic | research | commercial: the consent tier the player held when it was sent
  policy      TEXT NOT NULL,      -- consent policy version
  contributor TEXT NOT NULL,      -- random c_<16 hex>, not derived from the device
  session     TEXT NOT NULL,      -- random s_<16 hex>
  seq         INTEGER NOT NULL,
  label       TEXT NOT NULL,      -- human (claimed) | bot | synthetic | test
  partial     INTEGER NOT NULL,
  events      INTEGER NOT NULL,
  len         INTEGER NOT NULL,   -- payload bytes
  sha256      TEXT NOT NULL,      -- hex, verified by the Worker
  body        BLOB NOT NULL       -- header line + payload exactly as received; the Worker never unpacks it
) WITHOUT ROWID;

-- the daily budget: one row per UTC day, bumped atomically with a cap (see handler.js)
CREATE TABLE IF NOT EXISTS budget (
  day     TEXT PRIMARY KEY,
  batches INTEGER NOT NULL,
  bytes   INTEGER NOT NULL
) WITHOUT ROWID;

-- the remote controls the owner flips (kill switch etc.); the Worker and the game read them, nothing the public can reach writes them
CREATE TABLE IF NOT EXISTS config (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
) WITHOUT ROWID;

INSERT OR IGNORE INTO config (key, value) VALUES
  ('collection', 'on'),            -- 'off' = the emergency stop: every batch is refused with 503 until the owner sets it back
  ('dailyBatchCap', '20000'),      -- accepted batches a UTC day (each costs 2 rows written; the rest of the 100,000 is for the archive's deletes)
  ('recordingStopRatio', '0.8'),   -- at this share of the day's cap, recordings stop and summaries continue
  ('commercialEnabled', '0'),      -- the commercial tier is refused unless this is '1' (stays 0 until a lawyer has read the policy)
  ('dbBytesCap', '4000000000');    -- refuse everything when the database passes this size (the plan allows 5 GB total)
