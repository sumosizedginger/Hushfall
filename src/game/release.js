// WHICH LEVELS ARE OUT. The owner, 2026-12-24: the levels that are not done show as "Being refined and reworked, to be released soon", "so we can work week by
// week". A level is let out by adding its id to OUT, and only the owner's word does that. What a player carries is written down for the next level even while that
// level is locked (a level's start holds what you carry, not the level, engine/save.js), so Continue walks them in with it the day it opens.
// On this computer (`npm run dev`) every level is open; http://localhost:5173/?public shows the page as a stranger gets it. Pure: no DOM, no storage.
import { finishedBefore, mapRow } from './profile.js';
import { sumOf } from './totals.js';
import { salvageFor } from '../engine/progress.js';

export const OUT = Object.freeze(['C1E1M01', 'C1E1M02']);
export const SOON = 'Being refined and reworked, to be released soon';
export const HANDLE = '@sumosizedginger';
export const LINKS = Object.freeze([
  ['X', 'https://x.com/sumosizedginger'],
  ['GitHub', 'https://github.com/sumosizedginger'],
  ['Sumosizedginger.com', 'https://sumosizedginger.com'],
  ['Threads', 'https://www.threads.com/@sumosizedginger'],
  ['YouTube', 'https://www.youtube.com/@sumosizedginger3686'],
]);

/** may this level be entered? What is not in the campaign (the training yard) always may */
export function gate(manifest, open = false) {
  const slots = new Set(manifest.maps.map((m) => m.id));
  return (id) => open || !slots.has(id) || OUT.includes(id);
}

/**
 * the levels page: every level of an episode that has one out, the locked ones too; an episode with none is one line. A secret level stays secret until found:
 * only that there is one is said (`hidden`). `sum` = what there is to find in the episode today, and how much of it this player has
 * `records` = the campaign's own (progress.records): how much of a finished level's salvage it has been paid, which is what a better run can still earn
 */
export function shelf(manifest, files, profile, isDocument, out, records = {}) {
  const groups = new Map();
  for (const slot of manifest.maps) {
    const camp = manifest.campaigns?.find((c) => c.id === slot.campaign),
      title = camp?.episodes?.find((e) => e.episode === slot.episode)?.title ?? camp?.name ?? 'Campaign';
    if (!groups.has(title)) groups.set(title, { title, count: 0, open: false, hidden: 0, rows: [] });
    const g = groups.get(title),
      file = files[slot.id],
      played = profile.maps[slot.id];
    if (slot.kind === 'secret' && !(played && out(slot.id))) {
      if (out(slot.id)) g.hidden++;
      continue;
    }
    g.count++;
    if (file && out(slot.id)) {
      g.open = true;
      const row = mapRow(slot, file, played, isDocument),
        got = records[slot.id];
      g.rows.push({
        ...row,
        n: g.count,
        finished: finishedBefore(profile, slot.id),
        ...(got ? { pay: { found: Math.min(got.paid, salvageFor('S', row.secrets.total)), total: salvageFor('S', row.secrets.total) } } : {}),
      });
    } else g.rows.push({ id: slot.id, name: file?.name ?? slot.name, n: g.count, soon: true });
  }
  return [...groups.values()].map((g) => (g.open ? { ...g, sum: sumUp(g.rows.filter((r) => !r.soon)) } : { ...g, rows: [] }));
}
const sumUp = (rows) => ({
  levels: { found: rows.filter((r) => r.finished).length, total: rows.length },
  secrets: sumOf(rows.map((r) => r.secrets)),
  docs: sumOf(rows.map((r) => r.docs)),
  marks: sumOf(rows.map((r) => ({ found: r.marks.filter((k) => k.on).length, total: r.marks.length }))),
});

const attr = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
/** the maker's five doors out; each opens beside the game, never over it */
export const linksHtml = (from = 0) =>
  `<span>${from ? 'Or on' : HANDLE}</span>` +
  LINKS.slice(from)
    .map(([name, url]) => `<a href="${attr(url)}" target="_blank" rel="noopener noreferrer">${name}</a>`)
    .join('');

/**
 * the end of what is out (the owner: "Put the Follow / Notify Me link right on that screen. Don't hide it in a menu"): what comes next, that it is coming, and
 * one big button to hear of it. `kept` = what the player carries waits for that level
 */
export const soonHtml = (name, kept) =>
  `<small>NEXT</small><b>${attr(name)}</b><p>${SOON}.${kept ? ' Your guns, salvage and upgrades wait for it: Continue on the title takes you in the day it opens.' : ''}</p>` +
  `<a class="follow" href="${attr(LINKS[0][1])}" target="_blank" rel="noopener noreferrer">Follow / Notify me<i>${HANDLE} on X says when it opens</i></a>` +
  `<nav class="links" aria-label="Links">${linksHtml(1)}</nav>`;
