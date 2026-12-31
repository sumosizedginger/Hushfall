// THE LAW OF THE BELL (the owner, 2026-12-22, 2026-12-24 and 2026-12-25).
//   IT TOLLS every ten seconds from the moment the player arrives, as long as there is a pod for it to open. Its light rolls out over the level, and every shut pod
//   it touches GLOWS for about three seconds: shot while it glows, what falls out is hurt and dazed; shot in the DARK, it lands whole, comes for you, and the nearest
//   pod in sight of it starts to shake as well (`wakes`).
//   AND A TOLL OPENS THREE (`push`), on every difficulty, IN THE ROOM YOU ARE IN and in no other (podroom.js): "PODS NEED TO OPEN to pressure the player, but only in the
//   room they are in" (the owner, 2026-12-28, in front of three shut pods that waited for a key and let every toll go by). Those you can see come first, the nearest
//   before the others. Those that wait for a key are left for it as long as there is another; after that they come too if you can SEE them, and those that guard a door last of
//   all: no pod hangs shut before your eyes while the bell strikes, and what is round the corner is still there for the key. (Not a `sealed` one: that is the key's alone.)
//   It does NOT count who is on you already ("if a person runs around and tries to train the mobs in order to get as many lined up as they can they should be able to": the
//   owner, 2026-12-28; until then it opened fewer the more were awake, mostly one, and none at all in a crowd). Each shakes for
//   as long as it glows, and then whoever is in it climbs out and comes for you. ("It is too simple to just sit back and shoot them
//   before they open, there's nothing pushing you": the owner, 2026-12-25, after five levels where a toll opened nothing.) No waves: a pod
//   opens once and is never refilled, and only one that could walk to you (`reach`), so whoever stands still empties the room and not the level.
//   THE BELL YOU HEAR IS PODS OPENING ("does the bell only ring if there are pods available? That works if that is the case", and when it was not: "your bell seems very
//   inconsistent": the owner, 2026-12-28; the tolls that opened pods were a hum nobody heard in a fight, and those that opened none were heard as well). A beat with
//   nothing left to open
//   is silent and unseen: the count goes on, the bronze hangs still. And whoever wakes a pod by walking under it, or the guards of a door with their key, hears it strike
//   too (`tell`).
//   IT RINGS, much louder, for two reasons and no other: the player TOOK a key or a new weapon (`taken`), or SHOT the bell (`shot`; never while it still
//   swings from the ring before, `rest`; then a shot only clanks). A ring opens pods: those that WAIT for that key or that weapon (`waits` in the map), or else the nearest
//   in the room.
//   And once as the player arrives, for one pod in plain sight: that ring is the lesson.
//   A mod for a gun is no gun and no key: it rings nothing. And a bell may keep QUIET (`bell: { quiet: true }` in the map, the lighthouse): no toll and no ring of
//   arrival until something has been taken or it has been shot; from then on it is the bell of every other level.
//   One that GUARDS (`guards`) hangs by the door its key is for: no ring opens it. It opens when the player brings the key there (`guard`), so the last door is fought for,
//   or for a toll while the player has no key, when all else in that room is open.
// A POD OPENS for a toll or a ring, for a shot, and by itself when the player walks right under it (`feel`): it shakes first. It opens once and is never refilled. Pods open on
// the beat of the fight music.
// THE KEPT: where the player died last, the Vael hang the body; the next try finds it there, in a pod like the others, with the gun it died holding.
// (Where they hang on one line, `strung`, a shot shakes its neighbours open as well.)
// Lazy state: `w.bell`, `w.pods`, `w.kept`; a map without a `bell` has none of them and is what it always was.
import { ENEMIES, FX, PLAYER, WEAPONS } from './defs.js';
import { blockedCircle, cellSolid, emit, hasLOS, moveClear, stepOutOfProp, tryMove } from './simcore.js';
import { spawnEnemy, wakeEnemy } from './world.js';
import { deepAt, floorAt, fxAt, groundAt } from './terrain.js';
import { distanceField } from './nav.js';
import { flyingPod, popPod } from './castoff.js';
import { freePod, linePod } from './freight.js';
import { makeHeavy } from './heavy.js';
import { isRiding } from './lift.js';
import { POD_LOOK, inPod, mapPods, podFrom, podKey } from './pods.js';
import { roomAt } from './podroom.js';
import { seesPod } from './podsight.js';
import * as DM from './dmath.js';
import { dropFrom } from './tumble.js';

