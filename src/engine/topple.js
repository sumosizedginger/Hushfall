// WHOLE ROWS GO OVER (2026-12-24: every big fight asks its own question). Props that carry the same `row: 'name'` in the map stand and fall together:
//   kind 'stack'  the archive's racking, close to four metres of ledgers. Shot, hit or caught in a blast, the row goes over AWAY from the blow, slowly at first,
//                 and comes down on whoever is in the aisle behind it. If the next row stands within its reach it takes that one along, and so on to the wall.
//                 The question: spend them now, or keep them for whoever comes out between them.
//   kind 'casks'  the bonded rum, piled against a wall and held by one rope: the pile lets go and rolls down the room to the far wall, through the furniture.
//                 The question: hold the shot until they are in the lane.
//   kind 'cases'  luggage piled up against a wall (level 6): it comes down as a stack does, but only ever away from the wall, whoever shoots it from wherever.
// Plain data in the world, made by the first hit: w.smash.rows = { name: { at: the tick it went, dir: 1 | -1, down?: the tick it was over, hit?: [ids] } }; its
// props are `gone` from that tick on, so nothing stands in the way of a shot or a boot. Where everything is at a tick is a pure function of these
// (the picture reads the same: render/toppleview.js), so a loaded save finds a row half way down. No RNG.
import { ENEMIES, PROPS, TICK } from './defs.js';
import * as DM from './dmath.js';

export const TOPPLE = Object.freeze({
  tall: 3.9, // metres of a stack
  deep: 0.54,
  secs: 1.35, // from upright to flat on the floor
  dmg: 320,
  you: 45,
  reach: 1.3, // metres of height above or below its foot that still count as in the way
});
export const CASKS = Object.freeze({
  r: 0.47,
  tail: 1.7, // metres of rolling casks behind the first one
  push: 1.6, // m/s when the rope goes
  gain: 9,
  top: 8.5,
  dmg: 260,
  you: 36,
});
export const ROWED = ['stack', 'casks', 'cases'];

/** how far a stack leans `t` seconds after it was pushed, in radians: it hangs, then it goes */
export function leanOf(t) {
  const u = Math.min(1, Math.max(0, t / TOPPLE.secs));
  return (Math.PI / 2) * u * u * (0.35 + 0.65 * u);
}

const lists = new WeakMap();
/**
 * the rows of a map: [{ id, kind, props: [places in map.props], x, z (the middle), y (the floor), n: [nx, nz] (the way across it), half (of its length),
 * ways: { 1 | -1: what is on that side } }]; a way of a stack = { room (metres to a wall, at most its height), next (the row it takes along), after (ticks
 * until it does), ticks (until it lies) }; of a pile = { lane: [metres rolled at each tick] }
 */
