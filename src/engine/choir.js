// THE ONE WHO HANGS, AND THE BELLS THAT SING FOR HIM (the owner's yes of 2026-12-30, design/LEVEL_8_DESIGN.md). A tall well with a stair round it. He hangs shut over
// its floor. Bells stand on the stair, each on a flight of its own. The rules, a sentence each:
//   SHUT      a bell is shut, and nothing hurts it, until the player stands on its flight. From the floor all of them are in line: else the climb could be skipped.
//   THE SONG  a bell that is open rears up and sings: a ring that runs along the stair. Behind stone it does not reach her. Hit hard enough while it rears, the bell
//             breaks off and is still for a while. Broken for good, it takes its flight's pods with it: they open, once.
//   THE FALL  the thick root he hangs by is cut (`cut`, a switch at the top): his bands crash down one by one and stay standing (they are the only cover there), then he.
//   THE CHOIR every bell that still stands sings his song after him, from where it stands. One broken while he is awake tears a piece of his life out
//             and staggers him.
//   HE CALLS  whoever is bound in iron round his floor (`calls`): when he lands, and as his life goes, or when that takes too long, whether he sees her or not. Stone keeps
//             his song out and always will ("I want this to be something a good player can outsmart", the owner, 2026-12-30); it does not keep these out. Each call comes once,
//             and only when so many of his bells are broken: as long as they sing for him he needs nobody. Whoever
//             leaves them meets the bells, and whoever breaks them the crowd.
// A map says `choir: { group, hang, cut, bands: [sector, ...], flights: { name: [[x0, z0, x1, z1], ...] }, bells: [{ at: [cx, cz], flight }, ...],
// calls?: [{ waits, broken, life, secs }] }` (pods that wait for `waits` open when so many bells are broken, below that share of his life, or so many
// seconds after the call before): `group` is who
// hangs, `hang` his feet's height in metres, a bell is a creature that is a node (defs.js), at that cell. It names no creature: the map does.
// Plain data: w.choir = { bells: [{ id, t, hush, gone? }], cut?: tick, down?: tick, heard: id of his last ring, due: [[tick, bell], ...] }. No RNG.
import { DIFFICULTY, ENEMIES, TICK } from './defs.js';
import { inRects, pushPulse } from './pulses.js';
import { emit } from './simcore.js';
import { floorAt } from './terrain.js';
import * as DM from './dmath.js';

export const SONG = Object.freeze({
  first: 2.4, // seconds after she steps on to its flight
  every: 6.4,
  windup: 1.4,
  open: 2, // times the damage while it rears
  break: 26, // this much in one windup breaks it off
  hush: 9,
  ring: { speed: 8.5, damage: 10, width: 1.3, maxR: 34 },
});
export const ECHO = Object.freeze({ gap: 0.7, step: 0.45, speed: 9.5, damage: 7, width: 1.2, maxR: 44 }); // seconds after him, and after the bell before it
export const FALL = Object.freeze({ snap: 0.6, wait: 0.5, g: 24, daze: 2, sag: 0.6 }); // (`sag`: metres he hangs lower for each bell that is broken)

export const TAUT = 3; // times the damage a bell takes while he is awake and hangs on it with his whole weight
export const TORN = 0.06; // the share of his life a bell tears out of him with its root, broken while he is awake