export const LAW = {
  beat: 60 / 126, // seconds: the harbour's battle music
  tremble: 3, // beats a pod shakes before it opens
  many: [6, 2], // a ring for so many pods or more opens one every so many beats, not every beat: each can be seen coming
  arrive: 2, // seconds into the level: the first ring
  toll: (21 * 60) / 126, // seconds from any ring to the next toll: 21 beats, ten seconds
  glow: { easy: 3.4, normal: 3, hard: 2.4 }, // seconds a pod glows once the light has reached it
  wakes: 1, // how many neighbours a pod shot in the dark wakes, and how near they have to hang
  wake: 11,
  feel: 4.2, // metres: whoever comes this close, in its sight, wakes it,
  feels: 5, // one at a time, so many seconds apart: a door with six of them behind it is a fight and not a wall,
  guard: 13, // and whoever guards a door sees the key in your hand from so far, one every so many seconds, in a fight or not,
  guards: 1.4,
  taken: { easy: 5, normal: 3, hard: 4 }, // how many pods a ring opens: for something taken (Easy opens more: its blows are the lightest),
  shot: { easy: 2, normal: 2, hard: 3 }, // and for a shot
  rest: 9, // seconds it swings after any ring: until it hangs still a shot cannot ring it again
  push: { easy: 3, normal: 3, hard: 3 }, // how many a toll opens, whoever is on the player already (the difficulties differ in how hard a blow is. With five the first
  // yard was empty after one toll and the bell had nothing left to say, and on Hard the robot died in seven of twelve runs of level 2),
  reach: 44, // metres on foot from the player: none further off, however wide the yard,
  view: 30, // but for one in sight and so near as the crow flies (the galleries of level 4: he takes the long way round, and he comes),
  shakes: { easy: 6, normal: 5, hard: 4 }, // and the beats each shakes first. It glows all that time, so a shot at a shaking one is always the good shot
  spare: 2, // seconds between a strike of the clock and one for a single pod: never two on top of each other
  wait: 6, // seconds the clock holds its strike back while no pod it would open is in sight: it strikes as one comes into view, or then, seen or not,
  unseen: 20, // but for the unseen only if one is this near on foot, and round the corner at once. Further off it waits until she sees one, however long that takes
  lead: 1.8, // seconds it leans back before a toll: whoever looks up sees it coming
  ring: { start: 14, speed: 30 }, // its light rolls out from the tower (bellring.js): a pod stirs when the light touches it, and opens after that
  strung: 4.6, // metres along the line that a shot shakes
  dark: 0.5, // the light while it rings, and for how long
  darkFor: 1.6,
  pop: 0.6, // beats between the creatures of one cluster
  hurt: 0.5, // the share of its life a creature shot out of a glowing pod has
  daze: 1.6, // and the seconds it does not know where it is
  // an elite (poise 3 and over) keeps more of it, and is slow instead of dazed: a dazed one has no plate, and three rounds of a carbine did for a Warden-Graft the
  // moment he was out (the owner, 2026-12-29: "I shot this big guy 1 time with the carbine and he died?")
  big: { hurt: 0.75, slow: 0.5, t: 0.9 },
};
/**
 * THE FLASH (the owner, 2026-12-26: "have the room light up with a pulse and all the pods open, make it a scramble"). On a map that says so (`bell.flash`: a key -> the
 * room it lies in, in cells) taking the key draws the light of the room together into it, and lets it go: every pod still shut in that room opens as it passes.
 */
export const FLASH = {
  charge: 4, // beats from the hand on the key to the flash: the pods shake and burn, and every one of them is weak: that long you have
  speed: 26, // metres a second, outwards from the key
  life: 1.3, // seconds the ring of it is seen
  // and it burns: whoever it lets out has this share of its life left, and stands dazed for a moment. A whole room at once, and it goes down like wheat
  hurt: { easy: 0.45, normal: 0.35, hard: 0.3 },
  daze: { easy: 1.2, normal: 1.5, hard: 1.7 },
  from: 16, // metres: where the light starts to draw together
};
/**
 * EACH KEY HAS ITS OWN ANSWER (the owner, 2026-12-27: by level 5 a player knows what a key does). Level 1's rings and wakes its pods, level 2's flashes the room, level 5's
 * opens
 * a pod that carries you. Two more, said in the map:
 *   `bell.late`: a key -> the room it lies in, in cells. The bell does NOT ring. The light falls, the tolls stop, nothing moves; and it rings the moment the player
 *   steps out of that room with the key, and not before: what waits for it hangs in the next room, and no pod opens in a room the player is not in.
 *   `bell.dusk`: the keys that take the light with them: it rings as ever, and the level stays dark for `time` seconds. Whoever comes glows.
 */
