// THE FERRY LEAVES (the owner, 2026-12-24: "Now this I fuckin' love!"). The level is WON when the player reaches her: the clock, the rank and what they carry
// on are settled there (place.js settleTick, `cast` below). What follows is a gift, forty seconds long: the toll parts her mooring lines and the tide
// takes her past the whole quay with the player on her upper deck (her engines never turn: C2M23 hangs on that),
// and the great bell THROWS its pods after her. They come down on the quay and on her deck and split; one can be shot out of the air.
// Nobody can die here and no shot costs anything. Doing nothing is allowed: she leaves either way.
// The shell starts it (`castOff`) and steps it (`stepRide`) once the world is complete; `step` never runs it, so no route, test or record sees it.
// Plain data: w.ride = { t, x, z, end, next, pods: [...], sent, sky, kills0, carry }. In the map: `castoff: { path, pods, tolls, end }` (rideErrors).
import { DIFFICULTY, ENEMIES, TICK, WEAPONS } from './defs.js';
import * as DM from './dmath.js';
import { DECK, ferryAt, overDeck } from './ferry.js';
import { updateCreatures, wakeEnemy } from './enemies.js';
import { updateDoors } from './place.js';
import { advanceClocks, movePlayer, selectWeapon } from './player.js';
import { ammoCap } from './progress.js';
import { blockedCircle, emit } from './simcore.js';
import { hurtProp, standing } from './smash.js';
import { floorAt } from './terrain.js';
import { updateProjectiles, weaponInput } from './weapons.js';
import { carryOver, spawnEnemy } from './world.js';

export const RIDE = Object.freeze({
  flight: 2.7, // seconds a pod is in the air
  arch: 11, // metres its way rises over the straight line
  r: 1.5, // the radius a shot has to find
  crowd: 16, // living creatures at most: a pod that lands on a full quay only splits
  aboard: { easy: 3, normal: 4, hard: 5 }, // and at most so many on her deck
  floor: 45, // the least health
  daze: 0.7, // seconds a creature needs to find its feet
  grace: 1.2, // seconds before the first shot counts (the picture is still coming up)
});

/** the ride begins: `w` is complete. False when the map has none */
export function castOff(w) {
  const c = w.map.castoff;
  if (!c || w.status !== 'complete' || w.ride) return false;
  const carry = carryOver(w),
    at = ferryAt(c.path, 0),
    p = w.player;
  w.ride = { t: 0, x: at.x, z: at.z, end: c.end, next: 0, tolls: 0, pods: [], sent: 0, sky: 0, kills0: w.stats.kills, carry };
  Object.assign(p, { x: at.x + DECK.stand[0], z: at.z + DECK.stand[1], y: DECK.y, vx: 0, vz: 0, yaw: 0.25, pitch: 0, duck: 0 });
  for (const k of ['air', 'slide', 'graftT', 'hurt']) if (p[k]) p[k] = k === 'graftT' || k === 'hurt' ? 0 : null;
  p.hp = Math.max(p.hp, 100);
  w.enemyShots.length = 0;
  // whoever is left on the quay has heard it too
  for (const e of w.enemies)
    if (e.state === 'idle') {
      wakeEnemy(w, e, false, true);
      e.hunt = true;
    }
  w.objective = 'Adrift. Shoot what the bell throws, or only watch';
  emit(w, 'ferry_adrift', { x: at.x, z: at.z });
  return true;
}

/** where a pod in flight is, `u` 0..1 of its way */
export function podFlight(q, u) {
  return { x: q.x0 + (q.x1 - q.x0) * u, y: q.y0 + (q.y1 - q.y0) * u + 4 * RIDE.arch * u * (1 - u), z: q.z0 + (q.z1 - q.z0) * u };
}
/** the flying pod a point is inside of (podbell.js asks for every shot), or null */
export function flyingPod(w, x, y, z) {
  for (const q of w.ride.pods) if (!q.down && (x - q.x) ** 2 + (y - q.y) ** 2 + (z - q.z) ** 2 < RIDE.r * RIDE.r) return q;
  return null;
}
/** shot out of the air: what was in it does not land */
export function popPod(w, q) {
  if (q.down) return;
  q.down = 'shot';
  w.ride.sky++;
  emit(w, 'sky_pop', { x: q.x, y: q.y, z: q.z });
}

