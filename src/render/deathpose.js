// THREE WAYS TO DIE, and the reel of a big hit (2026-12-22). Every body used to go over backwards like a plank, whatever killed it.
//   thrown   a shotgun close in, a blast, a hammer: off its feet, back through the air, down on its back with its arms flung out
//   crumple  a flare, a rivet, a bullet: the knees go first, then it folds forward over them
//   topple   anything else: over backwards, a little to one side
// Pure pose: joints and the rig only (the sim's body never moves for it). The grounder rests whatever comes out ON the floor. T is seconds since death.
const clamp01 = (x) => Math.max(0, Math.min(1, x)),
  out = (x) => 1 - (1 - clamp01(x)) ** 2,
  inn = (x) => clamp01(x) ** 2,
  mix = (o, ax, to, k) => {
    if (o) o.rotation[ax] += (to - o.rotation[ax]) * k;
  };
export const DIE_TIME = 0.9; // the sim's own (enemies.js: dead goes 0 to 1 in this)
export const THROWN = { air: 0.4, slide: 0.62, hop: 0.26, dist: 1.5 };

/** coat tails and rags go flat along the body: hanging behind it they would hold its hips off the floor */
const loose = (J, k) => {
  mix(J.tailA, 'x', -0.08, k);
  mix(J.tailB, 'x', -0.08, k);
  for (let i = 0; J['tat' + i]; i++) mix(J['tat' + i], 'x', 0, k);
};

/** a creature that has a death of its own is still knocked off its feet and along the ground: only the rig's place, the hop returned */
export function knocked(p, J) {
  const T = clamp01(p.dead) * DIE_TIME,
    { style, dist = 0, lx = 0, lz = 0 } = p.die,
    a = clamp01(T / THROWN.air),
    s = style === 'thrown' ? out(T / THROWN.slide) * dist : 0;
  J.rig.position.x = lx * s;
  J.rig.position.z = lz * s;
  return style === 'thrown' ? 4 * THROWN.hop * a * (1 - a) : 0;
}

/** poses the dead rig; returns the hop (metres over the ground) for makeCreature to add after the grounder */
export function deathPose(p, J) {
  const T = clamp01(p.dead) * DIE_TIME,
    { style, side = 1, dist = 0, lx = 0, lz = 0 } = p.die,
    rig = J.rig;
  rig.position.x = rig.position.z = 0;
  if (style === 'thrown') {
    const a = clamp01(T / THROWN.air),
      land = clamp01((T - THROWN.air) / 0.16),
      k = out(T / 0.12),
      slid = out(T / THROWN.slide) * dist;
    rig.rotation.x = -1.52 * out(a) + 0.13 * Math.sin(Math.PI * land);
    rig.rotation.z = 0.16 * side * a;
    rig.position.x = lx * slid;
    rig.position.z = lz * slid;
    // in the air the limbs trail behind the chest; on the floor they flop wide
    const fly = k * (1 - 0.75 * land);
    loose(J, k);
    mix(J.spine, 'x', -0.12, k);
    mix(J.armA, 'x', -1.5 * fly - 0.25, k);
    mix(J.armB, 'x', -1.7 * fly - 0.15, k);
    mix(J.armA, 'z', -0.5 - 0.75 * land, k);
    mix(J.armB, 'z', 0.5 + 0.85 * land, k);
    mix(J.armAM, 'x', -0.12, k);
    mix(J.armBM, 'x', -0.05, k);
    mix(J.legA, 'x', -0.95 * fly - (side > 0 ? 0.5 : 0) * land, k);
    mix(J.legB, 'x', -0.75 * fly - (side < 0 ? 0.5 : 0) * land, k);
    mix(J.legAM, 'x', 0.5 + (side > 0 ? 0.6 : -0.3) * land, k);
    mix(J.legBM, 'x', 0.5 + (side < 0 ? 0.6 : -0.3) * land, k);
    mix(J.head, 'x', 0.5 * fly - 0.35 * land, k);
    mix(J.head, 'z', 0.4 * side * land, k);
    return 4 * THROWN.hop * a * (1 - a);
  }
  if (style === 'crumple') {
    const kneel = inn(T / 0.3),
      over = inn((T - 0.26) / 0.42),
      rest = clamp01((T - 0.68) / 0.2);
    rig.rotation.x = 1.42 * over - 0.05 * Math.sin(Math.PI * rest);
    rig.rotation.z = 0.3 * side * over;
    loose(J, kneel);
    // the knees go: shins folded under, then they trail straight behind as the chest comes down
    mix(J.legA, 'x', -0.75 * (1 - over) + 0.05, kneel);
    mix(J.legB, 'x', -0.55 * (1 - over) - 0.35 * over, kneel);
    mix(J.legAM, 'x', 2.0 * (1 - over) + 0.25, kneel);
    mix(J.legBM, 'x', 1.8 * (1 - over) + 0.75 * over, kneel);
    mix(J.spine, 'x', 0.5 * (1 - over) + 0.06, kneel);
    mix(J.head, 'x', 0.7 * (1 - over) - 0.2 * over, kneel);
    mix(J.head, 'z', 0.5 * side * over, kneel);
    // (one arm thrown up past the head, one left behind: an arm under the chest would prop the body off the floor)
    mix(J.armA, 'x', 0.15 - (side > 0 ? 3.0 : 0) * over, kneel);
    mix(J.armB, 'x', 0.15 - (side < 0 ? 3.0 : 0) * over, kneel);
    mix(J.armA, 'z', -0.12 - 0.4 * over, kneel);
    mix(J.armB, 'z', 0.12 + 0.4 * over, kneel);
    mix(J.armAM, 'x', -0.1, kneel);
    mix(J.armBM, 'x', -0.1, kneel);
    return 0;
  }
  const a = inn(T / 0.6),
    rest = clamp01((T - 0.6) / 0.2);
  rig.rotation.x = -1.5 * a + 0.06 * Math.sin(Math.PI * rest);
  rig.rotation.z = 0.34 * side * a;
  loose(J, a);
  mix(J.spine, 'x', 0, a);
  mix(J.armA, 'x', -0.1, a);
  mix(J.armB, 'x', -0.1, a);
  mix(J.armA, 'z', -0.7, a);
  mix(J.armB, 'z', 0.7, a);
  mix(side > 0 ? J.legA : J.legB, 'x', -0.5, a);
  mix(side > 0 ? J.legAM : J.legBM, 'x', 0.9, a);
  mix(J.head, 'z', 0.4 * side, a);
  return 0;
}

/** a big hit it survived: knocked off balance, arms out, one foot back. k 0..1 */
export function reelPose(k, J) {
  const add = (o, ax, v) => {
    if (o) o.rotation[ax] += v * k;
  };
  add(J.spine, 'x', -0.4);
  add(J.spine, 'y', 0.35);
  add(J.head, 'x', -0.4);
  add(J.armA, 'z', -0.8);
  add(J.armB, 'z', 0.8);
  add(J.armB, 'x', -0.5);
  add(J.legA, 'x', 0.45);
  add(J.legAM, 'x', 0.3);
}
