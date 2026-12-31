// THE SECOND CAST (2026-12-23): new bodies for the monsters that still wore the first ones. Same contract as models_choir.js (makeCreature, one atlas
// a kind, front is +z, `pose` writes joints and the rig, never `root`). Each is built on ONE image you can say in a sentence; sizes, health, attacks
// and the time of every warning are the simulation's and did not change.
import * as THREE from 'three';
import { makeCreature, humanoidPose, churchBell, blowPhases, ease, clamp01 } from './choir_kit.js';
import { walkLegs } from './gait.js';
import { cellsOf } from './choir_cells.js';

const S = Math.sin,
  K = Math.cos,
  PI = Math.PI,
  V2 = (pts) => pts.map(([r, y]) => new THREE.Vector2(r, y)),
  mix = (a, b, k) => a + (b - a) * k;

// ---- hands that really hold things: a two-bone reach (upper arm `a`, forearm `b`, both hanging along -y) ----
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
function flatten(J, name, pitch = 0) {
  Q1.setFromRotationMatrix(within(J[name].parent, J.rig, M1)).invert();
  J[name].quaternion.copy(Q1.multiply(Q2.setFromAxisAngle(AX, pitch)));
}

/** a church bell with a bite out of it: `skip(i, j)` drops the pane at seg i (0 = the front, going round) and row j (0 = the lip) */
function brokenBell(h, r, seg, skip, inside, shape) {
  const prof = churchBell(h, r, shape).reverse(),
    n = prof.length,
    pos = [],
    uv = [],
    idx = [];
  for (let j = 0; j < n; j++)
    for (let i = 0; i <= seg; i++) {
      const a = (i / seg) * PI * 2,
        q = inside ? prof[j].x * 0.93 : prof[j].x;
      pos.push(S(a) * q, prof[j].y - (inside && j > 1 ? 0.03 : 0), K(a) * q);
      uv.push((i / seg) * 3 - Math.floor((i / seg) * 3 - 1e-6), j / (n - 1));
    }
  for (let j = 0; j < n - 1; j++)
    for (let i = 0; i < seg; i++) {
      if (skip(i, j)) continue;
      const a = j * (seg + 1) + i,
        b = a + 1,
        c = a + seg + 1,
        d = c + 1;
      if (inside) idx.push(a, d, b, a, c, d);
      else idx.push(a, b, d, a, d, c);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// ------------------------------------------------------------------------------------------------------------------ MARKSMAN (a heron on stilts; the
// rifle is its beak)
/**
 * It stands in the shallows of a level on two impossible legs, and it is patient. Asleep, the long barrel is tucked down its breast like a heron's
 * beak and one foot is off the ground. Awake the neck unfolds. When it takes aim the whole bird levels into one straight line pointing at you, both
 * hands come up to hold the barrel the way you hold a flute, and the light at the muzzle swells (`p.snipe`, 0..1 over the whole tell). Up close it
 * pecks.
 */
export function marksman(tex) {
  const C = cellsOf('marksman'),
    A = 0.5,
    B = 0.68,
    HIP = 1.1;
  return makeCreature(
    tex,
    (R) => {
      R.joint('hips', null, [0, HIP, -0.04]);
      for (const [n, s] of [
        ['legA', -1],
        ['legB', 1],
      ]) {
        R.limb('hips', n, [s * 0.13, 0, 0], { a: A, b: B, r0: 0.12, r1: 0.042, r2: 0.032, cellA: C.cloakDk, cellB: C.bone, seg: 6 });
        R.lump(n + 'M', 0.058, 0, 0.1, 3, C.bone, { pos: [0, 0, 0] }); // the knob of the backward knee
        for (const y of [-0.28, -0.5]) R.cyl(n + 'M', 0.045, 0.045, 0.04, 6, C.cord, { pos: [0, y, 0] });
        R.joint(n + 'F', n + 'M', [0, -B, 0]);
        for (const [a, l] of [
          [-0.5, 0.26],
          [0, 0.32],
          [0.5, 0.26],
          [PI, 0.17],
        ])
          R.cone(n + 'F', 0.028, l, 4, C.iron, { pos: [(S(a) * l) / 2, 0.02, (K(a) * l) / 2], rot: [PI / 2, 0, -a] });
      }
      // the body: an egg of folded cloak, breast forward, tail behind
      R.joint('spine', 'hips', [0, 0.02, 0]);
      R.lump('spine', 0.33, 1, 0.08, 4, C.cloakDk, { pos: [0, 0.27, -0.02], scale: [0.95, 1.15, 1.18], rot: [0.35, 0, 0] });
      R.lump('spine', 0.17, 1, 0.1, 9, C.skin, { pos: [0, 0.2, 0.21], scale: [0.9, 1.35, 0.7] }); // a starved human breast in the gap
      for (const y of [0.09, 0.17, 0.25])
        for (const s of [-1, 1]) R.box('spine', 0.13, 0.022, 0.03, C.bone, { pos: [s * 0.075, y, 0.325], rot: [0, s * 0.35, s * 0.3] });
      // the cloak folded like wings: three layers a side, the lowest crossing behind into a tail
      for (const s of [-1, 1]) {
        R.joint(s < 0 ? 'wingA' : 'wingB', 'spine', [s * 0.2, 0.5, 0.05]);
        const w = s < 0 ? 'wingA' : 'wingB';
        R.lump(w, 0.17, 1, 0.12, s + 5, C.cloak, { pos: [s * 0.02, -0.03, -0.02], scale: [1, 0.85, 1.25] });
        // the primaries: long flat quills laid one over the other, down the flank and out behind
        for (let i = 0; i < 6; i++) {
          const l = 0.66 + 0.08 * i,
            back = 0.4 + 0.17 * i,
            out = 0.7 - 0.08 * i;
          R.cone(w, 0.12, l, 6, i % 2 ? C.cloakDk : C.cloak, {
            pos: [s * (0.09 - 0.022 * i + (S(out) * l) / 2), 0.04 - (K(back) * K(out) * l) / 2, -0.03 - 0.03 * i - (S(back) * l) / 2],
            rot: [PI + back, 0, s * out],
            scale: [0.42, 1, 1],
          });
        }
      }
      R.tor('spine', 0.2, 0.035, 4, 10, C.brass, { pos: [0, 0.52, 0.08], rot: [PI / 2 + 0.4, 0, 0] }); // the collar the neck comes out of
      for (const [n, s] of [
        ['armA', -1],
        ['armB', 1],
      ]) {
        R.limb('spine', n, [s * 0.2, 0.4, 0.14], { a: 0.36, b: 0.4, r0: 0.05, r1: 0.04, r2: 0.032, cellA: C.cloak, cellB: C.skin, seg: 6 });
        R.lump(n + 'M', 0.048, 0, 0.12, 5, C.skin, { pos: [0, -0.42, 0], scale: [0.9, 1.4, 0.7] });
        for (const d of [-1, 0, 1]) R.cone(n + 'M', 0.013, 0.15, 3, C.bone, { pos: [d * 0.025, -0.54, 0.01], rot: [PI, 0, 0] });
      }
      // the neck: two long bones and a windpipe
      R.joint('neck', 'spine', [0, 0.46, 0.1]);
      R.cyl('neck', 0.052, 0.085, 0.42, 7, C.skin, { pos: [0, 0.2, 0] });
      R.joint('neckM', 'neck', [0, 0.4, 0]);
      R.cyl('neckM', 0.045, 0.054, 0.36, 7, C.skin, { pos: [0, 0.17, 0] });
      R.lump('neckM', 0.06, 0, 0.1, 2, C.skin, { pos: [0, 0, 0] });
      for (const y of [0.08, 0.2, 0.32]) R.tor('neck', 0.082 - y * 0.06, 0.013, 3, 8, C.brass, { pos: [0, y, 0], rot: [PI / 2, 0, 0] });
      // the head: small, half of it machine. The barrel is what the face became
      R.joint('head', 'neckM', [0, 0.35, 0]);
      R.lump('head', 0.125, 1, 0.1, 3, C.skin, { pos: [0, 0.02, -0.02], scale: [0.82, 0.95, 1.3] });
      R.box('head', 0.1, 0.09, 0.3, C.reedDk, { pos: [0, 0.0, 0.2] }); // the breech, bolted over the mouth
      R.box('head', 0.13, 0.05, 0.1, C.iron, { pos: [0, 0.055, 0.14] });
      for (const s of [-1, 1]) R.cone('head', 0.02, 0.1, 4, C.bone, { pos: [s * 0.055, -0.05, 0.1], rot: [PI, 0, s * 0.3] }); // what is left of the jaw
      R.cyl('head', 0.024, 0.04, 0.95, 7, C.reed, { pos: [0, 0, 0.78], rot: [PI / 2, 0, 0] });
      for (const z of [0.36, 0.6, 0.84, 1.08]) R.cyl('head', 0.046, 0.046, 0.045, 7, C.brass, { pos: [0, 0, z], rot: [PI / 2, 0, 0] });
      R.cyl('head', 0.075, 0.03, 0.15, 8, C.brass, { pos: [0, 0, 1.28], rot: [PI / 2, 0, 0] }); // the flared mouth of it
      R.cyl('head', 0.066, 0.066, 0.01, 8, C.mouth, { pos: [0, 0, 1.352], rot: [PI / 2, 0, 0] });
      R.sph('head', 0.035, 6, 5, 'glow', { pos: [0, 0, 1.36], name: 'lens' });
      // one great eye behind glass on the right, a stitched socket on the left
      R.cyl('head', 0.062, 0.072, 0.09, 8, C.brass, { pos: [0.085, 0.055, 0.06], rot: [PI / 2, 0, 0.0] });
      R.sph('head', 0.05, 7, 5, 'glow', { pos: [0.085, 0.055, 0.1], name: 'eye' });
      R.box('head', 0.05, 0.02, 0.03, C.mouth, { pos: [-0.07, 0.055, 0.115], rot: [0, 0, 0.4] });
      // the plume, which a heron has and which shows you where the head is
      for (const [x, l, r] of [
        [-0.03, 0.46, -1.75],
        [0.035, 0.38, -1.5],
        [0, 0.28, -1.2],
      ])
        R.cone('head', 0.026, l, 4, C.plate, { pos: [x, 0.09 + (K(r) * l) / 2, -0.09 + (S(r) * l) / 2], rot: [r, 0, x * 4] });
    },
    (p, J) => {
      const t = p.t,
        w = p.walk,
        ph = p.phase,
        sn = p.snipe ?? 0,
        up = p.awake || sn > 0 || w > 0.05 || p.attack > 0 ? 1 : 0,
        aim = ease(clamp01(sn * 4)),
        b = blowPhases(p),
        d = ease(clamp01(p.dead)),
        doze = 1 - up;
      // the walk of a wader: the knee goes backward, the foot folds as it comes up, and is placed (gait.js)
      const G = walkLegs({ phase: ph, pace: p.pace, a: A, b: B, lift: 0.24, bird: true });
      for (const n of ['A', 'B']) {
        const perch = n === 'B' ? doze * (1 - d) : 0, // it sleeps on one leg
          leg = J['leg' + n];
        leg.rotation.set(mix(0.42 - 0.95 * perch, G[n][0], w), 0, n === 'A' ? -0.07 + 0.09 * doze : 0.07);
        J['leg' + n + 'M'].rotation.x = mix(-0.78 + 2.05 * perch, G[n][1], w);
        J['leg' + n + 'F'].rotation.x = -(leg.rotation.x + J['leg' + n + 'M'].rotation.x) + G[n][2] * w + 0.9 * perch;
      }
      J.hips.position.y = mix(HIP, A + B - G.drop + 0.01, w) - 0.1 * aim;
      J.hips.position.x = 0.06 * doze + 0.03 * K(ph) * w;
      const peck = b.slam * (1 - b.rec),
        cock = b.coil;
      J.spine.rotation.set(0.05 + 0.03 * S(t * 1.2) + 0.22 * up + 0.32 * aim + 0.45 * peck - 0.3 * cock, 0, 0.03 * S(t * 0.7) - 0.04 * doze);
      // the neck: folded in sleep, an S awake, a straight line at the shot
      const n1 = mix(mix(-1.05, -0.75, up), 0.42, aim),
        n2 = mix(mix(1.75, 1.15, up), 0.5, aim);
      J.neck.rotation.set(n1 + 0.95 * peck - 0.35 * cock + 0.05 * S(ph * 2) * w, 0, 0);
      J.neckM.rotation.set(n2 - 0.35 * peck + 0.3 * cock, 0, 0);
      // what the head must add so that the barrel points where it should: down the breast asleep, low and searching awake, dead level at the shot
      const pitch = mix(mix(0.92, 0.5 + 0.12 * S(t * 0.8), up), 0, aim) * (1 - Math.max(peck, cock)) + 0.55 * peck + 0.1 * cock,
        L = p.awake ? Math.max(-0.7, Math.min(0.7, p.look ?? 0)) : 0;
      J.head.rotation.set(
        pitch - J.spine.rotation.x - J.neck.rotation.x - J.neckM.rotation.x,
        0.75 * L * (1 - aim) + 0.35 * S(t * 0.55) * up * (1 - aim) * (1 - b.w),
        0.1 * doze,
      );
      const breath = S(t * 1.6) * 0.03;
      J.wingA.rotation.set(0.05 * aim, 0, -0.06 + breath - 0.55 * cock - 0.25 * aim - 0.2 * peck);
      J.wingB.rotation.set(0.05 * aim, 0, 0.06 - breath + 0.55 * cock + 0.25 * aim + 0.2 * peck);
      // the hands: folded on the breast like a dead man's; at the shot they hold the barrel like a flute
      J.armA.rotation.set(0.12 * d, 0, -0.35 * d);
      J.armB.rotation.set(0.1 * d, 0, 0.5 * d);
      J.armAM.rotation.x = J.armBM.rotation.x = -0.3;
      if (d === 0) {
        reachFor(J, 'armA', J.spine, [0.07, 0.24, 0.36], { a: 0.36, b: 0.48, twist: 0.7 });
        reachFor(J, 'armB', J.spine, [-0.07, 0.17, 0.37], { a: 0.36, b: 0.48, twist: -0.7 });
      }
      if (d === 0 && aim > 0) {
        reachFor(J, 'armA', J.head, [-0.03, -0.09, 0.62], { a: 0.36, b: 0.48, w: aim });
        reachFor(J, 'armB', J.head, [0.03, -0.09, 0.36], { a: 0.36, b: 0.48, w: aim });
      }
      J.lens.scale.setScalar(0.55 + 1.6 * sn + 0.2 * S(t * 30) * aim);
      J.eye.scale.setScalar((0.5 + 0.5 * up) * (S(t * 0.9) > 0.985 ? 0.3 : 1) * (1 - 0.8 * d));
      if (d > 0) {
        J.rig.rotation.x = -1.5 * d;
        J.head.rotation.y = 1.55 * d; // the barrel falls to one side: a body does not lie on its own beak
        J.head.rotation.x = mix(J.head.rotation.x, 0.1, d);
        J.neck.rotation.x = mix(J.neck.rotation.x, 0, d);
        J.neckM.rotation.x = mix(J.neckM.rotation.x, 0, d);
        J.wingA.rotation.x = J.wingB.rotation.x = -0.75 * d;
      } else J.rig.rotation.x = 0;
    },
  );
}

// ------------------------------------------------------------------------------------------------------------------ BULWARK SHELL (something crawls
// under a cracked church bell)
/**
 * A great bell comes down the street on its own. Two long arms reach out from under the lip and pull it along; through the crack in the bronze an eye
 * is looking at you. From the front the bronze stops nearly everything. To hit you it must heave the lip up off itself (`shell` swings on its back
 * edge), and there it is: what lives under there, soft, all mouth. That is when you shoot (the sim's `armor.opens`).
 */
export function bulwark(tex) {
  const C = cellsOf('bulwark'),
    SEG = 30,
    HB = 1.4,
    RB = 1.02,
    // the crack: up from the lip at the front, a jagged step to the right, closing under the shoulder of the bell
    bite = { 0: [0, 6], 1: [2, 4], 2: [3, 3], 29: [0, 3], 28: [0, 1] },
    skip = (i, j) => bite[i] && j >= bite[i][0] && j <= bite[i][1];
  return makeCreature(
    tex,
    (R) => {
      R.joint('hips', null, [0, 0.47, -0.35]);
      for (const [n, s] of [
        ['legA', -1],
        ['legB', 1],
      ]) {
        R.limb('hips', n, [s * 0.4, 0, 0], { a: 0.36, b: 0.4, r0: 0.17, r1: 0.12, r2: 0.09, cellA: C.flesh, cellB: C.skin, seg: 6 });
        R.box(n + 'M', 0.2, 0.09, 0.34, C.iron, { pos: [0, -0.4, 0.05], rot: [-0.45, 0, 0] });
      }
      R.joint('spine', 'hips', [0, 0.03, 0]);
      R.lump('spine', 0.46, 1, 0.12, 4, C.flesh, { pos: [0, 0.18, 0.3], scale: [0.88, 0.72, 1.22] }); // the soft body
      // its back, which nobody sees until the bell is off it: a row of bones through the skin, a fold down each side, the scar where the crown sat
      const back = (a, out = 1, x = 0) => [x, 0.18 + 0.33 * out * K(a), 0.3 - 0.56 * out * S(a)];
      for (let i = 0; i < 6; i++) R.box('spine', 0.11 - 0.008 * i, 0.12, 0.09, C.bone, { pos: back(-0.1 + i * 0.34, 1.03), rot: [-(-0.1 + i * 0.34), 0, 0] });
      for (const s of [-1, 1])
        for (const w of [0.17, 0.3])
          R.tube(
            'spine',
            [-0.3, 0.7, 1.7].map((a) => back(a, w > 0.2 ? 0.76 : 0.97, s * w)),
            [0.016, 0.034, 0.014],
            3,
            C.mouth,
          );
      for (let i = 0; i < 4; i++) R.tor('spine', 0.42 - 0.03 * i, 0.028, 3, 9, C.bone, { pos: [0, 0.24, 0.02 + i * 0.16], scale: [0.97, 0.88, 1] }); // ribs, round it like hoops
      // the face: a mouth that takes up the whole of it
      R.joint('neck', 'spine', [0, 0.28, 0.9]);
      R.joint('head', 'neck', [0, 0, 0]);
      R.lump('head', 0.27, 1, 0.1, 9, C.skin, { pos: [0, 0.1, 0], scale: [1.05, 0.95, 0.9] });
      R.sph('head', 0.09, 6, 4, C.iron, { pos: [0.1, 0.2, 0.2] });
      R.sph('head', 0.062, 6, 5, 'glow', { pos: [0.1, 0.2, 0.255], name: 'eye' });
      R.box('head', 0.09, 0.025, 0.03, C.mouth, { pos: [-0.12, 0.2, 0.235], rot: [0, 0, 0.35] }); // the other one is sewn shut
      R.box('head', 0.36, 0.1, 0.05, C.mouth, { pos: [0, -0.02, 0.22] });
      for (const x of [-0.15, -0.09, -0.03, 0.03, 0.09, 0.15]) R.cone('head', 0.024, 0.11, 4, C.bone, { pos: [x, -0.03, 0.255], rot: [PI, 0, 0] });
      R.joint('jaw', 'head', [0, -0.06, 0.0]);
      R.box('jaw', 0.36, 0.09, 0.27, C.skin, { pos: [0, -0.05, 0.1] });
      R.box('jaw', 0.3, 0.03, 0.2, C.flesh, { pos: [0, 0.005, 0.1] });
      for (const x of [-0.12, -0.04, 0.04, 0.12]) R.cone('jaw', 0.022, 0.1, 4, C.bone, { pos: [x, 0.04, 0.22] });
      // the arms: too long, thin at the wrist, great flat hands
      for (const [n, s] of [
        ['armA', -1],
        ['armB', 1],
      ]) {
        R.limb('spine', n, [s * 0.42, 0.2, 0.55], { a: 0.56, b: 0.66, r0: 0.17, r1: 0.13, r2: 0.105, cellA: C.skin, cellB: C.skin, seg: 7 });
        R.lump(n + 'M', 0.1, 0, 0.12, 4, C.skin, { pos: [0, 0, 0] }); // the elbow
        for (const y of [-0.4, -0.5]) R.cyl(n + 'M', 0.14, 0.14, 0.06, 7, C.iron, { pos: [0, y, 0] }); // a shackle: it was chained to the bell first
        R.joint(n + 'H', n + 'M', [0, -0.66, 0]);
        R.lump(n + 'H', 0.16, 0, 0.12, 5, C.skin, { pos: [0, 0, 0.06], scale: [1.1, 0.55, 1.25] });
        for (const f of [-0.5, -0.17, 0.17, 0.5])
          R.cone(n + 'H', 0.05, 0.36, 4, C.bone, { pos: [S(f) * 0.27, -0.01, 0.08 + K(f) * 0.23], rot: [PI / 2, 0, -f] });
      }
      // THE BELL, hinged on its back edge
      R.joint('shell', null, [0, 0.26, -0.98]);
      const at = [0, 0, 0.98],
        half = SEG / 2; // it is two halves that hold together until it dies: the crack in front, a hair line behind
      for (const [n, s] of [
        ['halfA', -1],
        ['halfB', 1],
      ]) {
        R.joint(n, 'shell', [s * RB, 0, at[2]]); // each falls about its own edge of the lip
        for (const inside of [false, true])
          R.prim(
            n,
            brokenBell(HB, RB, SEG, (i, j) => skip(i, j) || i >= half === s > 0, inside, { crown: 0.29, waist: 0.41 }),
            inside ? C.shellIn : C.shell,
            {
              pos: [-s * RB, 0, 0],
            },
          );
      }
      // the lip, bound; it stops at the crack. The bands above it, and a great iron staple somebody tried to close the crack with
      const arc = (s, y, r, a0) => Array.from({ length: 9 }, (_, i) => mix(a0, PI, i / 8)).map((a) => [s * S(a) * r - s * RB, y, K(a) * r]);
      for (const [n, s, a0] of [
        ['halfA', -1, 0.42],
        ['halfB', 1, 0.24],
      ]) {
        R.tube(n, arc(s, 0.03, RB, a0), Array(9).fill(0.075), 5, C.bronze, { name: n + 'Lip' });
        R.tube(n, arc(s, 0.35 * HB, RB * 0.61, s < 0 ? 0.26 : 0.46), Array(9).fill(0.04), 4, C.shellDk);
        R.tube(n, arc(s, 0.86 * HB, RB * 0.4, 0.02), Array(9).fill(0.045), 4, C.shellDk);
      }
      R.J.lipEchoes = [...R.echo(R.J.halfALip, 1, 0.05), ...R.echo(R.J.halfBLip, 1, 0.05)];
      // it cracks as he is worn down (`p.worn`, Big Bell Guy: src/engine/heavy.js): [half, name, [[angle from the front, share of the height], ...]]
      const skinR = (y) => {
        const P = churchBell(HB, RB, { crown: 0.29, waist: 0.41 }).sort((a, b) => a.y - b.y),
          i = Math.max(
            1,
            P.findIndex((q) => q.y >= y),
          );
        return mix(P[i - 1].x, P[i].x, clamp01((y - P[i - 1].y) / (P[i].y - P[i - 1].y || 1))) + 0.012;
      };
      for (const [n, s, name, pts] of [
        ['halfB', 1, 'crack1', [[0.95, 0.03], [0.78, 0.14], [1.02, 0.25], [0.72, 0.38], [0.98, 0.5], [0.7, 0.66], [0.9, 0.8]]], // prettier-ignore
        ['halfB', 1, 'crack1b', [[1.02, 0.25], [1.4, 0.32], [1.55, 0.45]]], // prettier-ignore
        ['halfA', -1, 'crack2', [[0.8, 0.03], [1.05, 0.12], [0.75, 0.24], [1.1, 0.36], [0.8, 0.52], [1.2, 0.62]]], // prettier-ignore
        ['halfA', -1, 'crack2b', [[1.1, 0.36], [1.6, 0.4], [1.9, 0.56], [2.2, 0.6]]], // prettier-ignore
      ])
        R.tube(
          n,
          pts.map(([a, y]) => [s * S(a) * skinR(y * HB) - s * RB, y * HB, K(a) * skinR(y * HB)]),
          pts.map((_, i) => 0.05 - (0.032 * i) / (pts.length - 1)),
          4,
          'glow',
          { name },
        );
    },
    (p, J, R) => {
      const t = p.t,
        w = p.walk,
        ph = p.phase,
        a = p.attack,
        d = ease(clamp01(p.dead)),
        stuck = ease(clamp01(p.stuck ?? 0)), // he ran into a wall: the bell has ridden up on him, and he cannot get it down
        low = clamp01(p.ram ?? 0) * (1 - stuck), // about to run (0..1), and running (2): the lip on the floor in front, like a ram's head
        runs = (p.ram ?? 0) > 1 ? low : 0,
        open = Math.max(stuck, a > 0 ? ease(clamp01(a / 0.2)) * (1 - ease(clamp01((a - 0.86) / 0.14))) : 0),
        b = blowPhases(p),
        lurch = b.slam * (1 - b.rec),
        coil = b.coil;
      for (const [n, q, s] of [
        ['legA', S(ph), -1],
        ['legB', -S(ph), 1],
      ]) {
        J[n].rotation.set(-1.25 + 0.3 * q * w, 0, s * 0.2);
        J[n + 'M'].rotation.x = 1.7 - 0.15 * q * w;
      }
      J.hips.position.y = 0.47 + 0.03 * Math.abs(S(ph)) * w;
      J.hips.position.z = -0.35 + 0.3 * lurch - 0.1 * coil;
      J.spine.rotation.set(-0.12 * coil + 0.12 * lurch, 0.06 * S(ph) * w, 0);
      // the bell: it drags, it rocks, one heave for each pull of an arm
      // (it sits on him crooked)
      const drag = 0.07 * Math.abs(S(ph)) * w + 0.02 * (1 + S(t * 1.5)) * (1 - d);
      const rattle = 0.03 * S(t * 47) * (low - runs) + 0.05 * S(t * 13) * stuck;
      J.shell.rotation.set(-0.82 * open - 0.22 * stuck - drag * (1 - low) - 0.05 + 0.17 * low, 0, 0.08 * (1 - 0.6 * open) + 0.05 * S(ph) * w + rattle);
      for (const [n, k] of Object.entries({ crack1: 0.3, crack1b: 0.45, crack2: 0.6, crack2b: 0.75 })) {
        const seen = (J[n].visible = (p.worn ?? 0) >= k);
        J[n].scale.setScalar(seen ? 1 : 1e-4); // (a sleeping body is merged into one mesh, and a merge keeps what is only hidden)
      }
      J.shell.position.x = 0.18;
      J.shell.position.z = -0.98 - 0.12 * lurch;
      J.rig.position.z = 0.5 * lurch - 0.45 * ease(low) * (runs ? 0 : 1) + 0.15 * runs;
      J.neck.rotation.x = -0.1 - 0.25 * open;
      J.neck.position.z = 0.9 - 0.62 * ease(low); // for the run the head goes in, and the bell goes first
      const eyes = p.awake ? Math.max(-0.7, Math.min(0.7, p.look ?? 0)) : 0.2 * S(t * 0.4);
      J.head.rotation.set(0.05 * S(t * 0.9) - 0.3 * stuck, 0.45 * S(t * 7) * stuck + 0.5 * (1 - stuck) * eyes, 0.1 * S(t * 0.6));
      J.jaw.rotation.x = 0.12 + 0.75 * open + 0.08 * S(t * 11) * open;
      J.eye.scale.setScalar((p.awake || a > 0 ? 1.1 : 0.7) * (S(t * 0.8) > 0.985 ? 0.2 : 1) * (1 - 0.9 * d));
      // the hands: flat on the ground in front, pulling in turn; both go up for the blow and come down where you stand
      for (const [n, q, s] of [
        ['armA', S(ph), -1],
        ['armB', -S(ph), 1],
      ]) {
        const c = n === 'armA' ? K(ph) : -K(ph),
          y = 0.07 - J.hips.position.y + 0.16 * Math.max(0, c) * w + 1.05 * coil - 0.02 * lurch + (0.75 + 0.25 * S(t * 9 + s)) * stuck,
          z = 1.62 + 0.24 * q * w * (1 + runs) - 0.05 * coil + 0.12 * lurch - 0.35 * (low - runs);
        reachFor(J, n, J.hips, [s * (1.15 - 0.3 * open), y, z], { a: 0.56, b: 0.66, twist: s * 0.35 + PI });
        flatten(J, n + 'H', -0.9 * coil + 0.35 * Math.max(0, c) * w);
      }
      R.ring(J.lipEchoes, open * (1 - lurch));
      if (d > 0) {
        // dead: the crack runs all the way round. The bell falls open in two halves and rocks still, and what lived in it lies there in the light
        const T = p.dead,
          fall = clamp01((T - 0.12) / 0.5) ** 2,
          rock = 0.07 * S(Math.max(0, T - 0.62) * 26) * (1 - clamp01((T - 0.62) / 0.36));
        J.shell.rotation.set(0, 0, 0);
        J.shell.position.y = 0.26 - 0.24 * fall;
        J.halfA.rotation.z = (1.98 + rock) * fall;
        J.halfB.rotation.z = -(1.94 - rock) * fall;
        J.halfA.position.set(-RB + 0.45 * fall, 0.05 * fall, 0.98 - 0.1 * fall);
        J.halfB.position.set(RB - 0.45 * fall, 0.05 * fall, 0.98 + 0.16 * fall);
        J.hips.position.y = mix(J.hips.position.y, 0.22, d);
        J.legA.rotation.set(mix(J.legA.rotation.x, 1.35, d), 0, -0.45);
        J.legB.rotation.set(mix(J.legB.rotation.x, 1.45, d), 0, 0.3);
        J.legAM.rotation.x = mix(J.legAM.rotation.x, 0.1, d);
        J.legBM.rotation.x = mix(J.legBM.rotation.x, 0.05, d);
        J.neck.rotation.x = 0.5 * d;
        J.head.rotation.z = 0.5 * d;
        J.jaw.rotation.x = 0.6 * d;
      } else {
        for (const [n, s] of [
          ['halfA', -1],
          ['halfB', 1],
        ]) {
          J[n].rotation.z = 0;
          J[n].position.set(s * RB, 0, 0.98);
        }
        J.shell.position.y = 0.26;
      }
    },
  );
}

// ------------------------------------------------------------------------------------------------------------------ ZEALOT (a penitent, dragging the
// clapper he was beaten with)
/**
 * They rang him with it until he believed. Now he wears the bell: it is locked over his head, with a slot sawn in it, and he drags the iron clapper
 * behind him on the ground, bent double and wide on his feet, one long arm hanging loose. He tells you he will strike by
 * heaving it up over his shoulder; it comes over the top. For the charge he holds it out before him in both arms.
 */
export function zealot(tex) {
  const C = cellsOf('zealot'),
    LEN = 1.127;
  return makeCreature(
    tex,
    (R) => {
      R.joint('hips', null, [0, 0.92, 0]);
      for (const [n, s] of [
        ['legA', -1],
        ['legB', 1],
      ]) {
        R.limb('hips', n, [s * 0.15, 0, 0], { a: 0.46, b: 0.46, r0: 0.12, r1: 0.085, r2: 0.06, cellA: C.hoodDk, cellB: C.skin, seg: 7 });
        R.box(n + 'M', 0.13, 0.08, 0.28, C.skin, { pos: [0, -0.45, 0.06] }); // barefoot
        R.cyl(n + 'M', 0.082, 0.082, 0.07, 7, C.iron, { pos: [0, -0.36, 0] }); // the irons are still on his ankles
      }
      // a skirt of sackcloth, in strips; a rope for a belt
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * PI * 2 + 0.45;
        R.joint('tat' + i, 'hips', [S(a) * 0.21, 0.06, K(a) * 0.17], [0, a, 0]);
        R.rag('tat' + i, 0.24, 0.42 + 0.12 * ((i * 3) % 3), 0.1, 0.35, i % 2 ? C.hood : C.hoodDk, { pos: [0, -0.26, 0.03], rot: [-0.14, 0, 0] });
      }
      R.joint('spine', 'hips', [0, 0.05, 0]);
      R.tor('hips', 0.215, 0.05, 5, 12, C.cord, { pos: [0, 0.075, 0.01], rot: [PI / 2, 0, 0], scale: [1.02, 0.92, 1] });
      // a wrestler's back on a starved belly
      // one hunched mass from the rope to the neck, and a yoke of shoulder across the top of it
      R.tube(
        'spine',
        [
          [0, -0.04, 0],
          [0, 0.18, -0.05],
          [0, 0.4, -0.12],
          [0, 0.6, -0.1],
          [0, 0.76, 0.03],
        ],
        [0.19, 0.2, 0.27, 0.27, 0.13],
        9,
        C.skin,
        { scale: [1.15, 1, 1] },
      );
      R.lump('spine', 0.27, 1, 0.08, 6, C.skin, { pos: [0, 0.57, -0.13], scale: [1.2, 0.85, 1.05] }); // the hump
      for (const s of [-1, 1]) R.lump('spine', 0.16, 1, 0.08, s + 8, C.skin, { pos: [s * 0.34, 0.45, 0.0], scale: [1, 1, 1] });
      // the stripes on his back and across his chest, laid on one by one
      for (const [y, r, z] of [
        [0.62, 0.35, -0.345],
        [0.5, -0.3, -0.38],
        [0.4, 0.28, -0.375],
        [0.28, -0.25, -0.31],
      ])
        R.box('spine', 0.42, 0.035, 0.04, C.hood, { pos: [0, y, z], rot: [0.2, 0, r] });
      R.box('spine', 0.4, 0.035, 0.04, C.hood, { pos: [0, 0.46, 0.16], rot: [0, 0, 0.5] });
      // a collar of iron, and the chain from it to the clapper's ring (drawn slack, down his front)
      R.tor('spine', 0.15, 0.04, 5, 10, C.iron, { pos: [0, 0.74, 0.02], rot: [PI / 2, 0, 0] });
      for (const [n, s] of [
        ['armA', -1],
        ['armB', 1],
      ]) {
        R.limb('spine', n, [s * 0.38, 0.44, 0], { a: 0.36, b: 0.38, r0: 0.105, r1: 0.08, r2: 0.066, cellA: C.skin, cellB: C.skin, seg: 7 });
        for (const y of [-0.17, -0.25, -0.33]) R.cyl(n + 'M', 0.08, 0.08, 0.05, 7, C.cord, { pos: [0, y, 0], rot: [0.1, 0, 0.08] });
        R.lump(n + 'M', 0.082, 0, 0.12, 5, C.skin, { pos: [0, -0.42, 0], scale: [1, 1.1, 1] });
      }
      // THE BELL ON HIS HEAD, a slot sawn in it, and the chin that shows under the lip
      R.joint('neck', 'spine', [0, 0.8, 0.08]);
      R.cyl('neck', 0.085, 0.11, 0.18, 7, C.skin, { pos: [0, 0.05, 0] });
      R.joint('head', 'neck', [0, 0.1, 0.02]);
      R.lump('head', 0.125, 1, 0.1, 3, C.skin, { pos: [0, 0.06, 0.02], scale: [0.9, 1.1, 1] });
      R.joint('jaw', 'head', [0, -0.02, 0.05]);
      R.box('jaw', 0.13, 0.09, 0.11, C.skin, { pos: [0, -0.05, 0.04] });
      R.box('jaw', 0.1, 0.03, 0.02, C.mouth, { pos: [0, 0.0, 0.1] });
      R.bell('head', 0.5, 0.33, C.bronze, C.bronzeDk, { pos: [0, 0.02, 0], rot: [0.06, 0, 0.05], name: 'hb', seg: 14, shape: { crown: 0.36, waist: 0.52 } });
      R.tor('head', 0.325, 0.03, 4, 14, C.bronzeDk, { pos: [0, 0.035, 0], rot: [PI / 2 + 0.06, 0, 0] });
      R.tor('head', 0.05, 0.02, 4, 8, C.iron, { pos: [-0.02, 0.545, 0.03] });
      R.box('head', 0.25, 0.05, 0.05, C.mouth, { pos: [0, 0.23, 0.178], rot: [0, 0, 0.05] });
      for (const s of [-1, 1]) R.sph('head', 0.026, 5, 4, 'glow', { pos: [s * 0.062, 0.23 + s * 0.003, 0.196] });
      R.box('head', 0.035, 0.17, 0.05, C.mouth, { pos: [0, 0.13, 0.2], rot: [-0.25, 0, 0] }); // a breathing slit under it: the two make a cross
      // THE CLAPPER: a rod as thick as a wrist, an eye at one end, a ball like a cannon's at the other. Local +y runs from his hands to the ball
      R.joint('club', null, [0.4, 1.3, 0.2]);
      R.cyl('club', 0.05, 0.036, LEN + 0.12, 7, C.iron, { pos: [0, LEN / 2 - 0.06, 0] });
      for (const y of [0.0, 0.1, 0.2]) R.cyl('club', 0.05, 0.05, 0.06, 7, C.cord, { pos: [0, y, 0], rot: [0.1, 0, 0] });
      R.lump('club', 0.19, 1, 0.07, 2, C.plateDk, { pos: [0, LEN, 0], scale: [1, 1.12, 1] });
      R.tor('club', 0.185, 0.02, 4, 12, C.bronzeDk, { pos: [0, LEN, 0], rot: [PI / 2, 0, 0] }); // bronze worn onto it by years of ringing
      R.cyl('club', 0.03, 0.055, 0.14, 6, C.iron, { pos: [0, LEN + 0.24, 0] });
      R.J.hbEchoes = R.echo(R.J.hb, 1, 0.12);
    },
    (p, J, R) => {
      const t = p.t,
        cr = Math.max(0, -p.lunge),
        ex = Math.max(0, p.lunge),
        on = p.awake || p.walk > 0.05 || p.attack > 0 || p.lunge ? 1 : 0,
        h = humanoidPose(p, J, { stoop: 0.18, lean: 0.03, headX: 0.12, headZ: 0.04, jawOpen: 0.1, hipY: 0.92, leg: 0.92, bob: 0.03 }),
        b = blowPhases(p),
        d = h.d;
      // he never stands up straight: the knees stay bent under the weight
      for (const l of ['legA', 'legB']) {
        J[l].rotation.x -= 0.5 * (1 - d);
        J[l + 'M'].rotation.x += 0.72 * (1 - d);
      }
      J.legA.rotation.z = -0.55 + 0.12 * p.walk;
      J.legB.rotation.z = 0.55 - 0.12 * p.walk;
      J.hips.position.y -= 0.1 * cr + 0.05 * ex;
      J.spine.rotation.x += 0.14 * (1 - b.w) * (1 - cr) * (1 - ex) * (1 - d) + 0.2 * ex - 0.12 * cr;
      J.spine.rotation.y += (0.3 * (1 - b.w) * (1 - ex) - 0.35 * b.coil * b.w) * on; // turned by the weight he drags on his right
      J.spine.rotation.z += -0.09 * on * (1 - b.w) * (1 - ex); // at rest he hangs on it with his whole weight
      J.hips.position.z = -0.054 * (1 - d);
      J.hips.position.y -= 0.09 * (1 - d); // (a wide stance is a low one)
      J.head.rotation.x += 0.024 * (1 - b.w) * (1 - d) - 0.25 * ex;
      J.head.rotation.y -= J.spine.rotation.y * 0.8;
      // where the clapper is: [x, y, z, turn], turn 0 = ball up, half a turn = ball down, a quarter forward = straight at you
      const drag = [0.5, 0.74 + 0.03 * S(p.phase * 2) * p.walk, -0.137, -2.22],
        set = (o, q, k) => o.map((v, i) => mix(v, q[i], k));
      let c = drag,
        side = -0.8 * (1 - d) * (1 - ease(cr)) * (ex > 0 ? 0 : 1); // how far the ball swings out to his side
      if (cr > 0) c = set(c, [0.36, 1.12, -0.25, -1.9], ease(cr));
      if (ex > 0) c = set([0.36, 1.12, -0.25, -1.9], [0.12, 1.2, 0.5, 1.5], ease(clamp01(ex * 1.0)));
      if (b.w > 0 || b.raise > 0) {
        // up and OUT to his side: seen in the real game (2026-12-23), straight up it hid behind his own bell from where you stand
        c = set(drag, [0.42, 1.6, 0.02, -0.3], b.raise);
        side = mix(mix(mix(side, -0.72, b.raise), 0, b.slam), -0.8, b.rec);
        c = set(c, [0.1, 1.12, 0.62, 1.86], b.slam);
        c = set(c, [drag[0], drag[1], drag[2], drag[3] + PI * 2], b.rec); // the swing carries through past his feet and out behind him again
      }
      if (d > 0) c = set(c, [0.62, 0.9, 0, -PI], d); // it lies along him
      J.club.position.set(c[0], c[1], c[2]);
      J.club.rotation.set(c[3], 0, side);
      const two = Math.max(b.w, cr, ex); // one hand drags it, two hands swing it
      if (d === 0) {
        // the free arm hangs out in front of him, long and open
        J.armA.rotation.set(-0.6 + J.armA.rotation.x, 0, -0.08);
        J.armAM.rotation.x = -0.35;
        reachFor(J, 'armB', J.club, [0.02, 0.04, 0], { a: 0.36, b: 0.42, twist: 0.35 });
        if (two > 0) reachFor(J, 'armA', J.club, [-0.02, 0.2, 0], { a: 0.36, b: 0.42, twist: -0.35, w: two });
      }
      R.ring(J.hbEchoes, Math.max(b.w * b.coil, cr) * (0.75 + 0.25 * S(t * 30))); // the bell on his head hums before he moves
      for (let i = 0; J['tat' + i]; i++) J['tat' + i].rotation.x = -0.02 + S(t * 1.5 + i * 1.2) * 0.05 + 0.3 * p.walk * S(p.phase + i * 0.8);
    },
  );
}

// ------------------------------------------------------------------------------------------------------------------ CANTOR ACOLYTE (a stretched
// choirboy with a halo of organ pipes)
/**
 * They needed a tenor and they had a boy, so they pulled him until he was tall enough, and where a saint has rays they gave him pipes: nine of them,
 * standing out round his head from an iron collar. He still wears the surplice and the ruff, and his hands are still together. He never stops singing;
 * while he does, those around him are hard to hurt (the ward is a ring on the floor, drawn by the view). When he fills his lungs the pipes light from
 * the two lowest up to the one over his head, his arms open, and then the note arrives.
 */
export function acolyte(tex) {
  const C = cellsOf('acolyte');
  return makeCreature(
    tex,
    (R) => {
      R.joint('hips', null, [0, 1.04, 0]);
      for (const [n, s] of [
        ['legA', -1],
        ['legB', 1],
      ]) {
        R.limb('hips', n, [s * 0.11, 0, 0], { a: 0.52, b: 0.52, r0: 0.07, r1: 0.05, r2: 0.04, cellA: C.skin, cellB: C.bone, seg: 6 });
        R.lump(n + 'M', 0.066, 0, 0.1, 3, C.skin, { pos: [0, 0, 0] }); // a boy's knees, a long way up
        R.box(n + 'M', 0.1, 0.07, 0.26, C.iron, { pos: [0, -0.5, 0.06] });
        R.cyl(n + 'M', 0.058, 0.05, 0.16, 6, C.robeDk, { pos: [0, -0.4, 0] }); // his school socks, fallen down
      }
      R.joint('spine', 'hips', [0, 0.05, 0]);
      // one long white surplice, narrow at the shoulder and wide at the floor, the red cassock under it
      R.pleat(
        'spine',
        V2([
          [0.06, 1.02],
          [0.17, 0.94],
          [0.15, 0.6],
          [0.2, 0.15],
          [0.27, -0.32],
          [0.32, -0.54],
        ]),
        18,
        9,
        0.1,
        C.robe,
        { scale: [1, 1, 0.84] },
      );
      R.pleat('spine', V2([[0.26, -0.44], [0.29, -0.62], [0.33, -0.8]]), 16, 8, 0.09, C.robeDk, { scale: [1, 1, 0.84] }); // prettier-ignore
      R.box('spine', 0.1, 1.2, 0.03, C.trim, { pos: [0, 0.32, 0.215], rot: [-0.1, 0, 0] }); // a stole, all the way down
      // THE HALO: nine pipes, one collar, the longest over his head
      R.joint('halo', 'spine', [0, 0.95, -0.12]);
      R.tor('spine', 0.23, 0.05, 5, 14, C.iron, { pos: [0, 0.99, -0.1] });
      for (let i = 0; i < 9; i++) {
        const k = i - 4,
          m = Math.abs(k),
          h = [0.72, 0.68, 0.84, 0.78, 0.92][m];
        R.joint('pipe' + i, 'halo', [S(k * 0.43) * 0.2, 0.04 + K(k * 0.43) * 0.2, 0], [0, 0, -k * 0.43]);
        R.cyl('pipe' + i, 0.08, 0.045, h, 8, m % 2 ? C.bronzeDk : C.bronze, { pos: [0, h / 2, 0] });
        for (const q of m % 2 ? [0.9] : [0.55, 0.9]) R.tor('pipe' + i, 0.05 + 0.032 * q, 0.016, 3, 8, C.trim, { pos: [0, h * q, 0], rot: [PI / 2, 0, 0] });
        R.box('pipe' + i, 0.06, 0.07, 0.03, C.mouth, { pos: [0, 0.2, 0.05] }); // the lip each pipe speaks through
        R.sph('pipe' + i, 0.074, 6, 4, 'glow', { pos: [0, h + 0.0, 0], name: 'pm' + i });
      }
      // the head: small, a ruff like a plate, the mouth wide open for good
      R.joint('neck', 'spine', [0, 0.96, 0.02]);
      R.cyl('neck', 0.05, 0.065, 0.3, 7, C.skin, { pos: [0, 0.12, 0] });
      R.joint('head', 'neck', [0, 0.27, 0]);
      R.J.head.scale.setScalar(1.36);
      R.pleat('neck', V2([[0.05, 0.27], [0.13, 0.25], [0.31, 0.2], [0.3, 0.165], [0.06, 0.2]]), 14, 7, 0.1, C.bone, { hem: 0.2 }); // prettier-ignore
      R.lump('head', 0.125, 1, 0.07, 3, C.skin, { pos: [0, 0.12, 0], scale: [0.9, 1.12, 1] });
      R.sph('head', 0.135, 8, 4, C.iron, { pos: [0, 0.165, -0.022], scale: [0.95, 0.85, 1.02] }); // the bowl haircut
      R.box('head', 0.05, 0.02, 0.03, C.mouth, { pos: [-0.05, 0.155, 0.11], rot: [0, 0, -0.35] });
      R.box('head', 0.05, 0.02, 0.03, C.mouth, { pos: [0.05, 0.155, 0.11], rot: [0, 0, 0.35] }); // brows that ask
      for (const s of [-1, 1]) R.sph('head', 0.02, 5, 4, 'glow', { pos: [s * 0.047, 0.122, 0.112] });
      R.joint('jaw', 'head', [0, 0.05, 0.03]);
      R.cyl('jaw', 0.045, 0.036, 0.05, 8, C.mouth, { pos: [0, 0.0, 0.088], rot: [PI / 2, 0, 0], scale: [1, 1, 1.45] });
      R.box('jaw', 0.09, 0.03, 0.08, C.skin, { pos: [0, -0.075, 0.06] });
      for (const [n, s] of [
        ['armA', -1],
        ['armB', 1],
      ]) {
        R.limb('spine', n, [s * 0.17, 0.86, 0.0], { a: 0.42, b: 0.46, r0: 0.05, r1: 0.042, r2: 0.034, cellA: C.robe, cellB: C.skin, seg: 6 });
        R.pleat(n, V2([[0.06, 0.03], [0.1, -0.2], [0.19, -0.44]]), 9, 4, 0.1, C.robe); // prettier-ignore
        R.lump(n + 'M', 0.05, 0, 0.1, s + 22, C.skin, { pos: [0, -0.48, 0], scale: [0.9, 1.35, 0.7] });
        for (const f of [-1, 0, 1]) R.cone(n + 'M', 0.012, 0.13, 3, C.bone, { pos: [f * 0.024, -0.6, 0.01], rot: [PI, 0, 0] });
      }
      R.J.ringEchoes = R.echo(R.J.pm4, 1, 0.6);
    },
    (p, J, R) => {
      const t = p.t,
        h = humanoidPose(p, J, { stoop: 0.03, headX: -0.1, jawOpen: 0, hipY: 1.04, leg: 1.04, bob: 0.03 }),
        b = blowPhases(p),
        up = p.attack > 0 ? h.raise * (1 - h.rec) : 0,
        slam = h.slam * (1 - h.rec),
        d = h.d,
        on = d > 0.1 ? 0 : 1;
      J.legA.rotation.z = -0.06;
      J.legB.rotation.z = 0.06;
      J.legA.rotation.x -= 0.08 * (1 - p.walk); // knock-kneed: he grew too fast
      J.legB.rotation.x -= 0.02 * (1 - p.walk);
      J.legAM.rotation.x += 0.1 * (1 - p.walk);
      J.legAM.rotation.z = 0.05;
      J.legBM.rotation.z = -0.05;
      J.spine.rotation.x += -0.16 * b.coil + 0.12 * slam - 0.2 * h.slam * (1 - h.rec);
      // he sways with the hymn; the head goes back for the note
      J.neck.rotation.set(0.05 - 0.1 * up, 0, 0.1 * S(t * 0.9));
      J.head.rotation.x = -0.12 + 0.05 * S(t * 1.8) - 0.55 * up;
      J.jaw.rotation.x = 0;
      const sing = 0.8 + 0.25 * S(t * 3.1) * S(t * 1.3) + 0.5 * up;
      J.jaw.scale.set(1, on ? sing : 0.6, 1);
      J.halo.rotation.set(-0.1 - 0.12 * up + 0.25 * slam, 0, 0.03 * S(t * 0.9));
      if (d === 0) {
        // the hands together under his chin; they open for the note, and for a blow they come down as one
        const y = mix(mix(0.62 + 0.015 * S(t * 1.8), 1.0, up), 0.45, slam),
          z = mix(mix(0.4, 0.25, up), 0.75, slam),
          x = mix(0.035 + 0.62 * up, 0.05, slam);
        reachFor(J, 'armA', J.spine, [-x, y, z], { a: 0.42, b: 0.52, twist: -0.75 });
        reachFor(J, 'armB', J.spine, [x, y, z], { a: 0.42, b: 0.52, twist: 0.75 });
      } else {
        J.armA.rotation.set(-0.2 * d, 0, -0.9 * d);
        J.armB.rotation.set(-0.4 * d, 0, 0.7 * d);
      }
      for (let i = 0; i < 9; i++) {
        const m = 4 - Math.abs(i - 4),
          note = 0.42 + 0.3 * Math.max(0, S(t * 2.4 - i * 1.1)), // one soft voice after another
          lit = ease(clamp01(h.raise * 3 - m * 0.4)) * (1 - h.rec); // the tell: from the two lowest up to the crown
        J['pm' + i].scale.setScalar(on ? note + (0.75 + 0.15 * S(t * 34 + i)) * (p.attack > 0 ? lit : 0) : 0.001);
        J['pipe' + i].scale.y = 1 + 0.012 * S(t * 2.4 - i * 1.1) + 0.06 * (p.attack > 0 ? lit : 0);
      }
      R.ring(J.ringEchoes, up * 0.8);
    },
    { maxLift: 3 },
  );
}

// ------------------------------------------------------------------------------------------------------------------ MENDER (a pincushion on six
// needles)
/**
 * Somebody's grandmother went on sewing. The pincushion on her back has grown until it is most of her: a fat amber tomato stuck full of pins, held up on
 * six bent needles, and she looks out from under the front of it over her spectacles. Her two hands never stop. When she works on one of the others
 * (`p.heal`) the cushion glows and the thread runs out from the needle in her fingers (the view draws it from `flame`). It is the one round, bright
 * thing in the room: shoot it first. Killed, the needles fold in over her like a spider's.
 */
export function mender(tex) {
  const C = cellsOf('mender'),
    LEGS = [
      [0.75, 0.05],
      [1.57, 0],
      [2.4, -0.05],
    ].flatMap(([a, z]) => [
      [-a, z],
      [a, z],
    ]),
    UP = 0.36,
    LO = 0.98,
    HIP = 0.64;
  return makeCreature(
    tex,
    (R) => {
      R.joint('hips', null, [0, HIP, 0]);
      // the needles, thick enough to be afraid of; the knee is the eye of each
      LEGS.forEach(([a, z], i) => {
        R.joint('hip' + i, 'hips', [S(a) * 0.1, 0.04, K(a) * 0.1 + z], [0, a, 0]);
        R.joint('up' + i, 'hip' + i, [0, 0, 0]);
        R.cone('up' + i, 0.05, UP + 0.06, 4, C.bronzeDk, { pos: [0, 0, UP / 2], rot: [-PI / 2, 0, 0] });
        R.joint('lo' + i, 'up' + i, [0, 0, UP]);
        R.cone('lo' + i, 0.05, LO, 4, C.bronze, { pos: [0, 0, LO / 2 - 0.05], rot: [PI / 2, 0, 0] });
      });
      // THE CUSHION: a tomato in eight quarters, tied with cord, a cap of leaves
      R.joint('sack', 'hips', [0, 0.05, -0.02]);
      R.pleat(
        'sack',
        V2([
          [0.03, 0.47],
          [0.15, 0.5],
          [0.25, 0.42],
          [0.293, 0.26],
          [0.26, 0.1],
          [0.17, -0.01],
          [0.02, -0.03],
        ]),
        32,
        8,
        0.055,
        C.amber,
        { hem: 0 },
      );
      for (let i = 0; i < 4; i++) {
        const a = (i * PI) / 4 - 0.589;
        R.tor('sack', 0.278, 0.018, 3, 18, C.robeDk, { pos: [0, 0.235, 0], rot: [0, a, 0], scale: [1, 0.86, 1] });
      }
      for (let i = 0; i < 6; i++) {
        const a = i * 1.047;
        R.cone('sack', 0.05, 0.2, 3, C.robeDk, { pos: [S(a) * 0.1, 0.49, K(a) * 0.1], rot: [PI / 2 + 0.25, 0, -a, 'YXZ'], scale: [1, 1, 0.4] });
      }
      // the pins, fat-headed, all ways
      for (const [a, e, l] of [
        [0.5, 1.1, 0.2],
        [-0.7, 0.95, 0.22],
        [1.9, 0.75, 0.2],
        [-1.9, 0.6, 0.22],
        [2.9, 0.9, 0.2],
        [-2.8, 0.4, 0.2],
        [-0.1, 1.45, 0.19],
      ]) {
        const v = new THREE.Vector3(S(a) * K(e), S(e), K(a) * K(e)),
          q = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v)),
          at = (r) => [v.x * r, 0.235 + v.y * r * 0.9, v.z * r];
        R.cyl('sack', 0.011, 0.011, l + 0.08, 3, C.bronzeDk, { pos: at(0.27 + l / 2 - 0.02), rot: [q.x, q.y, q.z] });
        R.sph('sack', 0.044, 6, 4, C.bone, { pos: at(0.27 + l) });
      }
      R.sph('sack', 0.36, 12, 8, 'amber', { pos: [0, 0.235, 0], scale: 0.001, name: 'warm' }); // (the cushion alight, when she is mending)
      // the old woman, under the eaves of it
      R.joint('spine', 'hips', [0, -0.12, 0.09]);
      R.pleat(
        'spine',
        V2([
          [0.07, 0.24],
          [0.13, 0.18],
          [0.16, 0.04],
          [0.135, -0.12],
          [0.06, -0.2],
        ]),
        14,
        7,
        0.08,
        C.robe,
        { scale: [1.1, 1, 0.85] },
      );
      R.joint('neck', 'spine', [0, 0.15, -0.015]);
      R.J.neck.scale.setScalar(1.26);
      R.joint('head', 'neck', [0, 0.02, 0.03]);
      R.lump('head', 0.115, 1, 0.04, 5, C.skin, { pos: [0, 0.07, 0.01], scale: [1, 0.98, 0.98] });
      R.lump('head', 0.125, 1, 0.04, 8, C.robeDk, { pos: [0, 0.1, -0.03], scale: [1.04, 0.95, 0.95] }); // a headscarf
      for (const s of [-1, 1]) {
        R.tor('head', 0.045, 0.011, 4, 10, C.bronze, { pos: [s * 0.05, 0.075, 0.115], rot: [0, s * 0.2, 0] }); // spectacles
        R.sph('head', 0.033, 6, 4, 'glow', { pos: [s * 0.05, 0.075, 0.106] });
      }
      R.joint('jaw', 'head', [0, 0.01, 0.06]);
      R.box('jaw', 0.06, 0.02, 0.05, C.mouth, { pos: [0, 0.0, 0.045] });
      R.cone('head', 0.02, 0.055, 4, C.skin, { pos: [0, 0.04, 0.128], rot: [PI / 2 + 0.4, 0, 0] });
      for (const [n, s] of [
        ['armA', -1],
        ['armB', 1],
      ]) {
        R.limb('spine', n, [s * 0.15, 0.14, 0.04], { a: 0.2, b: 0.22, r0: 0.055, r1: 0.042, r2: 0.03, cellA: C.robe, cellB: C.skin, seg: 6 });
        R.lump(n + 'M', 0.042, 0, 0.1, 5, C.skin, { pos: [0, -0.24, 0], scale: [0.9, 1.25, 0.8] });
      }
      R.joint('needle', 'armBM', [0, -0.27, 0.01], [-0.8, 0, 0]);
      R.cone('needle', 0.016, 0.34, 4, C.bronze, { pos: [0, 0.08, 0] });
      R.sph('needle', 0.03, 6, 5, 'glow', { pos: [0, 0.26, 0], name: 'flame' });
    },
    (p, J) => {
      const t = p.t,
        w = p.walk,
        ph = p.phase,
        hl = p.heal ?? 0,
        b = blowPhases(p),
        d = ease(clamp01(p.dead)),
        coil = b.coil,
        jab = b.slam * (1 - b.rec),
        on = p.awake || w > 0.05 || p.attack > 0 ? 1 : 0;
      J.hips.position.y = HIP + 0.01 * S(t * 2.1) - 0.03 * Math.abs(S(ph * 2)) * w + 0.06 * coil - 0.04 * jab;
      J.hips.position.z = 0.1 * jab - 0.05 * coil;
      J.hips.rotation.set(-0.22 * coil + 0.2 * jab, 0, 0.06 * S(ph) * w);
      LEGS.forEach(([a], i) => {
        // two sets of three, one always down
        const set = i % 2 === (i >> 1) % 2 ? 0 : PI,
          q = S(ph + set),
          lift = Math.max(0, K(ph + set)) * w,
          front = Math.abs(a) < 1 ? 1 : 0; // the front pair is what she stabs with
        J['hip' + i].rotation.y = a + 0.32 * q * w * Math.sign(a) * -1;
        const u = -0.72 - 0.35 * lift - 0.6 * front * coil + 0.4 * front * jab + 0.02 * S(t * 2.1 + i),
          knee = J.hips.position.y + 0.04 + S(-u) * UP,
          reach = Math.asin(Math.max(-1, Math.min(1, (knee - 0.14 * lift - 0.6 * front * coil) / (LO - 0.05))));
        J['up' + i].rotation.x = mix(u, 0.05, d);
        J['lo' + i].rotation.x = mix(reach - u, 2.6 + 0.08 * (i % 3), d); // dead, they close over her
      });
      J.sack.rotation.set(-0.1 + 0.03 * S(t * 2.1 + 1) + 0.07 * S(ph * 2 - 0.6) * w - 0.12 * coil, 0, 0.07 * S(ph - 0.5) * w);
      const br = 1 + 0.015 * S(t * 2.1) + 0.05 * hl * (0.5 + 0.5 * S(t * 9)); // it breathes, and fills as she works
      J.sack.scale.set(br, 1, br);
      J.warm.scale.setScalar(0.001 + 0.9 * hl);
      J.spine.rotation.set(0.12 + 0.03 * S(t * 1.4) - 0.2 * coil + 0.1 * jab, 0.1 * S(t * 0.8) * (1 - hl), 0);
      J.neck.rotation.x = 0.0;
      const L = p.awake ? Math.max(-0.7, Math.min(0.7, p.look ?? 0)) : 0;
      J.head.rotation.set(0.12 - 0.25 * on + 0.05 * S(t * 1.7) - 0.2 * coil, 0.7 * L, 0.12 * S(t * 0.7) + 0.08);
      J.jaw.rotation.x = 0.08 * S(t * 6);
      // the stitch: one hand holds the cloth, the other goes in, through, and far out to the side
      const T = t * (2.2 + 5.5 * hl),
        pull = 0.5 - 0.5 * K(T);
      reachFor(J, 'armA', J.spine, [-0.06, -0.02 + 0.01 * S(T), 0.26], { a: 0.2, b: 0.27, twist: 0.9 });
      reachFor(J, 'armB', J.spine, [0.04 + 0.26 * pull, 0.0 + 0.16 * pull + 0.1 * hl, 0.25 + (0.02 + 0.14 * hl) * pull], { a: 0.2, b: 0.27, twist: -0.9 });
      J.flame.scale.setScalar((0.6 + 0.8 * hl + 0.12 * S(t * 7) + 0.3 * on) * (1 - 0.95 * d));
      J.rig.rotation.x = 0;
      if (d > 0) {
        J.rig.rotation.z = 2.6 * d; // over on her back
        J.armA.rotation.set(-0.4, 0, -0.5);
        J.armB.rotation.set(-0.3, 0, 0.6);
      } else J.rig.rotation.z = 0;
    },
    { ownDeath: true },
  );
}

