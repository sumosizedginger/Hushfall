// THE LAWS OF A REBUILT LEVEL (2026-12-24, the owner: "I want all the lessons learned made into requirements going forward in levels"). One entry per row of
// design/LEVEL_REQUIREMENTS.md. A level is held to them from the day its map says `smash: true`; tests/finished-levels.test.js asks them of every such level,
// tools/dev/level-card.mjs prints them for any level, rebuilt or not.
// A row is asked in one of four ways:
//   check   here: (c) -> { seen, faults }. `seen` = how many things it looked at. NOTHING TO LOOK AT IS A FAULT, not a pass: a level without a bell does not
//           "pass" the bell. `spoil` puts a known fault into a good level, and the test first proves that the check sees it.
//   files   other tests that walk FINISHED (tests/helpers.js), one level after another
//   whole   tests of a rule that holds for the whole game at once
//   eyes    only a person can say
// What a map cannot say about itself stands in design/level-sheets.json (which trick each fight is about, the high place, the thing no other level has), and is
// checked against the map. A `toy` row may be excused there, in a sentence; fairness, honesty, speed and wholeness may not.
import { podsOf } from '../../src/engine/podbell.js';
import fs from 'node:fs';
import path from 'node:path';
import { parseMap } from '../../src/engine/mapformat.js';
import { stepOutOfProp } from '../../src/engine/simcore.js';
import { createWorld, drainEvents, hasLOS, spawnEnemy, step, wakeEnemy } from '../../src/engine/world.js';
import { noise } from '../../src/engine/enemies.js';
import { runRoute } from '../../src/engine/harness.js';
import { HUNG, hungOf, swungTo } from '../../src/engine/falls.js';
import { inStrip, rowsOf } from '../../src/engine/topple.js';
import { laneOf, ROLL } from '../../src/engine/rollers.js';
import { SIDE } from '../../src/engine/fishrail.js';
import { LOT } from '../../src/engine/lotclock.js';
import { wetAt as liveAt, wingAt } from '../../src/engine/wings.js';
import { ENEMIES, PROPS, SMASH, STEP, TICK, TIDE } from '../../src/engine/defs.js';
import { deepAt } from '../../src/engine/terrain.js';
import { drainTime } from '../../src/engine/plug.js';
import { windowsOf } from '../../src/render/quayworks.js';
import { E1_LEVELS } from '../../src/audio/themes_e1.js';
import { lightHash } from '../bake-light.mjs';

const ROOT = path.resolve(import.meta.dirname, '../..'),
  read = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
export const HEAVY = ['cargo', 'drums', 'bones'],
  BIG = 5; // bodies in one room: a big fight
export const SHEETS = read('design/level-sheets.json');
/** the levels in the order they are played, without the secret ones */
export const ROAD = fs
  .readdirSync(path.join(ROOT, 'maps'))
  .filter((f) => /^C\d(E\d)?M\d\d\.json$/.test(f))
  .map((f) => f.slice(0, -5))
  .sort();

/** everything a check may ask about one level, each worked out when it is first wanted: change `src`, `sheet`, `light` or `music` before you ask (`spoil`) */
export class Case {
  constructor(id) {
    this.id = id;
    this.src = read(`maps/${id}.json`);
    this.sheet = structuredClone(SHEETS[id] ?? {});
    this.light = read('assets/baked/light.json')[id] ?? null;
    this.music = E1_LEVELS;
  }
  get map() {
    return (this._map ??= parseMap(this.src));
  }
  get route() {
    return (this._route ??= read(`routes/${this.id}.main.route.json`));
  }
  /** the level before this one, or null */
  get before() {
    const i = ROAD.indexOf(this.id);
    return (this._before ??= i > 0 ? new Case(ROAD[i - 1]) : null);
  }
  get bodies() {
    return (this._bodies ??= bodies(this.map));
  }
  get room() {
    return (this._room ??= rooms(this.map, this.sheet?.rooms));
  }
  get reach() {
    return (this._reach ??= reached(this.map));
  }
  /** four robots on Easy who get no help */
  get runs() {
    return (this._runs ??= [1, 2, 3, 4].map((seed) => oneRun(this.map, this.route, seed)));
  }
}

/** everybody in a level on Easy, standing or in a pod: [{ kind, x, z, pod, job }] */
export const bodies = (map) => [
  ...createWorld(map, { seed: 1, difficulty: 'easy' }).enemies.map((e) => ({ kind: e.kind, x: e.x, z: e.z, pod: false, job: e.job })),
  ...podsIn(map).flatMap((p) => Array.from({ length: p.n ?? 1 }, () => ({ kind: p.hatch, x: p.x, z: p.z, pod: true }))),
];
const podsIn = (map) => map.props.filter((p) => p.kind === 'pod' && p.hatch);
const cellOf = (map, p) => [Math.floor(p.x / map.cell), Math.floor(p.z / map.cell)];
const SHUT = ['wall', 'door', 'secret', 'void', 'water'];
/** the rooms: what you can walk through without a door (and, in a level that has hardly any, the parts its sheet names as [x0, z0, x1, z1]).
 *  Returns (x, z in metres) -> the room's number, with `.size` = number -> cells */
