// THE HANDS IN A RELOAD, the kit: moves, hands, falling things (the motions are reload-guns.js, the door is reload-anim.js).
// Where the gun, its moving parts and Ines's two hands are at every instant of every reload. Pure in time: the pose is a function
// of `p.rl` (engine/clips.js, whose table also times the count and the sounds), so tools/dev/rast-weapon.mjs draws the very frame the game draws
// (`--rl=dry --t=0.6`). A gun's maker (models_*.js) names the parts that move in `rig.parts`; everything here is in the gun's own space.
// The rules (the owner: "as realistic as we can get it"): a hand TOUCHES what it moves; nothing appears or vanishes in sight (what goes, falls out of
// the picture; what comes, comes up from the belt); the gun has weight and answers every push; the number that goes in is the number that is loaded.
import * as THREE from 'three';
import { HIP, HIP_SCALE } from './weapon-pose.js';

const PI = Math.PI,
  smooth = (x) => x * x * (3 - 2 * x),
  clamp01 = (x) => Math.min(1, Math.max(0, x)),
  mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k),
  add = (a, b) => a.map((v, i) => v + (b[i] ?? 0));
/** how a move arrives: it is thrown at its end (snap), it leaves fast and settles (soft), it goes past and comes back (over); eased when nothing is said */
const EASE = {
  snap: (u) => u * u * u,
  soft: (u) => 1 - (1 - u ** 1.6) ** 2.4, // (from rest: a hand that is at full speed in its first sixtieth of a second reads as a jump)
  over: (u) => 1 + 2.4 * (u - 1) ** 3 + 1.4 * (u - 1) ** 2,
};
/** the value at `t` of keys [[time, [numbers], how?], ...] */
function track(t, keys) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++)
    if (t < keys[i][0]) {
      const u = (t - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0]);
      return mix(keys[i - 1][1], keys[i][1], (EASE[keys[i][2]] ?? smooth)(u));
    }
  return keys.at(-1)[1];
}
/*
 * THE TEMPO. The motions are written in beats (reload-guns.js BEATS); how many seconds lie between two beats is the table's business (engine/clips.js), so a
 * reload can be made slower without touching one motion. A blow, a falling thing and smoke do not slow down with the hands: they are timed in seconds.
 */
let beats = null,
  secs = null;
const between = (x, from, to) => {
  let i = 1;
  while (i < from.length - 1 && x > from[i]) i++;
  return to[i - 1] + ((x - from[i - 1]) * (to[i] - to[i - 1])) / (from[i] - from[i - 1]);
};
/** the beat a reload is at after `t` seconds; what follows (knock, ring, falling, smoke) reads this segment's tempo */
function tempo(marks, S, t) {
  beats = [0, ...marks];
  secs = [0, ...S.steps.map((s) => s[0]), S.T];
  return between(t, secs, beats);
}
/** seconds from beat `at` to beat `t` */
const since = (t, at) => (beats ? between(t, beats, secs) - between(at, beats, secs) : t - at);
/** a push that dies away: 0 before `at`, 1 at once, gone after `len` */
const knock = (t, at, len = 0.16) => (t < at ? 0 : (1 - clamp01(since(t, at) / len)) ** 2);
/** metal that rings after a blow: a push that swings back and forth while it dies */
const ring = (t, at, len = 0.3, w = 26) => (t < at ? 0 : (1 - clamp01(since(t, at) / len)) ** 2 * Math.cos(since(t, at) * w));
/** a bump: up and down again between a and b */
const bump = (t, a, b) => Math.sin(PI * clamp01((t - a) / (b - a)));

/** a hand of the rig (gunkit.js fist()): where it lives, and how it goes somewhere else */
const E = new THREE.Euler(),
  Q = new THREE.Quaternion(),
  V = new THREE.Vector3();
