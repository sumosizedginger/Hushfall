// What every system of the simulation stands on: small helpers, the event queue, solid cells, moving a body, line of sight.
// Part of the deterministic simulation (world.js holds the order of a tick): nothing here touches DOM, Three, the clock or Math.random.
import { beltAtCell, beltPush } from './belts.js';
import { carDeckY } from './cars.js';
import { DOOR, ENEMIES, FLOW, FX, PLAYER, PROPS, STEP, WEAPONS } from './defs.js';
import { deckBlocks, overDeck } from './ferry.js';
import { inPane } from './panes.js';
import { physBlocks } from './gravity.js';
import { nextRandom } from './rng.js';
import { deepAt, floorAt, fxAt, fxSpeed, groundAt, tooHigh } from './terrain.js';
import { deepens, waterNow } from './tide.js';
import { moveMult } from './weapons.js';
import { isGone, standing } from './smash.js';
import { EDGE, lose } from './tumble.js';
import * as DM from './dmath.js';

export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

export const rand = (w) => nextRandom(w);

export const lerp = (a, b, t) => a + (b - a) * t;

export const isMelee = (id) => WEAPONS[id]?.kind === 'melee';

export const owns = (p, id) => id === 'fists' || p.weapons.includes(id); // fists are always owned

export const hidden = (o, k, v) => Object.defineProperty(o, k, { value: v, enumerable: false, writable: true, configurable: true });

export const emit = (w, type, data = {}) => w.events.push({ type, tick: w.tick, ...data });

// ---------------------------------------------------------------- collision
export const doorAtCell = (w, cx, cz) => w.doors.find((d) => d.cx === cx && d.cz === cz);

export function cellSolid(w, cx, cz) {
  const m = w.map,
    k = m.kind(cx, cz);
  if (k === 'wall') return !w.freight && !(w.ride && (cx < 0 || cz < 0 || cx >= m.w || cz >= m.h)); // (the open sea past the map's edge, castoff.js)
  if (k === 'door' || k === 'secret') {
    const d = doorAtCell(w, cx, cz);
    return !d || d.open < DOOR.passableAt;
  }
  return false;
}

/** where a body of radius r rests at its place: on the floor, and what flies never lower than the water (a map with a plug has water metres deep) */
export function restY(w, o, r) {
  const g = groundAt(w, o.x, o.z, r);
  if (w.map.edges && o !== w.player) {
    if (!o.tum && o.y - g > EDGE.min && !ENEMIES[o.kind]?.flying) lose(o); // (tumble.js)
    if (o.tum) return o.y;
  }
  return deepens(w.map) && ENEMIES[o.kind]?.flying ? Math.max(g, waterNow(w)) : g;
}

/** blocks walking: walls, closed doors, and water. (Sight and projectiles use cellSolid, so they pass over water.) */
function blocksMove(w, cx, cz, air = false) {
  return cellSolid(w, cx, cz) || w.map.kind(cx, cz) === 'water' || deepAt(w, cx, cz) || (!air && w.map.hasVoid && w.map.kind(cx, cz) === 'void');
}