export function rooms(map, parts = []) {
  const of = new Map(),
    size = new Map(),
    open = (x, z) => x >= 0 && z >= 0 && x < map.w && z < map.h && !SHUT.includes(map.kind(x, z));
  const part = (x, z) => parts.findIndex(([a, b, c, d]) => x >= a && x <= c && z >= b && z <= d);
  let n = 0;
  for (let z = 0; z < map.h; z++)
    for (let x = 0; x < map.w; x++) {
      if (!open(x, z) || of.has(x + ',' + z)) continue;
      const todo = [[x, z]];
      of.set(x + ',' + z, ++n);
      size.set(n, 0);
      while (todo.length) {
        const [a, b] = todo.pop();
        size.set(n, size.get(n) + 1);
        for (const [i, j] of [
          [a + 1, b],
          [a - 1, b],
          [a, b + 1],
          [a, b - 1],
        ])
          // prettier-ignore
          if (open(i, j) && !of.has(i + ',' + j) && part(i, j) === part(a, b)) {
            of.set(i + ',' + j, n);
            todo.push([i, j]);
          }
      }
    }
  return Object.assign((x, z) => of.get(Math.floor(x / map.cell) + ',' + Math.floor(z / map.cell)), { size });
}
/** every cell a player can walk to ('x,z'), opening each door when its key can be had; a step up is at most STEP, a drop is any */
export function reached(map) {
  const got = new Set(),
    keys = new Set(),
    shut = new Set(map.props.filter((p) => PROPS[p.kind]?.blocksCell).map((p) => cellOf(map, p).join())),
    // (a floor that moves is reached at the one end of its travel and left at the other, as in engine/reach.js)
    lift = (x, z) => map.sectors[map.sectorAt(x, z)],
    low = (x, z) => lift(x, z)?.low ?? map.floor(x, z),
    top = (x, z) => lift(x, z)?.high ?? map.floor(x, z),
    may = (x, z) => {
      const k = map.kind(x, z);
      if (['wall', 'void', 'water'].includes(k) || shut.has(x + ',' + z)) return false;
      return k !== 'door' || !map.doorAt(x, z).key || keys.has(map.doorAt(x, z).key);
    };
  for (let n = -1; n !== keys.size;) {
    n = keys.size;
    got.clear();
    const todo = [cellOf(map, map.spawn)];
    got.add(todo[0].join());
    while (todo.length) {
      const [x, z] = todo.pop();
      for (const [i, j] of [
        [x + 1, z],
        [x - 1, z],
        [x, z + 1],
        [x, z - 1],
      ]) {
        if (got.has(i + ',' + j) || i < 0 || j < 0 || i >= map.w || j >= map.h || !may(i, j) || low(i, j) - top(x, z) > STEP + 1e-6) continue; // prettier-ignore
        got.add(i + ',' + j);
        todo.push([i, j]);
      }
    }
    for (const e of map.entities) if (e.type === 'pickup' && e.kind.startsWith('key_') && got.has(e.at.map(Math.floor).join())) keys.add(e.kind.slice(4));
  }
  return got;
}
/** metres from somebody to where a heavy thing comes down, the nearest it ever gets */
export function reach(map, h, b) {
  const flat = (x, z, long = 0) => Math.hypot(Math.max(0, Math.abs(b.x - x) - long / 2), b.z - z);
  if (h.kind === 'bones') return flat(h.x, h.z, h.long) - HUNG.bones.hit;
  if (h.kind === 'drums') return Math.min(...laneOf(map, h).map((q) => flat(q.x, q.z))) - ROLL.half;
  const spots = h.s.turn || h.s.slide ? Array.from({ length: 24 }, (_, k) => swungTo(h.s, ((h.s.turn ?? h.s.slide)[2] * k) / 24)) : [h];
  return Math.min(...spots.map((q) => flat(q.x, q.z))) - HUNG.cargo.hit;
}
export const rowReach = (r, b) => (Object.keys(r.ways).some((d) => inStrip(r, +d, 0, r.ways[d].lane?.at(-1) ?? r.ways[d].room, b, 4)) ? 0 : 99);
/** the machine of a fish market: what each part of it takes hold of, comes down on or washes away (src/engine/market.js) */
function machine(map) {
  const M = map.market ?? {},
    out = (v, a, b) => Math.max(0, a - v, v - b),
    all = (M.nets ?? []).map((n) => ({
      what: 'net:' + n.id,
      x: n.at[0],
      z: n.at[2],
      off: (b) => Math.hypot(out(b.x, n.at[0] - n.half[0], n.at[0] + n.half[0]), out(b.z, n.at[2] - n.half[1], n.at[2] + n.half[1])),
    }));
  if (M.sluice) {
    const { x, z } = M.sluice;
    all.push({ what: 'sluice', x: mid(x), z: mid(z), off: (b) => Math.hypot(out(b.x, ...x), out(b.z, ...z)) });
  }
  if (M.rail) {
    const { x, z } = M.rail;
    all.push({ what: 'fish', x: mid(x), z, off: (b) => Math.hypot(out(b.x, ...x), b.z - z) - SIDE.hit });
  }
  if (map.tide?.plug)
    for (const at of [middle(map), { x: map.tide.plug.hook[0], z: map.tide.plug.hook[2] - 2 }])
      all.push({ what: 'water', ...at, off: (b) => (wetAt(map, b.x, b.z) ? 0 : 99) });
  if (map.tide?.turn) {
    const R = map.tide.rect;
    all.push({ what: 'tide', x: ((R[0] + R[2]) / 2) * map.cell, z: ((R[1] + R[3]) / 2) * map.cell, off: (b) => (drowns(map, b.x, b.z) ? 0 : 99) });
  }
  if (map.wings?.live) {
    const R = map.wings.live.rect;
    all.push({ what: 'cable', x: ((R[0] + R[2]) / 2) * map.cell, z: ((R[1] + R[3]) / 2) * map.cell, off: (b) => (liveAt({ map }, b.x, b.z) ? 0 : 99) });
  }
  if (M.lot) all.push({ what: 'clock', x: M.lot.hall[0], z: M.lot.hall[2], off: (b) => Math.hypot(b.x - M.lot.hall[0], b.z - M.lot.hall[2]) - LOT.hit });
  return all;
}
/** knee-deep cells: what a shot of the Charge-arc lamp runs through (src/engine/weapons.js sameWater) */
const wetAt = (map, x, z) => {
  const c = [Math.floor(x / map.cell), Math.floor(z / map.cell)],
    R = map.tide.rect;
  return map.kind(...c) !== 'wall' && c[0] >= R[0] && c[0] <= R[2] && c[1] >= R[1] && c[1] <= R[3] && map.floor(...c) < map.tide.levels[0][1] - 0.2;
};
/** where the lamp first meets that water: the first wet cell a walker comes to */
const middle = (map) => {
  const R = map.tide.rect;
  for (let x = R[0]; x <= R[2]; x++)
    for (let z = R[1]; z <= R[3]; z++) if (wetAt(map, (x + 0.5) * map.cell, (z + 0.5) * map.cell)) return { x: (x + 0.5) * map.cell, z: (z + 0.5) * map.cell };
  return { x: 0, z: 0 };
};
/** all that can be brought down on somebody: [{ what, x, z, off: (body) -> metres it misses them by at its nearest }] */
const answers = (map) => [
  // (a rack of candles is mostly wax: scenery one can drop, like a ceiling lamp, falls.js)
  ...hungOf(map).filter((h) => HEAVY.includes(h.kind) && h.look !== 'rack').map((h) => ({ what: h.key, x: h.x, z: h.z, off: (b) => reach(map, h, b) })), // prettier-ignore
  ...rowsOf(map).map((r) => ({ what: 'row:' + r.id, x: map.props[r.props[0]].x, z: map.props[r.props[0]].z, off: (b) => rowReach(r, b) })),
  ...machine(map),
  ...(map.edges ? map.props.filter((p) => p.kind === 'pod' && p.out).map((p) => ({ what: 'edge', x: p.x, z: p.z, off: (b) => toEdge(map, b) })) : []), // (not on their heads: under their feet)
  ...map.props.filter((p) => p.volatile).map((p) => ({ what: 'tar', x: p.x, z: p.z, off: (b) => Math.hypot(b.x - p.x, b.z - p.z) - 3 })), // prettier-ignore
];
/** what a room gives you besides your gun, for each fight of BIG bodies or more: [{ room, at, bodies: [...], answers: [...] }] */
export function fights(c) {
  const all = new Map(),
    { map, room } = c;
  for (const b of c.bodies) {
    const r = room(b.x, b.z);
    if (r) (all.get(r) ?? all.set(r, { room: r, at: cellOf(map, b), bodies: [], answers: [] }).get(r)).bodies.push(b);
  }
  for (const a of answers(map)) all.get(room(a.x, a.z))?.answers.push(a);
  return [...all.values()].filter((f) => f.bodies.length >= BIG);
}

/** what stands in a place and can be walked all the way round (a house, a stack, a pillar, the wall between two doors): [[x, z], ...] each. It is what a crowd
 *  is shaken off on */
export function islands(c) {
  const { map } = c,
    of = (x, z) => z * map.w + x,
    full = new Set(map.props.filter((p) => PROPS[p.kind]?.blocksCell).map((p) => of(...cellOf(map, p)))),
    walk = (x, z) => x >= 0 && z >= 0 && x < map.w && z < map.h && (map.kind(x, z) === 'door' || !SHUT.includes(map.kind(x, z))) && !full.has(of(x, z)),
    seen = new Set(),
    all = [];
  for (let z = 0; z < map.h; z++)
    for (let x = 0; x < map.w; x++) {
      if (seen.has(of(x, z)) || walk(x, z)) continue;
      const cells = [],
        todo = [[x, z]];
      let whole = true; // (a wall that runs to the edge of the map is no island)
      seen.add(of(x, z));
      while (todo.length) {
        const [a, b] = todo.pop();
        cells.push([a, b]);
        if (!a || !b || a === map.w - 1 || b === map.h - 1) whole = false;
        for (let i = a - 1; i <= a + 1; i++)
          for (let j = b - 1; j <= b + 1; j++) {
            if (i < 0 || j < 0 || i >= map.w || j >= map.h || seen.has(of(i, j)) || walk(i, j)) continue;
            seen.add(of(i, j));
            todo.push([i, j]);
          }
      }
      if (whole) all.push(cells);
    }
  return all;
}
/** the islands that stand in one room */
const inside = (c, all, room) => all.filter((q) => q.some(([x, z]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => c.room((x + i + 0.5) * c.map.cell, (z + j + 0.5) * c.map.cell) === room))); // prettier-ignore

// ---------------------------------------------------------------------------------------------------------------------------------- tricks
/**
 * WHAT A FIGHT IS ABOUT. Two tricks are the same one when they WORK the same way on a crowd, whatever they look like: a net of fish and a chandelier that fall on
 * heads are both `drop`. `there(c, room)` = the thing really is in that room of the map. A trick that is not in this table does not exist: write it down first.
 */
