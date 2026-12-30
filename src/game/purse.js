// A LEVEL PLAYED AGAIN from the Levels page (the owner said yes, 2026-12-29): the player brings the parts and the Locker's upgrades of their campaign, with the guns
// that level was built for, and whatever they do better there pays salvage into that campaign, where the Locker can spend it at once.
// The campaign lives in its saves (Continue's slots), and each save is a moment of its own: so each is paid against its OWN record of the level, which makes it
// impossible to be paid twice, and each buys only what it can afford itself. A purchase that cannot be written down did not happen. Pure: the shell hands over the store.
import { earn, sanitizeProgress } from '../engine/progress.js';
import { PLAYER } from '../engine/defs.js';

const readable = (store, slots) =>
  slots
    .map((slot) => [slot, store.read(slot)])
    .filter(([, r]) => r.ok)
    .map(([slot, r]) => ({ slot, save: r.save }))
    .sort((a, b) => (b.save.savedAt ?? 0) - (a.save.savedAt ?? 0));

/** what one save's player owns: { progress, guns, mods }. A save made in the middle of a level knows of a part picked up since that level began */
function ownedIn(save) {
  const has = save.world?.player ?? save.carry ?? {};
  return { progress: sanitizeProgress(save.progress), guns: [...(has.weapons ?? [])], mods: Object.keys(has.mods ?? {}) };
}

/** the campaign Continue would open, as a purse; null when there is none */
export function purseOf(store, slots) {
  const newest = readable(store, slots)[0];
  return newest ? ownedIn(newest.save) : null;
}

/** what a level played again starts with: the guns and ammunition it was built for, and the purse's parts and upgrades. null without a campaign */
export function replayCarry(purse, map) {
  if (!purse) return null;
  const base = map.entryLoadout ?? { ammo: PLAYER.startAmmo, weapons: ['flare'] };
  return {
    hp: base.hp ?? PLAYER.maxHp,
    armor: base.armor ?? 0,
    ammo: { ...base.ammo },
    weapons: [...base.weapons],
    upgrades: { ...purse.progress.upgrades },
    ...(purse.mods.length ? { mods: Object.fromEntries(purse.mods.map((id) => [id, 1])) } : {}),
  };
}

/** a save with this progress; bought upgrades also go to whoever stands in the middle of its level, and to what Retry gives back there */
function withProgress(save, progress, bought) {
  const out = { ...save, progress };
  if (!bought) return out;
  const upgrades = progress.upgrades;
  out.carry = { ...save.carry, upgrades };
  if (save.world) out.world = { ...save.world, upgrades, ...(save.world.levelStart ? { levelStart: { ...save.world.levelStart, upgrades } } : {}) };
  return out;
}

/**
 * a level finished again: every save of the campaign that has finished it is paid for what was better than its own best.
 * -> earn's { progress, gain, record, result } for the newest save, and `first`: that campaign has not finished this level yet, so it pays nothing here
 *    (it will, when the campaign gets there), and `failed`: why the pay could not be written down
 */
export function payReplay(store, slots, mapId, end, par) {
  let out = null;
  for (const { slot, save } of readable(store, slots)) {
    const was = sanitizeProgress(save.progress),
      done = !!was.records[mapId],
      e = earn(was, mapId, end, par),
      mine = done ? { ...e, first: false, failed: null } : { ...e, progress: was, gain: 0, record: null, first: true, failed: null };
    if (done)
      try {
        store.write(slot, withProgress(save, e.progress, false));
      } catch (err) {
        Object.assign(mine, { progress: was, gain: 0, failed: String(err?.message ?? err) });
      }
    out ??= mine;
  }
  return out;
}

/**
 * something bought at the Locker after such a level. `buyIn(progress, { guns, mods })` is one of progress.js's shops; its answer for the newest save counts, and
 * the older saves buy the same thing if they can. -> that answer (reason 'unsaved' when it could not be written down: then nothing was bought)
 */
export function spendReplay(store, slots, buyIn) {
  const [newest, ...older] = readable(store, slots);
  if (!newest) return { ok: false, progress: null, cost: 0, reason: 'unknown' };
  const into = ({ slot, save }) => {
    const own = ownedIn(save),
      r = buyIn(own.progress, own);
    if (!r.ok) return r;
    try {
      store.write(slot, withProgress(save, r.progress, true));
      return r;
    } catch {
      return { ...r, ok: false, progress: own.progress, reason: 'unsaved' };
    }
  };
  const answer = into(newest);
  if (answer.ok) older.forEach(into);
  return answer;
}

/** the line under the rank after a level played again */
export const replayPayLine = ({ gain, first, failed }) =>
  failed
    ? 'The salvage could not be saved'
    : gain > 0
      ? `${gain}\u00a0salvage paid to your campaign`
      : first
        ? 'Finish this level in your campaign first: after that, a better run here pays'
        : 'No new salvage: only a better run pays';