// THE PROP GRID (Session 3 of design/OPUS_HANDOFF.md, item C11): blockedCircle and hasLOS tested every prop on the map for every probe (C2M10: 107
// props, a 21 ms tick). A map's props never change after it loads, so each is filed once under the cell of its centre, and a probe asks only the
// cells a prop that could touch it must stand in (its reach plus the largest prop radius). The test made on each candidate is the one made before,
// so every answer is the same. The grid hangs on the MapData as a non-enumerable property: never in a save.
const PROP_KEY = (cx, cz) => (cx + 4096) * 8192 + (cz + 4096);
function propGrid(map) {
  if (map._propGrid) return map._propGrid;
  const S = map.cell,
    solid = new Map(),
    sight = new Map();
  let maxSolid = 0,
    maxSight = 0;
  for (const p of map.props) {
    const pr = PROPS[p.kind].radius,
      k = PROP_KEY(Math.floor(p.x / S), Math.floor(p.z / S));
    if (pr > 0) {
      if (!solid.has(k)) solid.set(k, []);
      solid.get(k).push(p);
      maxSolid = Math.max(maxSolid, pr, p.body ? S / 2 : 0);
    }
    if (PROPS[p.kind].blocksSight) {
      if (!sight.has(k)) sight.set(k, []);
      sight.get(k).push(p);
      maxSight = Math.max(maxSight, pr, ...(PROPS[p.kind].box ?? []));
    }
  }
  hidden(map, '_propGrid', { solid, sight, maxSolid, maxSight });
  return map._propGrid;
}
/** does any prop of the bucket `which` ('solid' | 'sight') pass `hit(p)`, among the props whose centre is within `reach` of (x, z) on each axis? */
function anyPropNear(w, which, x, z, reach, hit) {
  const map = w.map,
    g = propGrid(map),
    buckets = g[which];
  if (!buckets.size) return false;
  const S = map.cell,
    R = reach + (which === 'solid' ? g.maxSolid : g.maxSight);
  for (let cz = Math.floor((z - R) / S); cz <= Math.floor((z + R) / S); cz++)
    for (let cx = Math.floor((x - R) / S); cx <= Math.floor((x + R) / S); cx++) {
      const b = buckets.get(PROP_KEY(cx, cz));
      if (b) for (const p of b) if (hit(p) && !(w.smash && isGone(w, p))) return true;
    }
  return false;
}

/** `self` = the moving entity (player or enemy): living enemies and the player then block it, so nothing walks through anyone. */
const tall = (b) => (b.kind ? ENEMIES[b.kind].height + (ENEMIES[b.kind].hover ?? 0) : 1.7);
/** two bodies on different floors do not touch: one is wholly over the other (on the stair of the lighthouse, and you at its foot). Without this a creature
 *  five metres up was a wall nobody could see */
const clearOver = (a, b) => (a.y ?? 0) > (b.y ?? 0) + tall(b) || (a.y ?? 0) + tall(a) < (b.y ?? 0);
export function blockedCircle(w, x, z, r, self = null) {
  const S = w.map.cell,
    fly = !!(self && self.kind && ENEMIES[self.kind]?.flying),
    aboard = !!w.ride && overDeck(w, x, z, 1),
    air = !!(self && self.air); // a flyer (Drone-Gill) is stopped by walls and closed doors only: not by water, ledges or props
  if (aboard && !fly && deckBlocks(w, x, z, r)) return true; // the ferry's rail and saloon, not the water under her
  for (let cz = Math.floor((z - r) / S); !aboard && cz <= Math.floor((z + r) / S); cz++)
    for (let cx = Math.floor((x - r) / S); cx <= Math.floor((x + r) / S); cx++) {
      if (!(fly ? cellSolid(w, cx, cz) : blocksMove(w, cx, cz, air))) continue;
      const nx = clamp(x, cx * S, (cx + 1) * S),
        nz = clamp(z, cz * S, (cz + 1) * S);
      if ((x - nx) ** 2 + (z - nz) ** 2 < r * r) {
        if (
          w.map.cars.length &&
          self === w.player &&
          w.map.kind(cx, cz) === 'void' &&
          !(Math.floor(x / S) === cx && Math.floor(z / S) === cz && carDeckY(w.map, w.time, x, z) === -Infinity)
        )
          continue;
        return true;
        // (in a map with cars the void blocks the player's CENTRE and not the whole body: a body may overhang an edge, so a deck that leaves a dock can
        // never strand it inside a rule it no longer satisfies; the centre may be over a void cell only where a deck covers it)
      }
    }
  if (self && !fly && tooHigh(w, self, x, z, r)) return true; // a ledge more than a step above the mover's feet
  const over = air && self.y > groundAt(w, x, z, r) + 2.2; // a body in the air above the height of a prop or a creature passes over it
  if (
    !fly &&
    !over &&
    anyPropNear(w, 'solid', x, z, r, (p) => {
      const def = PROPS[p.kind],
        pr = def.radius;
      if (p.body ? gapTo(p, x, z) >= r : (x - p.x) ** 2 + (z - p.z) ** 2 >= (r + pr) ** 2) return false;
      // a hop passes over a low prop (a crate, a table) while the feet are above its top
      return !(def.hop && self === w.player && self.y >= groundAt(w, p.x, p.z, 0) + def.hop - 0.02);
    })
  )
    return true;
  if (!fly && w.phys && physBlocks(w, x, z, r, self)) return true; // a movable prop that has come to rest is as solid as a static one
  if (self) {
    for (const e of w.enemies)
      if (
        e !== self &&
        e.state !== 'dead' &&
        (x - e.x) ** 2 + (z - e.z) ** 2 < (r + ENEMIES[e.kind].radius) ** 2 &&
        // two bodies already inside one another may always step APART (one spawned where another stood: they jammed there for good, the player as well)
        !((x - e.x) ** 2 + (z - e.z) ** 2 > (self.x - e.x) ** 2 + (self.z - e.z) ** 2) &&
        !clearOver(self, e)
      )
        return true;
    if (self !== w.player) {
      const d = (x - w.player.x) ** 2 + (z - w.player.z) ** 2;
      if (d < (r + PLAYER.radius) ** 2 && d <= (self.x - w.player.x) ** 2 + (self.z - w.player.z) ** 2 && !clearOver(self, w.player)) return true;
    }
  }
  return false;
}