const hung = (kind) => (c, room) => hungOf(c.map).some((h) => h.kind === kind && c.room(h.x, h.z) === room),
  rowed = (kind) => (c, room) => rowsOf(c.map).some((r) => r.kind === kind && c.room(c.map.props[r.props[0]].x, c.map.props[r.props[0]].z) === room),
  podded = (f) => (c, room) => podsIn(c.map).some((p) => f(p) && c.room(p.x, p.z) === room);
export const TRICKS = {
  cargo: { works: 'drop', there: hung('cargo') }, // a load on a cable
  bones: { works: 'drop', there: hung('bones') }, // the whale on its wires
  drums: { works: 'roll', there: hung('drums') }, // the wheels of the counting board
  casks: { works: 'roll', there: rowed('casks') }, // a pile on one rope, down a lane
  stack: { works: 'topple', there: rowed('stack') }, // racking that goes over like dominoes
  tar: { works: 'burst', there: (c, room) => c.map.props.some((p) => p.volatile && c.room(p.x, p.z) === room) },
  // you outside, they behind the wall: which hole do they come through
  windows: { works: 'holes', there: (c, room) => windowsOf(c.map).filter((w) => c.map.panes?.has(w.cell[1] * c.map.w + w.cell[0]) && [1, -1].some((s) => c.room((w.cell[0] + w.n[0] * s + 0.5) * c.map.cell, (w.cell[1] + w.n[2] * s + 0.5) * c.map.cell) === room)).length >= 3 }, // prettier-ignore
  heavy: { works: 'charge', there: podded((p) => ENEMIES[p.hatch]?.ram || p.hatch === 'bulwark') }, // he runs at you: put a wall behind you
  strung: { works: 'chain', there: podded((p) => p.strung) }, // many pods on one cord: fight them all or run
  // the machine of the fish market (src/engine/market.js)
  net: { works: 'hold', there: (c, room) => !!c.map.market?.nets?.some((n) => c.room(n.at[0], n.at[2]) === room) }, // it takes nobody's life: it gives you time
  sluice: { works: 'sweep', there: (c, room) => !!c.map.market?.sluice && c.room(mid(c.map.market.sluice.x), mid(c.map.market.sluice.z)) === room },
  ice: { works: 'thin', there: (c, room) => c.map.props.some((p) => p.kind === 'ice' && c.room(p.x, p.z) === room) }, // cover that lasts for two shots
  fish: { works: 'pass', there: (c, room) => !!c.map.market?.rail && c.room(mid(c.map.market.rail.x), c.map.market.rail.z) === room }, // cover that walks
  racks: { works: 'watch', there: (c, room) => c.map.props.some((p) => p.kind === 'rack' && c.room(p.x, p.z) === room) }, // what you look at stands still
  // the drowned chandlery (weapons.js sameWater, plug.js)
  water: {
    works: 'conduct',
    there: (c, room) => !!c.map.tide?.plug && c.map.entities.some((e) => e.kind === 'weapon_arc') && inRoom(c, room, (x, z) => wetAt(c.map, x, z)),
  }, // one shot, everybody who stands in it
  plug: { works: 'drain', there: (c, room) => !!c.map.tide?.plug && c.room(c.map.tide.plug.hook[0], c.map.tide.plug.hook[2] - 2) === room }, // what the water hid comes up as it goes down
  // the hill (tumble.js, pods.js OUT, hill.js)
  lip: { works: 'fall', there: podded((p) => p.out) }, // they hang out over the drop: shot, they fall; left alone, they climb out at the top of the one stair
  raise: {
    works: 'raise',
    there: (c, room) =>
      c.map.entities.some((e) => e.kind === 'sexton' && inRoom(c, room, (x, z) => cellOf(c.map, { x, z }).join() === e.at.join())) ||
      podded((p) => p.hatch === 'sexton')(c, room), // (out in the open, or still in a grave of his own: pods.js `grave`)
  }, // he puts back what you put down, unless it lies where he cannot reach
  nests: {
    works: 'nest',
    there: (c, room) =>
      c.map.entities.filter(
        (e) => e.kind === 'bellhand' && !e.hatch && perched(c.map, e.at) && inRoom(c, room, (x, z) => cellOf(c.map, { x, z }).join() === e.at.join()),
      ).length >= 3,
  }, // on roofs over the street: up there with them, or hook them down
  beacon: { works: 'end', there: (c, room) => !!c.map.hill && inRoom(c, room, (x, z) => Math.hypot(x - c.map.hill.beacon[0], z - c.map.hill.beacon[2]) < 4) }, // lit, it ends whatever still hangs: the fire first, or the fight
  // the ferry terminal (springtide.js; a plate in front, defs.js `plate`)
  tide: { works: 'ebb', there: (c, room) => !!c.map.tide?.turn && inRoom(c, room, (x, z) => drowns(c.map, x, z)) }, // it takes whoever is down there, them or you
  plate: { works: 'flank', there: podded((p) => ENEMIES[p.hatch]?.plate || p.hatch === 'wardengraft') }, // nothing goes in at the front: get behind him, or have the round that does
  // the house without current (wings.js)
  dark: { works: 'dark', there: (c, room) => Object.keys(c.map.wings?.by ?? {}).some((id) => inRoom(c, room, (x, z) => wingAt(c.map, x, z) === id)) }, // they do not see you, and you do not see them: whose dark is it?
  breaker: { works: 'current', there: (c, room) => !!c.map.wings?.live && inRoom(c, room, (x, z) => liveAt({ map: c.map }, x, z)) }, // who stands in the water when it goes in
  // the bell tower (choir.js)
  choir: {
    works: 'choir',
    there: (c, room) =>
      !!c.map.choir &&
      c.map.entities.some(
        (e) => (e.group === c.map.choir.group || e.kind === 'bellnode') && inRoom(c, room, (x, z) => cellOf(c.map, { x, z }).join() === e.at.join()),
      ),
  }, // what you silenced on the way up brings others; what you left sings against you, and tears a piece out of him when it goes
  mend: { works: 'mend', there: podded((p) => p.hatch === 'mender') }, // she undoes what you do to the others: first her, or first them
  clock: { works: 'wait', there: (c, room) => !!c.map.market?.lot && c.room(c.map.market.lot.hall[0] - 4, c.map.market.lot.hall[2]) === room }, // hold out till it falls, or bring it down
};
const mid = ([a, b]) => (a + b) / 2;
/** ground that is out of a man's depth when the tide is up */
const drowns = (map, x, z) => {
  const [i, j] = [Math.floor(x / map.cell), Math.floor(z / map.cell)],
    R = map.tide.rect;
  return i >= R[0] && i <= R[2] && j >= R[1] && j <= R[3] && !SHUT.includes(map.kind(i, j)) && map.floor(i, j) < Math.max(...map.tide.levels.map((q) => q[1])) - TIDE.deep; // prettier-ignore
};
/** does a cell stand two metres or more over one beside it */
const perched = (map, [x, z]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => [1, 2].some((n) => !SHUT.includes(map.kind(x + i * n, z + j * n)) && map.floor(x, z) - map.floor(x + i * n, z + j * n) >= 2)); // prettier-ignore
/** metres from somebody to the nearest place he can be pushed off and be hurt by it (a map with `edges`) */
function toEdge(map, b) {
  const [cx, cz] = cellOf(map, b),
    h = map.floor(cx, cz);
  let best = 99;
  for (let z = cz - 4; z <= cz + 4; z++)
    for (let x = cx - 4; x <= cx + 4; x++)
      if (x >= 0 && z >= 0 && x < map.w && z < map.h && !SHUT.includes(map.kind(x, z)) && h - map.floor(x, z) >= 4)
        best = Math.min(best, Math.hypot((x + 0.5) * map.cell - b.x, (z + 0.5) * map.cell - b.z) - 1);
  return best;
}
const inRoom = (c, room, f) => {
  for (let z = 0; z < c.map.h; z++)
    for (let x = 0; x < c.map.w; x++)
      if (c.room((x + 0.5) * c.map.cell, (z + 0.5) * c.map.cell) === room && f((x + 0.5) * c.map.cell, (z + 0.5) * c.map.cell)) return true;
  return false;
};
const works = (q) => TRICKS[q.trick]?.works;