export const ANSWER = { late: 0.62, time: 26, dusk: 0.1 };
export const KEPT = {
  fromStart: 6, // cells from where a level begins: never in the player's face
  fromYou: 3, // cells from where the player stands when it is hung (a checkpoint)
  fan: [-0.13, 0, 0.13], // a shotgun's spread, and the share of a shot's damage each part does
  share: 0.5,
  give: 0.5, // the share of its ammunition it gives back, two boxes at most
};

const state = (w) => (w.bell?.tolls === undefined ? (w.bell = { last: -99, rang: -99, rings: 0, tolls: 0, dark: null, lean: null, ...w.bell }) : w.bell);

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
export const isShut = shut;
/** how many pods a level hangs, and how many of them are still shut (those under the cistern's water too: it only ever drains). Read by the menus */
export function podCount(w) {
  const all = w.map.bell ? podsOf(w) : [];
  return { of: all.length, left: all.filter((q) => shut(w, q)).length };
}
/** how many creatures the level holds in all: those who stand or stood in it, those still in a pod, those still in the ice. It does not climb as the pods open */
export function allFoes(w) {
  const inPods = w.map.bell ? podsOf(w).reduce((n, q) => n + (q.kept && !shut(w, q) ? 0 : Math.max(0, q.n - (w.pods?.[q.key]?.out ?? 0))), 0) : 0,
    iced = w.map.props.filter((p, i) => p.iced && !w.smash?.gone.includes(i)).length;
  const kills = w.ride?.kills0 ?? w.stats.kills; // (what the bell throws at the boat is counted by itself: castoff.js `killsShown`)
  return Math.max(kills, w.stats.total.enemies + inPods + iced); // (a Sexton's dead can be killed twice)
}
const still = (w, q) => !w.pods?.[q.key];

/** the shut pods a creature could walk to the player from, `within` metres on foot, the nearest first (not those that wait for a key, but for `all`) */
export function nearPods(w, within = Infinity, all = false) {
  const S = w.map.cell,
    W = w.map.w,
    d = distanceField(w, Math.floor(w.player.x / S), Math.floor(w.player.z / S)),
    // (one that hangs out over an edge is climbed out of at the edge, `home`: the walk starts there and not in the air)
    // (who flies out of a float does not walk: he comes when he sees you)
    fly = (q) => (seesPod(w, q) ? Math.hypot(q.x - w.player.x, q.z - w.player.z) / S : -1),
    far = (q) => (q.look === 'float' ? fly(q) : d[Math.floor((q.home?.[1] ?? q.z) / S) * W + Math.floor((q.home?.[0] ?? q.x) / S)]);
  return podsOf(w)
    .filter((q) => (all ? !q.sealed : !q.waits) && still(w, q) && !sunk(w, q) && far(q) >= 0 && far(q) * S <= within)
    .sort((a, b) => far(a) - far(b) || (a.key < b.key ? -1 : 1));
}

/** seconds until the light of a ring reaches a place */
export const reaches = (t, x, y, z) => (t ? Math.max(0, Math.hypot(x - t.x, y - t.y, z - t.z) - LAW.ring.start) / LAW.ring.speed : 0);

/** how brightly a shut pod glows, 0..1: from the moment the light of the last toll or ring touches it. While it is above 0 the pod is weak */
export function litK(w, q) {
  if (!w.bell || q.sealed) return 0;
  if (w.pods?.[q.key]?.flash || w.pods?.[q.key]?.lit) return shut(w, q) && w.time >= w.pods[q.key].stir ? 1 : 0;
  if (w.bell.dull) return 0;
  const t = w.time - w.bell.last - reaches(w.map.targets[0], q.x, q.y, q.z),
    all = LAW.glow[w.difficulty];
  return t < 0 || t >= all ? 0 : Math.min(1, 0.2 + t * 5, (all - t) / 0.6);
}

