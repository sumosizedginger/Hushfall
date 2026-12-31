// WHAT BREAKS (the owner, F9, 2026-12-23: "boxes, barrels, and other props something you can blow up and destroy"). On a map that says `smash: true` the
// wooden props have hit points (SMASH in defs.js): a shot, a blow or a blast wears one down and the last breaks it. A broken prop is gone for everybody:
// it stops no shot, hides nobody, and the way through it is open. Creatures' own shots do not break cover.
// Plain data in the world, made by the first hit: w.smash { hp: { index: left }, gone: [index] }, the index being the prop's place in map.props.
// What was in it: nothing, unless it is one of the few painted ones (`supply: true` in the map): drops.js `openSupply`. The moored boats: hulks.js.
import { ENEMIES, PROPS, SMASH, eyeY } from './defs.js';
import { cellSolid, emit, forwardVec, gapTo, hasLOS, hidden, inBox } from './simcore.js';
import { floorAt } from './terrain.js';
import { openSupply } from './drops.js';
import { boatErrors } from './hulks.js';
import { motorErrors } from './motors.js';
import { TAR, fallErrors, lightBarrel } from './falls.js';
import { rowErrors, tip } from './topple.js';
import { spawnEnemy, wakeEnemy } from './world.js';
import * as DM from './dmath.js';

/** seconds before somebody who was shut in the ice knows where it is */
export const THAW = 1.6;
const MEANT = 0.35; // metres beside a creature's body that still count as aiming at it

function known(w) {
  const g = w.smash.gone,
    c = w._smash;
  if (c && c.n === g.length && c.src === g) return c;
  const gone = new Set(g.map((i) => w.map.props[i]));
  hidden(w, '_smash', { src: g, n: g.length, gone, left: w.map.props.filter((p) => !gone.has(p)) });
  return w._smash;
}
export const isGone = (w, p) => !!w.smash && known(w).gone.has(p);
/** the static props that still stand (the map's own list until something breaks) */
export const standing = (w) => (w.smash ? known(w).left : w.map.props);
/**
 * is this point of a shot's path inside that prop? Round, and 1.3 m high for a shot, unless PROPS says `tall` (metres) or `box` [half its width, half its
 * depth]: a straight-sided thing that stands square to the walls
 */
export function inProp(w, pr, x, y, z) {
  const P = PROPS[pr.kind],
    r = P.radius,
    dx = Math.abs(x - pr.x),
    dz = Math.abs(z - pr.z);
  if (!(r > 0)) return false;
  if (pr.body) {
    if (gapTo(pr, x, z) >= 0) return false;
  } else if (P.box) {
    if (!inBox(pr, x, z)) return false;
  } else if (dx >= r || dz >= r || Math.hypot(dx, dz) >= r) return false;
  return y < floorAt(w, pr.x, pr.z) + (P.tall ?? 1.3);
}
/** can this prop be broken on this map? */
export const canBreak = (w, p) => !!w.map.smash && !!SMASH[p.kind];

/**
 * is the crosshair on the row this prop belongs to, and not on a creature in sight (its body, or a hand beside it)? A row of racking goes over when you
 * say so, not for what went past somebody who looked round its end (measured: 22 of 24 robots who never aimed at a row had one come down)
 */
function meant(w, p) {
  const P = w.player,
    [fx, fy, fz] = forwardVec(P),
    row = standing(w).filter((q) => q.row === p.row);
  let on = false;
  const l = Math.hypot(fx, fz) || 1;
  for (let d = 0.4; d < 40 && !on; d += 0.2)
    for (const side of [0, 0.25, -0.25]) on ||= row.some((q) => inProp(w, q, P.x + fx * d + (fz / l) * side, eyeY(P) + fy * d, P.z + fz * d - (fx / l) * side));
  const under = (e) => {
    const dx = e.x - P.x,
      dz = e.z - P.z;
    return (dx * fx + dz * fz) / l > 0 && Math.abs(dx * fz - dz * fx) / l < (ENEMIES[e.kind].hitRadius ?? ENEMIES[e.kind].radius) + MEANT;
  };
  return on && !w.enemies.some((e) => e.state !== 'dead' && under(e) && hasLOS(w, P.x, P.z, e.x, e.z));
}
/** `dmg` to a prop, coming along (dx, dz); `how` 'shot' | 'blow' | 'blast' for the view. True when it broke. */
export function hurtProp(w, p, dmg, how, dx = 0, dz = 0) {
  if (!canBreak(w, p) || isGone(w, p) || !(dmg > 0)) return false;
  const i = w.map.props.indexOf(p),
    S = SMASH[p.kind],
    s = (w.smash ??= { hp: {}, gone: [] }),
    whole = (s.hp[i] ?? S.hp) - dmg,
    left = p.row && whole <= 0 && how === 'shot' && !meant(w, p) ? 1 : whole,
    d = Math.hypot(dx, dz) || 1,
    at = { i, kind: p.kind, x: p.x, y: floorAt(w, p.x, p.z) + S.h / 2, z: p.z, how, dx: dx / d, dz: dz / d };
  if (p.volatile) {
    // tar: a scratch lights it, a hard hit or another blast sends it up (falls.js)
    s.hp[i] = Math.max(1, left);
    if (lightBarrel(w, i, left > 0 ? TAR.slow : how === 'blast' ? TAR.chain : TAR.quick)) emit(w, 'prop_lit', { ...at, left: Math.max(1, left) / S.hp });
    return false;
  }
  if (left > 0) {
    s.hp[i] = left;
    emit(w, 'prop_hurt', { ...at, left: left / S.hp });
    return false;
  }
  if (p.row) return tip(w, p.row, dx, dz, emit); // the whole row of them goes
  delete s.hp[i];
  s.gone.push(i);
  emit(w, 'prop_break', at);
  if (p.supply) openSupply(w, p.x, p.z);
  if (p.iced) thaw(w, p, dx, dz);
  return true;
}
/** `iced: kind` on a stack of ice: a creature was put away in it alive. The ice breaks, and out it comes, dazed */
function thaw(w, p, dx, dz) {
  const e = spawnEnemy(w, p.iced, p.x, p.z, DM.atan2(-dx, -dz));
  e.group = 'ice';
  e.hunt = true;
  w.stats.total.enemies++;
  emit(w, 'enemy_spawn', { id: e.id, kind: e.kind, x: e.x, z: e.z });
  emit(w, 'thaw', { id: e.id, x: p.x, z: p.z });
  wakeEnemy(w, e, false, true);
  e.stunT = THAW;
}