/** where a fall hurts: is this place over the edge for somebody on his own feet? */
const brink = (w, e, def, x, z) => w.map.edges && !def.flying && e.y - groundAt(w, x, z, def.radius) > EDGE.min;

/** Chase movement with cheap obstacle avoidance: go straight if free, otherwise try angled headings, remembering the side that worked. */
export function chaseStep(w, e, def, dt) {
  const spd = def.speed * dt * fxSpeed(fxAt(w, e.x, e.z)) * moveMult(e),
    s = e.steer || (e.id % 2 ? 0.7 : -0.7);
  for (const off of [0, s, -s, 2 * s, -2 * s, 2.4 * s, -2.4 * s]) {
    // wide angles last: head-on against a round collider only a near-tangential step is free
    const a = e.yaw + off,
      sx = DM.sin(a) * spd,
      sz = DM.cos(a) * spd;
    if (!blockedCircle(w, e.x + sx, e.z + sz, def.radius, e) && !brink(w, e, def, e.x + sx, e.z + sz)) {
      e.x += sx;
      e.z += sz;
      e.y = restY(w, e, def.radius);
      if (off !== 0) e.steer = off;
      else if (e.steer) e.steer = 0;
      return true;
    }
  }
  return false;
}

/**
 * move with axis-sliding collision, in steps of at most 0.25 m: a displacement larger than a wall is thick (the Warden's 3 m knockback) must stop AT
 * the wall, not test only where it would land (audit A03)
 */
/**
 * the top of the highest low prop (PROPS `hop`) a PLAYER whose feet are at `y` stands on at (x, z): the feet must already be at or above its top, the
 * centre within the prop's collider. -Infinity when there is none. (Creatures never stand on props.)
 */
export function perchTop(w, x, z, y, r) {
  let top = -Infinity;
  anyPropNear(w, 'solid', x, z, r, (p) => {
    const def = PROPS[p.kind];
    if (w.smash && isGone(w, p)) return false;
    if (def.hop && (x - p.x) ** 2 + (z - p.z) ** 2 < (r + def.radius) ** 2) {
      const t = groundAt(w, p.x, p.z, 0) + def.hop;
      if (y >= t - 0.02 && t > top) top = t;
    }
    return false;
  });
  return top;
}

/** the post, cask or crate that stops a body at (x, z) of radius r, the nearest */
function postAt(w, x, z, r) {
  let best = null,
    near = Infinity;
  anyPropNear(w, 'solid', x, z, r, (p) => {
    const d = gapTo(p, x, z);
    if (d < r + 0.02 && d < near && !(w.smash && isGone(w, p))) {
      near = d;
      best = p;
    }
    return false;
  });
  return best;
}
/**
 * the player walked into something round and got nowhere (moving along x alone and z alone are both blocked): along its side instead, never slower than a
 * third of a step, so nothing on the ground holds her (the owner, F9, 2026-12-24). On a map with smash.
 */