// ------------------------------------------------------------------------------------------------------------------ WEEPING MOTHER (a veil held up by
// small hands)
/**
 * From far off it is one tall woman in a long black veil. Closer, the hem of the veil does not touch the ground: a ring of children is carrying it,
 * arms over their heads, and in the dark under it there are eyes. When she is about to let two of them go (`p.swell`) they lift the hem and the dark
 * under it lights up. When she weeps at you (`p.weep`) her head goes back and the two lines down her face run. Her own arms are very long.
 */
export function weeping(tex) {
  const C = cellsOf('weeping'),
    N = 7,
    HAND = 1.36, // where the small hands hold the hem
    RIM = 1.5;
  /** the veil: a tall hood and a wide canopy; its hem is up where a hand holds it and hangs in a swag between two hands */
  const veil = (inside) => {
    const PR = [
        [0.02, 3.3],
        [0.19, 3.24],
        [0.29, 3.02],
        [0.38, 2.5],
        [0.52, 2.06],
        [0.7, 1.78],
        [1.02, 1.56],
        [RIM, HAND],
        [RIM + 0.05, HAND - 0.13],
      ],
      seg = N * 4,
      pos = [],
      uv = [],
      idx = [];
    for (let j = 0; j < PR.length; j++)
      for (let i = 0; i <= seg; i++) {
        const a = (i / seg) * PI * 2 + PI / N,
          k = j / (PR.length - 1),
          swag = 0.5 - 0.5 * K((i / 4) * PI * 2), // 0 at a hand, 1 half way between two
          out = clamp01((k - 0.45) / 0.55),
          fold = 1 + 0.035 * S(a * 16) * (1 - out) * k * 2,
          r = (PR[j][0] - (inside ? 0.035 : 0)) * fold * (1 - 0.13 * swag * out),
          y = PR[j][1] - 0.4 * swag * out * out - (inside ? 0.03 : 0);
        pos.push(S(a) * r, y, K(a) * r * (1 - 0.06 * (1 - out)));
        uv.push(Math.abs((i % 8) / 4 - 1), 1 - k);
      }
    for (let j = 0; j < PR.length - 1; j++)
      for (let i = 0; i < seg; i++) {
        const a = j * (seg + 1) + i,
          b = a + 1,
          c = a + seg + 1,
          e = c + 1;
        if (inside) idx.push(a, b, e, a, e, c);
        else idx.push(a, e, b, a, c, e);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  };
  return makeCreature(
    tex,
    (R) => {
      R.joint('body', null, [0, 0, 0]);
      R.joint('veil', 'body', [0, 0, 0]);
      R.prim('veil', veil(false), C.robe);
      R.prim('veil', veil(true), C.robeDk);
      for (let i = 0; i < N; i++) {
        // the tears sewn along the hem: a bead of bronze under each hand, and a longer drop between
        const a = (i / N) * PI * 2 + (2 * PI) / N;
        R.cone('veil', 0.055, 0.2, 4, C.bronze, { pos: [S(a) * RIM * 0.92, HAND - 0.62, K(a) * RIM * 0.92], rot: [PI, 0, 0] });
      }
      // a crown of long pins holds it to her hair
      for (let i = 0; i < 5; i++) {
        const a = (i - 2) * 0.5;
        R.cone('veil', 0.022, 0.34, 4, C.bronze, { pos: [S(a) * 0.23, 3.1 + 0.08 * K(a), -0.06 - 0.05 * Math.abs(i - 2)], rot: [-0.35, 0, -a * 0.8] });
      }
      // her body in the dark, a stair of old skirts
      R.joint('skirt', 'body', [0, 0, 0]);
      R.pleat('skirt', V2([[0.26, 2.2], [0.3, 1.5], [0.4, 0.6], [0.52, 0.0]]), 12, 6, 0.09, C.robeDk); // prettier-ignore
      // THE CHILDREN
      for (let i = 0; i < N; i++) {
        const a = (i / N) * PI * 2 + PI / N,
          tall = 0.92 + 0.06 * ((i * 3) % 4);
        R.joint('kid' + i, 'body', [S(a) * 1.16, 0, K(a) * 1.16], [0, a, 0]);
        const k = 'kid' + i;
        R.pleat(k, V2([[0.06, tall - 0.22], [0.13, tall - 0.36], [0.2, 0.14]]), 7, 3, 0.1, i % 2 ? C.sac : C.sacDk); // prettier-ignore
        for (const s of [-1, 1]) R.box(k, 0.055, 0.17, 0.09, C.skin, { pos: [s * 0.07, 0.085, 0.01] });
        R.lump(k, 0.12, 1, 0.08, i + 3, C.skin, { pos: [0, tall - 0.12, 0.02], scale: [0.92, 1.08, 1] });
        for (const s of [-1, 1]) {
          R.sph(k, 0.021, 4, 2, 'glow', { pos: [s * 0.045, tall - 0.11, 0.13] });
          // the arms go straight up, and the fingers close over the hem
          R.tube(
            k,
            [
              [s * 0.1, tall - 0.3, 0],
              [s * 0.15, tall - 0.05, 0.1],
              [s * 0.1, HAND - 0.05, 0.27],
            ],
            [0.036, 0.03, 0.022],
            4,
            C.skin,
          );
          R.lump(k, 0.048, 0, 0.12, s + 4, C.skin, { pos: [s * 0.1, HAND + 0.005, 0.285], scale: [1.2, 1, 0.8] });
        }
      }
      // THE MOTHER: the face through a parting in the veil, and two arms that come out of it
      R.joint('torso', 'body', [0, 2.35, 0.1]);
      R.joint('head', 'torso', [0, 0.36, 0.16]);
      R.lump('head', 0.21, 1, 0.05, 6, C.skin, { pos: [0, 0.14, 0], scale: [0.78, 1.2, 0.72] }); // long, white, a mask of a face
      R.box('head', 0.09, 0.03, 0.03, C.mouth, { pos: [-0.066, 0.235, 0.13], rot: [0, 0, 0.35] });
      R.box('head', 0.09, 0.03, 0.03, C.mouth, { pos: [0.066, 0.235, 0.13], rot: [0, 0, -0.35] });
      for (const s of [-1, 1]) {
        R.sph('head', 0.04, 6, 4, C.iron, { pos: [s * 0.066, 0.185, 0.125] });
        R.sph('head', 0.026, 5, 4, 'glow', { pos: [s * 0.066, 0.18, 0.153] });
        R.prim('head', new THREE.CylinderGeometry(0.014, 0.022, 0.4, 5).translate(0, -0.2, 0), 'glow', {
          pos: [s * 0.072, 0.17, 0.158],
          rot: [-0.12, 0, 0],
          name: s < 0 ? 'tearL' : 'tearR',
        });
      }
      R.box('head', 0.075, 0.05, 0.03, C.mouth, { pos: [0, 0.03, 0.135] });
      R.cone('head', 0.022, 0.08, 4, C.skin, { pos: [0, 0.13, 0.15], rot: [PI / 2 + 0.7, 0, 0] });
      for (const [n, s] of [
        ['armA', -1],
        ['armB', 1],
      ]) {
        R.limb('torso', n, [s * 0.26, 0.02, 0.12], { a: 0.78, b: 0.82, r0: 0.09, r1: 0.062, r2: 0.045, cellA: C.robeDk, cellB: C.skin, seg: 6 });
        R.lump(n + 'M', 0.075, 0, 0.12, s + 5, C.skin, { pos: [0, -0.86, 0], scale: [0.9, 1.5, 0.7] });
        for (const f of [-1.5, -0.5, 0.5, 1.5]) R.cone(n + 'M', 0.017, 0.34, 4, C.bone, { pos: [f * 0.032, -1.1, 0.01], rot: [PI, 0, f * 0.07] });
      }
      R.J.hemGlow = R.prim('body', new THREE.CylinderGeometry(0.72, 0.72, 0.02, 14), 'glow', { pos: [0, 0.03, 0] }); // the dark under the veil, when it lights
      R.J.echoFace = R.echo(R.J.tearL, 1, 0.5).concat(R.echo(R.J.tearR, 1, 0.5));
    },
    (p, J, R) => {
      const t = p.t,
        w = p.walk,
        ph = p.phase,
        d = ease(clamp01(p.dead)),
        sw = p.swell ?? 0,
        we = p.weep ?? 0,
        b = blowPhases(p),
        coil = b.coil,
        slam = b.slam * (1 - b.rec),
        up = 0.12 * ease(clamp01(sw * 1.6));
      // the children carry her: each at its own step, and the veil rides on what they do
      for (let i = 0; i < N; i++) {
        const q = S(ph * 1.6 + i * 2.4);
        J['kid' + i].scale.y = 1 - 0.8 * d; // they let go, and the veil comes down over them
        J['kid' + i].position.y = up + 0.035 * Math.max(0, q) * w;
        J['kid' + i].rotation.x = (0.05 * S(t * 1.3 + i * 1.9) + 0.08 * q * w) * (1 - d);
        J['kid' + i].rotation.z = 0.04 * S(t * 1.1 + i);
      }
      J.veil.position.y = up + 0.012 * S(t * 1.2) + 0.02 * Math.abs(S(ph)) * w;
      J.veil.rotation.set(0.05 * slam - 0.04 * coil, 0, 0.02 * S(t * 0.8) + 0.02 * S(ph) * w);
      J.veil.scale.set(1 + 0.1 * d, 1 - 0.72 * d, 1 + 0.1 * d); // dead: nobody holds it any more, and it settles over all of them
      J.skirt.scale.y = 1 - 0.85 * d;
      J.torso.position.set(0, 2.35 - 1.85 * d, 0.1 + 0.12 * slam + 0.5 * d);
      J.torso.rotation.set(0.16 + 0.02 * S(t * 1.2) - 0.16 * coil + 0.42 * slam - 0.12 * we + 1.0 * d, 0, 0.03 * S(t * 0.6));
      J.head.rotation.set(0.24 + 0.04 * S(t * 0.8) - 0.6 * we - 0.2 * coil, 0.2 * S(t * 0.45), 0.14 * S(t * 0.5) + 0.12);
      // the hands: laid along the veil before her, one over the other; opened for the weeping; over her head for the blow
      const rest = (s) => [s * -0.06, 1.42 + 0.03 * S(t * 1.2 + s), 1.02],
        at = (s) => {
          let v = rest(s);
          const to = (q, k) => (v = v.map((x, i) => mix(x, q[i], k)));
          to([s * 0.95, 1.95, 0.85], Math.max(we, 0.7 * ease(clamp01(sw))));
          to([s * 0.5, 3.35, 0.45], coil);
          to([s * 0.34, 0.75, 1.55], slam);
          return v;
        };
      if (d === 0) {
        reachFor(J, 'armA', J.body, at(-1), { a: 0.78, b: 0.95, twist: 0.9 });
        reachFor(J, 'armB', J.body, at(1), { a: 0.78, b: 0.95, twist: -0.9 });
      } else {
        J.armA.rotation.set(mix(J.armA.rotation.x, -2.6, d), 0, -0.5 * d);
        J.armB.rotation.set(mix(J.armB.rotation.x, -2.75, d), 0, 0.7 * d);
        J.armAM.rotation.x = J.armBM.rotation.x = -0.25;
      }
      const run = d > 0.2 ? 0.01 : 1;
      J.tearL.scale.set(1 + 0.8 * we, (0.75 + 0.25 * S(t * 2.3) + 1.1 * we) * run, 1);
      J.tearR.scale.set(1 + 0.8 * we, (0.75 + 0.25 * S(t * 2.3 + 1.7) + 1.1 * we) * run, 1);
      J.hemGlow.scale.setScalar(d > 0 ? 0.001 : Math.max(0.001, ease(clamp01(sw)) * (0.9 + 0.1 * S(t * 22))));
      R.ring(J.echoFace, d > 0 ? 0 : we);
    },
    { maxLift: 5 },
  );
}