function reach(h, at, gun, shape = 'glove') {
  if (h.shapes) for (const [id, m] of Object.entries(h.shapes)) m.visible = id === shape;
  const hand = h.shapes?.[shape] ?? h.hand;
  hand.position.set(at[0], at[1], at[2]);
  hand.rotation.set(at[3], at[4], at[5]);
  // (the gun turns in her hands; her shoulders do not turn with it: they are put back where they were)
  const back = (p, move) => {
    V.set(...p);
    if (gun) {
      if (move) V.set(p[0] - gun[0] / HIP_SCALE, p[1] - gun[1] / HIP_SCALE, p[2] - gun[2] / HIP_SCALE);
      V.applyQuaternion(Q.setFromEuler(E.set(gun[3], gun[4], gun[5])).invert());
    }
    return [V.x, V.y, V.z];
  };
  h.arm.aim(back(h.shoulder, true), [at[0], at[1], at[2]], back(h.pole, false));
}
const homeOf = (h) => [...h.at, ...h.rot];
const place = (o, at, on = true) => {
  o.visible = on;
  if (!on) return;
  o.position.set(at[0], at[1], at[2]);
  o.rotation.set(at[3] ?? 0, at[4] ?? 0, at[5] ?? 0);
};
/** a thing let go of at `from` with speed `v` (gun space), `dt` seconds ago: it falls out of the picture, turning */
function falling(o, dt, from, v, spin) {
  place(
    o,
    [from[0] + v[0] * dt, from[1] + v[1] * dt - 5.2 * dt * dt, from[2] + v[2] * dt, ...spin.map((s, i) => (from[3 + i] ?? 0) + s * dt)],
    dt >= 0 && dt < 0.75,
  );
}
/** smoke out of an open breech: puffs that rise, widen and thin */
function smoke(puffs, dt, at) {
  puffs?.forEach((m, i) => {
    const t = dt - i * 0.05,
      u = t / 0.7;
    m.visible = t > 0 && u < 1;
    if (!m.visible) return;
    m.position.set(at[0] + (i % 2 ? 0.03 : -0.03) * (1 + u), at[1] + 0.02 + 0.22 * u, at[2] + 0.03 * i * u);
    m.scale.set(0.25 + 0.9 * u, 0.5 + 2.6 * u, 0.25 + 0.9 * u); // (a wisp that climbs, not a ball)
    m.material.opacity = 0.09 * (1 - u) ** 1.5;
  });
}
const BELT = [-0.42, -0.6, 0.12]; // where the left hand goes for the next one: below the picture

/** what a hand holds, in the hand's own space (workhand.js, at the size it is drawn) */
const TIPS = [0.034, -0.072, -0.118],
  TWO = [0.03, -0.066, -0.135],
  PALM = [0.012, -0.075, -0.05];
const turned = (d, r) => V.set(...d).applyEuler(E.set(r[0], r[1], r[2]));
/** where the hand must be, turned by `rot`, for its grip to be exactly at `item` */
function handAt(item, rot, g = TIPS) {
  const v = turned(g, rot);
  return [item[0] - v.x, item[1] - v.y, item[2] - v.z, ...rot];
}
/** and the other way: where the thing in its grip is */
function heldBy(L, g = TIPS) {
  const v = turned(g, L.slice(3));
  return [L[0] + v.x, L[1] + v.y, L[2] + v.z];
}

/**
 * the camera's side of it: the gun's offset [x, y, z, rx, ry, rz] that puts the point `p` of the gun at `eye` (metres from the eye: right, up, -forward)
 * when it is turned by `rot`. A reload is framed by what the player must SEE (an open breech), not by where the grip happens to be
 */
function frame(p, eye, rot) {
  V.set(...p)
    .multiplyScalar(HIP_SCALE)
    .applyEuler(E.set(rot[0], rot[1] + 0.1, rot[2]));
  return [eye[0] - V.x - HIP.x, eye[1] - V.y - HIP.y, eye[2] - V.z - HIP.z, ...rot];
}
const REST = [0, 0, 0, 0, 0, 0];

export {
  smooth,
  clamp01,
  mix,
  add,
  knock,
  ring,
  bump,
  homeOf,
  place,
  falling,
  smoke,
  BELT,
  reach,
  TIPS,
  TWO,
  PALM,
  handAt,
  heldBy,
  frame,
  REST,
  track,
  tempo,
  since,
};
