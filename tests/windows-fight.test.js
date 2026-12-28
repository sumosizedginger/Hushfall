// "WE NEED A WAY FOR ENEMIES TO ATTACK YOU THROUGH THE WINDOW, SO YOU CAN'T JUST STAY OUT HERE AND CHEESE IT" (the owner, F9, 2026-12-24). What stands in the
// ferry hall sees whoever stands at its window, shoots back out of it, and the thin ones come through it; the player's own body still does not.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, spawnEnemy, step } from '../src/engine/world.js';
import { loadMapFile } from '../src/engine/harness.js';
import { hasLOS } from '../src/engine/simcore.js';

const map = loadMapFile('maps/C1E1M01.json'),
  Z = 31, // the middle of the window at [33, 15]: the yard is west of it, the hall east
  OUT = 64.4,
  IN = 72;
function stand(kind, { x = IN, z = Z, at = OUT, difficulty = 'easy' } = {}) {
  const w = createWorld(map, { seed: 5, difficulty });
  w.enemies.length = 0;
  Object.assign(w.player, { x: at, z: Z, y: 0, yaw: -Math.PI / 2, pitch: 0, hp: 100, armor: 0 });
  const e = kind ? spawnEnemy(w, kind, x, z, -Math.PI / 2) : null;
  return { w, e };
}
const idle = { move: [0, 0], yaw: 0, pitch: 0 };
/** `n` ticks of standing still; every event on the way */
function run(w, n, cmd = idle, each = null) {
  const seen = [];
  for (let i = 0; i < n; i++) {
    step(w, { ...cmd, move: [...cmd.move] });
    seen.push(...w.events.filter((q) => q.tick === w.tick));
    each?.(i);
  }
  return seen;
}

