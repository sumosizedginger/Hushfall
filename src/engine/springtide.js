// THE TIDE THAT TURNS (the Ferry Terminal, level 6; the owner's yes of 2026-12-29). The low quay lies dry until somebody takes the gun at the far end of it. From then on
// the sea comes and goes on a clock, and whoever it finds down there, it takes: a creature drowns, the player is carried to the nearest steps with a bruise.
// A ship's horn says so ten seconds before the first wet stone. The winch at the end makes the sea hurry, and lets go of the floating stage, which rides up on it.
// A map says `tide: { levels: [[0, low], [dry, low], [.., high], [.., high], [.., low]], loop, rect, turn: { by: 'weapon_carbine', from, steps: [[x, z], ...], winch, stage } }`:
//   by      the pickup that starts it       from   the second of the clock it starts at (so the first dry time is a short one)
//   steps   cells just over high water, where the sea puts the player down
//   winch   the id of a switch               stage  the id of the sector that floats once the winch has been pulled
//   aboard  [x0, z0, x1, z1], cells: once pulled for, the sea stays in until she stands there         key    a key that calls it (optional)
// Plain data: w.turn = { at: the tick the clock says 0, horn?: the last round it blew in, n: how many it has taken, winch?: true, aboard?: true, key?: 1 | 2,
//   you?: [[x, z], ...] what is left of the way }.
// How high the water stands is tide.js (a pure function of the clock), what is too deep to stand in is terrain.js deepAt. No RNG.
import { ENEMIES, STEP, TICK } from './defs.js';
import { emit } from './simcore.js';
import { cellFloor, deepAt, floorAt } from './terrain.js';
import { turned, waterNow } from './tide.js';

export const SPRING = Object.freeze({
  horn: 10, // seconds from the horn to the first wet stone
  hurry: 11, // once the winch is pulled the dry time that is left is never longer than this
  step: 3, // seconds between her first step down with the key and the horn
  stay: 3, // seconds high water lasts when she has the key
  gulp: 0.7, // seconds a creature goes over and over before it is gone
  speed: 9, // metres a second she is carried
  you: 16, // what it costs her, before the difficulty
  float: 0.7, // metres of the stage above the water
  sink: 0.9, // m/s it settles or comes up at when it is let go
});
const turnOf = (map) => map.tide?.turn;
/** seconds of the clock at which the water begins to rise */
export const dryUntil = (map) => map.tide.levels[1][0];
/** where the clock stands inside its round, or null before it runs */
export const roundOf = (w) => (w.turn ? turned(w) % w.map.tide.loop : null);
/** seconds the low floor stays dry from now on: Infinity before the clock runs, 0 while there is water on it */
export function dryFor(w) {
  const t = roundOf(w);
  if (t === null) return Infinity;
  const L = w.map.tide.levels;
  return t < L[1][0] ? L[1][0] - t : t >= L.at(-1)[0] ? w.map.tide.loop - t + L[1][0] : 0;
}
/** seconds until the water is out again (0 = it is) */
export function wetFor(w) {
  return w.turn && dryFor(w) === 0 ? w.map.tide.levels.at(-1)[0] - roundOf(w) : 0;
}
/** set it to second t of the round it is in: the rounds go on being counted, or a horn that has blown would stay silent */
const setClock = (w, t) => (w.turn.at = w.tick - Math.round((Math.floor((turned(w) + 1e-6) / w.map.tide.loop) * w.map.tide.loop + t) / TICK));

function start(w, t) {
  w.turn = { at: w.tick, n: 0 };
  setClock(w, t);
  emit(w, 'tide_turn', {});
}

/**
 * the winch: the sea is on its way at once, and it stays in until she is aboard (the owner's second play, 2026-12-29: 145 of 363 seconds with nobody to shoot, most of
 * them at the top of a stair waiting for the water). Never a jump of the water: only dry time is left out, and a sea that is going out turns round where it stands
 */
function hurry(w) {
  const L = w.map.tide.levels,
    t = roundOf(w),
    level = waterNow(w);
  if (!w.turn.winch) emit(w, 'ship_wakes', {});
  w.turn.winch = true;
  if (w.turn.aboard) return;
  if (within(w, turnOf(w.map).aboard)) w.turn.aboard = true;
  else if (t < L[1][0] - SPRING.hurry) setClock(w, L[1][0] - SPRING.hurry);
  else if (t > L[2][0] + 1 && t <= L[3][0]) setClock(w, L[2][0] + 1);
  else if (t > L[3][0] && level > L[0][1] + 0.01) setClock(w, L[1][0] + ((level - L[1][1]) / (L[2][1] - L[1][1])) * (L[2][0] - L[1][0]));
}
/**
 * the key: from the moment she has it the sea goes out and waits for her; the first time she sets foot on the low floor with it, it comes. Whoever crosses with that key
 * crosses with the horn in her ears and everybody it woke behind her. w.turn.key: 1 = it waits for her, 2 = it has come
 */