/** no wall between two points on the plan (a blast does not reach round a corner) */
function open(w, x0, z0, x1, z1) {
  const S = w.map.cell,
    n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.4);
  for (let i = 1; i < n; i++) if (cellSolid(w, Math.floor((x0 + ((x1 - x0) * i) / n) / S), Math.floor((z0 + ((z1 - z0) * i) / n) / S))) return false;
  return true;
}
/** a burst of the player's at (x, y, z): full strength at the prop's skin, fading to nothing at the edge of the splash */
export function smashBlast(w, x, y, z, def) {
  if (!w.map.smash) return;
  for (const p of standing(w)) {
    const S = SMASH[p.kind];
    if (!S) continue;
    const f = floorAt(w, p.x, p.z),
      d = Math.hypot(Math.max(0, Math.hypot(p.x - x, p.z - z) - PROPS[p.kind].radius), Math.max(0, f - y, y - f - S.h));
    if (d < def.splash && open(w, x, z, p.x, p.z)) hurtProp(w, p, def.splashDamage * (1 - d / def.splash) + def.direct, 'blast', p.x - x, p.z - z);
  }
}
/** the nearest breakable prop inside a swing's reach and arc: { p, d } (d = metres to its skin) or null */
export function propInReach(w, reach, arc) {
  if (!w.map.smash) return null;
  const q = w.player;
  let best = null;
  for (const p of standing(w)) {
    if (!SMASH[p.kind]) continue;
    const dx = p.x - q.x,
      dz = p.z - q.z,
      c = Math.hypot(dx, dz),
      d = c - PROPS[p.kind].radius;
    if (d > reach || (best && d >= best.d) || Math.abs(floorAt(w, p.x, p.z) - q.y) > 1.2) continue;
    if (c > 0.3 && (-DM.sin(q.yaw) * dx - DM.cos(q.yaw) * dz) / c < DM.cos(arc / 2 + 0.2)) continue;
    if (open(w, q.x, q.z, p.x, p.z)) best = { p, d };
  }
  return best;
}

/** a saved `smash` the map could have made */
export function smashErrors(map, s, tick = Infinity) {
  if (s === undefined) return [];
  const ok = (i) => Number.isInteger(+i) && !!SMASH[map?.props[+i]?.kind];
  if (!map?.smash || !s || typeof s !== 'object' || !Array.isArray(s.gone) || !s.hp || typeof s.hp !== 'object' || Array.isArray(s.hp))
    return ['the broken props are damaged'];
  if (new Set(s.gone).size !== s.gone.length || !s.gone.every((i) => typeof i === 'number' && ok(i))) return ['an unknown broken prop'];
  if (!Object.entries(s.hp).every(([i, v]) => ok(i) && v > 0 && v <= SMASH[map.props[+i].kind].hp)) return ['a damaged prop has impossible hit points'];
  if (s.dice !== undefined && !(Number.isInteger(s.dice?.rngState) && Number.isInteger(s.dice.dry) && s.dice.dry >= 0))
    return ['the dice of the broken props are damaged'];
  const hung = [...fallErrors(map, s, tick), ...rowErrors(map, s, tick)];
  return hung.length ? hung : [...boatErrors(map, s.boats, tick), ...motorErrors(map, s.motors, tick)];
}
