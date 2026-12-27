// CLIPS AND RELOADS (src/engine/clips.js): what is in the gun, the hands that fill it, and that nothing is ever lost.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, step, drainEvents, carryOver } from '../src/engine/world.js';
import { parseMap } from '../src/engine/mapformat.js';
import { CLIPS, GUN_UPS, clipOf, clipSize, reloadTime } from '../src/engine/clips.js';
import { AMMO_MAX, WEAPONS } from '../src/engine/defs.js';
import { makeSave, parseSave, loadWorld } from '../src/engine/save.js';
import { buyGunUp, gunRows, newProgress, sanitizeProgress, sanitizeUpgrades } from '../src/engine/progress.js';

const W = 24,
  row = (c) => c.repeat(W),
  grid = [row('#'), ...Array.from({ length: 10 }, () => '#' + '.'.repeat(W - 2) + '#'), row('#')];
const mapSrc = {
  id: 'CLIP',
  format: 1,
  name: 'Clips',
  version: 1,
  cell: 2,
  grid,
  entities: [
    { type: 'player', at: [12, 9], yaw: 0 },
    { type: 'exit', at: [1, 1] },
  ],
};
const map = parseMap(mapSrc);
const GUNS = Object.keys(CLIPS);
function world(gun, { ammo = 999, difficulty = 'normal', carry = {} } = {}) {
  const A = WEAPONS[gun].ammo,
    w = createWorld(map, {
      difficulty,
      carry: { hp: 100, armor: 0, ammo: { [A]: Math.min(AMMO_MAX[A], ammo) }, weapons: [...new Set(['flare', gun])], ...carry },
    });
  w.player.weapon = gun;
  return w;
}
const idle = { move: [0, 0], yaw: 0, pitch: 0 };
/** run `n` ticks; the events of all of them */
function run(w, cmd, n) {
  const ev = [];
  for (let i = 0; i < n; i++) {
    step(w, { ...idle, ...(typeof cmd === 'function' ? cmd(i) : cmd) });
    ev.push(...drainEvents(w));
  }
  return ev;
}
const names = (ev, t) => ev.filter((e) => e.type === t);
const tap = (w) => {
  const c = WEAPONS[w.player.weapon].charge;
  return (i) => ({ fire: !c || i % 20 < 5 });
};

test('every gun that uses ammunition has a clip, and every clip has a gun', () => {
  const uses = Object.keys(WEAPONS).filter((g) => WEAPONS[g].ammo);
  assert.deepEqual(GUNS.toSorted(), uses.toSorted());
  for (const g of GUNS) assert.ok(CLIPS[g].size >= (WEAPONS[g].cost ?? 1) && CLIPS[g].size % (WEAPONS[g].cost ?? 1) === 0, g + ': a clip holds whole shots');
});

for (const gun of GUNS)
  test(`${gun}: it fires what is in it, stops, fills by itself, and no round is lost or made`, () => {
    const w = world(gun),
      p = w.player,
      A = WEAPONS[gun].ammo,
      size = clipSize(gun),
      cost = WEAPONS[gun].cost ?? 1,
      had = p.ammo[A];
    assert.equal(clipOf(p, gun), size, 'a gun begins full');
    let shots = 0,
      guard = 0;
    while (!p.rl && guard++ < 60 * 30) shots += names(run(w, tap(w)(guard), 1), 'fire').length;
    assert.equal(shots * cost, size, 'one clip of shots, then the hands');
    assert.equal(p.ammo[A], had - size);
    assert.equal(p.rl.dry, true);
    const ev = run(w, (i) => ({ fire: i < 3 }), Math.ceil(reloadTime(gun, true, size) * 60) + 4);
    assert.equal(names(ev, 'fire').length, 0, 'a gun being filled does not fire');
    assert.equal(names(ev, 'reload_done').length, 1);
    assert.equal(p.rl, undefined);
    assert.equal(clipOf(p, gun), Math.min(size, had - size));
    assert.equal(p.ammo[A], had - size, 'a reload spends nothing');
  });