function meet(w) {
  const T = turnOf(w.map),
    L = w.map.tide.levels,
    t = roundOf(w),
    soon = L[1][0] - SPRING.horn - SPRING.step;
  if (!T.key || !w.player.keys.includes(T.key)) return;
  // (it has come: it does not stand there long, for whoever was put back on the steps by it has nothing to do but look at it)
  if (w.turn.key === 2) return void (t > L[2][0] + SPRING.stay && t < L[3][0] && setClock(w, L[3][0]));
  w.turn.key ??= 1;
  if (t > L[2][0] && t < L[3][0]) return setClock(w, L[3][0]);
  // (coming in: it turns round where it stands, and goes out)
  if (t > L[1][0] && t <= L[2][0]) return setClock(w, L[4][0] - ((waterNow(w) - L[4][1]) / (L[3][1] - L[4][1])) * (L[4][0] - L[3][0]));
  if (t >= L[1][0] || t < soon || w.turn.horn === Math.floor(turned(w) / w.map.tide.loop)) {
    // (not yet dry, or dry for a good while: if she is down there already, now is the time)
    if (!(t < soon) || !low(w)) return;
  }
  setClock(w, soon);
  if (low(w)) w.turn.key = 2;
}
const cellOf = (w) => [Math.floor(w.player.x / w.map.cell), Math.floor(w.player.z / w.map.cell)];
const within = (w, r) => {
  const [x, z] = cellOf(w);
  return x >= r[0] && z >= r[1] && x <= r[2] && z <= r[3];
};
/** is she on ground the sea will cover? */
const low = (w) => within(w, w.map.tide.rect) && cellFloor(w, ...cellOf(w)) < w.map.tide.levels[2][1];

/** the way the sea takes her: over the drowned floor to the nearest steps, cell by cell, as metres [[x, z], ...] */
export function wayOut(w, x, z) {
  const m = w.map,
    C = m.cell,
    // (as high as it will come: while it is only just deep, the upper steps are still a wall to whoever looks from the water, and there would be no way out)
    high = m.tide.levels[2][1],
    from = [Math.floor(x / C), Math.floor(z / C)],
    goal = new Set(turnOf(m).steps.map((q) => q.join())),
    came = new Map([[from.join(), null]]),
    todo = [from];
  for (const c of todo) {
    if (goal.has(c.join())) {
      const way = [];
      for (let k = c; k; k = came.get(k.join())) way.unshift([(k[0] + 0.5) * C, (k[1] + 0.5) * C]);
      return way.length > 1 ? way.slice(1) : way;
    }
    for (const [i, j] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const n = [c[0] + i, c[1] + j];
      if (came.has(n.join()) || !['floor', 'outdoor'].includes(m.kind(...n)) || cellFloor(w, ...n) > high + STEP) continue; // prettier-ignore
      came.set(n.join(), c);
      todo.push(n);
    }
  }
  return [];
}

/** one tick. `by` = { drown(enemy), her(damage, x, z, what) } (market.js) */
export function updateSpring(w, by) {
  const T = turnOf(w.map);
  if (!T) return;
  const pulled = !!w.switchState[T.winch]?.used;
  if (!w.turn) {
    if (pulled) start(w, dryUntil(w.map) - SPRING.hurry);
    else if (w.map.entities.some((e) => e.kind === T.by) && !w.pickups.some((q) => q.kind === T.by && !q.drop)) start(w, T.from ?? 0);
    else return;
  }
  if (pulled) hurry(w);
  else meet(w);
  const round = Math.floor(turned(w) / w.map.tide.loop),
    dry = dryFor(w);
  if (dry > 0 && dry <= SPRING.horn && w.turn.horn !== round) {
    w.turn.horn = round;
    emit(w, 'tide_horn', { left: dry });
  }
  floatStage(w);
  const C = w.map.cell,
    deep = (o) => deepAt(w, Math.floor(o.x / C), Math.floor(o.z / C));
  for (const e of w.enemies) {
    if (e.state === 'dead' || ENEMIES[e.kind].node || ENEMIES[e.kind].flying || (!e.gulp && !deep(e))) continue;
    if (!e.gulp) {
      e.gulp = w.tick;
      e.washed = true; // (the view tumbles it)
      emit(w, 'swept', { id: e.id, kind: e.kind, x: e.x, z: e.z });
    }
    e.stunT = Math.max(e.stunT || 0, 0.3);
    if ((w.tick - e.gulp) * TICK < SPRING.gulp) continue;
    w.turn.n++;
    by.drown(e);
  }
  carry(w, by, deep);
}