test('eyes go through a window, not through the bricks beside it', () => {
  const { w } = stand(null);
  assert.ok(hasLOS(w, OUT, Z, IN, Z) && hasLOS(w, IN, Z, OUT, Z), 'both ways');
  assert.ok(!hasLOS(w, OUT, Z + 1.6, IN, Z + 1.6), 'bricks');
});
test('a Bellhand in the hall wakes, and its shot comes out of the window and hurts', () => {
  const { w, e } = stand('bellhand', { x: 75 }),
    seen = run(w, 60 * 12);
  assert.notEqual(e.state, 'idle');
  assert.ok(
    seen.some((q) => q.type === 'pane_shot'),
    'the glass knows',
  );
  assert.ok(w.player.hp < 100, 'whoever stands still at a window is hit');
});
test('its shot at the bricks stays in the hall', () => {
  const { w } = stand(null);
  w.enemyShots.push({ x: 70, y: 1.6, z: Z + 1.6, vx: -11, vy: 0, vz: 0, life: 5, dmg: 9, src: 'enemy:bellhand' });
  const seen = run(w, 60);
  assert.ok(!w.enemyShots.length && seen.some((q) => q.type === 'shot_impact' && q.x > 67));
});
test('a Gaunt comes through it, breaks it, and lands on the ground on your side', () => {
  const { w, e } = stand('gaunt');
  let high = 0,
    crossed = 0;
  const seen = run(w, 60 * 4, idle, () => {
    if (e.x < 68 && e.x > 66) {
      crossed++;
      high = Math.max(high, e.y);
    }
  });
  assert.ok(crossed > 3 && high > 0.9, 'over the sill, not through the wall');
  assert.equal(seen.filter((q) => q.type === 'pane_break').length, 1);
  assert.ok(e.x < 66 && e.y === 0 && !e.vault, 'on your side, on its feet');
  assert.ok(w.player.hp < 100);
});
test('it says so first: from outside the glass hides it, so its fists come through two panes, half a second and more before the rest of it', () => {
  const { w } = stand('gaunt'),
    seen = run(w, 60 * 4),
    dive = seen.find((q) => q.type === 'pane_break'),
    fists = seen.filter((q) => q.type === 'pane_shot' && q.tick < dive.tick);
  assert.equal(fists.length, 2);
  assert.ok(dive.tick - fists[0].tick >= 33, `${dive.tick - fists[0].tick} ticks`);
  assert.ok(Math.abs(fists[0].z - fists[1].z) > 0.5, 'a left and a right');
  for (const f of fists) assert.ok(Math.abs(f.x - 67) < 1.1 && Math.abs(f.z - Z) < 0.6 && f.y > 1.2 && f.y < 2.4, JSON.stringify(f));
});
test('one that is shot in the air still comes down outside the wall', () => {
  const { w, e } = stand('gaunt');
  run(w, 60 * 4, idle, () => {
    if (e.x < 67.4 && e.state !== 'dead') Object.assign(e, { hp: 0, state: 'dead', dead: 0 });
  });
  assert.ok(e.state === 'dead' && e.x < 66 && e.y === 0, `${e.x} ${e.y}`);
});
test('a Bellhand cannot, and nobody hits through two metres of wall: a Tollbearer has to climb out first', () => {
  const bell = stand('bellhand', { x: 69 });
  run(bell.w, 60 * 6, idle, () => assert.ok(bell.e.x > 67.5, 'not through the wall'));
  const { w, e } = stand('tollbearer', { x: 69 });
  run(w, 60 * 8, idle, () => {
    if (e.x > 66 && !e.vault) assert.equal(w.player.hp, 100);
  });
  assert.ok(e.x < 66 && w.player.hp < 100);
});
test('WHOEVER IS SHUT IN COMES OUT: from anywhere in the ferry house, to whichever window you shoot through, Tollbearer and Gaunt alike', () => {
  // (the owner, 2026-12-28: "we still have to make it so the melee mobs stuck in the room have a way to hit you, otherwise you can still just sit back and pick them off")
  const slow = { tollbearer: 25, gaunt: 14 };
  for (const kind of ['tollbearer', 'gaunt'])
    for (const row of [9, 15, 25])
      for (const [cx, cz] of [
        [35, 9],
        [44, 11],
        [45, 19],
        [35, 23],
        [45, 24],
      ]) {
        const { w, e } = stand(kind, { x: cx * 2 + 1, z: cz * 2 + 1 });
        w.player.z = row * 2 + 1;
        w.bell = { last: 1e9, rang: -99, rings: 1, tolls: 0, dark: null, lean: null };
        e.hunt = true;
        e.state = 'chase';
        let i = 0;
        for (; i < 60 * slow[kind] && !(e.x < 66 && !e.vault); i++) step(w, idle);
        assert.ok(e.x < 66 && !e.vault, `${kind} from ${cx},${cz} to the window in row ${row}`);
        for (i = 0; i < 60 * 25 && w.player.hp === 100; i++) step(w, idle);
        assert.ok(w.player.hp < 100, `${kind} from ${cx},${cz} hits whoever sits at row ${row}`);
      }
});
test('a Tollbearer climbs: a second at the glass first, twice as long as a Gaunt in all', () => {
  const { w } = stand('tollbearer', { x: 69 }),
    seen = run(w, 60 * 6),
    dive = seen.find((q) => q.type === 'pane_break'),
    fists = seen.filter((q) => q.type === 'pane_shot' && q.tick < dive.tick);
  assert.equal(fists.length, 2);
  assert.ok(dive.tick - fists[0].tick >= 60, dive.tick - fists[0].tick + ' ticks');
});
test('and you cannot either', () => {
  const { w } = stand(null);
  run(w, 240, { move: [0, 1], yaw: 0, pitch: 0, sprint: true, jump: true });
  assert.ok(w.player.x < 66);
});
test('a fight through a window comes out the same twice, and a save in the middle of a leap goes on', () => {
  const go = (cut) => {
    let { w, e } = stand('gaunt');
    for (let i = 0; i < 200; i++) {
      step(w, idle);
      if (cut && e?.vault) {
        w = Object.assign(createWorld(map, { seed: 5, difficulty: 'easy' }), JSON.parse(JSON.stringify({ ...w, map: undefined })), { map });
        e = null;
      }
    }
    return JSON.stringify([w.player.hp, w.enemies.map((q) => [q.x, q.y, q.z, q.state])]);
  };
  assert.equal(go(false), go(false));
  assert.equal(go(true), go(false));
});