test('with the setting off an empty gun clicks, and only R fills it', () => {
  const w = world('scattergun');
  const ev = run(w, { fire: true, manual: true }, 200);
  assert.equal(names(ev, 'fire').length, 2);
  assert.equal(names(ev, 'reload_start').length, 0);
  assert.ok(names(ev, 'dry').length > 1, 'click');
  const more = run(w, (i) => ({ manual: true, reload: i === 0 }), 150);
  assert.equal(names(more, 'reload_done').length, 1);
  assert.equal(clipOf(w.player, 'scattergun'), 2);
});

test('with the setting on it never clicks while there is something in the pocket', () => {
  for (const gun of GUNS) assert.equal(names(run(world(gun), tap(world(gun)), 600), 'dry').length, 0, gun);
  assert.ok(names(run(world('carbine', { ammo: 3 }), { fire: true }, 200), 'dry').length > 0, 'nothing anywhere: a click');
});

test('R with rounds left is the quick one; on a full gun it does nothing', () => {
  for (const gun of GUNS.filter((g) => CLIPS[g].quick || CLIPS[g].each)) {
    const w = world(gun);
    assert.equal(run(w, (i) => ({ reload: i === 0 }), 5).length, 0, gun + ' is full');
    w.player.clip = { [gun]: clipSize(gun) - 1 };
    const [s] = names(
      run(w, (i) => ({ reload: i === 0 }), 5),
      'reload_start',
    );
    assert.equal(s.dry, false);
    assert.ok(reloadTime(gun, false) < reloadTime(gun, true), gun + ': an empty gun takes an extra step');
    run(w, {}, 200);
    assert.equal(clipOf(w.player, gun), clipSize(gun));
  }
});

test('a sprint, a blow and another gun stop the hands; what went in stays in', () => {
  for (const [why, cmd] of [
    ['sprint', { move: [0, 1], sprint: true }],
    ['bash', { melee: true }],
    ['gun', { weapon: 0 }],
  ]) {
    const w = world('harpoon');
    w.player.clip = { harpoon: 0 };
    let guard = 0;
    while ((w.player.clip.harpoon ?? 0) < 2 && guard++ < 400) run(w, {}, 1);
    const ev = run(w, cmd, 3);
    assert.equal(names(ev, 'reload_stop').length, 1, why);
    assert.equal(clipOf(w.player, 'harpoon'), 2, why + ': two bolts stay');
    assert.equal(w.player.ammo.bolt, 24);
  }
  const w = world('carbine'); // a magazine that was not in yet: the old rounds are not lost
  w.player.clip = { carbine: 12 };
  run(w, (i) => ({ reload: i === 0 }), 20);
  run(w, { melee: true }, 3);
  assert.equal(clipOf(w.player, 'carbine'), 12);
});

test('guns fed one at a time stop for a new pull of the trigger, not for one that was held', () => {
  const w = world('flare');
  run(w, (i) => ({ fire: i < 60 * 6 }), 60 * 5 + 40);
  assert.ok(w.player.rl, 'it reloads with the trigger still down');
  let guard = 0;
  while (clipOf(w.player, 'flare') < 2 && guard++ < 300) run(w, { fire: true }, 1);
  assert.ok(w.player.rl, 'and goes on');
  run(w, {}, 2);
  const ev = run(w, { fire: true }, 60);
  assert.equal(names(ev, 'fire').length, 1, 'a new pull: the hand leaves it and the gun fires');
  assert.ok(clipOf(w.player, 'flare') < 6);
});

test('a gun put away empty stays empty, and is filled when it is drawn again', () => {
  const w = world('rivet');
  w.player.clip = { rivet: 0 };
  run(w, (i) => ({ weapon: i === 0 ? 0 : null }), 300);
  assert.equal(clipOf(w.player, 'rivet'), 0);
  const ev = run(w, (i) => ({ weapon: i === 0 ? 2 : null }), 240);
  assert.equal(names(ev, 'reload_start').length, 1);
  assert.equal(clipOf(w.player, 'rivet'), 60);
});

