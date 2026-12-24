// THE LAW OF THE BELL (the owner, 2026-12-22): WHEN THE BELL RINGS, THE NEAREST PODS OPEN. It rings for three reasons and no other:
//   taken  the player took a key or a new weapon: always, at once. Pods that WAIT for that key (`waits` in the map) all open; if none does, the nearest
//   shot   the player shot it (the owner, 2026-12-23): at once, but never while it still swings from the ring before (`rest`); then a shot only clanks
//   quiet  the fight is over, or down to its last creature, for 8 to 14 s (drawn anew each time), after the first fight. The bell draws back first (`lead`)
// and once as the player arrives, for one pod in plain sight: that ring is the lesson. A pod opens once and is never refilled, so it cannot go on for
// ever; with no pod left to open, the quiet stays quiet. Pods open on the beat of the fight music. A shot opens a pod early, and what falls out is hurt.
// THE KEPT: where the player died last, the Vael hang the body; the next try finds it there, in a pod like the others, with the gun it died holding.
// (A pod that waits for a key opens for no other ring: by the time a key was taken the quiet had opened everything, and the bell rang for nothing. The
// owner, 2026-12-24. A shot opens it like any other; where they hang on one line, `strung`, a shot shakes its neighbours open as well.)
// Lazy state: `w.bell`, `w.pods`, `w.kept`; a map without a `bell` has none of them and is what it always was.
import { ENEMIES, FX, TICK, WEAPONS } from './defs.js';
import { emit, rand, stepOutOfProp, tryMove, cellSolid } from './simcore.js';
import { spawnEnemy, wakeEnemy } from './world.js';
import { floorAt, fxAt } from './terrain.js';
import { distanceField } from './nav.js';
import { flyingPod, popPod } from './castoff.js';
import { freePod, linePod } from './freight.js';
import { inPod, mapPods, podFrom, podKey } from './pods.js';
import * as DM from './dmath.js';

export const LAW = {
  beat: 60 / 126, // seconds: the harbour's battle music
  tremble: 3, // beats a pod shakes before it opens
  many: [6, 2], // a ring for so many pods or more opens one every so many beats, not every beat: each can be seen coming
  arrive: 2, // seconds into the level: the first ring
  quiet: [8, 14], // seconds of quiet: at most `few` creatures after you that have seen you in the last `lose` seconds
  few: 1,
  lose: 4,
  prize: 8, // it holds its breath while a key or a new weapon lies within so many cells' walk: taking that is what rings it
  taken: { easy: 3, normal: 3, hard: 4 }, // how many pods a ring opens: for something taken,
  calm: { easy: 2, normal: 2, hard: 3 }, // for the quiet,
  shot: { easy: 2, normal: 2, hard: 3 }, // and for a shot
  rest: 9, // seconds it swings after any ring: until it hangs still a shot cannot ring it again
  lead: 1.8, // seconds it leans back before a ring of the quiet: whoever looks up sees it coming
  ring: { start: 14, speed: 30 }, // its light rolls out from the tower (bellring.js): a pod stirs when the light touches it, and opens after that
  strung: 4.6, // metres along the line that a shot shakes
  dark: 0.5, // the light while it rings, and for how long
  darkFor: 1.6,
  pop: 0.6, // beats between the creatures of one cluster
  hurt: 0.5, // the share of its life a creature shot out of its pod has
  daze: 1.6, // and the seconds it does not know where it is
};
export const KEPT = {
  fromStart: 6, // cells from where a level begins: never in the player's face
  fromYou: 3, // cells from where the player stands when it is hung (a checkpoint)
  fan: [-0.13, 0, 0.13], // a shotgun's spread, and the share of a shot's damage each part does
  share: 0.5,
  give: 0.5, // the share of its ammunition it gives back, two boxes at most
};

const hunts = (e) => e.state !== 'dead' && e.state !== 'idle' && e.state !== 'calm' && e.state !== 'flee' && !ENEMIES[e.kind].peaceful;
const state = (w) => (w.bell ??= { calm: 0, wait: -1, last: -99, rings: 0, fought: false, dark: null, lean: null });

/** every pod of this world that holds something: the map's, and the player's own */
export function podsOf(w) {
  if (!w.kept) return mapPods(w.map);
  if (w._keptPod?.x !== w.kept.x || w._keptPod?.z !== w.kept.z)
    Object.defineProperty(w, '_keptPod', {
      value: podFrom(w.map, { x: w.kept.x, z: w.kept.z, kept: true, hatch: keptKind(w.kept) }),
      enumerable: false,
      configurable: true,
    });
  return [...mapPods(w.map), w._keptPod];
}
const shut = (w, q) => (w.pods?.[q.key]?.open ?? null) === null;
const still = (w, q) => !w.pods?.[q.key];