// ---------------------------------------------------------------------------------------------------------------------------------- a robot's run
const EASY = { breath: 3, burst: 45, low: 8, high: 95 }, // seconds nobody may touch you; health in any three seconds; health in a whole level, robots' average
  LAST = { seconds: 25, pods: 3 }; // the end of a level: this many pods, on average, open for her in its last seconds
function oneRun(map, route, seed) {
  const hurts = [],
    says = [],
    keys = [];
  let was = 0,
    said = null,
    had = 0,
    fell = null; // when Big Bell Guy went down
  const { result, world, events } = runRoute(map, route, {
    seed,
    difficulty: 'easy',
    weave: 2,
    onTick: (w) => {
      if (w.stats.damageTaken > was) hurts.push({ t: w.time, n: w.stats.damageTaken - was });
      was = w.stats.damageTaken;
      if (w.objective !== said) says.push({ t: w.time, text: (said = w.objective) });
      if (w.player.keys.length > had) keys.push({ t: w.time, key: w.player.keys.at(-1), before: said });
      had = w.player.keys.length;
      if (fell === null && w.enemies.some((e) => e.heavy && e.state === 'dead')) fell = w.time;
    },
  });
  const burst = Math.max(0, ...hurts.map((a) => hurts.filter((b) => b.t >= a.t && b.t < a.t + 3).reduce((n, b) => n + b.n, 0)));
  // (level 7: her door stays shut until he is down. If he fell inside the last seconds, the fight he came with is the last one, from the ring that let them out)
  const his = fell !== null && fell > world.time - LAST.seconds ? events.findLast((e) => e.type === 'bell_toll' && e.tick * TICK < fell) : null,
    since = Math.min(world.time - LAST.seconds, his ? his.tick * TICK : Infinity),
    last = events.filter((e) => e.type === 'pod_burst' && e.tick * TICK > since).length;
  return { seed, result, time: world.time, damage: was, hurts, burst, says, keys, last, secrets: [...world.secretsFound] };
}

// ---------------------------------------------------------------------------------------------------------------------------------- words
/** a word the player reads -> is it true of this level */
const has = (c, kind) => c.map.scenery.some((s) => s.kind === kind) || c.map.props.some((p) => p.kind === kind);
const NUMBER = { two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8 };
const WORDS = [
  [/\b(\w+) keys?\b/gi, (c, m) => /^(the|a|its|this|that|your|no|which)$/i.test(m[1]) || c.src.entities.some((e) => e.kind === 'key_' + m[1].toLowerCase())],
  [/\b(brass|iron|bell|silver|bone) door\b/gi, (c, m) => c.src.doors.some((d) => d.key === m[1].toLowerCase())],
  [/\b(ferry|crane|gantry|lighthouse)\b/gi, (c, m) => has(c, m[1].toLowerCase()) || (c.before && has(c.before, m[1].toLowerCase()))],
  [/\bhoist\b/gi, (c) => has(c, 'hoist') || c.src.entities.some((e) => e.type === 'switch')],
  [/\bstairs?\b/gi, (c) => !!c.src.heights],
  [/\brivets?\b/gi, (c) => c.src.entities.some((e) => /rivet/.test(e.kind ?? ''))],
  [/\b(two|three|four|five|six|seven|eight) (Bellhand|Gaunt|Tollbearer|Marksm[ae]n)s?\b/gi, (c, m) => c.bodies.filter((b) => b.kind === m[2].toLowerCase().replace('men', 'man')).length >= NUMBER[m[1].toLowerCase()]], // prettier-ignore
  [/\b(Bellhand|Gaunt|Tollbearer|Marksman|Zealot|Acolyte|Mender)s?\b/g, (c, m) => c.bodies.some((b) => b.kind === m[1].toLowerCase())],
];
/** every line the game tells the player to go by: the objectives (what people SAY may be about somewhere else) */
const orders = (c) => [c.src.objective, ...deep(c.src).filter(([k, v]) => k === 'objective' && typeof v === 'string').map(([, v]) => v)].filter(Boolean); // prettier-ignore
const deep = (o) => (o && typeof o === 'object' ? Object.entries(o).flatMap(([k, v]) => [[k, v], ...deep(v)]) : []);

// ---------------------------------------------------------------------------------------------------------------------------------- the laws
const plural = (n, a) => `${n} ${a}${n === 1 ? '' : 's'}`,
  drop = (list, f) => list.splice(0, list.length, ...list.filter((x) => !f(x))),
  prizes = (c) => c.src.entities.filter((e) => e.type === 'pickup');
