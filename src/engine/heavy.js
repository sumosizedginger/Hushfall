// BIG BELL GUY (the owner's name for him; "they need to be tougher", 2026-12-24): the one Bulwark Shell of a finished level. He hangs over the brass key in a pod
// bound in iron: a shot rings off it (`sealed`, pods.js), and only the ring for that key opens it. Out of it he is another fight than his brothers:
//   his bell turns two thirds of what meets it, from any gun, so shooting him head on works and takes long;
//   he lowers it and RUNS at you, through desks, shelves, crates and his own choir. What he cannot break, a wall or a column, stops him dead: the bell rides up
//   on him and he stands there stuck, soft side out, for as long as `charge.stun` says. That is the way to kill him, and the player has to be the bait.
// Lazy: a creature without `e.heavy` is what it always was. `e.heavy` = the life he began with.
import { DIFFICULTY, ENEMIES, PROPS } from './defs.js';
import { emit, hasLOS, tryMove } from './simcore.js';
import { canBreak, hurtProp, standing } from './smash.js';
import { damageEnemy } from './weapons.js';
import * as DM from './dmath.js';

export const HEAVY = {
  hp: 480,
  front: 0.35, // the share of a blow that gets through the bell
  open: 1.3, // and of one under it, while he is stuck
  cracks: [0.7, 0.4], // the bell cracks as he gets to these shares of his life (seen and heard)
  charge: { ram: 90, turn: 2.4, lock: 0.3, min: 4.5, max: 20, windup: 0.95, speed: 10.5, duration: 2.4, damage: 34, stun: 3.4, cooldown: 3.6, knock: 3 },
  first: 1.6, // seconds on his feet before the first run
};

export function makeHeavy(w, e) {
  e.heavy = e.hp = HEAVY.hp * DIFFICULTY[w.difficulty].enemyHp;
  e.chargeC = HEAVY.charge;
  e.chargeCd = HEAVY.first;
}

/** while he lowers the bell he turns with you; for the last `lock` seconds he does not: that is when to step aside */
export function takeAim(w, e, dt) {
  const C = e.chargeC;
  if (e.chargeT > C.windup - C.lock) return;
  const off = DM.atan2(w.player.x - e.x, w.player.z - e.z) - e.yaw,
    turn = DM.atan2(DM.sin(off), DM.cos(off));
  e.yaw += Math.max(-C.turn * dt, Math.min(C.turn * dt, turn));
}

/** is there a lane as wide as he is? Walls count and nothing else does: the rest gives way */
export function ramLane(w, e, x, z, r) {
  const d = Math.hypot(x - e.x, z - e.z) || 1,
    ox = ((z - e.z) / d) * r,
    oz = (-(x - e.x) / d) * r;
  return hasLOS(w, e.x + ox, e.z + oz, x + ox, z + oz) && hasLOS(w, e.x - ox, e.z - oz, x - ox, z - oz);
}

/** he comes through (x, z): what can break there breaks, and who stands there is thrown aside */
export function ram(w, e, x, z, r) {
  const dx = DM.sin(e.yaw),
    dz = DM.cos(e.yaw);
  for (const p of [...standing(w)])
    if (canBreak(w, p) && Math.hypot(x - p.x, z - p.z) < r + (PROPS[p.kind]?.radius ?? 0) + 0.05) hurtProp(w, p, 999, 'blow', dx, dz);
  for (const o of w.enemies) {
    if (o === e || o.state === 'dead') continue;
    const R = ENEMIES[o.kind].radius;
    if (Math.hypot(x - o.x, z - o.z) >= r + R + 0.05) continue;
    const side = dz * (o.x - e.x) - dx * (o.z - e.z) >= 0 ? 1 : -1;
    damageEnemy(w, o, e.chargeC.ram, { splash: true });
    tryMove(w, o, side * dz * 1.1, -side * dx * 1.1, R);
  }
}

/** after a blow: did the bell crack? */
export function crackCheck(w, e, was) {
  HEAVY.cracks.forEach((k, i) => {
    if (was > k * e.heavy && e.hp <= k * e.heavy && e.hp > 0) emit(w, 'heavy_crack', { id: e.id, n: i + 1, x: e.x, y: e.y ?? 0, z: e.z });
  });
}