/** is a pod in this room? `room`: roomAt */
const isIn = (w, room, q) => room[Math.floor((q.home?.[1] ?? q.z) / w.map.cell) * w.map.w + Math.floor((q.home?.[0] ?? q.x) / w.map.cell)] === 1;
const hereOf = (w) => roomAt(w.map, Math.floor(w.player.x / w.map.cell), Math.floor(w.player.z / w.map.cell));
/** the shut pods of the room the player is in, the nearest first (`all`: those too that wait for a key) */
export function roomPods(w, within = Infinity, all = false) {
  const near = nearPods(w, within, all),
    room = near.length ? hereOf(w) : null;
  return near.filter((q) => isIn(w, room, q));
}
/** the pods the next toll opens, all of them in the player's room: the free ones, those in sight first; or, in sight, those that wait for a key; or those that guard its door */
export function nextPods(w) {
  if (w.freight || w.ride || isRiding(w)) return [];
  const here = roomPods(w, LAW.reach, true),
    far = roomPods(w, Infinity, true).filter((q) => !here.includes(q) && Math.hypot(q.x - w.player.x, q.z - w.player.z) < LAW.view),
    seen = [...here, ...far].filter((q) => seesPod(w, q)),
    has = (q) => w.player.keys.includes(q.waits) || w.player.weapons.includes(q.waits), // (what it waited for has been taken: it waits no longer)
    round = roomPods(w, LAW.unseen, true).filter((q) => !seen.includes(q)), // (not in sight, but round the corner at once)
    free = [...seen, ...round].filter((q) => !q.waits || (has(q) && !q.guards)),
    list = [free, seen.filter((q) => q.waits && !q.guards), seen.filter((q) => q.guards)].find((l) => l.length) ?? [];
  // (with the key in her hand those at its door come to meet her as well, `guard`: one of them a strike is enough)
  return list.slice(0, list[0]?.guards && has(list[0]) ? 1 : LAW.push[w.difficulty]);
}
/** is there one in this room that a toll will open as soon as she sees it? Then the clock waits for that, and has not struck for nothing */
const laterPods = (w) => !w.freight && !w.ride && !isRiding(w) && roomPods(w, LAW.reach).length > 0;
/**
 * the toll: its light goes over the pods, and the nearest shakes and opens. Not while something carries the player: there is nobody to walk to.
 * ONE THAT OPENS NOTHING IS NONE (`dull`; "I felt like there were times it was going off and pods were not opening": the owner, 2026-12-28): the clock counts it, and
 * nobody hears or sees it. Where the bell strikes, somebody is coming
 */
function toll(w) {
  const b = state(w),
    t = w.map.targets[0],
    next = nextPods(w);
  b.dull = !next.length;
  b.last = w.time;
  b.tolls++;
  b.lean = null;
  if (b.dull) return;
  if (t) Object.assign(w.targets[t.id], { toll: w.time, soft: true, dull: false });
  emit(w, 'bell_beat', { n: b.tolls, pods: next.length, ...(t ? { id: t.id, x: t.x, y: t.y, z: t.z } : {}) });
  next.forEach((q, i) => {
    const lit = reaches(t, q.x, q.y, q.z);
    stirPod(w, q, w.time + lit, w.time + (Math.ceil(lit / LAW.beat) + LAW.shakes[w.difficulty] + i) * LAW.beat);
    w.pods[q.key].lit = true; // (the last of three shakes longer than the light of a toll lasts: it glows until it opens)
  });
}
/** a pod opens and it was not the clock: the bell strikes for it all the same. (No light rolls out over the others: they stay shut) */
function tell(w) {
  const t = w.map.targets[0];
  if (t) Object.assign(w.targets[t.id], { toll: w.time, soft: true, dull: true });
  emit(w, 'bell_beat', { pods: 1, ...(t ? { id: t.id, x: t.x, y: t.y, z: t.z } : {}) });
}
/** the hand of the auctioneer's clock was struck down to nothing (lotclock.js): the bell tolls now, not when it is due */
export const tollNow = (w) => toll(w);
/** a pod is woken: it shakes from `stir` on and opens at `due` */
function stirPod(w, q, stir, due) {
  (w.pods ??= {})[q.key] = { stir, due, open: null, out: 0 };
  emit(w, 'pod_stir', { x: q.x, z: q.z, look: q.look, ...(q.out ? { key: q.key } : {}) });
}