function toll(w) {
  const t = w.map.targets[0];
  if (!t) return;
  Object.assign(w.targets[t.id], { toll: w.time, soft: false });
  emit(w, 'bell_toll', { why: 'shot', pods: 1, id: t.id, x: t.x, y: t.y, z: t.z });
  emit(w, 'shake', { amount: 0.35 });
}

/** the bell throws one */
function hurl(w, s) {
  const r = w.ride,
    t = w.map.targets[0],
    S = w.map.cell,
    then = ferryAt(w.map.castoff.path, r.t + RIDE.flight),
    x1 = s.deck ? then.x + s.deck[0] : (s.at[0] + 0.5) * S,
    z1 = s.deck ? then.z + s.deck[1] : (s.at[1] + 0.5) * S,
    q = {
      id: w.nextId++,
      t0: r.t,
      x0: t.x,
      y0: t.y,
      z0: t.z,
      x1,
      y1: s.deck ? DECK.y : floorAt(w, x1, z1),
      z1,
      hatch: s.hatch,
      n: s.n ?? 1,
      deck: !!s.deck,
      down: null,
      last: !!s.last,
    };
  Object.assign(q, podFlight(q, 0));
  r.pods.push(q);
  emit(w, 'pod_hurl', { x: q.x, y: q.y, z: q.z });
}

/** it comes down, splits, and what was in it gets up */
function land(w, q) {
  q.down = 'landed';
  q.x = q.x1;
  q.y = q.y1;
  q.z = q.z1;
  emit(w, 'pod_land', { x: q.x, y: q.y, z: q.z, deck: q.deck });
  if (q.last || w.map.castoff.blast)
    // the last volley sets off whatever tar is left near it
    for (const p of [...standing(w)]) if (p.volatile && Math.hypot(p.x - q.x, p.z - q.z) < 6) hurtProp(w, p, 999, 'blast', p.x - q.x, p.z - q.z);
  const def = ENEMIES[q.hatch];
  for (let i = 0; i < q.n; i++) {
    const alive = w.enemies.filter((e) => e.state !== 'dead'),
      here = q.deck ? alive.filter((e) => overDeck(w, e.x, e.z, 0.5)).length : 0;
    if (alive.length >= RIDE.crowd || here >= RIDE.aboard[w.difficulty]) return;
    const a = i * 2.4;
    let x = q.x + (i ? 1.1 * DM.cos(a) : 0),
      z = q.z + (i ? 1.1 * DM.sin(a) : 0);
    const e = spawnEnemy(w, q.hatch, x, z, DM.atan2(w.player.x - x, w.player.z - z));
    if (blockedCircle(w, x, z, def.radius, e)) {
      w.enemies.pop();
      continue;
    }
    e.group = 'pods';
    e.hunt = true;
    emit(w, 'enemy_spawn', { id: e.id, kind: e.kind, x, z });
    wakeEnemy(w, e, false, true);
    e.stunT = Math.max(e.stunT || 0, RIDE.daze);
  }
}