/** what stays standing in a level where all but the walls breaks, and why */
const STANDS = {
  trunk: 'the root under the dome: thicker than a man, and it is the last level that brings it down',
  pillar: 'holds the roof up',
  bollard: 'an iron post sunk in the quay',
  lamppost: 'its head comes down and burns (fair-shot.test.js)',
  solid: 'the body of something built into the place: a hut, a winch',
  post: 'a chimney of brick',
  lamp: 'comes down (falls.test.js)',
  lantern: 'comes down (falls.test.js)',
  pod: 'opens',
  cradle: 'hangs with somebody in it',
  coil: 'a boot pushes it along (fair-shot-view.test.js)',
  mast: 'carries the net that comes down (market.test.js)',
};
export const LAWS = [
  {
    n: 1,
    title: 'most of its monsters wait in pods, and nobody in a closet',
    check: (c) => {
      const inPods = c.bodies.filter((b) => b.pod).length,
        shut = c.bodies.filter((b) => !b.pod && c.room.size.get(c.room(b.x, b.z)) <= 3);
      return {
        seen: c.bodies.length,
        faults: [
          ...(inPods > c.bodies.length / 2 ? [] : [`${inPods} of ${c.bodies.length} in pods`]),
          ...shut.map((b) => `a ${b.kind} in a closet at ${cellOf(c.map, b)}`),
        ],
      };
    },
    spoil: (c) => drop(c.src.entities, (e) => e.kind === 'pod' && (e.hatch === 'gaunt' || e.at[0] > 40)),
    level: 'C1E1M01',
  },
  {
    n: 2,
    title:
      'the bell rings for a key or a new gun, and tolls every ten seconds; each toll opens three pods on every difficulty, ONLY IN THE ROOM THE PLAYER IS IN (a door, an arch or a window ends a room: podroom.js), those in sight first; one that waits for a key comes too when nothing else is left and it can be seen, so no pod hangs shut in plain sight while the bell strikes; HOWEVER MANY ARE ON THE PLAYER ALREADY (whoever wants to run and gather them all may: the owner, 2026-12-28); the bell you hear is pods opening: a beat with none to open is silent, and no pod opens by itself without the bell; WHILE THE ONLY ONES LEFT ARE FAR OFF AND OUT OF SIGHT THE CLOCK WAITS, silent, until the player sees one (podsight.js)',
    toy: true,
    whole: ['quay-bell'],
    check: (c) => {
      const faults = [];
      if (!c.src.bell || !c.map.targets.length) return { seen: 0, faults };
      const news = prizes(c).filter((e) => /^(key|weapon)_/.test(e.kind));
      for (const e of news) {
        const w = createWorld(c.map, { seed: 1, difficulty: 'easy' });
        w.enemies.length = 0;
        Object.assign(w.player, { x: (e.at[0] + 0.5) * c.map.cell, z: (e.at[1] + 0.5) * c.map.cell, weapons: ['flare'] });
        w.bell = { last: 0, rang: -99, rings: 1, tolls: 0, dark: null, lean: null };
        // (where nothing is left to open, or a level holds its breath over a key, `bell.late`: it rings when the player steps into the next room that has a pod)
        const heard = listen(w, 1.5, true),
          own = podsOf(w).find((q) => q.waits === e.kind.replace(/^(key|weapon)_/, '')) ?? podsOf(w).find((q) => !q.waits && !q.sealed);
        if (!heard.some((q) => q.type === 'bell_toll')) {
          if (own) Object.assign(w.player, { x: own.x, z: own.z });
          heard.push(...listen(w, 3));
        }
        if (!heard.some((q) => q.type === 'bell_toll' && q.why === 'taken')) faults.push(`${e.kind} at ${e.at} is taken in silence`);
      }
      const w = createWorld(c.map, { seed: 1, difficulty: 'easy' });
      w.player.hp = 1e6;
      if (c.src.bell.quiet) w.bell = { last: 0, rang: 0, rings: 1, tolls: 0, dark: null, lean: null }; // (it keeps quiet until something is taken: from then on)
      listen(w, 3); // (the ring of the arrival)
      const free = podsOf(w)
        .filter((q) => !q.waits && !q.sealed && !w.pods?.[q.key])
        .at(-1); // (it strikes where there is a pod to open, and nowhere else)
      if (free) Object.assign(w.player, { x: free.x, z: free.z });
      if (free && !listen(w, 14).some((q) => q.type === 'bell_beat' && q.pods)) faults.push('no toll in fourteen seconds');
      return { seen: news.length, faults };
    },
    spoil: (c) => delete c.src.bell,
  },
  {
    n: 3,
    title: 'a key opens pods of its own, near enough to matter',
    toy: true,
    whole: ['waiting-pods'],
    check: (c) => {
      const keys = prizes(c).filter((e) => e.kind.startsWith('key_'));
      return {
        seen: keys.length,
        faults: keys.flatMap((e) => {
          const own = c.bodies.length ? podsIn(c.map).filter((p) => p.waits === e.kind.slice(4)) : [],
            near = own.filter((p) => Math.hypot(p.x / c.map.cell - e.at[0], p.z / c.map.cell - e.at[1]) * c.map.cell < 36);
          return near.reduce((n, p) => n + (p.n ?? 1), 0) >= 2 ? [] : [`the ${e.kind.slice(4)} key opens ${plural(near.length, 'pod')} within 36 m`];
        }),
      };
    },
    spoil: (c) => c.src.entities.forEach((e) => e.waits === 'iron' && delete e.waits),
  },
  {
    n: 4,
    title: 'where five or more come for you, something can be brought down on them',
    check: (c) => {
      const all = fights(c);
      return {
        seen: all.length,
        faults: all
          .filter((f) => f.bodies.filter((b) => f.answers.some((a) => a.off(b) < 4)).length < Math.min(3, f.bodies.length))
          .filter((f) => !(c.sheet.questions ?? []).some((q) => roomAt(c, q.at) === f.room && ['windows', 'heavy'].includes(q.trick) && f.answers.length))
          .map((f) => `${f.bodies.length} bodies in the room at ${f.at}, and only a gun`),
      };
    },
    spoil: (c) => delete c.src.bones,
    level: 'C1E1M01',
  },
  {
    n: 5,
    title: 'every big fight has a trick, and the level before had another',
    check: (c) => {
      const asked = c.sheet.questions ?? [],
        all = fights(c),
        faults = [];
      for (const q of asked) {
        if (!TRICKS[q.trick]) faults.push(`'${q.trick}' is not in the table of tricks`);
        else if (!TRICKS[q.trick].there(c, roomAt(c, q.at))) faults.push(`the sheet says '${q.trick}' at ${q.at}, and it is not there`);
      }
      const of = (f) => asked.find((q) => roomAt(c, q.at) === f.room);
      for (const f of all) if (!of(f)) faults.push(`${f.bodies.length} bodies in the room at ${f.at}: the sheet does not say what that fight is about`);
      // one old trick may open the level, as something you know already; never the biggest fight, and never two
      const old = new Set((c.before?.sheet.questions ?? []).map(works)),
        again = all.filter((f) => of(f) && old.has(works(of(f)))),
        biggest = all.toSorted((a, b) => b.bodies.length - a.bodies.length)[0];
      if (again.length > 1) faults.push(`${again.length} fights with the tricks of ${c.before.id}: ${again.map((f) => of(f).trick).join(', ')}`);
      if (again.includes(biggest)) faults.push(`the biggest fight uses a trick of ${c.before.id}: ${of(biggest).trick}`);
      return { seen: all.length, faults };
    },
    spoil: (c) => (c.sheet.questions.find((q) => q.trick === 'heavy').trick = 'cargo'),
  },
  {
    n: 6,
    title: 'nothing heavy hangs for nobody, or comes down by accident',
    files: ['finished-levels'],
    check: (c) => {
      const all = answers(c.map).filter((a) => a.what !== 'tar');
      // (or it hangs for a secret: over a place one can only land on, 2026-12-26)
      const S = c.map.cell,
        forSecret = (a) => c.map.secrets.some((s) => !s.panel && s.cells.some(([x, z]) => Math.hypot((x + 0.5) * S - a.x, (z + 0.5) * S - a.z) < S * 1.5));
      return { seen: all.length, faults: all.filter((a) => !forSecret(a) && !c.bodies.some((b) => a.off(b) < 4)).map((a) => `${a.what} hangs over nobody`) };
    },
    spoil: (c) => (c.src.bones[0].at = [46.5, 3.3, 200]),
    level: 'C1E1M01',
  },
  {
    n: 7,
    title: 'no waves and no last stand: nobody appears out of thin air',
    check: (c) => ({
      seen: c.bodies.length,
      faults: deep(c.src)
        .filter(([k, v]) => k === 'spawn' && v?.kind)
        .map(([, v]) => `a ${v.kind} appears at ${v.at}`),
    }),
    spoil: (c) => c.src.triggers.push({ id: 'x', when: 'start', do: [{ spawn: { kind: 'gaunt', at: [26, 31] } }] }),
  },
  { n: 8, title: 'a creature hits the same as on every other level', whole: ['finished-levels'] },
  {
    n: 9,
    title: 'Easy bites and never kills: no bursts, no walk in the park (the owner’s own runs have the last word)',
    files: ['finished-levels', 'quiet'], // (`quiet`: no stretch over 15 s with nobody to shoot. Normal about 1.5 times and Hard about 2 times Easy: its FULL_AUDIT half)
    slow: true,
    check: (c) => {
      const avg = (l) => l.reduce((n, r) => n + r.damage, 0) / l.length;
      let mean = avg(c.runs);
      // (four robots are few: the same level said 67 and 98 on 2026-12-28. When they say it is too much or too little, twelve more are asked, and the
      // limits stay what they are: four robots lost 7 in the Lighthouse Cellar where thirty-two lose 19, 2026-12-30)
      if (mean > EASY.high || mean < EASY.low) mean = avg([...c.runs, ...Array.from({ length: 12 }, (_, i) => oneRun(c.map, c.route, i + 5))]);
      return {
        seen: c.runs.length,
        faults: [
          ...c.runs.filter((r) => r.result !== 'complete').map((r) => `robot ${r.seed}: ${r.result}`),
          ...c.runs.filter((r) => r.burst > EASY.burst).map((r) => `robot ${r.seed} loses ${r.burst} health in three seconds`),
          ...(mean < EASY.low ? [`${mean.toFixed(0)} health lost in the whole level: nobody touches you`] : []),
          ...(mean > EASY.high ? [`${mean.toFixed(0)} health lost in the whole level`] : []),
        ],
      };
    },
    spoil: (c) => {
      const first = c.src.bell.first.join();
      drop(c.src.entities, (e) => e.type === 'enemy' || (e.kind === 'pod' && e.at.join() !== first));
      drop(c.src.triggers, (t) => t.do.some((a) => a.wake));
    },
    level: 'C1E1M01',
  },
  {
    n: 10,
    title: 'Easy has every creature that Normal has',
    check: (c) => {
      const all = c.src.entities.filter((e) => e.type === 'enemy');
      return { seen: all.length, faults: all.filter((e) => e.skill === 'normal').map((e) => `the ${e.kind} at ${e.at} is missing on Easy`) };
    },
    spoil: (c) => (c.src.entities.find((e) => e.type === 'enemy').skill = 'normal'),
  },
  {
    n: 11,
    title: 'one creature steps forward that the level before did not have',
    toy: true,
    check: (c) => {
      const k = c.sheet.forward;
      if (!k) return { seen: 0, faults: [] };
      const mine = c.bodies.filter((b) => b.kind === k),
        faults = [];
      if (!mine.length) faults.push(`the sheet says ${k}, and there is none`);
      if (c.before?.bodies.some((b) => b.kind === k)) faults.push(`${k} was in ${c.before.id} already`);
      return { seen: 1, faults };
    },
    spoil: (c) => (c.sheet.forward = 'gaunt'),
  },
  {
    n: 12,
    title: 'three creatures or more are at their old jobs, in two places or more',
    toy: true,
    check: (c) => {
      const at = c.bodies.filter((b) => b.job && b.job !== 'bell'),
        where = new Set(at.map((b) => c.room(b.x, b.z)));
      return { seen: at.length, faults: at.length >= 3 && where.size >= 2 ? [] : [`${at.length} at work, in ${plural(where.size, 'room')}`] };
    },
    spoil: (c) => c.src.entities.forEach((e) => delete e.job),
  },
  {
    n: 13,
    title: 'there is no spot from which you can shoot for ever and never be hit',
    slow: true,
    deep: true,
    check: (c) => safeSpots(c),
    spoil: (c) => {
      // the start on top of a tower of eight metres, and only creatures who cannot shoot
      drop(c.src.entities, (e) => e.kind === 'bellhand' || e.hatch === 'bellhand');
      const at = [21, 16];
      c.src.entities.find((e) => e.type === 'player').at = at;
      c.src.heights[at[1]] = c.src.heights[at[1]].slice(0, at[0]) + 'g' + c.src.heights[at[1]].slice(at[0] + 1);
    },
    level: 'C1E1M01',
  },
  { n: 14, title: 'it can be finished with fists', files: ['fists'] },
  { n: 15, title: 'nobody is stuck, tangled or trapped', whole: ['traps', 'waiting-pods'] },
  {
    n: 16,
    title: 'everything breaks, falls or opens, except what holds the place up',
    files: ['bare-walls', 'fair-shot'],
    check: (c) => {
      const kinds = [...new Set(c.map.props.map((p) => p.kind))];
      return {
        seen: c.src.smash ? c.map.props.filter((p) => SMASH[p.kind]).length : 0,
        faults: kinds.filter((k) => !SMASH[k] && !STANDS[k] && (PROPS[k]?.radius ?? 1) > 0).map((k) => `a ${k} cannot be broken, and nobody said why`),
      };
    },
    spoil: (c) => c.src.entities.push({ type: 'prop', kind: 'organ', at: [9, 45] }),
  },
  {
    n: 17,
    title: 'three marked crates or more, in two places or more; they always give, nothing else does',
    check: (c) => {
      const all = c.map.props.filter((p) => p.supply),
        got = all.filter((p) => near4(c.reach, cellOf(c.map, p))),
        where = new Set(got.map((p) => c.room(p.x, p.z)));
      return { seen: all.length, faults: got.length >= 3 && where.size >= 2 ? [] : [`${got.length} within reach, in ${plural(where.size, 'room')}`] };
    },
    spoil: (c) => c.src.entities.forEach((e) => e.at[0] > 9 && delete e.supply),
  },
  {
    n: 18,
    title:
      'a window is a hole, for eyes, shots, Gaunts and Tollbearers, both ways: whoever is shut in a room the player shoots into can walk to a window and climb out',
    toy: true,
    check: (c) => ({ seen: windowsOf(c.map).length, faults: blind(c.map).map((q) => `the window at ${q} is only painted on`) }),
    spoil: (c) => c.src.windows.shift(), // (one that is painted on a wall; the last is the hut's, which has bars and no painting)
    level: 'C1E1M01',
  },
  { n: 19, title: 'every roof is whole, and nothing is drawn across an open way', files: ['roofs', 'bare-walls'] },
  { n: 20, title: 'nothing floats, pokes through or flickers', files: ['floating'], deep: true },
  {
    n: 21,
    title: 'it has one thing that no other level has, and it answers to you',
    toy: true,
    check: (c) => {
      const s = c.sheet.signature;
      if (!s) return { seen: 0, faults: [] };
      const of = (map) => s.field.split('.').reduce((o, k) => o?.[k], map), // ('tide.plug': the plug of a tide)
        else_ = ROAD.filter((id) => id !== c.id && of(read(`maps/${id}.json`)) !== undefined);
      return {
        seen: 1,
        faults: [
          ...(of(c.src) === undefined ? [`the map has no '${s.field}'`] : []),
          ...else_.map((id) => `${id} has it too: '${s.field}'`),
          ...(s.what?.length > 20 ? [] : ['the sheet does not say what it does']),
        ],
      };
    },
    spoil: (c) => (c.sheet.signature.field = 'doors'),
  },
  {
    n: 22,
    title: 'a high place you may climb or leave: over the floor, off the road, in sight, with something on it',
    toy: true,
    check: (c) => {
      const at = c.sheet.high?.at;
      if (!at) return { seen: 0, faults: [] };
      const { map } = c,
        up = map.floor(...at),
        round = [];
      for (let z = at[1] - 6; z <= at[1] + 6; z++) for (let x = at[0] - 6; x <= at[0] + 6; x++) if (x >= 0 && z >= 0 && x < map.w && z < map.h && !SHUT.includes(map.kind(x, z))) round.push(map.floor(x, z)); // prettier-ignore
      const off = (e) => Math.hypot(e.at[0] - at[0], e.at[1] - at[1]),
        road = Math.min(...c.route.filter((s) => s.at && s.op !== 'kill').map(off)),
        gift = c.src.entities.filter((e) => (e.type === 'pickup' || e.supply) && off(e) <= 3 && map.floor(...e.at) >= up - 0.6);
      return {
        seen: 1,
        faults: [
          ...(up - Math.min(...round) >= 1.5 ? [] : [`only ${(up - Math.min(...round)).toFixed(1)} m over the floor round it`]),
          ...(road >= 2.5 ? [] : ['the road goes over it: that is not a choice']),
          ...(gift.length ? [] : ['nothing is up there']),
          ...(c.reach.has(at.join()) || leapt(c, at) ? [] : ['nobody can get up there']),
        ],
      };
    },
    spoil: (c) => (c.sheet.high.at = [Math.floor(c.map.spawn.x / 2), Math.floor(c.map.spawn.z / 2)]),
  },
  { n: 23, title: 'it opens on a view that leads the eye', eyes: true },
  {
    n: 24,
    title: 'its own baked light, up to date; no black floor; lamps that can be shot down',
    files: ['light-stale', 'lampbake'],
    check: (c) => {
      const lamps = hungOf(c.map).filter((h) => /lamp|lantern/.test(h.kind)).length;
      return {
        seen: c.light ? lamps : 0,
        faults: [
          ...(!c.light ? ['its light was never baked'] : c.light.quick !== false ? ['a trial bake'] : c.light.hash !== lightHash(c.id) ? ['the light is out of date'] : []), // prettier-ignore
          ...(lamps >= 3 ? [] : [`${plural(lamps, 'lamp')} to shoot down`]),
        ],
      };
    },
    spoil: (c) => (c.light = { ...c.light, hash: 'of last week' }),
  },
  { n: 25, title: 'signs hang from something and can be read', whole: ['pictures'] },
  { n: 26, title: 'doors close rooms, keys lock, secrets can be noticed', whole: ['maps', 'level-floors'] },
  {
    n: 27,
    title: 'the objective is never empty, and moves on when a key is taken',
    slow: true,
    check: (c) => {
      const faults = [];
      for (const r of c.runs.slice(0, 2)) {
        if (!(r.says[0]?.t < 1 && r.says[0].text)) faults.push('nothing to do is named at the start');
        for (const s of r.says) if (!s.text) faults.push(`it goes blank after ${s.t.toFixed(0)} s`);
        for (const k of r.keys)
          if (!r.says.some((s) => s.t >= k.t - 0.05 && s.t < k.t + 3)) faults.push(`with the ${k.key} key in hand it still says '${k.before}'`);
        const locks = c.src.doors.filter((d) => d.key).length;
        if (r.says.length < 1 + locks) faults.push(`${plural(r.says.length, 'line')} for ${plural(locks, 'lock')}`);
      }
      return { seen: c.runs[0].says.length, faults: [...new Set(faults)] };
    },
    spoil: (c) => drop(c.src.triggers, (t) => t.when === 'key:iron'),
  },
  {
    n: 28,
    title: 'the objective names nothing that is not there',
    check: (c) => {
      const lines = orders(c),
        faults = [];
      for (const text of lines) for (const [re, ok] of WORDS) for (const m of text.matchAll(re)) if (!ok(c, m)) faults.push(`'${m[0]}' in '${text}'`);
      return { seen: lines.length, faults };
    },
    spoil: (c) => c.src.triggers.push({ id: 'x', when: 'start', do: [{ objective: 'Take the silver key to three Marksmen' }] }),
  },
  { n: 29, title: 'each new thing is taught once, where it is safe', eyes: true },
  { n: 30, title: 'nothing covers what you shoot at, or a pickup card', whole: ['frame-loop'], eyes: true },
  { n: 31, title: 'its maps mark only what you can see', whole: ['mapmarks'] },
  { n: 32, title: 'the results page, with Save, comes before the next level', whole: ['wayout'] },
  {
    n: 33,
    title: 'music of its own, not the tune of the level before, with a peak you reach on Easy',
    files: ['crescendo'],
    check: (c) => {
      const t = c.music[c.id]?.tune;
      if (!t) return { seen: 0, faults: [] };
      return { seen: 1, faults: c.before && c.music[c.before.id]?.tune === t ? [`'${t}' is the tune of ${c.before.id}`] : [] };
    },
    spoil: (c) => (c.music = { ...c.music, [c.id]: { tune: c.music[c.before.id].tune } }),
  },
  { n: 34, title: 'the bell and the sounds never annoy', eyes: true },
  { n: 35, title: 'it starts at once and turns no painting into text', files: ['load-speed', 'prebuild'] },
  { n: 36, title: 'nothing freezes the first time it happens', files: ['late-shaders'] },
  { n: 37, title: 'it gives its memory back', files: ['leaks'] },
  {
    n: 38,
    title: 'a picture in under 16.7 ms on an imitated weak laptop',
    probe: 'node tools/dev/probe-weak.mjs (a browser job)',
    eyes: true,
  },
  { n: 39, title: 'a save brings everything back, broken things included', whole: ['smash', 'falls', 'topple', 'quay-bell'] },
  {
    n: 40,
    title: 'a breath on arrival: nobody hurts you in the first three seconds',
    slow: true,
    check: (c) => ({
      seen: c.runs.length,
      faults: c.runs.filter((r) => r.hurts[0]?.t < EASY.breath).map((r) => `robot ${r.seed} is hurt after ${r.hurts[0].t.toFixed(1)} s`),
    }),
    spoil: (c) => {
      const [x, z] = [Math.floor(c.map.spawn.x / 2), Math.floor(c.map.spawn.z / 2)];
      c._map = null;
      for (const dx of [1, 2, 3]) c.src.entities.push({ type: 'enemy', kind: 'gaunt', at: [x + dx, z], facing: 'west' });
    },
    level: 'C1E1M01',
  },
  {
    n: 41,
    title: 'no tar barrel beside the start, the exit, a door, a key or a new gun',
    check: (c) => {
      const S = c.map.cell,
        spots = [
          ['the start', c.map.spawn.x, c.map.spawn.z],
          ...c.src.doors.map((d) => ['a door', (d.at[0] + 0.5) * S, (d.at[1] + 0.5) * S]),
          ...c.src.entities.filter((e) => e.type === 'exit' || /^(key|weapon)_/.test(e.kind ?? '')).map((e) => [e.kind ?? 'the exit', (e.at[0] + 0.5) * S, (e.at[1] + 0.5) * S]), // prettier-ignore
        ],
        tar = c.map.props.filter((p) => p.volatile);
      return {
        seen: spots.length,
        faults: tar.flatMap((p) => spots.filter(([, x, z]) => Math.hypot(p.x - x, p.z - z) < 3).map(([who]) => `tar at ${cellOf(c.map, p)} beside ${who}`)),
      };
    },
    spoil: (c) => (c.src.entities.find((e) => e.volatile).at = [9, 29]), // (a step from the rivet gun)
  },
  {
    n: 42,
    title: 'with everything broken and fallen, the keys and the way out can still be reached',
    check: (c) => {
      const src = structuredClone(c.src);
      drop(src.entities, (e) => e.type === 'prop' && SMASH[e.kind]);
      const got = reached(parseMap(src)),
        must = src.entities.filter((e) => e.type === 'exit' || /^key_/.test(e.kind ?? ''));
      return { seen: must.length, faults: must.filter((e) => !near4(got, e.at.map(Math.floor))).map((e) => `${e.kind ?? 'the exit'} at ${e.at} is cut off`) };
    },
    spoil: (c) => {
      // three walls round the way out
      const x = c.src.entities.find((e) => e.type === 'exit').at;
      drop(c.src.entities, (e) => e.type !== 'exit' && e.type !== 'player' && Math.hypot(e.at[0] - x[0], e.at[1] - x[1]) < 2);
      c.src.grid = c.src.grid.map((r, z) =>
        Math.abs(z - x[1]) <= 1 ? [...r].map((ch, i) => (Math.abs(i - x[0]) <= 1 && (i !== x[0] || z !== x[1]) ? '#' : ch)).join('') : r,
      );
    },
  },
  {
    n: 43,
    title: 'every big fight has something to run round: one thing, and two where ten or more are after you',
    check: (c) => {
      const all = fights(c),
        isles = islands(c);
      return {
        seen: all.length,
        faults: all
          .map((f) => ({ f, n: inside(c, isles, f.room).length }))
          .filter(({ f, n }) => n < (f.bodies.length >= 2 * BIG ? 2 : 1))
          .map(({ f, n }) => `${f.bodies.length} bodies in the room at ${f.at}, and ${n ? 'one thing' : 'nothing'} to run round`),
      };
    },
    spoil: (c) => {
      // (the churchyard of Lamplighter Hill as it was: a crowd in an empty yard)
      drop(c.src.entities, (e) => e.type === 'prop' && PROPS[e.kind]?.blocksCell && e.kind !== 'pod');
      const door = ([x, z]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => ['door', 'secret'].includes(c.map.kind(x + i, z + j))), // prettier-ignore
        isles = islands(c).filter((q) => !q.some(door));
      c.src.grid = c.src.grid.map((r, z) => [...r].map((ch, x) => (isles.some((q) => q.some(([a, b]) => a === x && b === z)) ? ':' : ch)).join(''));
      delete c._map;
      delete c._room;
      delete c._bodies;
    },
  },
  {
    n: 44,
    title: 'the way out is fought for: three pods or more open for you in the last twenty-five seconds, or in the fight that unlocks it and ends in them',
    slow: true,
    check: (c) => {
      const mean = c.runs.reduce((n, r) => n + r.last, 0) / c.runs.length;
      return { seen: c.runs.length, faults: mean >= LAST.pods ? [] : [`${mean.toFixed(1)} pods open in the last ${LAST.seconds} seconds: she walks out`] };
    },
    spoil: (c) => {
      // (the summit of Lamplighter Hill as it was: a ring opened them while she was still down the hill, and the top was empty)
      for (const e of c.src.entities) delete e.guards;
    },
    level: 'C1E1M05',
  },
  {
    n: 45,
    title: 'every secret says what you missed, holds something, and nobody walks into it by accident',
    slow: true,
    check: (c) => {
      const all = c.src.secrets ?? [],
        faults = [];
      for (const s of all) {
        // (behind a door the whole room counts, its `cells` are only the middle of it; a place without a door is just what it says)
        const mine = s.place ? [] : s.cells.map((q) => roomAt(c, q)),
          inside = (e) => s.cells.some(([x, z]) => Math.floor(e.at[0]) === x && Math.floor(e.at[1]) === z) || mine.includes(roomAt(c, e.at));
        if (!s.tease) faults.push(`${s.id}: the results page has no line for whoever missed it`);
        if (!c.src.entities.some((e) => (e.type === 'pickup' || e.type === 'exit' || e.supply) && inside(e))) faults.push(`${s.id}: there is nothing in it`);
        const by = c.runs.filter((r) => r.secrets.includes(s.id)).length;
        if (by) faults.push(`${s.id}: ${by} of ${c.runs.length} robots found it on the straight way, looking for nothing`);
      }
      // (a secret level may do without: whoever stands in it has found the secret)
      return { seen: all.length || (/S\d\d$/.test(c.id) ? 1 : 0), faults };
    },
    spoil: (c) => {
      // (a place that lies on the road, with no line and nothing on it: "you found a secret" for walking)
      c.src.secrets.push({ id: 'x', place: true, cells: [c.route.filter((o) => o.op === 'goto')[3].at] });
    },
  },
];
/** what a check's answer means for a level: { state: pass | fail | excused, why }. Nothing to look at is a failure, unless a toy row is excused in the level's sheet */
export function verdict(l, c, { seen, faults }) {
  const why = c.sheet.excused?.[l.n];
  if (l.toy && why && (faults.length || !seen)) return { state: 'excused', why };
  if (faults.length) return { state: 'fail', why: faults.slice(0, 4).join('; ') + (faults.length > 4 ? `; and ${faults.length - 4} more` : '') };
  return seen ? { state: 'pass', why: '' } : { state: 'fail', why: 'there is nothing of the kind in this level' };
}

