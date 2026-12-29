// THE MOTOR CARS GO UP (the owner, F9 on level 6, 2026-12-29: "Can't blow up cars..."). A map with `smash: true` may say `motors: [{ at: [x, y, z] metres, turn, kind }]`:
// cars drawn as set pieces (render/motorcars.js) that are solid to the player's shots. Enough lead, or one flare, and the tank is alight; it hisses for a
// moment, to get away or to let them come to it, and goes up as a tar barrel does, only bigger. One beside another sets it off. The wreck stays where it was:
// the cells under it (the map's `solid` props) are shut before and after, so nobody's way changes.
// Plain data in the world, made by the first hit: w.smash.motors = { place in map.motors: { hp } or { due: the tick it blows } or { at: the tick it blew } }. No RNG.
import { emit } from './simcore.js';
import { TICK } from './defs.js';
import * as DM from './dmath.js';

export const MOTOR = Object.freeze({
  hp: 45, // (a flare, a harpoon or a barrel of shot; four or five rounds of the carbine)
  slow: 84, // ticks from the shot that lit it to the burst
  chain: 16, // and when another blast set it off
  long: 2.05, // half its length, half its width and its height: what a shot can meet
  wide: 0.98,
  tall: 1.75,
  tank: 0.7, // metres over its wheels where it bursts
  def: { splash: 5.6, splashDamage: 170, direct: 0, knock: 2.1, selfDamage: 0.34, burn: { r: 2.4, t: 6, dps: 10, max: 8 } },
});
const KINDS = ['saloon', 'van', 'tourer'];

export const motorState = (w, i) => w.smash?.motors?.[i] ?? null;
const whole = (w, i) => motorState(w, i)?.at == null;
/** how far a point is from the car (0 = inside) */
function gap(m, x, y, z) {
  const [mx, my, mz] = m.at,
    c = DM.cos(m.turn),
    s = DM.sin(m.turn),
    dx = x - mx,
    dz = z - mz;
  return Math.hypot(
    Math.max(0, Math.abs(dx * c - dz * s) - MOTOR.long),
    Math.max(0, my - y, y - my - MOTOR.tall),
    Math.max(0, Math.abs(dx * s + dz * c) - MOTOR.wide),
  );
}
/** the car at this point that has not gone up yet: its place in map.motors, or -1. `slack`: the post a shot stopped at is round and stands a little out of the body */
export function motorAt(w, x, y, z, slack = 0) {
  return w.map.motors.findIndex((m, i) => Math.abs(x - m.at[0]) < 3 && Math.abs(z - m.at[2]) < 3 && gap(m, x, y, z) <= slack && whole(w, i));
}
/** the car a blow in this direction meets within `reach`: { i, x, y, z }, or null (whoever stands before a car means the car, not its bonnet's exact height) */
export function motorInReach(w, reach) {
  const p = w.player;
  if (!w.map.motors.length) return null;
  for (let d = 0.3; d <= reach + 0.3; d += 0.15) {
    const x = p.x - DM.sin(p.yaw) * d,
      z = p.z - DM.cos(p.yaw) * d,
      i = motorAt(w, x, p.y + 0.8, z);
    if (i >= 0) return { i, x, y: p.y + 0.8, z };
  }
  return null;
}
export function hurtMotor(w, i, dmg, how, x, y, z) {
  if (!(dmg > 0) || !whole(w, i)) return;
  const all = ((w.smash ??= { hp: {}, gone: [] }).motors ??= {}),
    s = all[i] ?? { hp: MOTOR.hp },
    due = w.tick + (how === 'chain' ? MOTOR.chain : MOTOR.slow);
  emit(w, 'motor_hit', { i, x, y, z, how });
  if (s.due != null) {
    if (due < s.due) s.due = due;
    return;
  }
  if (s.hp > dmg) {
    all[i] = { hp: s.hp - dmg };
    return;
  }
  all[i] = { due };
  const [mx, my, mz] = w.map.motors[i].at;
  emit(w, 'motor_lit', { i, x: mx, y: my + MOTOR.tank, z: mz });
}
/** a burst at (x, y, z). `chain`: it was a car or a barrel, so what it lights does not wait */
export function blastMotors(w, x, y, z, def, chain = false) {
  w.map.motors.forEach((m, i) => {
    const d = gap(m, x, y, z);
    if (d < def.splash) hurtMotor(w, i, def.splashDamage * (1 - d / def.splash) + def.direct, chain ? 'chain' : 'blast', x, y, z);
  });
}
/** one tick: the tanks whose time has come. `burst(x, y, z, def)` is the weapons' own explosion */
export function updateMotors(w, burst) {
  const all = w.smash?.motors;
  if (!all) return;
  for (const [k, s] of Object.entries(all)) {
    if (s.due == null || w.tick < s.due) continue;
    const [x, y, z] = w.map.motors[k].at;
    all[k] = { at: w.tick };
    emit(w, 'motor_blow', { i: Number(k), x, y: y + MOTOR.tank, z });
    burst(x, y + MOTOR.tank, z, MOTOR.def);
  }
}
/** what is wrong with a map source's `motors` */
export function motorRules(src) {
  if (src.motors === undefined) return [];
  if (!src.smash || !Array.isArray(src.motors)) return ['motors: a list, on a map with smash'];
  return src.motors.flatMap((m, i) =>
    Array.isArray(m?.at) && m.at.length === 3 && m.at.every(Number.isFinite) && Number.isFinite(m.turn) && KINDS.includes(m.kind)
      ? []
      : [`motors ${i}: at: [x, y, z] metres, turn, kind (${KINDS.join(', ')})`],
  );
}
/** a saved `motors` the map could have made */
export function motorErrors(map, all, tick) {
  if (all === undefined) return [];
  if (!all || typeof all !== 'object' || Array.isArray(all)) return ['the burnt cars are damaged'];
  const when = (t, end) => Number.isInteger(t) && t >= 0 && t <= end;
  for (const [i, s] of Object.entries(all)) {
    if (!map.motors[i] || !s || typeof s !== 'object' || Object.keys(s).length !== 1) return ['an unknown burnt car'];
    if (!('at' in s ? when(s.at, tick) : 'due' in s ? when(s.due, tick + MOTOR.slow) : s.hp > 0 && s.hp <= MOTOR.hp)) return ['an impossible burnt car'];
  }
  return [];
}
/** seconds since it caught fire (negative: not yet), for the picture */
export const burnt = (w, i, alpha = 0) => {
  const s = motorState(w, i);
  return s?.at != null ? (w.tick - s.at + alpha) * TICK : -1;
};