/** the shut pods a creature could walk to the player from, the nearest first (not those that wait for a key) */
export function nearPods(w) {
  const S = w.map.cell,
    W = w.map.w,
    d = distanceField(w, Math.floor(w.player.x / S), Math.floor(w.player.z / S)),
    far = (q) => d[Math.floor(q.z / S) * W + Math.floor(q.x / S)];
  return podsOf(w)
    .filter((q) => !q.waits && still(w, q) && far(q) >= 0)
    .sort((a, b) => far(a) - far(b) || (a.key < b.key ? -1 : 1));
}

/** a key or a weapon the player has not got lies close by */
function prizeNear(w) {
  const S = w.map.cell,
    p = w.player,
    prize = w.pickups.filter(
      (i) => !i.taken && (i.kind.startsWith('key_') ? !p.keys.includes(i.kind.slice(4)) : i.kind.startsWith('weapon_') && !p.weapons.includes(i.kind.slice(7))),
    );
  if (!prize.length) return false;
  const d = distanceField(w, Math.floor(p.x / S), Math.floor(p.z / S));
  return prize.some((i) => {
    const n = d[Math.floor(i.z / S) * w.map.w + Math.floor(i.x / S)];
    return n >= 0 && n <= LAW.prize;
  });
}

/** seconds until the light of a ring reaches a place */
export const reaches = (t, x, y, z) => (t ? Math.max(0, Math.hypot(x - t.x, y - t.y, z - t.z) - LAW.ring.start) / LAW.ring.speed : 0);

/** the bell rings: `why` is 'arrive', 'taken' (`key`: which key), 'shot' or 'quiet' */
export function ringBell(w, why, key = null) {
  const b = state(w),
    t = w.map.targets[0],
    p = w.player,
    own = key ? podsOf(w).filter((q) => q.waits === key && still(w, q)) : [],
    near = own.length
      ? own.sort((a, c) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(c.x - p.x, c.z - p.z) || (a.key < c.key ? -1 : 1))
      : why === 'arrive'
        ? mapPods(w.map).filter((q) => q.key === podKey(...w.map.bell.first) && still(w, q))
        : nearPods(w).slice(0, (why === 'quiet' ? LAW.calm : LAW[why])[w.difficulty] + (w.map.bell.more?.[w.difficulty] ?? 0));
  b.last = w.time;
  b.rings++;
  b.calm = 0;
  b.wait = -1;
  b.lean = null;
  if (why !== 'arrive') b[why] = true; // (a trigger's `rang:taken` reads it)
  if (b.dark === null) b.was = w.ambient ?? null;
  b.dark = w.time + LAW.darkFor;
  w.ambient = LAW.dark * (b.was ?? w.map.atmosphere?.ambient ?? 1);
  if (t) w.targets[t.id].toll = w.time;
  emit(w, 'bell_toll', { why, pods: near.length, ...(t ? { id: t.id, x: t.x, y: t.y, z: t.z } : {}) });
  emit(w, 'shake', { amount: 0.6 });
  if (t) for (const e of w.enemies) if (e.state === 'idle') e.yaw = DM.atan2(t.x - e.x, t.z - e.z);
  near.forEach((q, i) => {
    const lit = reaches(t, q.x, q.y, q.z), // the light touches it, it shakes for a beat at least, and it opens on a beat
      beats = Math.max(LAW.tremble + i * (near.length >= LAW.many[0] ? LAW.many[1] : 1), Math.ceil(lit / LAW.beat) + 1);
    (w.pods ??= {})[q.key] = { stir: w.time + lit, due: w.time + beats * LAW.beat, open: null, out: 0 };
    emit(w, 'pod_stir', { x: q.x, z: q.z, look: q.look });
  });
}

/** one creature drops out of a pod */
function hatch(w, q, i, shot) {
  const p = w.player,
    a = i * 2.4,
    e = spawnEnemy(w, q.hatch, q.x, q.z, DM.atan2(p.x - q.x, p.z - q.z));
  if (i) tryMove(w, e, 0.8 * DM.cos(a), 0.8 * DM.sin(a), ENEMIES[e.kind].radius);
  stepOutOfProp(w, e);
  e.group = 'pods';
  e.hunt = true;
  if (q.kept) {
    e.variant = 'kept';
    e.kept = { gun: w.kept.gun, ammo: { ...w.kept.ammo } };
  }
  w.stats.total.enemies++;
  emit(w, 'enemy_spawn', { id: e.id, kind: e.kind, x: e.x, z: e.z });
  wakeEnemy(w, e, false, true);
  if (shot) {
    e.hp *= LAW.hurt;
    e.stunT = Math.max(e.stunT || 0, LAW.daze);
  }
}
function open(w, q, shot = false) {
  const s = ((w.pods ??= {})[q.key] ??= { stir: w.time, due: w.time, open: null, out: 0 });
  s.open = w.time;
  s.due = w.time;
  if (shot) s.shot = true;
  emit(w, 'pod_burst', { x: q.x, z: q.z, look: q.look, ...(shot ? { shot: true } : {}) });
  if (q.kept) emit(w, 'kept_rise', { x: q.x, z: q.z });
}

