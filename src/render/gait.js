// WALKING (2026-12-30). A foot that carries somebody stands still on the ground while the body passes over it; the other one is picked up and swung through. Until now every
// creature on two legs did it the other way round: the lifted foot went back and the standing one slid FORWARD (measured by tools/dev/foot-slide.mjs: one's planted
// foot ran at 1.8 times his own speed). Nobody could name it, everybody felt it: they floated. Now the walk starts from where the foot must be and the hip and the knee
// are worked out from that (inverse kinematics: two bones, one triangle).
const { sin, cos, PI } = Math;
const smooth = (t) => t * t * (3 - 2 * t);

/** hip and knee angles (rotation.x; the knee bends the shin back) that put the ankle at (z, y) from the hip; `a`, `b` = the thigh and the shin */
export function reach(a, b, z, y, bird = false) {
  const D = Math.min((a + b) * 0.9995, Math.hypot(z, y)),
    knee = Math.acos(Math.max(-1, Math.min(1, (D * D - a * a - b * b) / (2 * a * b))));
  const way = bird ? -1 : 1; // (a bird's knee, which is its ankle, goes the other way)
  return [Math.atan2(-z, -y) - way * Math.atan2(b * sin(knee), a + b * cos(knee)), way * knee];
}
export const GAIT = { stand: 0.56, strike: -0.24, peel: 0.62, from: 0.62, toe: 0.13, lift: 0.1 };
/**
 * one step of a leg, for the phase of the walk (`side` 0 = the leg that stands while cos(phase) > 0, 1 = the other). `half` = from under the hip to where the foot comes
 * down, in metres. Gives how far before the hip the ankle is, how high it is over where it stands flat, and how the foot is pitched (positive = toe down).
 */
export function step(phase, side, half, lift = GAIT.lift) {
  const u = ((phase + PI * GAIT.stand + side * PI) / (2 * PI)) % 1,
    t = u < 0 ? u + 1 : u;
  if (t < GAIT.stand) {
    // it stands: the ground takes it back at the speed the body goes forward. The heel lands, the sole comes down, and at the end the heel peels off over the toe
    const s = t / GAIT.stand,
      land = 1 - smooth(Math.min(1, s / 0.16)),
      peel = smooth(Math.max(0, (s - GAIT.from) / (1 - GAIT.from)));
    return { z: half * (1 - 2 * s), up: GAIT.toe * sin(GAIT.peel * peel) + 0.012 * land, pitch: GAIT.strike * land + GAIT.peel * peel };
  }
  const s = (t - GAIT.stand) / (1 - GAIT.stand),
    k = smooth(s);
  return {
    z: half * (2 * k - 1),
    up: lift * sin(PI * s) + GAIT.toe * sin(GAIT.peel) * (1 - k) + 0.012 * k,
    pitch: GAIT.peel * (1 - smooth(Math.min(1, s / 0.55))) + GAIT.strike * smooth(Math.max(0, (s - 0.45) / 0.55)),
  };
}
/**
 * the legs and the hips of a creature that walks upright. `pace` = metres it goes for each radian of its phase (speed / gait), `a` and `b` its thigh and its shin.
 * Gives [hip, knee, pitch of the foot] for the two legs and how far the hips come down: no higher than either leg can reach, so they rise and fall as they do in life.
 */
export function walkLegs({ phase, pace = 0.29, a, b, lift, bird = false, squat = 0 }) {
  const long = (a + b) * 0.988 - squat, // (`squat`: knees that never straighten, in metres)
    half = Math.min(pace * PI * GAIT.stand, long * 0.72),
    A = step(phase, 0, half, lift),
    B = step(phase, 1, half, lift),
    hip = Math.min(...[A, B].map((q) => Math.sqrt(long * long - q.z * q.z) + q.up));
  return { A: [...reach(a, b, A.z, A.up - hip, bird), A.pitch], B: [...reach(a, b, B.z, B.up - hip, bird), B.pitch], drop: a + b - hip };
}
/**
 * standing: nobody waits with his feet side by side. `fore`, `aft` = how far before and behind him the feet are, `sink` how far his knees give. [hip, knee, foot] for the two
 * legs and how far the hips come down, as `walkLegs`
 */
export function standLegs({ a, b, fore, aft, sink = 0 }) {
  const long = (a + b) * 0.995 - sink,
    hip = Math.sqrt(long * long - Math.max(fore * fore, aft * aft));
  return { A: [...reach(a, b, fore, -hip), 0], B: [...reach(a, b, aft, -hip), 0], hip, drop: a + b - hip };
}
/**
 * one stroke of a limb in a bound, where for a moment nothing touches the ground: it lands `half` metres before its joint, pulls the ground back for `down` of the
 * phase, and comes round again. Gives how far before the joint it is, and how far it is off the ground (0 to 1).
 */
export function bound(phase, pace, down = 0.36) {
  const u = (phase / (2 * PI)) % 1,
    t = u < 0 ? u + 1 : u,
    half = pace * PI * down;
  if (t < down) return { z: half * (1 - (2 * t) / down), up: 0 };
  const s = (t - down) / (1 - down);
  return { z: half * (2 * smooth(s) - 1), up: Math.sqrt(sin(PI * s)) };
}