/** (`use`: he reaches out once, for what is taken by hand) */
function listen(w, seconds, use = false) {
  const heard = [];
  for (let i = 0; i < seconds * 60; i++) {
    step(w, { move: [0, 0], yaw: 0, pitch: 0, fire: false, aim: false, sprint: false, use: use && i === 0, weapon: null, weaponStep: 0, map: false });
    heard.push(...drainEvents(w));
  }
  return heard;
}
const roomAt = (c, at) => c.room((at[0] + 0.5) * c.map.cell, (at[1] + 0.5) * c.map.cell);
/** on a map with `leaps`: ground one can get to with a running leap, over a gap of two cells at most, from a place no lower than half a metre under it */
const leapt = ({ map, reach: r }, [x, z]) =>
  map.leaps &&
  [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => r.has(`${x + 3 * a},${z + 3 * b}`) && map.floor(x + 3 * a, z + 3 * b) >= map.floor(x, z) - 0.5 && [1, 2].every((n) => !SHUT.includes(map.kind(x + n * a, z + n * b)))); // prettier-ignore
const near4 = (reached, [x, z]) => [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => reached.has(`${x + a},${z + b}`)); // prettier-ignore
/** windows with a room behind them that are not open both ways (panes.js); one that looks out over the roof of a low room has the sky behind it */
/** windows nobody can look through: painted on a wall, or cut in one that is two walls thick */
const blind = (map) => [
  ...painted(map),
  ...(map.windows ?? []).filter((w) => [1, -1].some((s) => map.kind(w.at[0] + w.n[0] * s, w.at[1] + w.n[1] * s) === 'wall')).map((w) => w.at.join()),
];
const painted = (map) =>
  windowsOf(map)
    .filter((w) => {
      const [x, z] = [w.cell[0] - w.n[0], w.cell[1] - w.n[2]];
      return ['floor', 'outdoor'].includes(map.kind(x, z)) && w.p[1] - w.h / 2 < map.ceilingAt(x, z) && !map.panes?.has(w.cell[1] * map.w + w.cell[0]);
    })
    .map((w) => w.cell.join());

