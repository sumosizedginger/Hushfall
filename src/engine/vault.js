// THROUGH THE WINDOW (the owner, 2026-12-24: whoever shoots into a room through its window must not be safe out there). A window is open to eyes and shots from
// both sides (panes.js); what is thin enough (`vault` in its entry in defs.js) also comes through it, when that is much shorter than the way round by the door:
// it runs to the sill and puts its fists through the glass (the tell: a pane, and another; from outside the glass hides the rest of it), and dives. It lands on
// its feet, and strikes if you stood where it lands. A Tollbearer does it too since 2026-12-28 ("we still have to make it so the melee mobs stuck in the room have a
// way to hit you, otherwise you can still just sit back and pick them off"): slower, he climbs. Whoever has NO way to you on foot goes to any window he can walk to,
// however far, and the way there is found round the furniture. Nothing else fits, and nor does the player.
// Plain data while it lasts: e.vault = { at, t, from: [x, y, z], to: [x, y, z], hit, broke, fists }. A leap that has begun is finished, dead or alive.
import { emit, blockedCircle, moveClear, stepToward } from './simcore.js';
import { floorAt, groundAt } from './terrain.js';
import { breakPane } from './glass.js';
import { LIP } from './panes.js';
import { distanceField, navWaypoint, walkDistance } from './nav.js';
import * as DM from './dmath.js';

/** does the straight line between two points go through a wall with a window in it */
export function acrossPane(w, x0, z0, x1, z1) {
  if (!w.map.panes) return false;
  const S = w.map.cell,
    n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.4);
  for (let i = 1; i < n; i++) {
    const cx = Math.floor((x0 + ((x1 - x0) * i) / n) / S),
      cz = Math.floor((z0 + ((z1 - z0) * i) / n) / S);
    if (w.map.panes.has(cz * w.map.w + cx)) return true;
  }
  return false;
}

/** the window worth taking to the player: { key, near, far } (points before and behind it), or null */
function pick(w, e, def) {
  const m = w.map,
    S = m.cell,
    p = w.player,
    V = def.vault,
    round = distanceField(w, Math.floor(p.x / S), Math.floor(p.z / S))[Math.floor(e.z / S) * m.w + Math.floor(e.x / S)];
  let best = null;
  for (const [key, q] of m.panes) {
    if (q.bars) continue; // (iron across it: a shot goes through, and nobody does)
    const cx = (q.at[0] + 0.5) * S,
      cz = (q.at[1] + 0.5) * S,
      side = (o) => (o.x - cx) * q.n[0] + (o.z - cz) * q.n[1];
    if (side(e) * side(p) >= 0) continue;
    const k = Math.sign(side(e)) * (S / 2 + V.out),
      near = [cx + q.n[0] * k, cz + q.n[1] * k],
      steps = round < 0 ? walkDistance(w, e.x, e.z, near[0], near[1]) : 0,
      away = Math.max(steps * S, Math.hypot(near[0] - e.x, near[1] - e.z));
    if (steps < 0 || (round >= 0 && away > V.reach)) continue;
    const y = floorAt(w, near[0], near[1]);
    if (q.y[0] - y > 1.4) continue;
    for (const s of [0, 0.5, -0.5]) {
      const far = [cx - q.n[0] * k + q.n[1] * s, cz - q.n[1] * k + q.n[0] * s],
        way = away + S + 2 * V.out + Math.hypot(far[0] - p.x, far[1] - p.z);
      if ((round >= 0 && way > round * S - V.gain) || (best && way >= best.way)) continue;
      if (Math.abs(floorAt(w, far[0], far[1]) - y) > 0.7 || blockedCircle(w, far[0], far[1], def.radius, e)) continue;
      if (w.enemies.some((o) => o !== e && o.vault?.at === key) || (round >= 0 && !moveClear(w, e.x, e.z, near[0], near[1], def.radius))) continue;
      best = { key, near, far, way };
      break;
    }
  }
  return best;
}