function roundIt(w, o, x0, z0, sx, sz, r) {
  const p = postAt(w, x0 + sx, z0 + sz, r);
  if (!p) return;
  const l = Math.hypot(x0 - p.x, z0 - p.z) || 1,
    tx = -(z0 - p.z) / l,
    tz = (x0 - p.x) / l,
    along = sx * tx + sz * tz,
    s = Math.hypot(sx, sz),
    k = (along < 0 ? -1 : 1) * Math.max(Math.abs(along), 0.34 * s);
  if (Math.abs(k) <= Math.hypot(o.x - x0, o.z - z0) || blockedCircle(w, x0 + tx * k, z0 + tz * k, r, o)) return;
  o.x = x0 + tx * k;
  o.z = z0 + tz * k;
}

export function tryMove(w, o, dx, dz, r) {
  const y0 = o.y;
  const n = Math.min(64, Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dz)) / 0.25))),
    sx = dx / n,
    sz = dz / n; // at most 64 sub-steps (16 m a tick; play uses 1 to 3): a speed of 1e9 in a damaged save was 66 million sub-steps, a frozen tab
  for (let i = 0; i < n; i++) {
    let moved = false;
    const x0 = o.x,
      z0 = o.z;
    if (!blockedCircle(w, o.x + sx, o.z, r, o)) {
      o.x += sx;
      moved = true;
    }
    if (!blockedCircle(w, o.x, o.z + sz, r, o)) {
      o.z += sz;
      moved = true;
    }
    if (w.map.smash && o === w.player && (o.x - x0 !== sx || o.z - z0 !== sz) && (sx || sz)) {
      roundIt(w, o, x0, z0, sx, sz, r);
      moved ||= o.x !== x0 || o.z !== z0;
    }
    if (!moved) break;
  }
  o.y = restY(w, o, r);
  if (o === w.player) o.y = Math.max(o.y, perchTop(w, o.x, o.z, y0, r)); // a player who hopped up stays on top of a crate
}

/** a creature called up on a cell that holds a post or a pew stands beside it, not inside it (it could never move again: every step was blocked) */
export function stepOutOfProp(w, e) {
  const def = ENEMIES[e.kind],
    inside = def.flying ? null : standing(w).find((q) => PROPS[q.kind].radius > 0 && gapTo(q, e.x, e.z) < def.radius);
  if (!inside) return;
  for (let k = 1; k <= 3; k++)
    for (let i = 0; i < 8; i++) {
      const r = (PROPS[inside.kind].radius + def.radius + 0.05) * k,
        x = inside.x + r * DM.cos((i * Math.PI) / 4),
        z = inside.z + r * DM.sin((i * Math.PI) / 4);
      if (blockedCircle(w, x, z, def.radius, e)) continue;
      e.x = x;
      e.z = z;
      e.y = groundAt(w, x, z, def.radius);
      return;
    }
}

/* * wading water or a current: what the arc lamp conducts through */
export function inWater(w, x, z) {
  const c = fxAt(w, x, z);
  return c === 'w' || !!(c && FX[c]?.water && !(w.map.belts.length && beltAtCell(w.map, Math.floor(x / w.map.cell), Math.floor(z / w.map.cell))));
} // (a conveyor is a machine, not water:)

/* * a flowing floor pushes whoever stands on it, FLOW.push m/s, on top of their own movement */
export function flowPush(w, o, r, dt) {
  const c = fxAt(w, o.x, o.z),
    f = c && FX[c]?.flow;
  if (!f) return;
  if (w.map.belts.length) {
    const b = beltPush(w.map, o.x, o.z, w.time);
    if (b) {
      if (b.k) tryMove(w, o, f[0] * b.speed * b.k * dt, f[1] * b.speed * b.k * dt, r);
      return;
    }
  } // a clocked belt pushes by its own speed, signed by its clock, and not at all while it stands still
  tryMove(w, o, f[0] * FLOW.push * dt, f[1] * FLOW.push * dt, r);
}