/** the four nearest you can see within twenty-two metres (further off, across a harbour, a shot at them is a long shot and they are nobody's fight), out of their pods and after you; nobody else is there. Returns how many */
const fixed = (w, e) => !!w.map.choir && (e.group === w.map.choir.group || !!ENEMIES[e.kind].node);
export function crowd(c, w) {
  const p = w.player,
    { map } = c,
    seen = c.bodies
      .map((b) => ({ ...b, d: Math.hypot(b.x - p.x, b.z - p.z) }))
      .filter((b) => b.d > 3 && b.d < 22 && hasLOS(w, p.x, p.z, b.x, b.z))
      .filter((b) => !map.tide?.plug || ENEMIES[b.kind].flying || !deepAt(w, Math.floor(b.x / map.cell), Math.floor(b.z / map.cell))) // (who is under the black water is nobody's yet)
      .sort((a, b) => a.d - b.d)
      .slice(0, 4);
  // (he who hangs and his bells are part of the place: choir.js)
  w.enemies.splice(0, w.enemies.length, ...w.enemies.filter((e) => fixed(w, e)));
  for (const b of seen) {
    const e = spawnEnemy(w, b.kind, b.x, b.z);
    stepOutOfProp(w, e); // (as podbell.js does: nobody comes out inside the stalk his pod hung from)
    wakeEnemy(w, e, false, true);
  }
  if (w.bell) w.bell = null;
  return seen.length;
}
/**
 * A SAFE SPOT: you can hit somebody from there, and in forty seconds nobody hits you or comes near. Whoever you can see is let out and set on you;
 * you stand still, make the noise of a gun and cannot die. `every` = how many of the places are tried. (`shown` = the seconds that somebody stood where a
 * shot of yours would have reached: one who goes out of your sight to find the way up to you is no target, and no fault)
 */