/** every pod the flash of this key opens: its own, and whatever else is still shut in the room */
function inRoom(w, key) {
  const r = w.map.bell.flash?.[key],
    S = w.map.cell;
  if (!r) return [];
  return podsOf(w).filter(
    (q) => shut(w, q) && !q.guards && (q.waits ? q.waits === key : q.x >= r[0] * S && q.z >= r[1] * S && q.x < (r[2] + 1) * S && q.z < (r[3] + 1) * S),
  );
}
/** the room draws its light into (x, y, z), and lets it go */
function flashRoom(w, list, x, y, z) {
  const at = w.time + FLASH.charge * LAW.beat;
  w.bell.flash = { from: w.time, at, x, y, z };
  emit(w, 'room_charge', { x, y, z, pods: list.length });
  for (const q of list) {
    const due = at + Math.hypot(q.x - x, q.z - z) / FLASH.speed;
    stirPod(w, q, w.time, Math.min(due, w.pods?.[q.key]?.due ?? due));
    w.pods[q.key].flash = true;
  }
}
/** a key the bell does not answer yet: the light falls, and nothing else */
function holdBreath(w, key) {
  const b = state(w);
  b.held = { key };
  b.lean = null;
  if (b.dark === null) b.was = w.ambient ?? null;
  b.dark = w.time + 1; // (and on for as long as it is held: updateBell)
  w.ambient = ANSWER.late * (b.was ?? w.map.atmosphere?.ambient ?? 1);
}
/** the bell rings: `why` is 'arrive', 'taken' (`key`: which key) or 'shot' */
export function ringBell(w, why, key = null) {
  const b = state(w),
    t = w.map.targets[0],
    p = w.player,
    room = key ? inRoom(w, key) : [],
    mine = key ? podsOf(w).filter((q) => q.waits === key && !q.guards) : [],
    here = mine.length ? hereOf(w) : null,
    left = mine.filter((q) => still(w, q) && isIn(w, here, q)), // (in the player's room and no other: the rest come for a toll, once the player is in theirs)
    // (tolls have opened some of them: whoever else is shut in the room makes up the number)
    own = mine.length ? [...left, ...roomPods(w).slice(0, Math.max(0, LAW.taken[w.difficulty] - left.length))] : left,
    pods = room.length
      ? room
      : own.length
        ? own.sort((a, c) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(c.x - p.x, c.z - p.z) || (a.key < c.key ? -1 : 1))
        : why === 'arrive'
          ? mapPods(w.map).filter((q) => q.key === podKey(...w.map.bell.first) && still(w, q))
          : roomPods(w).slice(0, LAW[why][w.difficulty] + (w.map.bell.more?.[w.difficulty] ?? 0));
  // something was taken where nothing is left to open: the ring is owed, and comes when the player steps into a room that has some
  const near = pods.length || why !== 'taken' ? pods : nextPods(w);
  if (why === 'taken' && !near.length) {
    b.taken = true;
    b.owed = key;
    return;
  }
  delete b.owed;
  b.last = b.rang = w.time;
  b.dull = false;
  b.rings++;
  b.lean = null;
  if (why !== 'arrive') b[why] = true; // (a trigger's `rang:taken` reads it)
  if (b.dark === null) b.was = w.ambient ?? null;
  const whole = b.was ?? w.map.atmosphere?.ambient ?? 1,
    dusk = !!key && !!w.map.bell.dusk?.includes(key);
  if (dusk) b.dusk = w.time + ANSWER.time;
  const long = w.time < (b.dusk ?? 0); // (a ring inside the dark a key left does not end it)
  b.dark = long ? b.dusk : w.time + LAW.darkFor;
  w.ambient = (long ? ANSWER.dusk : LAW.dark) * whole;
  if (t) Object.assign(w.targets[t.id], { toll: w.time, soft: false, dull: false });
  emit(w, 'bell_toll', { why, pods: near.length, ...(t ? { id: t.id, x: t.x, y: t.y, z: t.z } : {}) });
  emit(w, 'shake', { amount: 0.6 });
  if (t) for (const e of w.enemies) if (e.state === 'idle') e.yaw = DM.atan2(t.x - e.x, t.z - e.z);
  if (room.length) {
    b.dark = w.time + FLASH.charge * LAW.beat; // dark until it goes off
    return flashRoom(w, room, p.x, p.y + 1, p.z);
  }
  near.forEach((q, i) => {
    const lit = reaches(t, q.x, q.y, q.z), // the light touches it, it shakes for a beat at least, and it opens on a beat
      beats = Math.max(LAW.tremble + i * (near.length >= LAW.many[0] ? LAW.many[1] : 1), Math.ceil(lit / LAW.beat) + 1);
    stirPod(w, q, w.time + lit, w.time + beats * LAW.beat);
    w.pods[q.key].lit = true; // (the sixth of a crowd opens long after the light of the ring has gone: it glows until then)
  });
}