/** a shot reached a shut pod: it splits now, and all of it falls out at once */
export function shootPod(w, q) {
  if (w.freight) return freePod(w, q); // one of the line's (freight.js)
  if (q.t0 !== undefined) return popPod(w, q); // one the bell has thrown (castoff.js)
  if (!shut(w, q)) return;
  open(w, q, true);
  const s = w.pods[q.key];
  for (; s.out < q.n; s.out++) hatch(w, q, s.out, true);
  if (q.strung)
    podsOf(w)
      .filter((o) => o.strung && still(w, o) && Math.hypot(o.x - q.x, o.z - q.z) < LAW.strung)
      .forEach((o, i) => {
        w.pods[o.key] = { stir: w.time, due: w.time + (LAW.tremble + i) * LAW.beat, open: null, out: 0 };
        emit(w, 'pod_stir', { x: o.x, z: o.z, look: o.look });
      });
}
/** the shut pod a point is inside of, or null (nothing at all on a map without a bell) */
export function podAt(w, x, y, z) {
  if (w.freight) return linePod(w, x, y, z);
  if (w.ride) {
    const q = flyingPod(w, x, y, z);
    if (q) return q;
  }
  if (w.map.bell) for (const q of podsOf(w)) if (inPod(q, x, y, z) && shut(w, q)) return q;
  return null;
}
/** a blast opens every shut pod it touches */
export function blastPods(w, x, y, z, r) {
  if (w.freight) {
    for (let q; (q = linePod(w, x, y, z, 0.2 + r * 0.25));) freePod(w, q);
    return;
  }
  if (w.ride) for (const q of w.ride.pods) if (!q.down && Math.hypot(x - q.x, y - q.y, z - q.z) < 1.2 + r * 0.5) popPod(w, q);
  if (w.map.bell) for (const q of podsOf(w)) if (shut(w, q) && Math.hypot(x - q.x, (y - q.y) / q.tall, z - q.z) < q.r + r * 0.35) shootPod(w, q);
}
/** something heavy comes down through them (falls.js, topple.js): every shut pod that `hit` says is torn open, and who was in it is out, on its feet and awake */
export function tearPods(w, hit) {
  if (w.map.bell && !w.freight && !w.ride) for (const q of podsOf(w)) if (shut(w, q) && hit(q)) shootPod(w, q);
}
/** a fist, a hammer or a saw reaches a pod: the nearest in the arc of the blow */
export function swingPod(w, reach, arc) {
  if (!w.map.bell || w.freight) return false;
  const p = w.player;
  for (const q of podsOf(w)) {
    const dx = q.x - p.x,
      dz = q.z - p.z,
      d = Math.hypot(dx, dz);
    if (!shut(w, q) || d - q.r > reach) continue;
    if (d > 0.3 && (-DM.sin(p.yaw) * dx - DM.cos(p.yaw) * dz) / d < DM.cos(arc / 2 + 0.2)) continue;
    shootPod(w, q);
    return true;
  }
  return false;
}

