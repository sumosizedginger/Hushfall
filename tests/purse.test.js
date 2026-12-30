// A level played again from the Levels page (src/game/purse.js): you keep your upgrades and parts, a better run pays into the campaign's saves, and the
// Locker can spend it there. Played with the real save code, over a real level's map. How the page looks is not held here.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createWorld, carryOver } from '../src/engine/world.js';
import { parseMap } from '../src/engine/mapformat.js';
import { SaveStore, loadWorld, makeSave } from '../src/engine/save.js';
import { buy, buyGunUp, buyMod, newProgress } from '../src/engine/progress.js';
import { payReplay, purseOf, replayCarry, replayPayLine, spendReplay } from '../src/game/purse.js';
import { shelf } from '../src/game/release.js';
import { defaultProfile } from '../src/game/profile.js';
import { UI } from '../src/game/ui.js';
import { ROOT, flatSource } from './helpers.js';

const load = (id) => parseMap(JSON.parse(fs.readFileSync(path.join(ROOT, 'maps', id + '.json'), 'utf8')));
const SLOTS = ['quick', 'check', 'auto'];
const memory = () => {
  const m = new Map();
  return { m, getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
};
const PAR = 300,
  poor = { time: 900, kills: 5, secrets: 0, total: { enemies: 10, secrets: 4 } },
  best = { time: 100, kills: 10, secrets: 4, total: { enemies: 10, secrets: 4 } };
const record = (paid) => ({ rank: 'C', score: 0.2, time: 900, kills: 5, secrets: 0, paid });
const campaign = (salvage, paid = 0) => ({ ...newProgress(), salvage, records: { C1E1M01: record(paid) } });
const UPS = { ammo: 0, armor: 2, clip: { flare: 1 }, hands: { scattergun: 1 } };
const START = { hp: 80, armor: 10, ammo: { flare: 9, shell: 9, rivet: 60 }, weapons: ['flare', 'scattergun', 'rivet'], mods: { doublebarrel: 1 } };
/** a campaign that stands at the start of level 3 (auto) and in the middle of it (quick) */
function saved(progress = campaign(3), upgrades = UPS) {
  const store = new SaveStore(memory()),
    p = { ...progress, upgrades },
    w = createWorld(load('C1E1M03'), { seed: 3, difficulty: 'easy', carry: { ...START, upgrades } });
  store.write('auto', makeSave(w, 'level-start', { now: 1000, progress: p }));
  store.write('quick', makeSave(w, 'mid-level', { now: 2000, progress: p }));
  return store;
}

test('you bring your upgrades and parts, and only the guns the level was built for', () => {
  const purse = purseOf(saved(), SLOTS);
  assert.deepEqual([purse.guns, purse.mods, purse.progress.salvage], [['flare', 'scattergun', 'rivet'], ['doublebarrel'], 3]);
  for (const id of ['C1E1M01', 'C1E1M02', 'C1E1M05']) {
    const map = load(id),
      cold = createWorld(map, { seed: 1, difficulty: 'easy' }),
      w = createWorld(map, { seed: 1, difficulty: 'easy', carry: replayCarry(purse, map) });
    assert.deepEqual([w.upgrades.armor, w.upgrades.clip, w.upgrades.hands, w.player.mods], [2, { flare: 1 }, { scattergun: 1 }, { doublebarrel: 1 }], id);
    for (const k of ['hp', 'armor', 'ammo']) assert.deepEqual(w.player[k], cold.player[k], `${id}: the ${k} the level was built for`);
    assert.deepEqual([...w.player.weapons].sort(), [...cold.player.weapons].sort(), id + ': the guns the level was built for');
    assert.ok(loadWorld(makeSave(w, 'mid-level'), load).ok, id + ': a quick save made in it opens again');
  }
  assert.equal(purseOf(new SaveStore(memory()), SLOTS), null);
  assert.equal(replayCarry(null, load('C1E1M01')), null, 'no campaign: a cold start, as before');
});

test('a better run pays the difference once, into every save of the campaign, and Continue still opens them', () => {
  const store = saved();
  const first = payReplay(store, SLOTS, 'C1E1M01', best, PAR);
  assert.equal(first.gain, 7);
  assert.match(replayPayLine(first), /^7.salvage paid/);
  for (const slot of ['auto', 'quick']) {
    const s = store.read(slot).save;
    assert.deepEqual([s.progress.salvage, s.progress.records.C1E1M01.paid], [10, 7], slot);
    assert.ok(loadWorld(s, load).ok, slot + ' still loads');
  }
  assert.deepEqual([store.read('quick').save.savedAt, store.read('auto').save.savedAt], [2000, 1000], 'and which is the newest did not change');
  assert.equal(payReplay(store, SLOTS, 'C1E1M01', best, PAR).gain, 0, 'the same run again pays nothing');
  assert.equal(payReplay(store, SLOTS, 'C1E1M01', poor, PAR).gain, 0, 'a worse one takes nothing');
  assert.equal(purseOf(store, SLOTS).progress.salvage, 10);
});

test('a level the campaign has not finished pays nothing yet, and leaves its pay for the campaign', () => {
  const store = saved(),
    before = [...store.s.m.values()].join();
  const r = payReplay(store, SLOTS, 'C1E1M05', best, PAR);
  assert.deepEqual([r.gain, r.first, r.result.rank], [0, true, 'S']);
  assert.equal([...store.s.m.values()].join(), before);
  assert.match(replayPayLine(r), /campaign first/);
  assert.equal(payReplay(new SaveStore(memory()), SLOTS, 'C1E1M01', best, PAR), null, 'no campaign, no purse');
});

test('the Locker spends it there: the money goes once, and the upgrade is in the level Continue opens, Retry included', () => {
  const store = saved(campaign(9));
  const r = spendReplay(store, SLOTS, (p, own) => buyGunUp(p, 'clip', 'rivet', own.guns));
  assert.ok(r.ok);
  for (const slot of ['auto', 'quick']) {
    const s = store.read(slot).save,
      w = loadWorld(s, load).world;
    assert.equal(s.progress.salvage, 5, slot);
    assert.deepEqual(w.upgrades.clip, { flare: 1, rivet: 1 }, slot);
    assert.deepEqual(w.levelStart.upgrades.clip, { flare: 1, rivet: 1 }, slot + ', Retry');
    assert.deepEqual(carryOver(w).upgrades.clip, { flare: 1, rivet: 1 }, slot + ', next level');
  }
  assert.equal(spendReplay(store, SLOTS, (p, own) => buyMod(p, 'spinup', own.mods)).reason, 'notfound', 'a part you never found is not for sale');
  assert.equal(spendReplay(store, SLOTS, (p, own) => buyMod(p, 'doublebarrel', own.mods)).reason, 'salvage');
  assert.equal(purseOf(store, SLOTS).progress.salvage, 5);
});

test('a full disk: what could not be written down was neither paid nor bought, and it says so', () => {
  const store = saved(campaign(9));
  store.s.setItem = () => {
    throw new Error('full');
  };
  const paid = payReplay(store, SLOTS, 'C1E1M01', best, PAR);
  assert.deepEqual([paid.gain, paid.failed], [0, 'full']);
  assert.match(replayPayLine(paid), /could not be saved/);
  assert.equal(spendReplay(store, SLOTS, (p) => buy(p, 'armor')).reason, 'unsaved');
  assert.equal(purseOf(store, SLOTS).progress.salvage, 9);
});

test('the Levels page says how much of a level has been paid, and the results page opens the campaign Locker', (t) => {
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'CAMPAIGN_MANIFEST.json'), 'utf8')),
    files = { C1E1M01: load('C1E1M01'), C1E1M02: load('C1E1M02') },
    rows = shelf(
      manifest,
      files,
      defaultProfile(),
      () => false,
      (id) => id in files,
      campaign(0, 2).records,
    )[0].rows;
  assert.equal(rows[0].pay.found, 2);
  assert.ok(rows[0].pay.total > 2 && rows[0].pay.total <= 7);
  assert.equal(rows[1].pay, undefined, 'a level the campaign has not finished promises nothing');
  const els = new Map(),
    el = (id) => (els.has(id) || els.set(id, { classList: { add() {}, remove() {}, toggle() {} }, style: {}, dataset: {} }), els.get(id));
  globalThis.document = { body: { dataset: {} }, getElementById: el, querySelectorAll: () => [] };
  t.after(() => delete globalThis.document);
  const ui = Object.assign(Object.create(UI.prototype), { strike() {}, survey() {} }),
    purse = purseOf(saved(), SLOTS);
  ui.show('complete', { mapName: 'Marrow Quay', stats: best, rank: 'S', replay: true, pay: replayPayLine({ gain: 5 }), ...purse });
  assert.equal(el('locker-box').hidden, false);
  assert.match(el('rank-line').innerHTML, /5.salvage paid to your campaign/);
  assert.match(el('locker').innerHTML, /data-gun="rivet"/, 'the guns of the campaign, not of the level');
});

test('the shell uses it: a replay starts with the purse, is paid by it, and buys from it', () => {
  const main = flatSource('src/game/main.js');
  for (const call of ['carry: replayCarry(purse, MAPS[id])', 'payReplay(store, CONTINUE_SLOTS, g.mapId', 'spendReplay(store, CONTINUE_SLOTS, buyIn)'])
    assert.ok(main.includes(call), call);
});