function carry(w, by, deep) {
  const p = w.player,
    s = w.turn;
  if (!s.you) {
    if (p.hp <= 0 || !deep(p)) return;
    s.you = wayOut(w, p.x, p.z);
    emit(w, 'swept', { you: true, x: p.x, z: p.z });
    by.her(SPRING.you, p.x, p.z - 1, 'hazard:sea');
    if (p.hp <= 0) return;
  }
  p.vx = p.vz = 0;
  let left = SPRING.speed * TICK;
  while (left > 0 && s.you.length) {
    const [x, z] = s.you[0],
      d = Math.hypot(x - p.x, z - p.z);
    if (d <= left) {
      p.x = x;
      p.z = z;
      s.you.shift();
    } else {
      p.x += ((x - p.x) / d) * left;
      p.z += ((z - p.z) / d) * left;
    }
    left -= d;
  }
  p.y = Math.max(floorAt(w, p.x, p.z), waterNow(w) - 1.1); // (her head stays over it)
  if (s.you.length) return;
  delete s.you;
  p.y = floorAt(w, p.x, p.z);
  emit(w, 'washed_up', { x: p.x, z: p.z });
}

/** the stage: chained to the bottom until the winch lets it go, then it lies on the water */
function floatStage(w) {
  const i = w.map.sectors.findIndex((q) => q.id === turnOf(w.map).stage),
    def = w.map.sectors[i],
    s = w.sectors[i];
  if (!s) return;
  const to = w.turn.winch ? Math.min(def.high, Math.max(def.low, waterNow(w) + SPRING.float)) : def.low,
    was = s.h;
  s.h += Math.sign(to - s.h) * Math.min(Math.abs(to - s.h), SPRING.sink * TICK);
  s.target = s.h;
  const ph = Math.abs(s.h - was) > 1e-6 ? (s.h > was ? 'up' : 'down') : 'still';
  const [x, z] = def.cells[0].map((v) => (v + 0.5) * w.map.cell);
  if (ph !== (s.ph ?? 'still')) emit(w, ph === 'still' ? 'sector_stop' : 'sector_start', { id: s.id, up: ph === 'up', x, z });
  s.ph = ph;
}

const ints = (a) => Array.isArray(a) && a.length === 2 && a.every(Number.isInteger);
/** what is wrong with a map source's `tide.turn` */
export function springRules(src) {
  const T = src.tide?.turn,
    bad = [];
  if (T === undefined) return bad;
  const L = src.tide.levels ?? [],
    ents = src.entities ?? [];
  if (!T || typeof T !== 'object' || !src.smash || src.tide.plug) return ['tide.turn: an object, on a map with smash and without a plug'];
  if (!(src.tide.loop > 0) || L.length !== 5 || L[0][1] !== L[1][1] || L[2][1] !== L[3][1] || !(L[2][1] > L[1][1]))
    bad.push('tide.turn: levels = [0, low], [t, low], [t, high], [t, high], [t, low], and a loop'); // prettier-ignore
  else if (L[1][0] < SPRING.horn + SPRING.hurry) bad.push(`tide.turn: the dry time is longer than ${SPRING.horn + SPRING.hurry} s`);
  if (ents.filter((e) => e.kind === T.by).length !== 1) bad.push(`tide.turn: one '${T.by}' starts it`);
  if (!ents.some((e) => e.type === 'switch' && e.id === T.winch)) bad.push(`tide.turn: there is no switch '${T.winch}'`);
  if (!(src.sectors ?? []).some((s) => s.id === T.stage)) bad.push(`tide.turn: there is no sector '${T.stage}'`);
  if (!Array.isArray(T.aboard) || T.aboard.length !== 4 || !T.aboard.every(Number.isInteger))
    bad.push('tide.turn: aboard = the cells of the ship, [x0, z0, x1, z1]');
  if (T.key !== undefined && !ents.some((e) => e.kind === 'key_' + T.key)) bad.push(`tide.turn: there is no key '${T.key}'`);
  if (!Array.isArray(T.steps) || !T.steps.length || !T.steps.every(ints)) bad.push('tide.turn: steps = the cells where the sea puts the player down');
  if (T.from !== undefined && !(T.from >= 0 && T.from <= (L[1]?.[0] ?? 0))) bad.push('tide.turn: from = a second of the dry time');
  return bad;
}
/** a saved `turn` the map could have made */
export function springErrors(map, s, tick) {
  if (s === undefined) return [];
  const ok =
    turnOf(map) && s && typeof s === 'object' && Number.isInteger(s.at) && s.at <= tick &&
    Number.isInteger(s.n) && s.n >= 0 && (s.horn === undefined || Number.isInteger(s.horn)) && (s.winch === undefined || s.winch === true) &&
    (s.aboard === undefined || s.aboard === true) && (s.key === undefined || s.key === 1 || s.key === 2) &&
    (s.you === undefined || (Array.isArray(s.you) && s.you.every((q) => Array.isArray(q) && q.length === 2 && q.every(Number.isFinite)))); // prettier-ignore
  return ok ? [] : ['the clock of the tide is damaged'];
}