export function rowsOf(map) {
  let l = lists.get(map);
  if (l) return l;
  l = [];
  if (map.smash) {
    const by = new Map();
    map.props.forEach((p, i) => p.row && (by.has(p.row) ? by.get(p.row) : by.set(p.row, []).get(p.row)).push(i));
    for (const [id, props] of by) {
      const P = props.map((i) => map.props[i]),
        span = (k) => [Math.min(...P.map((p) => p[k])), Math.max(...P.map((p) => p[k]))],
        [x0, x1] = span('x'),
        [z0, z1] = span('z'),
        x = (x0 + x1) / 2,
        z = (z0 + z1) / 2,
        along = z1 - z0 >= x1 - x0;
      l.push({
        id,
        kind: P[0].kind,
        props,
        x,
        z,
        y: map.floor(Math.floor(P[0].x / map.cell), Math.floor(P[0].z / map.cell)),
        n: along ? [1, 0] : [0, 1],
        half: ((along ? z1 - z0 : x1 - x0) + map.cell) / 2,
      });
    }
    for (const r of l) r.ways = { 1: wayOf(map, l, r, 1), [-1]: wayOf(map, l, r, -1) };
  }
  lists.set(map, l);
  return l;
}
const SOLID = ['wall', 'door', 'secret'];
/** metres from its middle to the first thing that stops it on that side, `most` at the farthest */
function room(map, r, dir, most) {
  const S = map.cell,
    [nx, nz] = r.n;
  for (let d = 0.2; d < most; d += 0.1)
    for (const s of [-0.7, 0, 0.7]) {
      const cx = Math.floor((r.x + nx * d * dir + nz * s * r.half) / S),
        cz = Math.floor((r.z + nz * d * dir + nx * s * r.half) / S);
      if (SOLID.includes(map.kind(cx, cz)) || map.floor(cx, cz) > r.y + 0.45) return d;
    }
  return most;
}
function wayOf(map, all, r, dir) {
  if (r.kind === 'casks') {
    const end = room(map, r, dir, 60) - CASKS.r,
      lane = [0];
    let d = 0,
      v = Number(CASKS.push);
    while (d < end && lane.length < 12 / TICK) {
      v = Math.min(CASKS.top, v + CASKS.gain * TICK);
      d = Math.min(end, d + v * TICK);
      lane.push(d);
    }
    return { room: end, lane };
  }
  const H = TOPPLE.tall,
    foot = TOPPLE.deep / 2,
    free = room(map, r, dir, H + foot) - foot,
    // the nearest row of the same kind, side by side with it, that it can reach
    next = all
      .filter((o) => o !== r && o.kind === r.kind && o.n[0] === r.n[0] && Math.abs((o.x - r.x) * r.n[1] + (o.z - r.z) * r.n[0]) < (o.half + r.half) * 0.6)
      .map((o) => ({ o, gap: ((o.x - r.x) * r.n[0] + (o.z - r.z) * r.n[1]) * dir - TOPPLE.deep }))
      .filter((q) => q.gap > 0 && q.gap < H - 0.1 && q.gap < free)
      .sort((a, b) => a.gap - b.gap)[0],
    when = (d) => {
      let k = 0;
      while (k * TICK < TOPPLE.secs && DM.sin(leanOf(k * TICK)) * H < d) k++;
      return k;
    };
  return { room: free, next: next?.o.id ?? null, after: next ? when(next.gap) : null, ticks: free < H ? when(free) : Math.ceil(TOPPLE.secs / TICK) };
}
export const rowOf = (map, id) => rowsOf(map).find((r) => r.id === id);
export const rowState = (w, id) => w.smash?.rows?.[id];

/** which way it goes: along the blow; a blow along the row itself pushes it away from the player. A pile has a wall behind it and one way to go */
function wayFor(w, r, dx, dz) {
  if (r.kind !== 'stack') return r.ways[1].room > r.ways[-1].room ? 1 : -1;
  const [nx, nz] = r.n,
    d = dx * nx + dz * nz,
    l = Math.hypot(dx, dz) || 1;
  if (Math.abs(d) / l > 0.15) return d > 0 ? 1 : -1;
  return (r.x - w.player.x) * nx + (r.z - w.player.z) * nz >= 0 ? 1 : -1;
}
/** one of its props gave way (smash.js): the whole row goes. Returns false when it was going already */
export function tip(w, id, dx, dz, emit) {
  const r = rowOf(w.map, id),
    all = (w.smash.rows ??= {});
  if (!r || all[id]) return false;
  const dir = wayFor(w, r, dx, dz);
  all[id] = { at: w.tick, dir, ...(r.kind === 'casks' ? { hit: [] } : {}) };
  for (const i of r.props) {
    delete w.smash.hp[i];
    if (!w.smash.gone.includes(i)) w.smash.gone.push(i);
  }
  emit(w, 'hung_cut', { key: 'row:' + id, kind: r.kind, x: r.x, y: r.y + 1.4, z: r.z });
  return true;
}
/** is `o` (radius `rad`) in the strip from `a` to `b` metres off the row's middle on the side it went? */
export function inStrip(r, dir, a, b, o, rad) {
  const [nx, nz] = r.n,
    d = ((o.x - r.x) * nx + (o.z - r.z) * nz) * dir,
    s = Math.abs((o.x - r.x) * nz + (o.z - r.z) * nx);
  return d > a - rad && d < b + rad && s < r.half + rad * 0.6;
}

/** the floor at a place, in metres */
export const groundOf = (map, x, z) => map.floor(Math.floor(x / map.cell), Math.floor(z / map.cell));