/** one tick under way: the same systems in the same order as world.js `step`, on a deck that moves */
export function stepRide(w, cmd) {
  const r = w.ride,
    c = w.map.castoff,
    p = w.player,
    dt = TICK,
    diff = DIFFICULTY[w.difficulty];
  if (!r || r.t >= r.end) return false;
  w.tick++;
  w.time = w.tick * dt;
  r.t += dt;
  // she moves, and everything on her with her
  const riders = [p, ...w.enemies].filter((o) => overDeck(w, o.x, o.z, 0.3)),
    at = ferryAt(c.path, r.t),
    dx = at.x - r.x,
    dz = at.z - r.z;
  r.x = at.x;
  r.z = at.z;
  for (const o of riders) {
    o.x += dx;
    o.z += dz;
  }
  // every gun is full, always
  for (const id of p.weapons) {
    const a = WEAPONS[id]?.ammo;
    if (a) p.ammo[a] = ammoCap(a, w.upgrades);
  }
  if (r.t < RIDE.grace) cmd = { ...cmd, fire: false };
  w.status = 'playing'; // (creatures only hunt a living game)
  advanceClocks(w, cmd, dt);
  movePlayer(w, cmd, diff, dt);
  selectWeapon(w, cmd, dt);
  weaponInput(w, cmd, dt);
  updateDoors(w, dt);
  updateCreatures(w, diff, dt);
  updateProjectiles(w, dt);
  while (r.tolls < c.tolls.length && r.t >= c.tolls[r.tolls]) {
    r.tolls++;
    toll(w);
  }
  while (r.next < c.pods.length && r.t >= c.pods[r.next].t) hurl(w, c.pods[r.next++]);
  for (const q of r.pods) {
    if (q.down) continue;
    const u = (r.t - q.t0) / RIDE.flight;
    if (u >= 1) land(w, q);
    else Object.assign(q, podFlight(q, u));
  }
  p.hp = Math.max(RIDE.floor, p.hp); // (nobody dies on the way out, nor sees the whole of it through red)
  r.sent = w.stats.kills - r.kills0;
  w.status = 'complete';
  if (r.t >= r.end) emit(w, 'ride_over', { sent: r.sent, sky: r.sky });
  return true;
}
/** the numbers of the corner: the level's own kills, and beside them (`ride`, null on dry land) whoever was sent back from the ferry or shot out of the sky */
export const killsShown = (w) => (w.ride ? { level: w.ride.kills0, ride: w.stats.kills - w.ride.kills0 + w.ride.sky } : { level: w.stats.kills, ride: null });
/** what the player takes to the next level: what they had when they stepped aboard */
export const rideCarry = (w) => w.ride?.carry ?? carryOver(w);

/** what is wrong with a map's `castoff` */
export function rideErrors(src) {
  const c = src.castoff;
  if (c == null) return [];
  const bad = [],
    num = Number.isFinite,
    up = (a) => a.every((v, i) => num(v) && (!i || v >= a[i - 1]));
  if (!Array.isArray(c.path) || c.path.length < 2 || !c.path.every((q) => q.length === 3 && q.every(num)) || !up(c.path.map((q) => q[0])))
    bad.push('castoff.path: [[seconds, x, z], ...] in metres, in order');
  if (!(num(c.end) && c.end > 0)) bad.push('castoff.end: seconds');
  if (!Array.isArray(c.tolls) || !up(c.tolls)) bad.push('castoff.tolls: seconds, in order');
  if (!Array.isArray(c.pods) || !up(c.pods.map((q) => q.t))) bad.push('castoff.pods: each with t, in order');
  else
    for (const [i, q] of c.pods.entries()) {
      if (!ENEMIES[q.hatch]) bad.push(`castoff pod ${i}: unknown creature ${q.hatch}`);
      if (!q.deck === !q.at) bad.push(`castoff pod ${i}: at: [cx, cz] on the quay, or deck: [x, z] on the ferry`);
      if (q.t + RIDE.flight > c.end) bad.push(`castoff pod ${i}: it would land after the end`);
    }
  if (!Array.isArray(c.shore) || c.shore.length !== 4 || !c.shore.every(num))
    bad.push('castoff.shore: [x0, z0, x1, z1] metres, the quay its creatures run along');
  if (!(src.targets || []).length) bad.push('castoff: needs a bell (targets) to throw the pods');
  return bad.map((s) => s.replace(/^(?!castoff)/, 'castoff: '));
}
