// PROJECT OBSERVATORY: consent. Pure (no DOM, no storage): the game's screens and settings call these functions and keep the result.
// Rules this file enforces and the tests attack:
//  - everything is OFF until a grant() call (the one exception is anonymous(), below); a record from an older policy version grants nothing;
//  - a tier's meaning never leaks into another: basic = summaries and diagnostics, research = also recordings, commercial = research data MAY be
//    licensed to outside organisations (offered only while the owner has switched it on, and only on top of research);
//  - the contributor id is random, made when the first grant happens, never derived from the device, and thrown away on withdrawal.
import { ACCEPTED_POLICIES, TIERS, TIERS_FOR_KIND } from '../contracts/version.js';

export const POLICY = ACCEPTED_POLICIES[0];

export const emptyConsent = () => ({
  policy: POLICY,
  tiers: { basic: false, research: false, commercial: false },
  grantedAt: {},
  contributor: null,
  withdrawnAt: null,
});

/** the contributor that is nobody: the same zeros for every player on earth */
export const NOBODY = `c_${'0'.repeat(16)}`;
/**
 * Sharing tied to no one, for a game that shares by default, says so where a game is started, and has a switch. Summaries only; no id is made or kept, and
 * the SDK gives every batch a session of its own, so two batches cannot be linked. A row whose contributor is NOBODY was NOT opted in: never license it.
 */
export const anonymous = () => ({ ...emptyConsent(), tiers: { basic: true, research: false, commercial: false }, contributor: NOBODY });

const hex16 = (randomBytes) => Array.from(randomBytes(8), (b) => b.toString(16).padStart(2, '0')).join('');
const defaultRandom = (n) => globalThis.crypto.getRandomValues(new Uint8Array(n));

/**
 * grant the tiers named, leaving the others as they were. -> the new consent record (the old one is never mutated).
 * `commercialOffered` must be true for commercial to be grantable (the config flag the player was shown); it also needs research.
 */
export function grant(consent, tiers, { now = new Date().toISOString(), randomBytes = defaultRandom, commercialOffered = false } = {}) {
  const c = structuredClone(consent?.policy === POLICY ? consent : emptyConsent());
  for (const t of tiers) {
    if (!TIERS.includes(t)) throw new Error(`unknown tier ${t}`);
    if (t === 'commercial' && !commercialOffered) throw new Error('the commercial tier is not offered');
    c.tiers[t] = true;
    c.grantedAt[t] = now;
  }
  if (c.tiers.commercial && !c.tiers.research) throw new Error('commercial needs research');
  if (!c.contributor && Object.values(c.tiers).some(Boolean)) c.contributor = `c_${hex16(randomBytes)}`;
  c.withdrawnAt = null;
  return c;
}

/** withdraw everything: tiers off, the contributor id gone (a later grant makes a new, unlinked one) */
export function withdraw(consent, { now = new Date().toISOString() } = {}) {
  return { ...emptyConsent(), withdrawnAt: now };
}

/** withdraw one tier; withdrawing research also withdraws commercial (it cannot stand alone) */
export function withdrawTier(consent, tier, { now = new Date().toISOString() } = {}) {
  const c = structuredClone(consent);
  c.tiers[tier] = false;
  delete c.grantedAt[tier];
  if (tier === 'research') ((c.tiers.commercial = false), delete c.grantedAt.commercial);
  if (!Object.values(c.tiers).some(Boolean)) return withdraw(c, { now });
  return c;
}

/**
 * THE gate. Which tier would a batch of this kind be sent under, or null if it may not be sent at all.
 * The highest granted tier that is allowed to carry the kind: a research recording from a player who also granted commercial is labelled commercial.
 */
export function tierFor(consent, kind) {
  if (!consent || consent.policy !== POLICY) return null;
  const allowed = TIERS_FOR_KIND[kind];
  if (!allowed) return null;
  for (const t of [...TIERS].reverse()) if (consent.tiers?.[t] && allowed.includes(t)) return t;
  return null;
}

export const anyGranted = (consent) => !!consent && consent.policy === POLICY && Object.values(consent.tiers || {}).some(Boolean);