export function safeSpots(c, every = 3) {
  const { map } = c,
    S = map.cell,
    faults = [],
    places = [...c.reach].map((k) => k.split(',').map(Number)).filter((_, i) => i % every === 0),
    // (a level whose water goes is two levels: every place is tried with the water in it and without)
    spots = places.flatMap((q) => (map.tide?.plug ? [[...q, false], [...q, true]] : [[...q, false]])); // prettier-ignore
  let seen = 0;
  for (const [cx, cz, dry] of spots) {
    const w = createWorld(map, { seed: 1, difficulty: 'easy' }),
      p = w.player;
    if (!dry && deepAt(w, cx, cz)) continue;
    if (dry) Object.assign(w, { plug: { at: 0 }, tick: Math.ceil(drainTime(map) / TICK) + 1 }); // whoever stands here has let the water out
    Object.assign(p, { x: (cx + 0.5) * S, z: (cz + 0.5) * S, y: map.floor(cx, cz), hp: 1e6 });
    const mine = (map.secrets ?? []).filter((s) => s.panel && s.cells.some(([x, z]) => x === cx && z === cz)).map((s) => s.panel.join()); // (and the wall of the secret he stands in)
    const lift = map.sectorAt(cx, cz); // (whoever stands on a floor that moves came onto it at its lower end; up on the ferry's raised ramp nobody ever stands)
    if (lift >= 0) (Object.assign(w.sectors[lift], { h: map.sectors[lift].low, target: map.sectors[lift].low }), (p.y = map.sectors[lift].low));
    for (const d of w.doors) if (!d.secret || mine.includes(d.cx + ',' + d.cz)) Object.assign(d, { key: null, open: 1, target: 1, hold: -1e6 }); // whoever stands here has opened them
    const shown = crowd(c, w);
    if (!shown) continue;
    seen++;
    let near = 99,
      target = 0;
    // (twenty seconds; and twenty more before a place is called safe: since a toll opens the nearest pod, the next one may be on his way)
    for (let i = 0; i < 40 * 60 && !w.stats.damageTaken && (i < 20 * 60 || near > 2.5); i++) {
      if (i % 60 === 0) {
        noise(w, p.x, p.z, 30);
        if (w.enemies.some((e) => e.state !== 'dead' && !fixed(w, e) && hasLOS(w, p.x, p.z, e.x, e.z))) target++;
      }
      step(w, { move: [0, 0], yaw: 0, pitch: 0, fire: false, aim: false, sprint: false, use: false, weapon: null, weaponStep: 0, map: false });
      drainEvents(w);
      for (const e of w.enemies) if (e.state !== 'dead' && !fixed(w, e)) near = Math.min(near, Math.hypot(e.x - p.x, e.z - p.z) + Math.abs(e.y - p.y));
    }
    if (w.status === 'playing' && !w.stats.damageTaken && near > 2.5 && target > 5)
      faults.push(
        `${cx},${cz}${dry ? ' (drained)' : ''}: ${plural(shown, 'creature')} in sight, and in forty seconds none came nearer than ${near.toFixed(0)} m or hit`,
      );
  }
  return { seen, faults };
}
