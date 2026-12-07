// PROJECT OBSERVATORY: version constants shared by the client SDK, the Worker, the archive tool and the tests.
// Pure data. No game imports: this folder is meant to be reused by other games (design/observatory/ARCHITECTURE.md).

export const CONTRACT_VERSION = 1;
/** the consent policy text version a batch may carry; a new policy means every tier must be granted again */
export const ACCEPTED_POLICIES = ['2026-12-05.1'];
export const TIERS = ['basic', 'research', 'commercial'];
export const KINDS = ['summary', 'recording', 'perf', 'error'];
export const LABELS = ['human', 'bot', 'synthetic', 'test'];
/** which tiers may carry which kind of batch: a recording needs research or commercial, a summary any tier */
export const TIERS_FOR_KIND = {
  summary: ['basic', 'research', 'commercial'],
  perf: ['basic', 'research', 'commercial'],
  error: ['basic', 'research', 'commercial'],
  recording: ['research', 'commercial'],
};
export const LIMITS = { batchBytes: 256 * 1024, headerBytes: 2048, ticksPerCheckpoint: 60 };
