// THE BRUTE SHOT OUT OF HIS POD (the owner, level 6, 2026-12-29: "I shot this big guy 1 time with the carbine and he died?"). A creature shot out of a GLOWING pod
// has half its life and is dazed, and a dazed Warden-Graft has no plate: two rounds in the head and one in the body, a quarter of a second. An elite keeps three
// quarters of his life and all of his plate now. The same rounds are fired at both here, so the old law is seen to fail.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, step } from '../src/engine/world.js';
import { LAW, podsOf, shootPod } from '../src/engine/podbell.js';
import { damageEnemy } from '../src/engine/weapons.js';
import { DIFFICULTY, ENEMIES, WEAPONS } from '../src/engine/defs.js';
import { shippedMap } from './helpers.js';

const idle = { move: [0, 0], yaw: 0, pitch: 0, fire: false, aim: false, sprint: false, use: false, weapon: null, weaponStep: 0, map: false };
/** rounds to the head, from the front, till he falls */
const rounds = (w, e) => {
  let n = 0;
  while (e.state !== 'dead' && n < 200) {
    e.yaw = Math.atan2(w.player.x - e.x, w.player.z - e.z);
    damageEnemy(w, e, WEAPONS.carbine.damage * WEAPONS.carbine.head.mult, { by: { weapon: 'carbine', atk: n } });
    n++;
  }
  return n;
};
test('a Warden-Graft shot out of a glowing pod is hurt and slow, not undone: he keeps his plate, and takes more than a second of rounds in the head', () => {
  const w = createWorld(shippedMap('C1E1M06'), { seed: 1, difficulty: 'easy' }),
    q = podsOf(w).find((p) => p.hatch === 'wardengraft');
  Object.assign(w.player, { x: q.x - 8, z: q.z });
  (w.pods ??= {})[q.key] = { stir: w.time - 1, due: w.time + 1.5, open: null, out: 0 };
  shootPod(w, q, true);
  let e = null;
  for (let i = 0; i < 90 && !e; i++) {
    step(w, idle);
    e = w.enemies.find((c) => c.kind === 'wardengraft');
  }
  const full = ENEMIES.wardengraft.hp * DIFFICULTY.easy.enemyHp;
  assert.ok(e, 'he is out');
  assert.ok(Math.abs(e.hp - full * LAW.big.hurt) < 1, e.hp + ' of ' + full);
  assert.ok(!(e.stunT > 0) && e.slowT > 0);
  const old = { ...e, hp: full * LAW.hurt, stunT: LAW.daze };
  assert.ok(rounds(w, old) <= 3, 'as it was: three rounds');
  const n = rounds(w, e);
  assert.ok(n * WEAPONS.carbine.cooldown > 1.5, n + ' rounds');
});
