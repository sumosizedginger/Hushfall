// THE RINGS: a tone that runs out over the floor from whoever sang it. Stone stops it, and so does a metre of height. Moved out of enemies.js on 2026-12-30.
// w.pulses: { x, z, y, r, speed, dmg, width, maxR, hit, src, reflectAt?, h?, low?, in? }. `low`: it runs along the ground, up a stair and down it, so only a jump
// clears it; `in`: it is heard in these rectangles of cells and nowhere else.
import { LAMP_HOLDS, PLAYER } from './defs.js';
import { hurtPlayer } from './player.js';
import { emit, hasLOS } from './simcore.js';
import { floorAt } from './terrain.js';

/*
 * a map that says `lampHolds` has a lit lantern cut a ring's damage to `plain` (or to `own` with Ines's eternal lamp): the lamp is the counter-tone
 * (Campaign 1's first secret)
 */
function lampHold(w, dmg) {
  const H = w.map.lampHolds,
    L = w.player.lamp;
  return H && L?.on ? Math.round(dmg * (L.eternal ? (H.own ?? LAMP_HOLDS.own) : (H.plain ?? LAMP_HOLDS.plain))) : dmg;
}

/** a ring on the floor from a spec { speed, width, maxR, damage (before the difficulty), reflectAt?, h?, low?, in? } */
export function pushPulse(w, diff, x, z, y, S, src = 'other:unknown') {
  w.pulses.push({
    id: w.nextId++,
    x,
    z,
    y,
    r: 0.6,
    speed: S.speed,
    dmg: Math.round(S.damage * diff.enemyDamage),
    width: S.width,
    maxR: S.maxR,
    hit: false,
    src,
    ...(S.reflectAt ? { reflectAt: S.reflectAt } : {}),
    ...(S.h ? { h: S.h } : {}),
    ...(S.low ? { low: true } : {}),
    ...(S.in ? { in: S.in } : {}),
  });
}

/** is a place (metres) inside one of these rectangles of cells? */
export const inRects = (map, rects, x, z) => {
  const cx = Math.floor(x / map.cell),
    cz = Math.floor(z / map.cell);
  return rects.some((r) => cx >= r[0] && cz >= r[1] && cx <= r[2] && cz <= r[3]);
};

export function updatePulses(w, dt) {
  const p = w.player;
  for (let i = w.pulses.length - 1; i >= 0; i--) {
    const q = w.pulses[i];
    q.r += q.speed * dt;
    if (q.reflectAt && !q.back && q.r >= q.reflectAt) {
      q.back = true;
      q.speed = -Math.abs(q.speed);
      q.hit = false;
      emit(w, 'pulse_back', { x: q.x, z: q.z, r: q.r });
    } // the Sub-Cantor's ring turns at the wall and comes home: it can hurt a second time
    if (!q.hit && p.hp > 0 && (!q.in || inRects(w.map, q.in, p.x, p.z))) {
      const d = Math.hypot(p.x - q.x, p.z - q.z),
        up = Math.abs(p.y - (q.low ? floorAt(w, p.x, p.z) : q.y));
      if (Math.abs(d - q.r) < q.width / 2 + PLAYER.radius && up < (q.h ?? 1.0) && hasLOS(w, q.x, q.z, p.x, p.z)) {
        q.hit = true;
        hurtPlayer(w, lampHold(w, q.dmg), q);
        emit(w, 'pulse_hit', { held: w.map.lampHolds && p.lamp?.on ? 1 : 0 });
      } // cover breaks the line; standing a metre above the floor clears the ring
    }
    if (q.back ? q.r <= 0.6 : q.r > q.maxR) w.pulses.splice(i, 1);
  }
}