/** one creature drops out of a pod; `weak`: hurt and dazed */
/** what came down on the player's own head comes down beside it: in front, or as near to that as there is room */
function landClear(w, e) {
  const p = w.player,
    r = ENEMIES[e.kind].radius,
    need = r + PLAYER.radius + 0.9;
  if (Math.hypot(e.x - p.x, e.z - p.z) >= need) return;
  for (const turn of [0, 0.7, -0.7, 1.5, -1.5, 2.3, -2.3, 3.14]) {
    const x = p.x - DM.sin(p.yaw + turn) * need,
      z = p.z - DM.cos(p.yaw + turn) * need;
    if (blockedCircle(w, x, z, r, e) || !moveClear(w, p.x, p.z, x, z, r)) continue;
    e.x = x;
    e.z = z;
    e.y = groundAt(w, x, z, r);
    return;
  }
}
function hatch(w, q, i, weak, shot = false) {
  const p = w.player,
    a = i * 2.4,
    [hx, hz] = (!shot && q.home) || [q.x, q.z], // (out over a drop: whoever climbs out steps back on to the edge)
    e = spawnEnemy(w, q.hatch, hx, hz, DM.atan2(p.x - hx, p.z - hz));
  if (i) tryMove(w, e, 0.8 * DM.cos(a), 0.8 * DM.sin(a), ENEMIES[e.kind].radius);
  stepOutOfProp(w, e);
  landClear(w, e);
  const him = POD_LOOK[q.hatch] === 'heavy'; // (level 7 binds others in iron too)
  e.group = him ? 'heavy' : 'pods';
  if (him) makeHeavy(w, e);
  e.hunt = true;
  if (q.kept) {
    e.variant = 'kept';
    e.kept = { gun: w.kept.gun, ammo: { ...w.kept.ammo } };
  }
  w.stats.total.enemies++;
  emit(w, 'enemy_spawn', { id: e.id, kind: e.kind, x: e.x, z: e.z });
  wakeEnemy(w, e, false, true);
  if (shot && q.out) dropFrom(e, q.y - 0.9 * i); // and whoever is shot out of it does not (tumble.js)
  if (w.pods?.[q.key]?.flash && !weak && !q.sealed) {
    e.hp *= FLASH.hurt[w.difficulty];
    e.stunT = Math.max(e.stunT || 0, FLASH.daze[w.difficulty]);
  }
  if (weak) {
    const big = (ENEMIES[e.kind].poise ?? 1) >= 3;
    e.hp *= big ? LAW.big.hurt : LAW.hurt;
    if (big) Object.assign(e, { slowK: LAW.big.slow, slowT: LAW.big.t });
    else e.stunT = Math.max(e.stunT || 0, LAW.daze);
  }
}
function open(w, q, shot = false) {
  const s = ((w.pods ??= {})[q.key] ??= { stir: w.time, due: w.time, open: null, out: 0 });
  s.open = w.time;
  s.due = w.time;
  if (shot) s.shot = true;
  emit(w, 'pod_burst', { x: q.x, z: q.z, look: q.look, ...(q.out ? { key: q.key } : {}), ...(shot ? { shot: true } : {}) });
  if (q.kept) emit(w, 'kept_rise', { x: q.x, z: q.z });
}

/** a shot reached a shut pod: it splits now, and all of it falls out at once, `weak` if the pod was glowing */
export function shootPod(w, q, weak = litK(w, q) > 0) {
  if (w.freight) return freePod(w, q); // one of the line's (freight.js)
  if (q.t0 !== undefined) return popPod(w, q); // one the bell has thrown (castoff.js)
  if (!shut(w, q)) return;
  if (q.sealed) return emit(w, 'pod_clank', { x: q.x, y: q.y, z: q.z });
  open(w, q, true);
  const s = w.pods[q.key];
  for (; s.out < q.n; s.out++) hatch(w, q, s.out, weak, true);
  if (!weak && !q.strung) {
    const far = (o) => Math.hypot(o.x - q.x, o.z - q.z),
      here = hereOf(w); // (whoever shoots one through a window has that one, and not its neighbours in there)
    podsOf(w)
      .filter(
        (o) =>
          (!o.waits || (q.out && o.waits === q.waits)) && !o.strung && still(w, o) && far(o) < LAW.wake && hasLOS(w, q.x, q.z, o.x, o.z) && isIn(w, here, o),
      )
      .sort((a, b) => far(a) - far(b) || (a.key < b.key ? -1 : 1))
      .slice(0, LAW.wakes)
      .forEach((o, i) => stirPod(w, o, w.time, w.time + (LAW.tremble + i) * LAW.beat));
  }
  // where the room flashes, the string does not go one by one: whoever starts on it from the balcony has the whole hall awake as well
  const room = q.strung && q.waits ? inRoom(w, q.waits) : [];
  if (room.length) return room.some((o) => o.strung && !w.pods?.[o.key]?.flash) ? flashRoom(w, room, q.x, q.y, q.z) : undefined;
  if (q.strung)
    podsOf(w)
      .filter((o) => o.strung && still(w, o) && Math.hypot(o.x - q.x, o.z - q.z) < LAW.strung)
      .forEach((o, i) => {
        stirPod(w, o, w.time, w.time + (LAW.tremble + i) * LAW.beat);
      });
}
/** (a float lies on it) it hangs under water nobody can wade (the cistern, before its plug is pulled): out of reach of everything */
const sunk = (w, q) => q.look !== 'float' && deepAt(w, Math.floor(q.x / w.map.cell), Math.floor(q.z / w.map.cell));
/** the shut pod a point is inside of, or null (nothing at all on a map without a bell) */
export function podAt(w, x, y, z) {
  if (w.freight) return linePod(w, x, y, z);
  if (w.ride) {
    const q = flyingPod(w, x, y, z);
    if (q) return q;
  }
  if (w.map.bell) for (const q of podsOf(w)) if (inPod(q, x, y, z) && shut(w, q) && !sunk(w, q)) return q;
  return null;
}
/** a blast opens every shut pod it touches */
export function blastPods(w, x, y, z, r) {
  if (w.freight) {
    for (let q; (q = linePod(w, x, y, z, 0.2 + r * 0.25));) freePod(w, q);
    return;
  }
  if (w.ride) for (const q of w.ride.pods) if (!q.down && Math.hypot(x - q.x, y - q.y, z - q.z) < 1.2 + r * 0.5) popPod(w, q);
  if (w.map.bell)
    for (const q of podsOf(w)) if (shut(w, q) && !q.sealed && !sunk(w, q) && Math.hypot(x - q.x, (y - q.y) / q.tall, z - q.z) < q.r + r * 0.35) shootPod(w, q);
}
/** the light goes on over them (wings.js): every shut pod that `hit` says bursts, whole and awake */
export function burstPods(w, hit) {
  for (const q of podsOf(w))
    if (shut(w, q) && !q.sealed && !sunk(w, q) && hit(q)) {
      open(w, q);
      for (const s = w.pods[q.key]; s.out < q.n; s.out++) hatch(w, q, s.out, false);
    }
}
/**
 * THE HOUSE ANSWERS (wings.js, the last fuse of level 7): the one ring that opens pods in every room, because the whole house hears it: she has put the station on the air.
 * None of its doors is locked by then. The nearest first, two a beat, so that they come as a crowd and not as a wall
 */
