// "TOO COMPLICATED, JUST HAVE THE ROOM LIGHT UP WITH A PULSE AND ALL THE PODS OPEN, MAKE IT A SCRAMBLE" (the owner, 2026-12-26, of level 2). In their last run they
// had shot all ten pods of the last hall from the balcony before they touched its key: the finale never happened to them, and no creature had hurt them since 2:18.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, drainEvents, step } from '../src/engine/world.js';
import { loadMapFile } from '../src/engine/harness.js';
import { loadWorld, makeSave, parseSave } from '../src/engine/save.js';
import { mapPods, podErrors } from '../src/engine/pods.js';
import { FLASH, LAW, litK, shootPod } from '../src/engine/podbell.js';
import { flashAt } from '../src/render/bellring.js';

const map = loadMapFile('maps/C1E1M02.json'),
  idle = { move: [0, 0], yaw: 0, pitch: 0 },
  CHARGE = FLASH.charge * LAW.beat;
function world(difficulty = 'easy') {
  const w = createWorld(map, { seed: 4, difficulty });
  w.enemies.length = 0;
  w.player.hp = 1e6;
  run(w, 3);
  return w;
}
function run(w, s) {
  const out = [];
  for (let i = 0; i < s * 60; i++) {
    step(w, idle);
    out.push(...drainEvents(w));
  }
  return out;
}
function take(w, key) {
  const k = w.pickups.find((q) => q.kind === 'key_' + key);
  Object.assign(w.player, { x: k.x, z: k.z, y: k.y });
}
const room = (key) => {
  const [x0, z0, x1, z1] = map.bell.flash[key].map((v) => v * map.cell);
  return mapPods(map).filter((q) => (q.waits ? q.waits === key : q.x >= x0 && q.x < x1 + map.cell && q.z >= z0 && q.z < z1 + map.cell));
};

for (const [key, least] of [
  ['brass', 15],
  ['iron', 8],
  ['bell', 10],
])
  test(`the ${key} key: first the room shakes, then every pod in it opens within a second`, () => {
    const w = world(),
      mine = room(key),
      open = () => mine.filter((q) => w.pods?.[q.key]?.open != null).length;
    assert.ok(mine.length >= least, `${mine.length} pods`);
    take(w, key);
    run(w, CHARGE - 0.1);
    assert.equal(open(), 0, 'nobody is out before it goes off');
    assert.ok(
      mine.every((q) => q.sealed || litK(w, q) === 1),
      'and all of them burn: weak, so whoever shoots at once gets a good shot',
    );
    const ev = run(w, 1.2);
    assert.equal(open(), mine.length, 'and then all of them');
    assert.equal(ev.filter((e) => e.type === 'room_flash').length, 1);
    const others = mapPods(map).filter((q) => q.waits && q.waits !== key);
    assert.ok(
      others.every((q) => !w.pods[q.key]),
      'those of the other keys sleep on',
    );
  });
test('whoever starts on the last hall from the balcony has all of it awake: it cannot be emptied one by one before the key', () => {
  const w = world(),
    mine = room('bell');
  shootPod(w, mine[0]);
  shootPod(w, mine[1]); // (and a second shot does not start it again)
  const ev = run(w, CHARGE + 1.2);
  assert.equal(mine.filter((q) => w.pods[q.key]?.open != null).length, mine.length);
  assert.equal(ev.filter((e) => e.type === 'room_flash').length, 1);
});
test('what the flash lets out is scorched and dazed; what is sealed is neither', () => {
  const w = world('normal');
  take(w, 'brass');
  run(w, CHARGE + 0.9);
  const heavy = w.enemies.find((e) => e.group === 'heavy'),
    crowd = w.enemies.filter((e) => e.group === 'pods' && e.state !== 'dead');
  assert.ok(heavy && crowd.length > 10);
  assert.ok(crowd.filter((e) => (e.stunT ?? 0) > 0).length > crowd.length / 2);
  assert.ok(!(heavy.stunT > 0));
});
test('a save in the middle of it goes on where it was, and a broken one is refused', () => {
  const w = world(),
    mine = room('bell');
  take(w, 'bell');
  run(w, CHARGE / 2);
  w.player.hp = 100; // (a save with a million in it is refused, and rightly)
  const back = loadWorld(parseSave(JSON.stringify(makeSave(w, 'mid-level'))).save, () => map);
  assert.equal(back.ok, true, back.detail);
  run(back.world, CHARGE / 2 + 1.2);
  assert.equal(mine.filter((q) => back.world.pods[q.key]?.open != null).length, mine.length);
  assert.equal(podErrors({ bell: { flash: { from: 1, at: 'x', x: 0, y: 0, z: 0 } } }).length, 1);
});
test('the light runs in to the key, goes off, and is gone; "reduce flashes" takes nearly all of the glare away', () => {
  const f = { from: 10, at: 12, x: 0, y: 0, z: 0 };
  assert.equal(flashAt(f, 9).k, 0);
  assert.ok(flashAt(f, 10.2).r > flashAt(f, 11.5).r, 'inwards');
  assert.ok(flashAt(f, 12.05).burst > 0.8 && flashAt(f, 12.4).r > flashAt(f, 12.1).r, 'outwards');
  assert.equal(flashAt(f, 12 + FLASH.life * 2 + 0.1).k, 0);
  assert.ok(flashAt(f, 12.05, { reduceFlashes: true }).burst < 0.25);
  assert.equal(flashAt(f, 12.05, { reducedMotion: true }).shake, 0);
});