const secs = (w, tick) => (w.tick - tick) * TICK;
/** the flight a place (metres) lies on, or null */
export function flightAt(map, x, z) {
  for (const [id, rects] of Object.entries(map.choir?.flights ?? {})) if (inRects(map, rects, x, z)) return id;
  return null;
}
/** who hangs, or fights */
export const hungOne = (w) => w.enemies.find((e) => e.group === w.map.choir.group);
function state(w) {
  if (w.choir) return w.choir;
  const M = w.map.choir,
    S = w.map.cell,
    at = (b) => w.enemies.find((e) => ENEMIES[e.kind].node && Math.floor(e.x / S) === b.at[0] && Math.floor(e.z / S) === b.at[1]);
  if (!hungOne(w)) return null; // (a test's world with nobody in it)
  w.choir = { bells: M.bells.map((b) => ({ id: at(b).id, t: 0, hush: 0 })), heard: 0, due: [] };
  const he = hungOne(w);
  he.hang = he.y = M.hang;
  return w.choir;
}
/** how many bells are broken */
export const broken = (w) => (w.choir?.bells ?? []).filter((b) => b.gone !== undefined).length;
const openBell = (w, i) => w.choir.cut !== undefined || flightAt(w.map, w.player.x, w.player.z) === w.map.choir.bells[i].flight;
/** is there nothing a blow could do to this one now? (he who hangs, a bell that is shut) */
export function barred(w, e) {
  if (e.hang !== undefined) return true;
  const i = w.choir ? w.choir.bells.findIndex((b) => b.id === e.id) : -1;
  return i >= 0 && !openBell(w, i);
}
/** what a blow on one of these is worth: nothing while it is shut, more while a bell rears up, and enough of it breaks off the song */
export function choirBlow(w, e, dmg) {
  if (barred(w, e)) {
    emit(w, 'armor_hit', { id: e.id, x: e.x, z: e.z, shut: true });
    return 0;
  }
  const b = w.choir?.bells.find((q) => q.id === e.id);
  if (b && w.choir.down !== undefined) return dmg * TAUT;
  if (!b || !((e.pulseT ?? -1) >= 0)) return dmg;
  dmg *= SONG.open;
  emit(w, 'open_hit', { id: e.id, x: e.x, z: e.z });
  if ((e.openDmg = (e.openDmg ?? 0) + dmg) >= SONG.break * DIFFICULTY[w.difficulty].enemyHp && e.hp > dmg) {
    e.pulseT = -1;
    b.hush = SONG.hush;
    emit(w, 'song_broken', { id: e.id, kind: e.kind, x: e.x, z: e.z });
  }
  return dmg;
}
/** a node is broken: whoever sang through it staggers */
export function severed(w, e, def) {
  emit(w, 'node_severed', { id: e.id, kind: e.kind, x: e.x, z: e.z });
  if (def.spawner) return;
  for (const c of w.enemies) {
    const D = ENEMIES[c.kind];
    if (!D.boss || !(D.shield || D.echoReeds || D.open) || c.state === 'dead' || c.hang !== undefined) continue;
    c.stunT = D.stagger ?? 2;
    c.pulseT = -1;
    c.pulseCd = Math.max(c.pulseCd ?? 0, 2.5); // (without the 0 one that had not sung yet never did)
  }
}
/** he hangs: higher or lower by what has been broken, always turned to her, and when the last band is off he falls. One tick; enemies.js asks for nothing else of him */
export function hangStep(w, e, dt) {
  const M = w.map.choir,
    C = w.choir,
    p = w.player,
    low = M.hang - FALL.sag * broken(w),
    to = DM.atan2(p.x - e.x, p.z - e.z) - e.yaw,
    turn = DM.atan2(DM.sin(to), DM.cos(to));
  e.yaw += Math.max(-0.8 * dt, Math.min(0.8 * dt, turn));
  if (!C || C.cut === undefined || secs(w, C.cut) < (M.bands.length + 1) * FALL.snap + FALL.wait) {
    e.y += (low - e.y) * Math.min(1, dt * 3);
    e.hang = e.y;
    return;
  }
  e.vy = (e.vy ?? 0) - FALL.g * dt;
  e.y += e.vy * dt;
  const floor = floorAt(w, e.x, e.z);
  if (e.y > floor) return;
  e.y = floor;
  delete e.hang;
  delete e.vy;
  // (hunt: he always knows where she is. Without it he walked to where he had last seen her, and stood there for ever)
  Object.assign(e, { state: 'chase', hunt: true, stunT: FALL.daze, lost: 0, lastX: p.x, lastZ: p.z, pulseCd: 1.2, pulseT: -1 });
  C.down = w.tick;
  C.heard = w.nextId - 1;
  emit(w, 'choir_down', { id: e.id, x: e.x, z: e.z });
  emit(w, 'shake', { amount: 2 });
}
/** a bell is broken while he fights: its root comes out of him */
function tear(w, he) {
  if (he.state === 'dead') return;
  he.hp = Math.max(1, he.hp - TORN * ENEMIES[he.kind].hp * DIFFICULTY[w.difficulty].enemyHp);
  he.flash = 1;
  emit(w, 'choir_torn', { id: he.id, x: he.x, y: he.y, z: he.z });
}
/** a bell on the stair, while she is on its flight */
function sing(w, b, e, M, k, dt) {
  const diff = DIFFICULTY[w.difficulty];
  if (b.hush > 0) return void (b.hush = Math.max(0, b.hush - dt));
  if ((e.pulseT ?? -1) >= 0) {
    if ((e.pulseT += dt) < SONG.windup) return;
    e.pulseT = -1;
    b.t = SONG.every;
    pushPulse(w, diff, e.x, e.z, e.y, { ...SONG.ring, low: true, in: M.flights[M.bells[k].flight] }, 'enemy:' + e.kind);
    emit(w, 'pulse', { x: e.x, z: e.z, bell: k });
    return;
  }
  if ((b.t -= dt) > 0) return;
  e.pulseT = 0;
  e.openDmg = 0;
  emit(w, 'enemy_windup', { id: e.id, kind: e.kind, x: e.x, z: e.z });
}
/** one tick. `by` = { toll(flight): its pods open } */
export function updateChoir(w, by) {
  const M = w.map.choir,
    C = state(w),
    he = C && hungOne(w),
    here = flightAt(w.map, w.player.x, w.player.z);
  if (!C) return;
  if (C.cut === undefined && w.switchState[M.cut]?.used) {
    C.cut = w.tick;
    emit(w, 'choir_cut', { x: he.x, y: he.y, z: he.z });
  }
  if (C.cut !== undefined && C.down === undefined)
    M.bands.forEach((id, i) => {
      if (w.tick !== C.cut + Math.round(((i + 1) * FALL.snap) / TICK)) return;
      const s = w.sectors.find((q) => q.id === id);
      s.target = w.map.sectors.find((q) => q.id === id).high;
      emit(w, 'choir_band', { i, x: he.x, y: he.y, z: he.z });
    });
  C.bells.forEach((b, k) => {
    const e = w.enemies.find((q) => q.id === b.id),
      flight = M.bells[k].flight;
    if (b.gone !== undefined) return;
    if (e.state === 'dead') {
      b.gone = w.tick;
      emit(w, 'choir_bell', { i: k, left: M.bells.length - broken(w), x: e.x, y: e.y, z: e.z });
      if (C.down !== undefined) tear(w, he);
      if (C.cut === undefined && !M.bells.some((o, j) => j !== k && o.flight === flight && C.bells[j].gone !== undefined)) by.toll(flight);
      return;
    }
    if (C.cut !== undefined || here !== flight) {
      e.pulseT = -1;
      b.t = 0;
      b.wait = undefined;
      return;
    }
    // the second bell of a flight is half a song behind the first
    if (b.wait === undefined) {
      b.wait = 1;
      b.t = SONG.first + (SONG.every / 2) * M.bells.slice(0, k).filter((o) => o.flight === flight).length;
    }
    sing(w, b, e, M, k, TICK);
  });
  if (C.down === undefined || he.state === 'dead') return void (C.due.length = 0);
  const n = C.called?.length ?? 0,
    call = M.calls?.[n],
    whole = ENEMIES[he.kind].hp * DIFFICULTY[w.difficulty].enemyHp;
  if (call && broken(w) >= call.broken && (he.hp <= call.life * whole || secs(w, n ? C.called[n - 1] : C.down) >= call.secs)) {
    (C.called ??= []).push(w.tick);
    emit(w, 'choir_call', { i: n, id: he.id, x: he.x, y: he.y, z: he.z });
    by.toll(call.waits);
  }
  // his song, and the others after him
  const his = 'enemy:' + he.kind;
  for (const q of w.pulses)
    if (q.src === his && q.id > C.heard) {
      C.heard = q.id;
      let n = 0;
      C.bells.forEach((b, k) => b.gone === undefined && C.due.push([w.tick + Math.round((ECHO.gap + ECHO.step * n++) / TICK), k]));
    }
  if (C.due.length)
    C.due = C.due.filter(([tick, k]) => {
      if (C.bells[k].gone !== undefined) return false;
      if (w.tick < tick) return true;
      const e = w.enemies.find((q) => q.id === C.bells[k].id);
      pushPulse(w, DIFFICULTY[w.difficulty], e.x, e.z, floorAt(w, he.x, he.z), { ...ECHO, low: true }, 'enemy:' + e.kind);
      emit(w, 'pulse', { x: e.x, z: e.z, echo: true, bell: k });
      return false;
    });
}

