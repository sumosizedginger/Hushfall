// YOU LEAVE AS FREIGHT (2026-12-23, Customs Hall; the owner: "a better idea than just standing waves"). The level is WON when the player reaches the last room,
// and everything is settled there. Then the hall does to them what it does to everybody: a pod shuts round them, the line lifts it out through the roof,
// and they hang in a row of people over the evening water. Nothing attacks. The gun works: a pod that is shot splits, and whoever is in it goes down to
// the water on its threads, alive. A shot or a punch straight up parts the player's own cord; the results come up in the middle of the fall (wayout.js), and
// from them they fall out of the sky into the next level (world.js, `carry.fall`). THE CLOCK is the flower itself: its heart lights, its petals close; shut, it goes dark, opens, and there is another go.
// The shell starts it (`takeUp`) and steps it (`stepFreight`) once the world is complete, as it does with the ferry (castoff.js); `step` never runs it.
// Plain data: w.freight = { t, x, y, z, end, tolls, n, freed: { pod: seconds }, cut, laps, carry }. In the map: `freight: { path, tolls, end }` (freightErrors).
import { DIFFICULTY, TICK, WEAPONS } from './defs.js';
import { advanceClocks, movePlayer, selectWeapon } from './player.js';
import { ammoCap } from './progress.js';
import { emit } from './simcore.js';
import { groundAt } from './terrain.js';
import { updateProjectiles, weaponInput } from './weapons.js';
import { carryOver } from './world.js';

export const LINE = Object.freeze({
  ahead: 11, // pods in front of the player's own, and behind it
  behind: 7,
  gap: 1.75, // seconds of the line between two of them
  out: 3.7, // the point of the path (seconds) from where a pod is out of the roof
  hook: 3.5, // metres from the line down to the player's feet
  hang: 2.1, // and to the middle of a pod
  r: 1.15, // the radius a shot has to find
  tall: 1.6,
  shut: 2.4, // seconds before the first shot counts
  lower: 2.1, // seconds a freed one takes down to the water
  own: 7, // seconds before a shot upward parts your own cord: the flower's heart lights up then
  close: 10, // from here its petals close round you: the clock
  tight: 34, // and here they have
  again: 6.5, // a second later you are back at this point of the line, for another go
  drop: 1.15, // seconds from your own shot until time stops, in the air (wayout.js)
  up: 0.8, // how far up that is (radians)
  sea: -0.9, // the water (metres)
});
const NODES = 8,
  ROUND = 2.4;

function raw(path, t) {
  if (t <= path[0][0]) return path[0].slice(1);
  let i = 1;
  while (i < path.length - 1 && t > path[i][0]) i++; // (the last stretch goes on for ever)
  const a = path[i - 1],
    b = path[i],
    k = (t - a[0]) / (b[0] - a[0]);
  return [1, 2, 3].map((j) => a[j] + (b[j] - a[j]) * k);
}
/** where the line is, `t` seconds along it: straight lines with rounded corners */
export function lineAt(path, t) {
  const o = [0, 0, 0];
  for (let i = 0; i <= NODES; i++) {
    const p = raw(path, t + ROUND * (i / NODES - 0.5)),
      w = (i === 0 || i === NODES ? 0.5 : 1) / NODES;
    for (let j = 0; j < 3; j++) o[j] += p[j] * w;
  }
  return { x: o[0], y: o[1], z: o[2] };
}

/** the pods of the line at this moment: { i, x, y, z } the middle of each that is out of the roof and still shut. 0 is the player's own, never listed */
export function linePods(w) {
  const f = w.freight,
    out = [];
  for (let i = -LINE.behind; i <= LINE.ahead; i++) {
    const s = f.t + i * LINE.gap;
    if (!i || s < LINE.out || f.freed[i] != null) continue;
    const p = lineAt(w.map.freight.path, s);
    out.push({ i, x: p.x, y: p.y - LINE.hang, z: p.z });
  }
  return out;
}
/** the pod of the line a point is inside of, or null (podbell.js asks for every shot) */
export function linePod(w, x, y, z, slack = 0) {
  const f = w.freight;
  if (f.at !== f.t) {
    f.at = f.t;
    f.now = linePods(w);
  }
  const r = LINE.r + slack;
  return f.now.find((q) => f.freed[q.i] == null && (x - q.x) ** 2 + (z - q.z) ** 2 + ((y - q.y) / LINE.tall) ** 2 < r * r) ?? null;
}
/** how far the flower over your head has closed: 0 open, 1 shut */
export const shutting = (f) => Math.max(0, Math.min(1, (f.t - LINE.close) / (LINE.tight - LINE.close)));
/** cut loose: it splits, and what is in it goes down on its threads */
export function freePod(w, q) {
  const f = w.freight;
  if (f.freed[q.i] != null) return;
  f.freed[q.i] = f.t;
  f.n++;
  emit(w, 'line_freed', { i: q.i, n: f.n, x: q.x, y: q.y, z: q.z });
}

