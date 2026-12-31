// HANDS THAT REALLY HOLD THINGS (2026-12-31): an arm of two bones reaches for a place on another joint, a hand is laid flat on the ground.
import * as THREE from 'three';

const PI = Math.PI,
  mix = (a, b, k) => a + (b - a) * k;
const M1 = new THREE.Matrix4(),
  M2 = new THREE.Matrix4(),
  P = new THREE.Vector3(),
  DOWN = new THREE.Vector3(0, -1, 0),
  Q1 = new THREE.Quaternion(),
  Q2 = new THREE.Quaternion(),
  Q0 = new THREE.Quaternion(),
  AX = new THREE.Vector3(1, 0, 0);
/** the matrix of joint `o` inside its ancestor `top`, from the local values a pose has just written */
const within = (o, top, out) => {
  out.identity();
  for (; o && o !== top; o = o.parent) {
    o.updateMatrix();
    out.premultiply(o.matrix);
  }
  return out;
};
/**
 * joint `arm` (with its elbow `arm`+'M') reaches for the point `at` inside joint `goal`. `twist` turns the elbow round the line to the hand (0 = it
 * points back and down), `w` how much of the reach is taken (0 leaves the arm as the pose had it).
 */
export function reachFor(J, arm, goal, at, { a, b, twist = 0, w = 1 }) {
  const up = J[arm],
    lo = J[arm + 'M'];
  if (w <= 0) return;
  if (goal.floor)
    M1.identity(); // (a point on the rig's own floor)
  else within(goal, J.rig, M1);
  within(up.parent, J.rig, M2).invert();
  P.set(...at)
    .applyMatrix4(M1)
    .applyMatrix4(M2)
    .sub(up.position);
  const L = Math.min(a + b - 0.01, Math.max(Math.abs(a - b) + 0.02, P.length())),
    al = Math.acos(Math.max(-1, Math.min(1, (a * a + L * L - b * b) / (2 * a * L)))),
    ga = Math.acos(Math.max(-1, Math.min(1, (a * a + b * b - L * L) / (2 * a * b))));
  P.normalize();
  Q1.setFromUnitVectors(DOWN, P);
  if (twist) Q1.premultiply(Q2.setFromAxisAngle(P, twist));
  Q1.multiply(Q2.setFromAxisAngle(AX, al));
  Q0.copy(up.quaternion).slerp(Q1, w);
  up.quaternion.copy(Q0);
  lo.rotation.set(mix(lo.rotation.x, ga - PI, w), 0, 0);
}

/** the hand `name` lies level with the ground whatever the arm above it does; `pitch` lifts the fingers (negative) or drops them */
export function flatten(J, name, pitch = 0) {
  Q1.setFromRotationMatrix(within(J[name].parent, J.rig, M1)).invert();
  J[name].quaternion.copy(Q1.multiply(Q2.setFromAxisAngle(AX, pitch)));
}
/** undo every turn above joint `o` up to `top`: it hangs true */
export function hangTrue(o, top) {
  Q0.identity();
  for (let q = o.parent; q && q !== top; q = q.parent) Q0.premultiply(Q2.setFromEuler(q.rotation));
  o.quaternion.copy(Q0.invert());
}
/** a point on the rig's own floor, for reachFor */
export const FLOOR = { floor: true };
/** joint `name` lies level with the ground, its toes lifted by `pitch` */
export function level(J, name, pitch) {
  hangTrue(J[name], J.rig);
  J[name].quaternion.multiply(Q2.setFromAxisAngle(AX, pitch));
}