export function wakeHouse(w, only = null) {
  const p = w.player,
    b = state(w),
    t = w.map.targets[0],
    far = (q) => Math.hypot(q.x - p.x, q.z - p.z),
    all = podsOf(w).filter((q) => still(w, q) && !sunk(w, q) && (!only || q.waits === only)); // (`only`: a broken bell wakes those of its flight, choir.js)
  if (!all.length) return;
  all.sort((a, c) => far(a) - far(c) || (a.key < c.key ? -1 : 1));
  b.last = b.rang = w.time;
  b.dull = false;
  b.rings++;
  b.lean = null;
  if (b.dark === null) b.was = w.ambient ?? null;
  b.dark = w.time + LAW.darkFor;
  w.ambient = LAW.dark * (b.was ?? w.map.atmosphere?.ambient ?? 1);
  if (t) Object.assign(w.targets[t.id], { toll: w.time, soft: false, dull: false });
  emit(w, 'bell_toll', { why: 'taken', pods: all.length, ...(t ? { id: t.id, x: t.x, y: t.y, z: t.z } : {}) });
  all.forEach((q, i) => {
    stirPod(w, q, w.time, w.time + (LAW.tremble + i * 0.5) * LAW.beat);
    w.pods[q.key].lit = true;
  });
}
/** something heavy comes down through them (falls.js, topple.js): every shut pod that `hit` says is torn open, and who was in it is out, awake and hurt */
export function tearPods(w, hit) {
  if (w.map.bell && !w.freight && !w.ride) for (const q of podsOf(w)) if (shut(w, q) && !q.sealed && !sunk(w, q) && hit(q)) shootPod(w, q, true);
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
  if (b.dark !== null && w.time >= b.dark && !b.held) {
    w.ambient = b.was ?? w.map.atmosphere?.ambient ?? 1;
    b.dark = null;
  }
  if (b.flash && !b.flash.gone && w.time >= b.flash.at) {
    b.flash.gone = true;
    emit(w, 'room_flash', { x: b.flash.x, y: b.flash.y, z: b.flash.z });
    emit(w, 'shake', { amount: 1.1 });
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
  const got = w.events.find(
    (e) => e.tick === w.tick && ((e.type === 'weapon_pickup' && !e.kind.startsWith('mod_')) || (e.type === 'pickup' && e.kind.startsWith('key_'))),
  );
  if (b.held) {
    const [x0, z0, x1, z1] = w.map.bell.late[b.held.key],
      S = w.map.cell,
      { x, z } = w.player,
      inside = x >= x0 * S && z >= z0 * S && x < (x1 + 1) * S && z < (z1 + 1) * S;
    if (inside) return void (b.dark = w.time + 1);
    const { key } = b.held;
    delete b.held;
    return ringBell(w, 'taken', key);
  }
  // she has stepped down with the key the sea was waiting for (springtide.js `meet`): whoever waits for that key in this room comes now, the nearest first, and so does it
  if (w.turn?.key === 2 && !b.sea) {
    b.sea = true;
    const here = hereOf(w),
      p = w.player,
      all = podsOf(w)
        .filter((q) => q.waits === w.map.tide.turn.key && !q.guards && still(w, q) && isIn(w, here, q))
        .sort((a, c) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(c.x - p.x, c.z - p.z) || (a.key < c.key ? -1 : 1));
    if (all.length) tell(w);
    all.forEach((q, i) => stirPod(w, q, w.time, w.time + (LAW.tremble + i * 0.6) * LAW.beat));
  }
  if (b.owed && !got && w.tick % 12 === 0 && w.time >= b.last + LAW.spare && nextPods(w).length) return ringBell(w, 'taken', b.owed);
  // (a bell that is quiet can be shot awake; one that is about to strike of itself waits for that)
  const shot = (b.rings > 0 || w.map.bell.quiet) && w.time - b.rang >= LAW.rest && w.events.some((e) => e.tick === w.tick && e.type === 'bell_clank');
  if (b.rings === 0 && !got && !shot) {
    if (w.time >= LAW.arrive && !w.map.bell.quiet) ringBell(w, 'arrive'); // (`quiet`: it says nothing until something is taken)
    return;
  }
  // whoever walks right under one wakes it (not while the bell has just struck, or is about to: that strike takes this pod first)
  const p = w.player;
  // (a clock that waits for her to see one is not about to strike: a guard at his door does not wait with it)
  const waiting = b.lean === null && w.time >= b.last + LAW.toll;
  const apart = w.time >= b.last + LAW.spare && (w.time < b.last + LAW.toll - LAW.spare || waiting);
  if (w.tick % 6 === 0 && apart && w.time >= (b.felt ?? -99) + LAW.feels) {
    const q = podsOf(w).find(
      (o) => !o.waits && Math.hypot(o.x - p.x, o.z - p.z) < LAW.feel && still(w, o) && !sunk(w, o) && hasLOS(w, p.x, p.z, o.x, o.z) && isIn(w, hereOf(w), o),
    );
    if (q) {
      b.felt = w.time;
      tell(w);
      stirPod(w, q, w.time, w.time + LAW.tremble * LAW.beat);
    }
  }
  const first = w.time >= (b.met ?? -99) + LAW.feels; // the first who guards a door: the bell strikes for him, and for those who come after him
  if (w.tick % 6 === 0 && (first ? apart : w.time >= b.met + LAW.guards) && !isRiding(w)) {
    const has = (o) => p.keys.includes(o.waits) || p.weapons.includes(o.waits),
      far = (o) => Math.hypot(o.x - p.x, o.z - p.z),
      q = podsOf(w)
        .filter((o) => o.guards && still(w, o) && has(o) && far(o) < LAW.guard && !sunk(w, o) && seesPod(w, o) && isIn(w, hereOf(w), o))
        .sort((a, c) => far(a) - far(c))[0];
    if (q) {
      if (first) tell(w);
      b.met = w.time;
      stirPod(w, q, w.time, w.time + LAW.tremble * LAW.beat);
    }
  }
  if (got) {
    const what = got.kind.replace(/^(key|weapon)_/, '');
    return w.map.bell.late?.[what] ? holdBreath(w, what) : ringBell(w, 'taken', what);
  }
  if (shot) return ringBell(w, 'shot');
  // the last of them is dead and there is nothing left to open: the music is over (the audio engine reads `hushed`), the bell goes on
  if (!w.hushed && w.stats.kills > 0 && w.enemies.every((e) => e.state === 'dead') && podsOf(w).every((q) => !shut(w, q))) w.hushed = true;
  const due = b.last + LAW.toll;
  if (b.lean === null && w.tick % 6 === 0 && w.time >= due - LAW.lead) {
    const next = nextPods(w);
    if (!next.length && !laterPods(w)) return void (w.time >= due && toll(w));
    // (heard and not seen it is a noise: it waits for her to come round the corner, and for those round it not for ever)
    if (next.length && (w.time >= due + LAW.wait - LAW.lead || next.some((q) => seesPod(w, q)))) b.lean = w.time;
  }
  if (b.lean !== null && w.time >= due && w.time >= b.lean + LAW.lead - 0.1) {
    if (nextPods(w).length || !laterPods(w)) toll(w);
    else b.lean = null; // she turned back: it waits
  }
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