/** on its way to a window, or crouched before it: true when that took its turn */
export function toWindow(w, e, def, dt) {
  const q = pick(w, e, def);
  if (!q) return false;
  if (Math.hypot(q.near[0] - e.x, q.near[1] - e.z) > 0.3) {
    const to = moveClear(w, e.x, e.z, q.near[0], q.near[1], def.radius) ? null : navWaypoint(w, e.x, e.z, q.near[0], q.near[1]);
    if (!stepToward(w, e, def, dt, to?.x ?? q.near[0], to?.z ?? q.near[1])) return false;
    e.walk = Math.min(1, e.walk + dt * 3);
    e.phase += dt * def.gait;
    return true;
  }
  e.vault = {
    at: q.key,
    t: 0,
    from: [e.x, e.y, e.z],
    to: [q.far[0], groundAt(w, q.far[0], q.far[1], def.radius), q.far[1]],
    hit: false,
    broke: false,
    fists: 0,
  };
  e.yaw = DM.atan2(q.far[0] - e.x, q.far[1] - e.z);
  emit(w, 'enemy_lunge', { id: e.id, kind: e.kind, x: e.x, z: e.z });
  return true;
}

/** a hand through the glass of its window, left and then right */
function fist(w, v) {
  const S = w.map.cell,
    { at, n, y } = w.map.panes.get(v.at),
    out = Math.sign((v.to[0] - v.from[0]) * n[0] + (v.to[2] - v.from[2]) * n[1]),
    s = v.fists++ ? 0.36 : -0.36;
  breakPane(w, v.at);
  emit(w, 'pane_shot', {
    x: (at[0] + 0.5 - n[0] / 2) * S + n[0] * (LIP / 2) + n[1] * s,
    y: y[0] + (y[1] - y[0]) * (s > 0 ? 0.62 : 0.4),
    z: (at[1] + 0.5 - n[1] / 2) * S + n[1] * (LIP / 2) + n[0] * s,
    dx: n[0] * out,
    dz: n[1] * out,
  });
}

/** one tick of a leap. `strike()` is the blow, for whoever stands in its way. False when it is over */
export function vaultTick(w, e, def, dt, strike) {
  const v = e.vault,
    V = def.vault,
    p = w.player,
    alive = e.state !== 'dead' && !(e.stunT > 0);
  v.t += dt;
  if (v.t < V.crouch) {
    if (alive && v.fists < 2 && v.t >= v.fists * V.crouch * 0.45) fist(w, v);
    if (alive) return true;
    delete e.vault; // it never left the floor
    return false;
  }
  const u = Math.min(1, (v.t - V.crouch) / V.fly),
    o = 2 * u - 1;
  e.x = v.from[0] + (v.to[0] - v.from[0]) * u;
  e.z = v.from[2] + (v.to[2] - v.from[2]) * u;
  e.y = v.from[1] + (v.to[1] - v.from[1]) * u + V.lift * (1 - o * o * o * o);
  if (!v.broke && u > 0.2) {
    v.broke = true;
    breakPane(w, v.at);
    const n = Math.hypot(v.to[0] - v.from[0], v.to[2] - v.from[2]) || 1;
    emit(w, 'pane_break', { at: v.at, x: e.x, y: e.y + 0.9, z: e.z, dx: (v.to[0] - v.from[0]) / n, dz: (v.to[2] - v.from[2]) / n });
  }
  if (alive && !v.hit && u > 0.6 && p.hp > 0 && Math.abs(p.y - e.y) < 1.6 && Math.hypot(p.x - e.x, p.z - e.z) < V.hit) {
    v.hit = true;
    strike();
  }
  if (u < 1) return true;
  e.y = groundAt(w, e.x, e.z, def.radius);
  delete e.vault;
  e.cd = Math.max(e.cd, V.wait);
  e.lungeCd = Math.max(e.lungeCd || 0, V.wait);
  return true;
}