/** one tick of every row on its way. `on` = { crush(e, dmg), her(dmg, x, z), props(test), pods(test), land(r, x, z), emit } (falls.js) */
export function updateRows(w, on) {
  for (const r of rowsOf(w.map)) {
    const f = rowState(w, r.id);
    if (!f || f.down != null) continue;
    const k = w.tick - f.at,
      way = r.ways[f.dir],
      [nx, nz] = r.n,
      // (casks roll down a street as well as along a floor: the ground is the one under whoever stands in their way)
      level = (o) => Math.abs((o.y ?? 0) - (r.kind === 'casks' ? groundOf(w.map, o.x, o.z) : r.y)) < TOPPLE.reach;
    if (r.kind === 'casks') {
      const d = way.lane[Math.min(k, way.lane.length - 1)],
        a = Math.max(-0.6, d - CASKS.tail),
        b = d + 0.5 + CASKS.r;
      for (const e of w.enemies)
        if (e.state !== 'dead' && !ENEMIES[e.kind].node && !f.hit.includes(e.id) && level(e) && inStrip(r, f.dir, a, b, e, ENEMIES[e.kind].radius * 0.7)) {
          f.hit.push(e.id);
          on.crush(e, CASKS.dmg, r);
        }
      if (!f.hit.includes(0) && level(w.player) && inStrip(r, f.dir, a, b, w.player, 0.25)) {
        f.hit.push(0); // (0 is the player)
        on.her(CASKS.you, w.player.x - nx * f.dir, w.player.z - nz * f.dir);
      }
      on.pods((q) => level(q) && inStrip(r, f.dir, a, b, q, 0.4));
      on.props((q) => inStrip(r, f.dir, a, b, q, PROPS[q.kind].radius * 0.8), nx * f.dir, nz * f.dir);
      if (k >= way.lane.length) {
        f.down = w.tick;
        on.land(r, r.x + nx * d * f.dir, r.z + nz * d * f.dir);
      }
      continue;
    }
    if (way.next && k === way.after) {
      const o = rowOf(w.map, way.next);
      if (!rowState(w, o.id)) tip(w, o.id, nx * f.dir, nz * f.dir, on.emit);
    }
    if (k < way.ticks) continue;
    f.down = w.tick;
    const far = Math.min(TOPPLE.tall, way.room),
      a = -0.1,
      b = far + TOPPLE.deep / 2;
    for (const e of [...w.enemies])
      if (e.state !== 'dead' && !ENEMIES[e.kind].node && level(e) && inStrip(r, f.dir, a, b, e, ENEMIES[e.kind].radius * 0.5)) on.crush(e, TOPPLE.dmg, r);
    if (level(w.player) && inStrip(r, f.dir, a, b, w.player, 0.1)) on.her(TOPPLE.you, w.player.x - nx * f.dir, w.player.z - nz * f.dir);
    // (after the blow: who was in a pod lands on top of it, alive. A row spent too early lets them all out at once)
    on.pods((q) => level(q) && inStrip(r, f.dir, a, b, q, 0.4));
    on.props((q) => inStrip(r, f.dir, a, b, q, PROPS[q.kind].radius * 0.5), nx * f.dir, nz * f.dir);
    on.land(r, r.x + (nx * f.dir * far) / 2, r.z + (nz * f.dir * far) / 2);
  }
}

/** saved rows the map could have made */
export function rowErrors(map, s, tick) {
  if (s.rows === undefined) return [];
  const when = (t) => Number.isInteger(t) && t >= 0 && t <= tick;
  if (!s.rows || typeof s.rows !== 'object' || Array.isArray(s.rows)) return ['the rows that went over are damaged'];
  for (const [id, f] of Object.entries(s.rows)) {
    const r = rowOf(map, id);
    if (!r || !f || typeof f !== 'object' || ![1, -1].includes(f.dir) || !when(f.at) || !(f.down === undefined || (when(f.down) && f.down >= f.at)))
      return ['an impossible fallen row'];
    if (!r.props.every((i) => s.gone.includes(i)) || (r.kind === 'casks') !== Array.isArray(f.hit) || !(f.hit ?? []).every(Number.isInteger))
      return ['an impossible fallen row'];
  }
  return [];
}
/** what is wrong with the `row` marks of a map source */
export function rowRules(src) {
  const bad = [],
    by = {};
  (src.entities ?? []).forEach((e, i) => {
    const rowed = e.type === 'prop' && ROWED.includes(e.kind);
    if (e.row === undefined && !rowed) return;
    if (!rowed || typeof e.row !== 'string' || !e.row || e.supply || e.movable || !src.smash)
      bad.push(`entity ${i}: row: 'name' is for a stack, casks or cases, each of them needs one, on a map with smash`);
    else (by[e.row] ??= []).push(e);
  });
  for (const [id, l] of Object.entries(by)) {
    const xs = l.map((e) => e.at[0]),
      zs = l.map((e) => e.at[1]),
      line = new Set(xs).size === 1 ? zs : new Set(zs).size === 1 ? xs : null;
    if (new Set(l.map((e) => e.kind)).size > 1 || !line || Math.max(...line) - Math.min(...line) !== l.length - 1)
      bad.push(`row ${id}: one kind, one straight line, no gap and nothing twice`);
  }
  return bad;
}