const rect = (r) => Array.isArray(r) && r.length === 4 && r.every(Number.isInteger) && r[0] <= r[2] && r[1] <= r[3];
/** what is wrong with a map source's `choir` */
export function choirRules(src) {
  const M = src.choir,
    ents = src.entities ?? [],
    bad = [];
  if (M === undefined) return bad;
  if (
    !M ||
    typeof M.flights !== 'object' ||
    !Array.isArray(M.bells) ||
    !Array.isArray(M.bands) ||
    !(M.hang > 0) ||
    !Object.values(M.flights).every((l) => l.every(rect))
  )
    return ['choir: { group, hang, cut, bands: [sector], flights: { name: [[x0, z0, x1, z1]] }, bells: [{ at, flight }] }'];
  if (ents.filter((e) => e.type === 'enemy' && e.group === M.group).length !== 1) bad.push(`choir: '${M.group}' must be one creature`);
  if (!ents.some((e) => e.type === 'switch' && e.id === M.cut && e.once !== false)) bad.push(`choir: cut: '${M.cut}' must be a switch that works once`);
  for (const id of M.bands) if (!(src.sectors ?? []).some((s) => s.id === id)) bad.push(`choir: band '${id}' is no sector`);
  for (const c of M.calls ?? []) {
    if (!(c.life > 0 && c.life <= 1 && c.secs >= 0 && c.broken >= 0 && c.broken <= M.bells.length))
      bad.push(`choir: a call needs a life from 0 to 1, its secs, and how many bells are broken`);
    if (!ents.some((e) => e.kind === 'pod' && e.iron && e.waits === c.waits)) bad.push(`choir: he calls '${c.waits}', and no pod bound in iron waits for it`);
  }
  for (const b of M.bells) {
    if (!M.flights[b.flight]) bad.push(`choir: the bell at ${b.at} stands on no flight`);
    if (!ents.some((e) => e.type === 'enemy' && ENEMIES[e.kind]?.node && e.at.join() === b.at?.join())) bad.push(`choir: no bell stands at ${b.at}`);
  }
  return bad;
}
/** a saved choir the map could have made */
export function choirErrors(map, s, tick) {
  if (s === undefined) return [];
  const when = (t) => t === undefined || (Number.isInteger(t) && t >= 0 && t <= tick),
    num = Number.isFinite,
    ok =
      !!map.choir &&
      Array.isArray(s?.bells) &&
      s.bells.length === map.choir.bells.length &&
      s.bells.every((b) => b && Number.isInteger(b.id) && num(b.t) && num(b.hush) && when(b.gone)) &&
      when(s.cut) &&
      when(s.down) &&
      (s.called === undefined ||
        (Array.isArray(s.called) && s.called.length <= (map.choir.calls?.length ?? 0) && s.called.every((t) => t !== undefined && when(t)))) &&
      (s.down === undefined || s.cut !== undefined) &&
      num(s.heard) &&
      Array.isArray(s.due) &&
      s.due.every((d) => Array.isArray(d) && Number.isInteger(d[0]) && !!map.choir.bells[d[1]]);
  return ok ? [] : ['an impossible choir'];
}