/**
 * metres from (x, z) to what prop `p` stops you with, on the plan; under 0 = inside it. A round thing has its kind's radius; one with a `body` of its own in
 * the map ([[x0, z0, x1, z1], ...] in metres, inside its cell) is those squares: a bench along a wall kept you 1.3 m from the wall (the owner, 2026-12-30)
 */
export function gapTo(p, x, z) {
  if (!p.body) return Math.hypot(x - p.x, z - p.z) - PROPS[p.kind].radius;
  let near = Infinity;
  for (const [x0, z0, x1, z1] of p.body) {
    const dx = Math.max(x0 - x, x - x1),
      dz = Math.max(z0 - z, z - z1);
    near = Math.min(near, dx > 0 && dz > 0 ? Math.hypot(dx, dz) : Math.max(dx, dz));
  }
  return near;
}

/** does (x, z) lie inside the box of prop `p` on the plan? A shelf stands along x or along z, by its `yaw` (a bullet asks the same: smash.js inProp) */
export function inBox(p, x, z) {
  const [long, deep] = PROPS[p.kind].box,
    turned = Math.abs(Math.round((p.yaw ?? 0) / (Math.PI / 2))) % 2 === 1,
    dx = Math.abs(x - p.x),
    dz = Math.abs(z - p.z);
  return (turned ? dz : dx) <= long && (turned ? dx : dz) <= deep;
}
export function hasLOS(w, x0, z0, x1, z1) {
  const S = w.map.cell,
    d = Math.hypot(x1 - x0, z1 - z0),
    n = Math.ceil(d / 0.4),
    flat = w.map.flat && w.map.sectors.length === 0;
  const ya = flat ? 0 : floorAt(w, x0, z0) + 1.4,
    yb = flat ? 0 : floorAt(w, x1, z1) + 1.4; // eye line from head to head; a ledge above it blocks the view, a step below it does not
  for (let i = 1; i < n; i++) {
    const t = i / n,
      x = x0 + (x1 - x0) * t,
      z = z0 + (z1 - z0) * t;
    if (cellSolid(w, Math.floor(x / S), Math.floor(z / S))) {
      if (!inPane(w.map, x, ya + (yb - ya) * t + (flat ? 1.4 : 0), z)) return false;
      continue; // through a window
    }
    if (!flat && floorAt(w, x, z) > ya + (yb - ya) * t - 0.1) return false;
    // pillars and stacked crates hide what is behind them; what has a box hides with all of it (as a circle, a row of shelves had a gap at every joint: a
    // Tollbearer looked and swung through it, and the shots that answered went into the books)
    if (anyPropNear(w, 'sight', x, z, 0, (p) => (PROPS[p.kind].box ? inBox(p, x, z) : (x - p.x) ** 2 + (z - p.z) ** 2 < PROPS[p.kind].radius ** 2)))
      return false;
  }
  return true;
}

/** is the player inside the arc in front of enemy `e` (cos of the half-angle)? The enemy's facing is its yaw: forward = (sin yaw, cos yaw) */
export function inFront(e, p, cos) {
  const dx = p.x - e.x,
    dz = p.z - e.z,
    d = Math.hypot(dx, dz);
  return d < 1e-6 || (DM.sin(e.yaw) * dx + DM.cos(e.yaw) * dz) / d >= cos;
}

export const forwardVec = (p) => [-DM.sin(p.yaw) * DM.cos(p.pitch), DM.sin(p.pitch), -DM.cos(p.yaw) * DM.cos(p.pitch)];

/** can a body of radius r walk the straight line from (x0,z0) to (x1,z1) past walls, closed doors and solid props? (actors are ignored: they move) */
export function moveClear(w, x0, z0, x1, z1, r) {
  const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.45));
  for (let i = 1; i <= n; i++) if (blockedCircle(w, x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n, r * 0.9)) return false;
  return true;
}

