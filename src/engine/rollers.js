// THE COUNTING BOARD COMES DOWN (the owner, 2026-12-24: what falls should be of use in the fight). Each half of the board over the Long Room carries three iron
// number wheels, taller than a man. Shoot a half and its wheels drop off the wall, roll away from it, over the edge of the gallery and down the hall, over
// whoever is in their lane and through the furniture, until a wall or their own weight stops them, and there they break.
// `rollers: [{ id, at: [x, y, z], n: [nx, nz] }]` on the map, in metres: the middle of the wheels on the wall's face, and the way off the wall.
// The lane is worked out once for a map from its floors and walls: a list of places, one for each tick, so the picture reads the same ones (render/tally.js)
// and a loaded save finds the wheels where they were. State: the entry falls.js keeps for whatever hangs, { at, down, hit: [ids] }.
import { ENEMIES, TICK } from './defs.js';

export const ROLL = Object.freeze({
  r: 1.62, // a wheel's radius
  half: 2.2, // half the width of the lane: three wheels side by side, and what sticks out
  dmg: 400,
  you: 45,
  g: 17,
  push: 2.6, // m/s off the wall
  gain: 7, // m/s², while it is heavy and going downhill
  top: 8.6, // m/s
  drag: 0.32, // of its speed, lost each second after that
  climb: 1.1, // m: the highest step it goes up
  most: 14 / TICK, // ticks
});

export const rollersOf = (map) =>
  (map.rollers ?? []).map((q) => ({ key: 'roll:' + q.id, kind: 'drums', id: q.id, x: q.at[0], y: q.at[1], z: q.at[2], n: q.n, half: ROLL.half }));

const lanes = new WeakMap();
/** where the middle of the wheels is at each tick after they were shot off: [{ x, y, z, turn (radians rolled), ground }] */
export function laneOf(map, h) {
  let of = lanes.get(map);
  if (!of) lanes.set(map, (of = new Map()));
  if (of.has(h.key)) return of.get(h.key);
  const S = map.cell,
    [nx, nz] = h.n,
    cell = (d, s) => [Math.floor((h.x + nx * d + nz * s) / S), Math.floor((h.z + nz * d + nx * s) / S)],
    across = [-1.6, -0.6, 0.6, 1.6],
    solid = (d) => across.some((s) => ['wall', 'door', 'secret'].includes(map.kind(...cell(d, s)))),
    floor = (d) => Math.max(...across.map((s) => map.floor(...cell(d, s)))),
    out = [];
  let d = 0.35 - ROLL.r,
    y = h.y,
    v = 7,
    vy = 0,
    turn = 0,
    age = 0;
  for (let k = 0; k < ROLL.most; k++) {
    const free = d > ROLL.r;
    if (!free) v = 7;
    else if (v === 7 && !age) v = ROLL.push;
    d += v * TICK;
    // it rests on the highest floor under its middle half
    const under = d < 0.6 ? floor(0.6) : Math.max(floor(d - 0.5), floor(d), floor(d + 0.5)),
      rest = under + ROLL.r;
    vy -= ROLL.g * TICK;
    y += vy * TICK;
    let ground = false;
    if (y <= rest) {
      if (free && rest - y > ROLL.climb) break; // a ledge it cannot take
      y = Math.min(rest, Math.max(y, y + 5 * TICK));
      if (rest - y < 0.05) y = rest;
      vy = vy < -4 ? -vy * 0.22 : 0;
      ground = true;
    }
    if (free && ground) {
      age += TICK;
      v = age < 1.6 ? Math.min(ROLL.top, v + ROLL.gain * TICK) : v * (1 - ROLL.drag * TICK);
    }
    turn += (free ? v : 0) * (TICK / ROLL.r);
    out.push({ x: h.x + nx * d, y, z: h.z + nz * d, turn, ground });
    if ((free && solid(d + ROLL.r * 0.9)) || (age > 2 && v < 1.4)) break;
  }
  of.set(h.key, out);
  return out;
}

/** is (x, y, z) on that half of the board? */
export function onBoard(h, x, y, z) {
  const [nx, nz] = h.n,
    d = (x - h.x) * nx + (z - h.z) * nz,
    s = (x - h.x) * nz + (z - h.z) * nx;
  return d > -0.2 && d < 0.75 && Math.abs(s) < h.half + 0.1 && Math.abs(y - h.y) < 1.35;
}
/** whom the wheels touch at a place of their lane */
export function underWheels(w, h, at) {
  const [nx, nz] = h.n,
    reach = (o, r) => {
      const d = (o.x - at.x) * nx + (o.z - at.z) * nz,
        s = (o.x - at.x) * nz + (o.z - at.z) * nx;
      return Math.abs(d) < ROLL.r * 0.8 + r * 0.5 && Math.abs(s) < h.half + r * 0.5 && (o.y ?? 0) < at.y + ROLL.r * 0.7 && (o.y ?? 0) > at.y - ROLL.r - 1;
    };
  return { them: w.enemies.filter((e) => e.state !== 'dead' && !ENEMIES[e.kind].node && reach(e, ENEMIES[e.kind].radius)), her: reach(w.player, 0.4), reach };
}

/** what is wrong with src.rollers */
export function rollerErrors(src) {
  const bad = [];
  for (const q of src.rollers ?? [])
    if (
      !q?.id ||
      !Array.isArray(q.at) ||
      q.at.length !== 3 ||
      !q.at.every(Number.isFinite) ||
      !Array.isArray(q.n) ||
      Math.abs(q.n[0]) + Math.abs(q.n[1]) !== 1 ||
      !src.smash
    )
      bad.push(`roller ${q?.id}: { id, at: [x, y, z], n: one step off its wall } on a map with smash`);
  return bad;
}