test('the scattergun: two quick shots, then both hands; the price of seeing it is a fifth of its pace', () => {
  const w = world('scattergun'),
    ev = run(w, { fire: true }, 60 * 19),
    fires = names(ev, 'fire').map((e) => e.tick / 60);
  assert.ok(fires[1] - fires[0] < 0.4, 'the second barrel is quick');
  assert.ok(fires[2] - fires[1] > 1.3, 'then it is broken open');
  const per = (fires.at(-1) - fires[0]) / (fires.length - 1);
  // (the owner, 2026-12-26: "VERY fast, to the point where you can't even really see what is happening": slower on purpose, and no slower than this)
  assert.ok(per > 0.95 && per <= 1.2, `a shell every ${per.toFixed(3)} s (0.95 before clips)`);
});

test('both barrels at once, then the reload; one shell left is one barrel', () => {
  const w = world('scattergun', { ammo: 5, carry: { mods: { doublebarrel: 1 } } }),
    ev = run(w, { fire: true }, 60 * 6);
  assert.deepEqual(
    names(ev, 'fire').map((e) => e.mod ?? null),
    ['doublebarrel', 'doublebarrel', null],
  );
  assert.equal(w.player.ammo.shell, 0);
});

test('it is the same run twice, and a save in the middle of a reload goes on where it was', () => {
  const w = world('flare');
  run(w, { fire: true }, 60 * 6);
  assert.ok(w.player.rl);
  const s = parseSave(JSON.stringify(makeSave(w, 'mid-level')));
  assert.equal(s.ok, true, s.detail);
  const w2 = loadWorld(s.save, () => map).world;
  run(w, {}, 200);
  run(w2, {}, 200);
  assert.deepEqual(w2.player, w.player);
  assert.ok(!('clip' in carryOver(w)), 'the next level begins with every gun full');
});

test('a broken clip or reload in a save is refused, not played', () => {
  for (const bad of [{ clip: { flare: 1e9 } }, { clip: { nothing: 1 } }, { clip: 7 }, { rl: { gun: 'flare', seg: 'x' } }, { rl: 1 }]) {
    const w = world('flare');
    Object.assign(w.player, bad);
    const s = parseSave(JSON.stringify(makeSave(w, 'mid-level')));
    assert.ok(!s.ok || loadWorld(s.save, () => map).world?.tick !== w.tick, JSON.stringify(bad));
  }
});

test('the Locker: a bigger clip and quicker hands for one gun; the satchel is given back once', () => {
  let p = { ...newProgress(), salvage: 100 };
  assert.equal(buyGunUp(p, 'clip', 'rivet', ['flare']).reason, 'notfound');
  assert.equal(buyGunUp(p, 'clip', 'scattergun', ['scattergun']).reason, 'unknown', 'two barrels hold two');
  for (const size of [75, 90]) {
    p = buyGunUp(p, 'clip', 'rivet', ['rivet']).progress;
    assert.equal(clipSize('rivet', p.upgrades), size);
  }
  assert.equal(buyGunUp(p, 'clip', 'rivet', ['rivet']).reason, 'maxed');
  p = buyGunUp(p, 'hands', 'rivet', ['rivet']).progress;
  assert.equal(p.salvage, 100 - 4 - 8 - 4);
  assert.deepEqual(sanitizeProgress(JSON.parse(JSON.stringify(p))), sanitizeProgress(p));
  assert.equal(clipSize('flare', p.upgrades), 6, 'only that gun');
  assert.equal(gunRows(p, ['rivet'])[0].ups[0].cost, null);
  const w = world('rivet', { carry: { upgrades: p.upgrades } });
  assert.equal(clipOf(w.player, 'rivet', w.upgrades), 90);
  w.player.clip = { rivet: 0 };
  const ev = run(w, {}, Math.ceil(60 * (0.2 + CLIPS.rivet.dry.T * GUN_UPS.hands.k[0])) + 3);
  assert.equal(names(ev, 'reload_done').length, 1);
  const old = sanitizeProgress({ salvage: 2, upgrades: { ammo: 3, armor: 1 } });
  assert.deepEqual([old.salvage, old.upgrades.ammo, old.upgrades.armor], [2 + 3 + 5 + 8, 0, 1]);
  assert.equal(sanitizeProgress(old).salvage, 18, 'once');
  assert.deepEqual(sanitizeUpgrades({ clip: { rivet: 99, fists: 2, scattergun: 1 }, hands: 'x' }), { ammo: 0, armor: 0, clip: { rivet: 2 } });
});