/** can an actor walk in a straight line from (x0,z0) to (x1,z1) without meeting a ledge more than a step high? (always true on flat maps) */
export function stepClear(w, x0, z0, x1, z1) {
  if (w.map.flat && w.map.sectors.length === 0) return true;
  const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.5));
  let prev = floorAt(w, x0, z0);
  for (let i = 1; i <= n; i++) {
    const f = floorAt(w, x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n);
    if (f - prev > STEP + 1e-6) return false;
    prev = f;
  }
  return true;
}

/**
 * would the way from creature `e` to (x, z) take it off a ledge while the player stands as high as it does, or higher? Two Tollbearers climbed a stair, stepped off
 * the landing for a place beside the player, and climbed again, for ever: whoever stood up there was safe (level-laws.mjs, 13). Only on finished levels. Where a
 * fall hurts (tumble.js) nobody steps off anything higher than EDGE.min, wherever the player is
 */
export function overEdge(w, e, x, z) {
  const low = w.player.y < e.y - STEP;
  if (!w.map.smash || w.map.flat || (low && !w.map.edges)) return false;
  const n = Math.max(1, Math.ceil(Math.hypot(x - e.x, z - e.z) / 0.5)),
    r = ENEMIES[e.kind].radius,
    most = (low ? EDGE.min : STEP) + 1e-6;
  for (let i = 1; i <= n; i++) if (groundAt(w, e.x + ((x - e.x) * i) / n, e.z + ((z - e.z) * i) / n, r) < e.y - most) return true;
  return false;
}
/**
 * a creature that cuts the corner of a landing stands with its middle over the drop, held up by its side: the way to the player, asked from the floor BELOW it, sends it
 * down and round by the stairs once more. Where to put its feet first: the middle of the cell that carries it; null when it stands well, or the player is down there
 */
export function footing(w, e) {
  const low = w.player.y < e.y - STEP,
    S = w.map.cell;
  if (!w.map.smash || w.map.flat || (low && !w.map.edges)) return null;
  const hangs = e.y - floorAt(w, e.x, e.z);
  // (stepping off the side of a stair, his shoulder still on it: clear of it first, or the next step of the stair lifts him back up, for ever)
  if (low && hangs > STEP + 1e-6 && hangs <= EDGE.min + 1e-6) return { x: (Math.floor(e.x / S) + 0.5) * S, z: (Math.floor(e.z / S) + 0.5) * S };
  if (hangs <= (low ? EDGE.min : STEP) + 1e-6) return null;
  let best = null,
    near = Infinity;
  for (const dx of [-1, 0, 1])
    for (const dz of [-1, 0, 1]) {
      const x = (Math.floor(e.x / S) + dx + 0.5) * S,
        z = (Math.floor(e.z / S) + dz + 0.5) * S,
        d = Math.hypot(x - e.x, z - e.z);
      if (d < near && Math.abs(floorAt(w, x, z) - e.y) < STEP && !cellSolid(w, Math.floor(x / S), Math.floor(z / S))) [best, near] = [{ x, z }, d];
    }
  return best;
}

/** step away from the player (Sextons and the Cantor keep their distance) */
/* * one step toward a point (the Mender goes to the ones it tends), round whatever is in the way as the others do; false if it could not move */
export function stepToward(w, e, def, dt, x, z) {
  const spd = def.speed * dt * fxSpeed(fxAt(w, e.x, e.z)) * moveMult(e),
    to = DM.atan2(x - e.x, z - e.z);
  for (const off of [0, 0.7, -0.7, 1.4, -1.4]) {
    const a = to + off,
      sx = DM.sin(a) * spd,
      sz = DM.cos(a) * spd;
    if (!blockedCircle(w, e.x + sx, e.z + sz, def.radius, e)) {
      e.x += sx;
      e.z += sz;
      e.y = restY(w, e, def.radius);
      e.yaw = a;
      return true;
    }
  }
  return false;
}