/** one tick of the law */
export function updateBell(w) {
  if (!w.map.bell) return;
  const b = state(w);
  if (b.dark !== null && w.time >= b.dark) {
    w.ambient = b.was ?? w.map.atmosphere?.ambient ?? 1;
    b.dark = null;
  }
  // what is due opens, creature by creature
  if (w.pods)
    for (const q of podsOf(w)) {
      const s = w.pods[q.key];
      if (!s || s.out >= q.n || w.time < s.due) continue;
      if (s.open === null) open(w, q);
      hatch(w, q, s.out++, false);
      s.due = w.time + LAW.pop * LAW.beat;
    }
  if (b.rings === 0) {
    if (w.time >= LAW.arrive) ringBell(w, 'arrive');
    return;
  }
  const got = w.events.find((e) => e.tick === w.tick && (e.type === 'weapon_pickup' || (e.type === 'pickup' && e.kind.startsWith('key_'))));
  if (got) return ringBell(w, 'taken', got.type === 'pickup' ? got.kind.slice(4) : null);
  if (w.time - b.last >= LAW.rest && w.events.some((e) => e.tick === w.tick && e.type === 'bell_clank')) return ringBell(w, 'shot');
  const after = w.enemies.filter(hunts);
  if (after.length) b.fought = true;
  const hunted = after.filter((e) => (e.lost || 0) < LAW.lose).length > LAW.few || (w.pods && podsOf(w).some((q) => w.pods[q.key] && w.pods[q.key].out < q.n));
  if (hunted) {
    b.calm = 0;
    b.wait = -1;
    b.lean = null;
    return;
  }
  // the last of them is dead and there is nothing left to open: the music is over (the audio engine reads `hushed`)
  if (!w.hushed && w.stats.kills > 0 && w.enemies.every((e) => e.state === 'dead') && podsOf(w).every((q) => !shut(w, q))) w.hushed = true;
  if (!b.fought) return;
  if (b.wait < 0) b.wait = LAW.quiet[0] + (LAW.quiet[1] - LAW.quiet[0]) * rand(w);
  b.calm += TICK;
  if (b.calm < b.wait - LAW.lead) return;
  b.lean ??= null;
  if (b.lean === null) {
    if (nearPods(w).length && !prizeNear(w)) {
      b.lean = w.time;
      if (w.map.targets[0]) emit(w, 'bell_lean', { id: w.map.targets[0].id });
    } else b.calm -= 0.5; // look again in half a second
  } else if (w.time - b.lean >= LAW.lead) ringBell(w, 'quiet');
}

// ---- the kept ----
const keptKind = (k) => (WEAPONS[k.gun]?.ammo ? 'bellhand' : 'tollbearer');

/** what the Vael keep of a player who has just died: { mapId, x, z, gun, ammo } or null where there is no bell */
export function bodyOf(w) {
  if (!w.map.bell || w.status !== 'dead') return null;
  const p = w.player,
    type = WEAPONS[p.weapon]?.ammo;
  return { mapId: w.mapId, x: p.x, z: p.z, gun: p.weapon, ammo: type ? { [type]: Math.floor(p.ammo[type] || 0) } : {} };
}
/** hang that body in a new try of the same level, in the free cell nearest to where it fell. There is only ever one. */
export function hangBody(w, body) {
  const m = w.map,
    S = m.cell;
  if (!m.bell || body?.mapId !== w.mapId || w.enemies.some((e) => e.kept && e.state !== 'dead')) return false;
  if (w.kept && w.pods) delete w.pods[podKey(w.kept.x / S, w.kept.z / S)];
  delete w.kept;
  const taken = new Set([...m.props, ...m.exits, ...m.entities.filter((e) => e.type === 'pickup')].map((q) => podKey(q.x / S, q.z / S))),
    bx = Math.floor(body.x / S),
    bz = Math.floor(body.z / S),
    near = distanceField(w, bx, bz), // the same room, before the cell behind the wall
    away = (cx, cz, x, z) => Math.hypot(cx - x / S + 0.5, cz - z / S + 0.5);
  let best = null;
  for (let cz = 0; cz < m.h; cz++)
    for (let cx = 0; cx < m.w; cx++) {
      const x = (cx + 0.5) * S,
        z = (cz + 0.5) * S,
        kind = m.kind(cx, cz);
      if ((kind !== 'floor' && kind !== 'outdoor') || taken.has(podKey(cx, cz)) || cellSolid(w, cx, cz) || FX[fxAt(w, x, z)]?.dps) continue;
      if (away(cx, cz, m.spawn.x, m.spawn.z) < KEPT.fromStart || away(cx, cz, w.player.x, w.player.z) < KEPT.fromYou) continue;
      const d = (cx - bx) ** 2 + (cz - bz) ** 2 + (near[cz * m.w + cx] < 0 ? 1e4 : 0);
      if (!best || d < best.d) best = { d, x, z };
    }
  if (!best) return false;
  w.kept = { x: best.x, z: best.z, gun: body.gun, ammo: { ...body.ammo } };
  return true;
}
/** the kept body is down for good: some of what it died with is yours again */
export function keptFell(w, e) {
  emit(w, 'kept_fell', { x: e.x, z: e.z });
  let gave = 0;
  for (const [type, n] of Object.entries(e.kept.ammo))
    for (let left = n * KEPT.give; left > 0 && gave < 2; left -= 6) {
      const x = e.x + (gave ? 0.5 : 0);
      w.pickups.push({ id: w.nextId++, kind: 'ammo_' + type, x, z: e.z, y: floorAt(w, x, e.z), drop: true });
      gave++;
    }
  if (!gave) w.pickups.push({ id: w.nextId++, kind: 'health_small', x: e.x, z: e.z, y: floorAt(w, e.x, e.z), drop: true });
}
