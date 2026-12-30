// BOTH HANDS ON THE HAFT (the owner, 2026-12-29, of Ines with the mallet in one fist: "LOL Holding that hammer DOES NOT look right"): how she carries and swings what
// nobody swings with one hand. The grips are those of the first-person weapons (models_melee.js `hands`), so she holds a thing the way you do: the right hand by the
// head and the left at the end of a mallet or an axe, carried across the body, brought up over the right shoulder and down the way a railroad worker drives a spike.
// Her own space: +x is her left, +y up, +z in front of her. Pure poses: ines.js puts the hands and the arms on them (`S.haft`).
import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z),
  P = Math.PI / 2;
/** which way a weapon points, and which way its struck face looks */
function lay(along, face) {
  const y = V(...along).normalize(),
    z = V(...face).negate();
  z.addScaledVector(y, -z.dot(y)).normalize();
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0, 0, 0).crossVectors(y, z), y, z));
}
/** one moment: where the weapon's own middle is (its lower hand), how it lies, and how far up the haft the right and the left hand are */
const at = (p, along, face, right = 0, left = 0) => ({ p: V(...p), q: lay(along, face), right, left });
/** `carry` = hers; `sag` = the drowned one's, whom it is too heavy for; then up, and down */
const sledge = (high) => ({
  carry: at([0.2, 0.97, 0.24], [-0.84, 0.5, 0.14], [0, 0, 1], high),
  sag: at([0.19, 0.93, 0.2], [-0.93, -0.12, 0.24], [0, 0, 1], high * 0.72),
  up: at([-0.02, 1.43, 0.24], [-0.38, 0.8, -0.46], [0, 0.5, 0.85], high * 0.6),
  down: at([0.02, 1.0, 0.44], [0.03, -0.16, 1], [0, -1, -0.16], 0.13),
});
const spear = {
  carry: at([-0.2, 0.99, 0.0], [0.42, 0.2, 0.88], [0, -1, 0], 0, 0.42),
  up: at([-0.24, 1.04, -0.08], [0.38, 0.16, 0.92], [0, -1, 0], 0, 0.42),
  down: at([-0.12, 1.16, 0.24], [0.14, -0.02, 1], [0, -1, 0], 0, 0.22),
};
const saw = {
  carry: at([-0.09, 1.02, 0.36], [0.3, -0.06, 0.95], [0, -1, 0]),
  up: at([-0.09, 1.1, 0.35], [0.25, 0.2, 0.95], [0, -1, 0]),
  down: at([-0.06, 1.04, 0.3], [0.1, -0.1, 1], [0, -1, 0]),
};
const gaff = sledge(0.5); // (the drowned one does not know a spear when it holds one)
const HOW = {
  mallet: { her: sledge(0.62), it: sledge(0.62) },
  axe: { her: sledge(0.42), it: sledge(0.42) },
  boathook: { her: spear, it: gaff },
  chainsaw: {
    her: saw,
    it: { ...saw, sag: at([-0.1, 0.92, 0.22], [0.3, -0.45, 0.85], [0, -1, 0]), up: at([-0.1, 1.3, 0.24], [0.1, 0.75, 0.65], [0, -0.65, 0.75]) },
    // its two handles, which do not run along the bar
    grips: [
      { at: [0, -0.196, 0], rot: [P, 0, 0] },
      { at: [-0.03, 0.187, 0.169], rot: [0, 0, -P] },
    ],
  },
};
export const TWO_HANDED = Object.keys(HOW);

const mix = (a, b, k) => a + (b - a) * k;
/**
 * weapon `id` in both hands: { p, q, hands: [right, left] }, or null for one that takes one hand. `raise` it goes up, `blow` it comes down, `rec` it comes back (each 0..1);
 * `it` = the drowned one
 */
export function twoHands(id, { raise = 0, blow = 0, rec = 0, it = false } = {}) {
  const W = HOW[id];
  if (!W) return null;
  const { carry, sag, up, down } = it ? W.it : W.her,
    rest = it ? sag : carry,
    p = rest.p.clone(),
    q = rest.q.clone(),
    slide = [rest.right, rest.left];
  for (const [to, k] of [
    [up, raise * (1 - blow)],
    [down, blow],
    [rest, rec],
  ]) {
    p.lerp(to.p, k);
    q.slerp(to.q, k);
    slide[0] = mix(slide[0], to.right, k);
    slide[1] = mix(slide[1], to.left, k);
  }
  const hands = W.grips ?? slide.map((y) => ({ at: [0, y, 0], rot: [0, 0, 0] }));
  return { p, q, hands, pose: W.grips ? 'grip' : 'haft' };
}