/** the pod shuts: `w` is complete. False when the map has none */
export function takeUp(w) {
  const c = w.map.freight;
  if (!c || w.status !== 'complete' || w.freight) return false;
  const p = w.player;
  w.freight = { t: 0, end: c.end, tolls: 0, n: 0, freed: {}, cut: null, laps: 0, carry: carryOver(w) };
  for (const k of ['air', 'slide']) if (p[k]) p[k] = null;
  Object.assign(p, { vx: 0, vz: 0, duck: 0 });
  p.hp = Math.max(p.hp, 60);
  w.enemies = w.enemies.filter((e) => e.state === 'dead');
  w.enemyShots.length = 0;
  w.objective = 'Taken. Get loose before it shuts';
  place(w);
  emit(w, 'freight_up', { x: p.x, z: p.z });
  return true;
}
function place(w) {
  const f = w.freight,
    p = w.player,
    at = lineAt(w.map.freight.path, f.t),
    fell = f.cut == null ? 0 : 4.9 * (f.t - f.cut) ** 2;
  Object.assign(f, at);
  Object.assign(p, { x: at.x, z: at.z, y: Math.max(LINE.sea - 1.2, at.y - LINE.hook - fell) });
}

/** one tick on the line */
export function stepFreight(w, cmd) {
  const f = w.freight,
    c = w.map.freight,
    p = w.player,
    dt = TICK;
  if (!f || f.t >= f.end) return false;
  if (f.cut == null && f.t >= LINE.tight + 1) {
    const back = f.t - LINE.again; // it had you: the same stretch again, with everybody you let down still down
    f.t = LINE.again;
    for (const i of Object.keys(f.freed)) f.freed[i] -= back;
    f.end -= f.end < c.end ? back : 0;
    f.tolls = 0;
    f.laps++;
    emit(w, 'freight_up', { x: p.x, z: p.z });
  }
  w.tick++;
  w.time = w.tick * dt;
  f.t += dt;
  cmd = { ...cmd, move: [0, 0], sprint: false, crouch: false, slide: false, jump: false };
  for (const id of p.weapons) {
    const a = WEAPONS[id]?.ammo;
    if (a) p.ammo[a] = ammoCap(a, w.upgrades); // every gun is full, always
  }
  if (f.t < LINE.shut || f.cut != null) cmd = { ...cmd, fire: false };
  w.status = 'playing'; // (the guns only work in a living game)
  p.y = groundAt(w, p.x, p.z, 0.3); // (the eyes, the sights and the gun's own clocks are the walking player's; then they are put where the line has them)
  advanceClocks(w, cmd, dt);
  movePlayer(w, cmd, DIFFICULTY[w.difficulty], dt);
  p.air = null;
  place(w);
  selectWeapon(w, cmd, dt);
  const shots = w.stats.shots,
    struck = p.swingHit;
  weaponInput(w, cmd, dt);
  // a shot, a blow (a run with nothing but fists ends here too) or the saw
  const hit = w.stats.shots > shots || (p.swingHit && !struck) || (cmd.fire && p.saw?.spin >= 1);
  if (hit && p.pitch > LINE.up && f.t > LINE.own && f.cut == null) {
    f.cut = f.t;
    f.end = Math.min(f.end, f.t + LINE.drop);
    emit(w, 'freight_cut', { x: p.x, y: f.y, z: p.z });
  }
  updateProjectiles(w, dt);
  while (f.tolls < c.tolls.length && f.t >= c.tolls[f.tolls]) {
    f.tolls++;
    const t = w.map.targets[0];
    if (!t) continue;
    Object.assign(w.targets[t.id], { toll: w.time, soft: false });
    emit(w, 'bell_toll', { why: 'shot', pods: 1, id: t.id, x: t.x, y: t.y, z: t.z });
  }
  w.status = 'complete';
  if (f.t >= f.end) emit(w, 'ride_over', { sent: f.n, sky: 0 });
  return true;
}
export const freightCarry = (w) => w.freight?.carry ?? null;

/** what is wrong with a map's `freight` */
export function freightErrors(src) {
  const c = src.freight;
  if (c == null) return [];
  const bad = [],
    num = Number.isFinite,
    up = (a) => a.every((v, i) => num(v) && (!i || v > a[i - 1]));
  if (!Array.isArray(c.path) || c.path.length < 3 || !c.path.every((q) => q.length === 4 && q.every(num)) || !up(c.path.map((q) => q[0])))
    bad.push('freight.path: [[seconds, x, y, z], ...] in metres, in order');
  if (!(num(c.end) && c.end > LINE.tight)) bad.push('freight.end: seconds');
  if (!Array.isArray(c.tolls) || !up(c.tolls)) bad.push('freight.tolls: seconds, in order');
  if (src.castoff) bad.push('freight: a map has one way out, the ferry or the line');
  return bad;
}
