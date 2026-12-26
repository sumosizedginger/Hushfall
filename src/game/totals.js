// EVERY "1 OF 2" IN A MENU IS ASKED FROM HERE. What a level holds is read from the level itself, never typed, so a level that gets a third secret says "of 3" on
// every page the same day. Pure: no DOM, no storage, no world.
import { isDocument } from './record.js';

const idsOf = (list) => list.map((x) => x?.id).filter((x) => typeof x === 'string');

/** what a level holds: how many secrets and documents, and their names */
export function holds(file, isDoc = isDocument) {
  const docs = (file?.messages ?? []).filter((m) => isDoc(m.speaker || ''));
  return { secrets: (file?.secrets ?? []).length, secretIds: idsOf(file?.secrets ?? []), docs: docs.length, docIds: idsOf(docs) };
}

/**
 * what a player has found of a level, all their runs together (`row` = its place in the profile, or nothing). One found tonight and the other tomorrow are two.
 * A row written before the names were kept has only the most found in one run: that counts too
 */
export function foundOf(file, row, isDoc = isDocument) {
  const h = holds(file, isDoc),
    known = (all, mine) => all.filter((id) => (mine ?? []).includes(id)).length,
    oneRun = Math.max(0, ...Object.values(row?.byDiff ?? {}).map((b) => b.secrets));
  return {
    secrets: { found: Math.min(h.secrets, Math.max(oneRun, known(h.secretIds, row?.secrets))), total: h.secrets },
    docs: { found: known(h.docIds, row?.docs), total: h.docs },
  };
}

/** a line about each secret of a level nobody of this profile has found yet, in the level's own order: it says what was left behind, never where (`tease` in the map) */
export const leftBehind = (file, row) => (file?.secrets ?? []).filter((s) => s.tease && !(row?.secrets ?? []).includes(s.id)).map((s) => s.tease);

/** the levels a sum runs over: those that are out, and a secret level only once it is found (what it holds would give it away) */
export const inPlay = (manifest, out, found) => (manifest.maps ?? []).filter((m) => out(m.id) && (m.kind !== 'secret' || found(m.id)));

/** the sum of any number of { found, total } */
export const sumOf = (list) => list.reduce((a, b) => ({ found: a.found + b.found, total: a.total + b.total }), { found: 0, total: 0 });
export const ofText = (c) => `${c.found} / ${c.total}`;
