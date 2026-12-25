// OVER THE EDGE (level 5, Lamplighter Hill: the hill is the weapon). On a map that says `edges: true`:
//   nobody steps off a height by himself: whoever wants to get down to the player takes the stairs (nav.js, simcore.js `overEdge`);
//   a blow pushes: a body slides for a third of a second and not a hand's breadth (`shove`), a dead one as well;
//   and whoever goes over an edge FALLS, and pays for each metre when he lands. Big Bell Guy, who runs where you stand, pays by his weight, and so does whoever he
//   lands on. The player lands on their feet, as always.
// Every other map is what it was: a body pushed off a ledge is simply lower down. Plain data, only while it lasts: e.shv = { vx, vz, t }, e.tum = { vy, vx, vz, top }.
import { ENEMIES } from './defs.js';
import * as DM from './dmath.js';
import { emit, tryMove } from './simcore.js';
import { floorAt, groundAt } from './terrain.js';
import { damageEnemy } from './weapons.js';

export const EDGE = Object.freeze({
  min: 1.3, // metres; less than this is a step down
  g: 21,
  free: 1, // the first metre is free
  perM: 15, // and every one after it costs this
  share: 0.09, // or this share of the life he began with, whichever is more: the heavy fall hard
  stun: 1.4,
  slide: 0.32, // seconds of a push
  far: { melee: 2.3, gun: 1.25, blast: 1.6 }, // times the push of the weapon
  under: { r: 1.5, dmg: 90 }, // who stands where a heavy one lands
  raise: 2, // metres up or down that a Sexton can reach
  lost: 24, // seconds somebody goes on looking for you (8 elsewhere): the way up to you is long here
});

/** what a landing costs somebody who fell `h` metres and began with `life` */
export const fallHurt = (h, life) => Math.max(0, h - EDGE.free) * Math.max(EDGE.perM, EDGE.share * life);

/** restY (simcore.js) found the floor far below his feet: he goes on standing on air, and falls from the next tick on */
export function lose(e) {
  const C = (e.chargeT ?? -1) >= 0 ? (e.chargeC ?? ENEMIES[e.kind].charge) : null,
    v = e.shv ?? (C ? { vx: DM.sin(e.yaw) * C.speed * 0.6, vz: DM.cos(e.yaw) * C.speed * 0.6 } : { vx: 0, vz: 0 });
  e.tum = { vy: 0, vx: v.vx, vz: v.vz, top: e.y };
  delete e.shv;
}

/** he is in the air at height `y`, over whatever is down there */
export function dropFrom(e, y) {
  if (y <= e.y) return;
  e.y = y;
  e.tum = { vy: 0, vx: 0, vz: 0, top: y };
}

/** a blow moves him (dx, dz) metres: at once as everywhere, or on a map with edges as a slide, and further */
export function shove(w, e, dx, dz, how) {
  const r = ENEMIES[e.kind].radius;
  if (!w.map.edges) return tryMove(w, e, dx, dz, r);
  if (e.tum || ENEMIES[e.kind].flying || ENEMIES[e.kind].node) return;
  const k = EDGE.far[how] / EDGE.slide;
  e.shv = { vx: (e.shv?.vx ?? 0) + dx * k, vz: (e.shv?.vz ?? 0) + dz * k, t: EDGE.slide };
}

/** a tick of a body that slides or falls; true while he has no say in where he goes */
export function edgeTick(w, e, def, dt) {
  if (e.shv) {
    tryMove(w, e, e.shv.vx * dt, e.shv.vz * dt, def.radius);
    // (whoever has his middle over the drop slides on until he is clear of the lip: nobody hangs there by an elbow)
    if (e.shv && (e.shv.t -= dt) <= 0 && !(e.shv.t > -1 && e.y - floorAt(w, e.x, e.z) > EDGE.min)) delete e.shv;
  }
  const T = e.tum;
  if (!T) return false;
  T.vy -= EDGE.g * dt;
  tryMove(w, e, T.vx * dt, T.vz * dt, def.radius);
  e.y += T.vy * dt;
  const floor = groundAt(w, e.x, e.z, def.radius);
  if (e.y > floor) return true;
  e.y = floor;
  delete e.tum;
  land(w, e, def, T.top - floor);
  return true;
}

function land(w, e, def, h) {
  const alive = e.state !== 'dead';
  for (const k of ['attackT', 'chargeT', 'lungeT', 'pulseT', 'channelT']) if (e[k] != null) e[k] = -1;
  if (alive) damageEnemy(w, e, fallHurt(h, e.heavy ?? def.hp), { splash: true, by: { weapon: null } });
  if (alive && e.state !== 'dead') e.stunT = Math.max(e.stunT || 0, EDGE.stun);
  emit(w, 'fell', {
    id: e.id,
    kind: e.kind,
    x: e.x,
    y: e.y,
    z: e.z,
    h: Math.round(h * 10) / 10,
    ...(def.radius < 0.6 ? {} : { big: true }),
    ...(alive && e.state === 'dead' ? { killed: true } : {}),
  });
  if (def.radius < 0.6) return;
  for (const o of w.enemies)
    if (o !== e && o.state !== 'dead' && Math.abs(o.y - e.y) < 1.5 && Math.hypot(o.x - e.x, o.z - e.z) < EDGE.under.r + ENEMIES[o.kind].radius)
      damageEnemy(w, o, EDGE.under.dmg, { splash: true, by: { weapon: null } });
}
