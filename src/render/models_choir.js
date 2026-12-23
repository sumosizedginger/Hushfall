// The ten Tollbearer / Vael creatures of the look redesign (design/LOOK_BIBLE.md, "Tuned": every creature is an instrument that has been tuned). Same
// contract as every other rig in the game
// (src/render/ground-contract.js): the view owns `root` (world placement), `pose(p)` writes only `rig`, the lowest vertex is lifted onto the contact
// plane by the grounder, a FLYER adds its hover inside
// the rig after grounding. Each factory is makeX(atlasTexture) -> { root, rig, pose, mat } like makeTollbearer / makeDroneGill, and wears ITS OWN
// baked atlas (`choir_<kind>`, cells by name in
// src/render/choir_cells.js). Hit volumes are the ones in src/engine/defs.js and did not move: tools/look/check-rigs.mjs re-applies the project's
// fairness and grounding rules to every rig here.
// Front is +z (the view turns `root` to face the player); screen-right is +x as the player sees a creature facing them.
// Design rules that came out of real renders through the post pass at 480 px: big shapes and big value shifts survive, hairlines do not; a bell is a
// church bell (domed crown, straight waist, flared
// lip), not a funnel; flat card-like panels read as labels; teal is light (eyes, clappers, rings, tells), never paint; a prop worn by the body is
// hung from a joint so the motion can be the instrument.
import * as THREE from 'three';
import { makeCreature, humanoidPose, ease, clamp01 } from './choir_kit.js';
import { cellsOf } from './choir_cells.js';
import { resonant, hivecantor, rootbell, rootanchor } from './models_hive.js'; // the creatures of Acts C and D

const S = Math.sin,
  K = Math.cos,
  PI = Math.PI,
  V2 = (pts) => pts.map(([r, y]) => new THREE.Vector2(r, y));
const legs = (R, hipsName, x, spec, footCell) => {
  for (const [n, s] of [
    ['legA', -1],
    ['legB', 1],
  ]) {
    R.limb(hipsName, n, [s * x, 0, 0], spec);
    R.box(n + 'M', spec.fw ?? 0.13, spec.fh ?? 0.08, spec.fl ?? 0.3, footCell, { pos: [0, -spec.b + 0.01, 0.06] });
  }
};
/**
 * a head on a neck: lumpy skull, hanging jaw with a dark mouth, sockets, teal light in the eye(s). eyes: 'one' (the screen-left socket lit), 'both'
 */
const head = (
  R,
  C,
  { neckAt, r = 0.15, tall = 1.3, neck = 0.2, cell = C.skin, eyes = 'both', eyeX = 0.06, seed = 3, brow = 0.3, teeth = true, nose = true },
) => {
  R.joint('neck', 'spine', neckAt);
  R.cyl('neck', 0.055, 0.065, neck, 6, cell, { pos: [0, neck / 2 - 0.03, 0] });
  R.joint('head', 'neck', [0, neck - 0.04, 0]);
  R.lump('head', r, 1, 0.1, seed, cell, { pos: [0, r * 0.55, 0], scale: [0.85, tall, 1] });
  R.joint('jaw', 'head', [0, -0.05, r * 0.2]);
  R.box('jaw', r * 0.72, r * 0.9, r * 0.8, cell, { pos: [0, -r * 0.45, r * 0.3] });
  R.box('jaw', r * 0.62, r * 0.62, 0.02, C.mouth, { pos: [0, r * 0.1, r * 0.64] });
  R.sph('head', r * 0.28, 5, 3, C.iron, { pos: [-eyeX, r * 0.72, r * 0.76] });
  R.sph('head', r * 0.28, 5, 3, C.iron, { pos: [eyeX, r * 0.72, r * 0.76] });
  R.sph('head', r * 0.14, 4, 3, 'glow', { pos: [-eyeX, r * 0.72, r * 0.93] });
  if (eyes === 'both') R.sph('head', r * 0.14, 4, 3, 'glow', { pos: [eyeX, r * 0.72, r * 0.93] });
  // a FACE and not a skull with two lit holes. A dark brow ridge over each socket, slanting down toward the nose (`brow` = the tilt in radians:
  // positive is a scowl, negative worried, 0 flat), a wedge of nose, and teeth: four short fangs hanging from the lip and three rising from the jaw
  // (`teeth: false` for a mild creature).
  // Small static parts of the head and jaw joints: they merge into the head's meshes, add no hit volume and stay inside the head's silhouette.
  {
    const f = r * 0.12,
      mouthTop = r * 0.41 - 0.05,
      mouthZ = r * 0.86;
    for (const sx of [-1, 1]) R.box('head', r * 0.54, r * 0.11, r * 0.2, C.mouth, { pos: [sx * eyeX, r * 1.04, r * 0.84], rot: [0, 0, sx * brow] });
    if (nose) R.cone('head', r * 0.1, r * 0.24, 4, cell, { pos: [0, r * 0.5, r * 0.88], rot: [PI / 2, 0, 0] });
    if (teeth) {
      for (const x of [-0.3, -0.1, 0.1, 0.3]) R.cone('head', r * 0.036, f, 3, C.bone, { pos: [x * r, mouthTop - f / 2, mouthZ], rot: [PI, 0, 0] });
      for (const x of [-0.2, 0, 0.2]) R.cone('jaw', r * 0.032, f * 0.8, 3, C.bone, { pos: [x * r, -r * 0.21 + f * 0.4, r * 0.66] });
    }
  }
};
/** a hand: a lumpy palm and three bone fingers */
const hand = (R, C, arm, { len, r = 0.075, finger = 0.2, cell = C.skin }) => {
  R.lump(arm + 'M', r, 0, 0.12, 5, cell, { pos: [0, -len, 0], scale: [0.95, 1.5, 0.78] });
  for (const d of [-1, 0, 1]) R.cone(arm + 'M', 0.018, finger, 4, C.bone, { pos: [d * r * 0.5, -len - r * 1.4 - finger / 2 + 0.03, 0.01], rot: [PI, 0, 0] });
};

// ------------------------------------------------------------------------------------------------------------------ TOLLBEARER (a docker bent double
// under a church bell: low, wide, heavy; the one that SWINGS)
/**
 * The bell rides on his back and the crown of it is the top of him; his face hangs in its shadow, lit by one eye. One thin arm holds the strap, the
 * other has grown to the size of the work and carries a cargo hook. He tells you he will strike by lighting the bell over his own head, where a crowd
 * cannot hide it.
 * o.stage: 0 = early graft (Episode 1), 2 = grown (Episode 2 on: a greater bell, verdigris, bone roots). 2.25 m at every stage.
 */
export function tollbearer(tex, o = {}) {
  const C = cellsOf('tollbearer'),
    big = (o.stage ?? 2) >= 2,
    bh = big ? 0.78 : 0.68,
    rl = big ? 0.38 : 0.34;
  return makeCreature(
    tex,
    (R) => {
      R.joint('hips', null, [-0.05, 0.8, -0.16]);
      legs(R, 'hips', 0.22, { a: 0.4, b: 0.4, r0: 0.128, r1: 0.1, r2: 0.078, cellA: C.trou, cellB: C.trou, fw: 0.17, fh: 0.1, fl: 0.32 }, C.iron); // sea boots
      R.joint('spine', 'hips', [0, 0.04, 0]);
      R.lump('spine', 0.27, 1, 0.12, 4, C.skin, { pos: [0, 0.4, 0.03], scale: [1.05, 1.25, 0.8] }); // the bare chest in the open coat
      R.pleat(
        'spine',
        V2([
          [0.2, 0.72],
          [0.31, 0.62],
          [0.33, 0.42],
          [0.31, 0.2],
          [0.32, 0.0],
          [0.37, -0.16],
        ]),
        12,
        5,
        0.07,
        C.coat,
        { scale: [1, 1, 0.8], phi: [0.5, PI * 2 - 1.0] },
      );
      const strips = 4;
      for (let i = 0; i < strips; i++) {
        const a = 0.75 + (i / (strips - 1)) * (PI * 2 - 1.5),
          len = 0.22 + 0.08 * ((i * 5) % 3);
        R.joint('tat' + i, 'spine', [S(a) * 0.31, -0.12, K(a) * 0.24], [0, a, 0]);
        R.rag('tat' + i, 0.2, len, 0.05, 0.45, i % 2 ? C.coat : C.coatDk, { pos: [0, -len / 2, 0] });
      }
      // the strap, taut from the loaded shoulder to the other hip
      R.tube(
        'spine',
        [
          [0.24, 0.72, 0.1],
          [0.12, 0.56, 0.27],
          [-0.06, 0.34, 0.29],
          [-0.27, 0.06, 0.16],
        ],
        [0.05, 0.045, 0.045, 0.05],
        5,
        C.rope,
      );
      // the arm that holds it: thin
      R.limb('spine', 'armA', [-0.29, 0.56, 0.04], { a: 0.3, b: 0.32, r0: 0.085, r1: 0.065, r2: 0.05, cellA: C.coat, cellB: C.skin });
      R.lump('armAM', 0.068, 0, 0.12, 5, C.skin, { pos: [0, -0.35, 0], scale: [1, 1.2, 0.9] });
      // the arm that works: a shoulder like a sack of coal, a rope-bound forearm, a cargo hook
      R.limb('spine', 'armB', [0.27, 0.54, 0.0], { a: 0.4, b: 0.36, r0: 0.14, r1: 0.12, r2: 0.15, cellA: C.coat, cellB: C.skin });
      R.lump('armB', 0.19, 1, 0.14, 2, C.coat, { pos: [0.02, 0.0, 0], scale: [1, 1, 0.95] });
      for (const y of [-0.13, -0.26]) R.cyl('armBM', 0.158, 0.162, 0.075, 7, C.rope, { pos: [0, y, 0], rot: [0.12, 0, 0.08] });
      R.lump('armBM', 0.15, 0, 0.14, 7, C.skin, { pos: [0, -0.43, 0], scale: [1, 1, 0.9] });
      R.tube(
        'armBM',
        [
          [0, -0.46, 0.06],
          [0, -0.62, 0.05],
          [0, -0.74, 0.12],
          [0, -0.75, 0.25],
          [0, -0.64, 0.33],
          [0, -0.54, 0.32],
        ],
        [0.032, 0.034, 0.036, 0.034, 0.026, 0.004],
        5,
        C.iron,
      );
      // the head: thrust forward from under the lip, on a neck that has given up
      head(R, C, { neckAt: [-0.07, 0.64, 0.13], r: 0.165, tall: 1.2, neck: 0.16, eyes: 'one', nose: true });
      // THE BELL
      R.joint('bellPivot', 'spine', [0.1, big ? 0.46 : 0.55, -0.17]);
      R.joint('bell', 'bellPivot', [0, 0, 0]);
      const bell = R.bell('bell', bh, rl, C.bronze, C.bronzeDk, { pos: [0, 0, 0], name: 'bellMesh', seg: 12, shape: { crown: 0.5, waist: 0.66 } });
      R.tor('bell', rl, 0.035, 4, 12, C.bronzeDk, { pos: [0, 0.03, 0], rot: [PI / 2, 0, 0] });
      R.tor('bell', rl * 0.7, 0.02, 4, 12, C.bronzeDk, { pos: [0, bh * 0.6, 0], rot: [PI / 2, 0, 0] });
      if (big) R.cyl('bell', rl * 0.86, rl * 1.0, 0.14, 12, C.verd, { pos: [0, 0.14, 0] });
      R.tor('bell', 0.07, 0.025, 4, 8, C.iron, { pos: [0, bh + 0.03, 0] }); // the crown's ring: it hung from something once
      R.sph('bell', 0.06, 6, 4, 'glow', { pos: [-0.1, -0.03, rl * 0.8], name: 'clapper' }); // light leaks from under the lip, over his face
      R.J.bellEchoes = R.echo(bell, 1, 0.1, { solid: true });
      if (big)
        for (const [x, z, y] of [
          [-0.26, -0.2, 0.5],
          [0.3, -0.24, 0.44],
          [0.02, -0.34, 0.4],
        ])
          R.tube(
            'spine',
            [
              [x * 0.8, y - 0.2, z * 0.8],
              [x * 1.25, y, z * 1.2],
              [x * 1.2, y + 0.22, z * 1.15],
            ],
            [0.05, 0.045, 0.012],
            4,
            C.bone,
          ); // it has grown into him: bone roots climb the bronze
    },
    (p, J, R) => {
      const t = p.t,
        h = humanoidPose(p, J, { stoop: 0.36, lean: 0.08, headX: -0.3, headZ: -0.14, jawOpen: 0.35, hipY: 0.8, bob: 0.06, leg: 0.8, stride: 0.5 }),
        ring = h.raise * (1 - h.rec),
        coil = h.raise * (1 - h.slam),
        hit = h.slam * (1 - h.rec);
      // the knees never straighten under that weight
      J.legA.rotation.x -= 0.2;
      J.legB.rotation.x -= 0.2;
      J.legAM.rotation.x += 0.3;
      J.legBM.rotation.x += 0.3;
      J.spine.rotation.x += 0.12 * hit;
      J.legA.rotation.z = -0.11; // a wide, braced stance
      J.legB.rotation.z = 0.11;
      J.legAM.rotation.z = 0.08;
      J.legBM.rotation.z = -0.08;
      // the thin arm stays on the strap
      J.armA.rotation.set(-0.35 + 0.05 * S(t * 1.1) + 0.3 * coil, 0, -0.3);
      J.armAM.rotation.set(-1.9, 0, 0.75);
      J.armB.rotation.z = 0.1 + 0.25 * coil;
      // the load: it settles a beat after each step, tips back as he winds up and rolls over him as he strikes
      J.bellPivot.rotation.set(
        -0.56 - 0.16 * coil + 0.3 * hit + S(p.phase * 2 - 0.8) * 0.05 * p.walk,
        0,
        -0.11 + S(p.phase - 0.9) * 0.1 * p.walk + S(t * 1.3) * 0.015,
      );
      J.bell.rotation.y = 0.3 * ring * S(t * 26) * 0.15;
      J.clapper.scale.setScalar(1 + 0.25 * S(t * 3) + 1.4 * ring);
      R.ring(J.bellEchoes, p.attack > 0 ? ring : 0);
      for (let i = 0; J['tat' + i]; i++) J['tat' + i].rotation.x = 0.15 + S(t * 1.6 + i * 1.3) * 0.1 + 0.35 * p.walk * S(p.phase + i);
    },
  );
}

// ------------------------------------------------------------------------------------------------------------------ GAUNT (UNTUNED: it runs on all
// fours, its elbows over its back, and its head is on upside down)
/**
 * What the graft threw away: the arms grew and nothing else did. It goes like a hound with a spider's elbows, and the face hangs under the shoulders
 * the wrong way up. The leap is told twice: it rears, and its ribs open like a jaw while the head rolls the right way round to look at you.
 */
export function gaunt(tex) {
  const C = cellsOf('gaunt'),
    SPLAY = 2.52; // the upper arm goes UP and out; the forearm comes straight down from there
  return makeCreature(
    tex,
    (R) => {
      R.joint('hips', null, [0, 0.72, -0.12]);
      R.lump('hips', 0.17, 1, 0.12, 3, C.skin, { pos: [0, 0.02, 0], scale: [1, 0.85, 1.1] });
      for (const [n, s] of [
        ['legA', -1],
        ['legB', 1],
      ]) {
        R.limb('hips', n, [s * 0.15, 0, 0], { a: 0.42, b: 0.4, r0: 0.115, r1: 0.075, r2: 0.045, cellA: C.skin, cellB: C.skinDk, seg: 6 });
        R.box(n + 'M', 0.11, 0.06, 0.3, C.skinDk, { pos: [0, -0.41, 0.12] });
        for (const d of [-1, 1]) R.cone(n + 'M', 0.024, 0.12, 4, C.claw, { pos: [d * 0.032, -0.41, 0.31], rot: [PI / 2, 0, 0] });
      }
      R.joint('spine', 'hips', [0, 0.04, 0.02]);
      R.lump('spine', 0.23, 1, 0.1, 6, C.skin, { pos: [0, 0.42, -0.06], scale: [1.05, 1.15, 0.7] }); // the hump of the shoulders
      R.cyl('spine', 0.19, 0.11, 0.5, 7, C.skin, { pos: [0, 0.2, -0.05], scale: [1, 1, 0.72] }); // drawn in at the waist like a greyhound
      R.cyl('spine', 0.15, 0.09, 0.44, 7, C.throat, { pos: [0, 0.3, 0.06], scale: [1, 1, 0.6] }); // what the ribs close over
      R.sph('spine', 0.075, 6, 5, 'glow', { pos: [0, 0.36, 0.13], name: 'core' });
      for (let i = 0; i < 5; i++)
        R.cone('spine', 0.045, 0.2 - 0.02 * Math.abs(i - 2), 4, C.bone, { pos: [0, 0.04 + i * 0.13, -0.2 - 0.02 * S(i * 0.8)], rot: [-1.0, 0, 0] });
      for (const [n, s] of [
        ['ribA', -1],
        ['ribB', 1],
      ]) {
        R.joint(n, 'spine', [s * 0.17, 0, 0.02]);
        for (let i = 0; i < 4; i++) {
          const y = 0.13 + i * 0.115,
            w = 0.75 + 0.1 * i;
          R.tube(
            n,
            [
              [0, y, 0],
              [s * 0.055 * w, y - 0.02, 0.1],
              [-s * 0.03, y - 0.045, 0.2 * w],
              [-s * 0.15, y - 0.07, 0.24 * w],
            ],
            [0.026, 0.028, 0.024, 0.006],
            4,
            C.bone,
          );
        }
      }
      for (const [n, s] of [
        ['armA', -1],
        ['armB', 1],
      ]) {
        R.limb('spine', n, [s * 0.2, 0.52, 0], { a: 0.39, b: 1.02, r0: 0.09, r1: 0.055, r2: 0.04, cellA: C.skin, cellB: C.skinDk, seg: 6 });
        R.lump(n + 'M', 0.1, 1, 0.12, 5 + s, C.skinDk, { pos: [0, -0.3, -0.015], scale: [0.85, 2.6, 0.95] }); // one long rope of muscle
        R.lump(n + 'M', 0.075, 0, 0.14, 7, C.bone, { pos: [0, 0.01, 0] }); // the elbow has come through
        R.lump(n + 'M', 0.095, 0, 0.14, 7, C.skinDk, { pos: [0, -1.09, 0.02], scale: [1, 1.15, 0.85] });
        for (const d of [-1, 0, 1]) R.cone(n + 'M', 0.026, 0.24, 4, C.claw, { pos: [d * 0.055, -1.2, 0.09], rot: [PI * 0.72, 0, 0] });
      }
      R.joint('neck', 'spine', [0, 0.6, 0]);
      R.tube(
        'neck',
        [
          [0, -0.06, -0.02],
          [0, 0.07, 0.06],
          [0, 0.13, 0.16],
        ],
        [0.075, 0.06, 0.055],
        6,
        C.skin,
      );
      R.joint('head', 'neck', [0, 0.14, 0.2]);
      R.lump('head', 0.165, 1, 0.1, 4, C.skin, { pos: [0, 0.03, 0], scale: [0.92, 1.12, 1.02] });
      for (const s of [-1, 1]) {
        R.sph('head', 0.05, 5, 4, C.iron, { pos: [s * 0.066, 0.07, 0.125] });
        R.sph('head', 0.028, 5, 4, 'glow', { pos: [s * 0.066, 0.07, 0.16] });
        R.box('head', 0.1, 0.022, 0.04, C.mouth, { pos: [s * 0.068, 0.125, 0.14], rot: [0, 0, s * 0.35] });
      }
      R.box('head', 0.17, 0.075, 0.05, C.throat, { pos: [0, -0.055, 0.135] });
      for (const x of [-0.06, -0.02, 0.02, 0.06]) R.cone('head', 0.014, 0.06, 3, C.bone, { pos: [x, -0.045, 0.165], rot: [PI, 0, 0] });
      R.joint('jaw', 'head', [0, -0.07, 0.03]); // too long, off its hinge
      R.box('jaw', 0.145, 0.05, 0.19, C.bone, { pos: [0, -0.055, 0.065] });
      R.cone('jaw', 0.055, 0.14, 4, C.skin, { pos: [0, -0.12, 0.11], rot: [PI, 0, 0] });
      for (const x of [-0.05, -0.015, 0.02, 0.055]) R.cone('jaw', 0.013, 0.055, 3, C.bone, { pos: [x, -0.005, 0.145] });
    },
    (p, J) => {
      const w = p.walk,
        ph = p.phase,
        t = p.t,
        cr = Math.max(0, -p.lunge),
        ex = Math.max(0, p.lunge),
        a = p.attack > 0 ? p.attack : 0,
        up = a ? ease(clamp01(a / 0.4)) : 0,
        sl = a ? ease(clamp01((a - 0.4) / 0.18)) : 0,
        back = a ? ease(clamp01((a - 0.68) / 0.3)) : 0,
        rear = Math.max(ease(cr), up * (1 - sl)), // up on its hind legs, everything open
        hit = sl * (1 - back),
        g = p.gaze ?? 0,
        d = ease(clamp01(p.dead)),
        live = 1 - d;
      // a bound: the hands land together a little apart, then the feet
      const reachA = S(ph) * 0.5 * w,
        reachB = S(ph - 0.7) * 0.5 * w,
        kick = S(ph + 2.4) * 0.62 * w,
        kickB = S(ph + 1.9) * 0.62 * w,
        breath = S(t * 2.2);
      const pitch = 1.04 + 0.12 * S(ph + 0.6) * w + 0.02 * breath - 0.82 * rear + 0.38 * ex + 0.25 * hit - 0.45 * g;
      J.hips.position.y = 0.72 + 0.06 * S(ph + 1.2) * w - 0.2 * rear - 0.16 * ex;
      J.hips.position.z = -0.12 - 0.1 * ease(cr);
      J.spine.rotation.set(pitch, 0.1 * S(ph) * w, 0.05 * S(ph * 0.5) * w + S(t * 38) * 0.06 * cr);
      // hind legs: a hound's, folded
      J.legA.rotation.set(-0.86 + kick * (1 - ex) - 0.25 * rear + 1.7 * ex, 0, -0.12);
      J.legB.rotation.set(-0.86 + kickB * (1 - ex) - 0.25 * rear + 1.5 * ex, 0, 0.12);
      J.legAM.rotation.x = 1.6 - 0.5 * kick * (1 - ex) + 0.35 * rear - 1.35 * ex;
      J.legBM.rotation.x = 1.6 - 0.5 * kickB * (1 - ex) + 0.35 * rear - 1.35 * ex;
      // the arms: shoulder up and out, forearm down. Pitch is taken off again, so a hand stays under its elbow whatever the back does
      const lift = (r) => Math.max(0, -K(r)) * 0.5 * w;
      const fly = clamp01(ex + hit);
      for (const [n, s, r, q] of [
        ['armA', -1, reachA, ph],
        ['armB', 1, reachB, ph - 0.7],
      ]) {
        const z = (SPLAY - 0.95 * rear - 1.75 * fly) * live + 0.12 * d;
        J[n].rotation.set((-pitch - r) * (1 - rear) * (1 - fly) - 0.5 * rear - (pitch + 1.35) * fly * live, 0, s * z);
        J[n + 'M'].rotation.set(-lift(q) * (1 - fly) - 0.5 * rear * (1 - fly) - 0.12 * fly, 0, -s * (SPLAY - 0.06 - 1.1 * rear - 1.95 * fly) * live);
      }
      // the ribs breathe; on the tell they are a mouth
      const gape = clamp01(rear * 1.15 + ex * 0.7),
        rib = 0.1 + 0.06 * breath + 1.45 * gape + S(t * 30) * 0.06 * gape;
      J.ribA.rotation.y = -rib;
      J.ribB.rotation.y = rib;
      J.core.scale.setScalar(0.35 + 1.1 * gape);
      // the head hangs the wrong way up and rolls the right way round to scream at you
      const over = 1 - clamp01(rear * 1.4 + ex + hit + g);
      J.neck.rotation.x = -0.25 * rear;
      J.head.rotation.set(
        -pitch + 0.12 + 0.25 * rear + 0.05 * S(t * 2.4) - 0.5 * g,
        -0.5 * Math.max(-1, Math.min(1, p.look ?? 0)) * over * live,
        PI * over + 0.16 * S(t * 1.3) + 0.3 * S(t * 0.37),
      );
      J.jaw.rotation.x = 0.12 + 0.05 * S(t * 5) + 0.95 * gape + 0.4 * hit;
      const sd = p.die?.side ?? 1;
      J.rig.rotation.z = d * 1.5 * sd;
      J.neck.rotation.z = -0.35 * sd * d; // (nothing else sets it: added to, it would creep a little further every frame)
      if (d > 0) {
        // it goes over on its side and everything in it lets go, the long arms last: the upper one slaps down across the lower
        const slack = ease(clamp01(p.dead * 1.5 - 0.5)),
          slap = 1 + 0.25 * S(slack * PI),
          [up, lo] = sd > 0 ? ['B', 'A'] : ['A', 'B'];
        J['arm' + up].rotation.z -= sd * 0.72 * slack * slap;
        J['arm' + up].rotation.x += 0.55 * slack;
        J['arm' + up + 'M'].rotation.z += sd * 0.5 * slack;
        J['arm' + up + 'M'].rotation.x -= 0.75 * slack;
        J['arm' + lo].rotation.x -= 0.85 * d;
        J['arm' + lo + 'M'].rotation.x += 0.9 * d;
        J['leg' + lo].rotation.x += 0.75 * d;
        J['leg' + lo + 'M'].rotation.x -= 0.5 * d;
        J['leg' + up].rotation.x -= 0.2 * d;
        J['leg' + up].rotation.z -= sd * 0.42 * d;
        J['leg' + up + 'M'].rotation.x += 0.35 * d;
        J.spine.rotation.x += 0.3 * d;
        J.jaw.rotation.x += 0.7 * d;
      }
    },
    { ownDeath: true }, // on all fours: the three deaths of a standing body (deathpose.js) would leave it on its back in the air
  );
}

// ------------------------------------------------------------------------------------------------------------------ BELLHAND (the town crier: tall,
// thin, vain, full of gaps; the one that SHOOTS)
/**
 * One fist on his hip, the other brandishing a hand-bell out at arm's length: three holes of daylight (elbow, bell, hat) that no other creature has. A
 * tail-coat, a crooked stovepipe. He rings the bell up beside his hat for the tell and throws its mouth at you for the shot.
 */
export function bellhand(tex) {
  const C = cellsOf('bellhand');
  return makeCreature(
    tex,
    (R) => {
      R.joint('hips', null, [0, 1.0, 0]);
      legs(R, 'hips', 0.085, { a: 0.52, b: 0.48, r0: 0.085, r1: 0.055, r2: 0.04, cellA: C.trou, cellB: C.trou, fw: 0.09, fh: 0.06, fl: 0.34 }, C.coatDk);
      R.joint('spine', 'hips', [0, 0.03, 0]);
      R.pleat(
        'spine',
        V2([
          [0.1, 0.66],
          [0.17, 0.6],
          [0.18, 0.44],
          [0.115, 0.2],
          [0.13, 0.06],
          [0.17, -0.08],
        ]),
        12,
        6,
        0.03,
        C.coat,
        { scale: [1, 1, 0.75] },
      ); // cut to the waist, buttoned to the throat
      for (const s of [-1, 1]) {
        R.joint('tail' + (s < 0 ? 'A' : 'B'), 'spine', [s * 0.08, -0.02, -0.1], [0, 0, s * 0.1]);
        R.rag('tail' + (s < 0 ? 'A' : 'B'), 0.17, 0.72, -0.16, 0.5, s < 0 ? C.coat : C.coatDk, { pos: [0, -0.36, 0] });
      } // the tails
      R.lathe(
        'spine',
        V2([
          [0.17, 0.74],
          [0.15, 0.7],
          [0.11, 0.64],
          [0.09, 0.6],
        ]),
        10,
        C.coatDk,
        { pos: [0, 0, 0.01] },
      ); // the collar
      R.tor('spine', 0.165, 0.018, 4, 12, C.bronze, { pos: [0, 0.735, 0.01], rot: [PI / 2, 0, 0] });
      for (const s of [-1, 1]) {
        R.lump('spine', 0.085, 0, 0.15, s + 5, C.coat, { pos: [s * 0.18, 0.57, 0], scale: [1.2, 0.8, 1] });
        R.tor('spine', 0.075, 0.018, 4, 8, C.bronze, { pos: [s * 0.22, 0.6, 0], rot: [PI / 2, 0, 0] }); // braid on the shoulders
      }
      // armA (screen-left): out from the shoulder, up from the elbow, and the bell beyond it
      R.limb('spine', 'armA', [-0.2, 0.57, 0], { a: 0.3, b: 0.28, r0: 0.06, r1: 0.05, r2: 0.045, cellA: C.coat, cellB: C.skin, seg: 6 });
      R.lump('armAM', 0.058, 0, 0.12, 6, C.skin, { pos: [0, -0.3, 0], scale: [1, 1.2, 0.9] });
      R.joint('hb', 'armAM', [0, -0.32, 0]);
      R.cyl('hb', 0.022, 0.028, 0.16, 5, C.bone, { pos: [0, 0.0, 0] });
      const hbell = R.bell('hb', 0.31, 0.19, C.bronze, C.bronzeDk, { pos: [0, -0.37, 0], name: 'hbellMesh', seg: 8 });
      R.sph('hb', 0.055, 5, 4, 'glow', { pos: [0, -0.38, 0], name: 'hclapper' });
      R.J.hbEchoes = R.echo(hbell, 1, 0.14, { solid: true });
      // armB (screen-right): the fist on the hip
      R.limb('spine', 'armB', [0.2, 0.57, 0], { a: 0.34, b: 0.32, r0: 0.06, r1: 0.05, r2: 0.045, cellA: C.coat, cellB: C.skin, seg: 6 });
      R.lump('armBM', 0.062, 0, 0.12, 5, C.skin, { pos: [0, -0.33, 0], scale: [1, 1.2, 0.9] });
      head(R, C, { neckAt: [0, 0.67, 0.03], r: 0.145, tall: 1.3, neck: 0.15, eyes: 'both', eyeX: 0.052 });
      // the stovepipe: taller than it has any right to be, and it has been sat on
      R.joint('hatJ', 'head', [0, 0.215, -0.02], [-0.12, 0, 0.12]);
      R.cyl('hatJ', 0.125, 0.12, 0.16, 9, C.hat, { pos: [0, 0.09, 0], name: 'hat' });
      R.cyl('hatJ', 0.15, 0.125, 0.14, 9, C.hat, { pos: [0.02, 0.23, 0], rot: [0, 0, -0.16] });
      R.cyl('hatJ', 0.23, 0.22, 0.022, 12, C.hat, { pos: [0, 0.01, 0] });
      R.tor('hatJ', 0.125, 0.02, 4, 10, C.bronze, { pos: [0, 0.05, 0], rot: [PI / 2, 0, 0] });
    },
    (p, J, R) => {
      const t = p.t,
        h = humanoidPose(p, J, { stoop: -0.08, lean: 0.14, headX: 0.2, headZ: -0.1, jawOpen: 0.3, hipY: 1.0, leg: 1.0, stride: 0.5 });
      const ring = h.raise * (1 - h.rec),
        up = p.attack > 0 ? h.raise * (1 - h.slam) : 0,
        sl = p.attack > 0 ? h.slam * (1 - h.rec) : 0;
      // the tell lifts the bell to the sky; the strike throws its mouth at you
      J.armA.rotation.set(1.35 * sl, 0, -1.72 - 0.55 * up - 0.5 * sl);
      J.armAM.rotation.set(0, 0, -1.3 + 0.65 * up + 0.95 * sl);
      const live = p.awake ? 1 : 0; // a sleeper is silent; awake, the bell is always ringing, faster and harder on the tell
      const toll = S(t * 6.3 + p.phase) * (live * (0.2 + 0.1 * p.walk) + 0.5 * ring) * (1 - sl);
      J.hb.rotation.set(0.12 * S(t * 4.1) * live, 0, 0.12 + toll);
      J.hclapper.scale.setScalar(1 + 0.9 * Math.abs(toll) + 1.2 * ring);
      R.ring(J.hbEchoes, live * (0.15 + Math.min(1, Math.abs(toll) * 3) * 0.5) + ring);
      J.armB.rotation.set(0.15 + S(p.phase) * 0.1 * p.walk, 0, 0.85 + 0.03 * S(t * 1.1));
      J.armBM.rotation.set(-0.15, 0, -1.75);
      J.tailA.rotation.x = 0.25 + 0.3 * p.walk + 0.06 * S(t * 1.4) + 0.1 * p.walk * S(p.phase * 2);
      J.tailB.rotation.x = 0.25 + 0.3 * p.walk + 0.06 * S(t * 1.4 + 1) - 0.1 * p.walk * S(p.phase * 2);
    },
  );
}

// ------------------------------------------------------------------------------------------------------------------ SEXTON (the gravedigger: a
// coffin on his back, a spade in his hand; the one that RAISES)
/**
 * He carries the next grave with him. Bowed under a coffin slung slantwise across his back, whose two doors face you over his shoulders. When he raises the dead the doors
 * fly open: he is suddenly twice as wide, there is light in the box, and somebody in it is reaching out. Kill him first: he looks like the reason.
 */
export function sexton(tex) {
  const C = cellsOf('sexton');
  // the outline of a coffin's half, from the middle line outwards: narrow at the head, widest at the shoulder, narrow at the foot
  const EDGE = [
      [0.17, 1.0],
      [0.29, 0.72],
      [0.17, 0.0],
    ],
    H = 1.36;
  /** a slab whose outline is a coffin's (or one door of it: `half` = -1 or 1, its hinge at x = 0) */
  const slab = (half, thick, grow = 1) => {
    const right = EDGE.map(([x, y]) => [x * grow, (y - 0.5) * grow + 0.5]),
      pts = half
        ? [[0, right[0][1]], [0, right[2][1]], ...[...right].reverse()].map(([x, y]) => [half * x, y])
        : [...right, ...[...right].reverse().map(([x, y]) => [-x, y])],
      shape = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(half ? x - half * 0.29 : x, y * H))),
      g = new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false }),
      u = g.attributes.uv,
      q = g.attributes.position;
    for (let i = 0; i < u.count; i++) u.setXY(i, clamp01(q.getX(i) / 0.8 + 0.5), clamp01(q.getY(i) / H));
    return g;
  };
  return makeCreature(
    tex,
    (R) => {
      R.joint('hips', null, [0, 0.78, 0]);
      legs(R, 'hips', 0.12, { a: 0.4, b: 0.36, r0: 0.09, r1: 0.075, r2: 0.06, cellA: C.trou, cellB: C.trou, fw: 0.15, fh: 0.1, fl: 0.34 }, C.iron);
      R.pleat(
        'hips',
        V2([
          [0.13, 0.3],
          [0.16, 0.12],
          [0.19, -0.06],
          [0.22, -0.2],
        ]),
        18,
        6,
        0.09,
        C.robe,
        { scale: [1, 1, 1] },
      ); // the surplice, cut off above the knee: he digs in it
      for (let i = 0; i < 5; i++) {
        const a = i * 1.257 + 0.3;
        R.rag('hips', 0.17, 0.2 + 0.07 * ((i * 3) % 3), 0.03, 0.6, i % 2 ? C.robeDk : C.robe, { pos: [S(a) * 0.22, -0.32, K(a) * 0.22], rot: [0, a, 0] });
      }
      R.joint('spine', 'hips', [0, 0.16, -0.1]);
      R.pleat(
        'spine',
        V2([
          [0.12, 0.72],
          [0.21, 0.62],
          [0.22, 0.4],
          [0.17, 0.1],
          [0.15, 0.0],
        ]),
        18,
        6,
        0.05,
        C.robe,
        { scale: [1, 1, 0.8] },
      );
      R.rag('spine', 0.13, 0.95, 0.05, 0.2, C.stole, { pos: [0, 0.2, 0.2] });
      for (const s of [-1, 1])
        R.tube(
          'spine',
          [
            [s * 0.17, 0.68, -0.16],
            [s * 0.16, 0.7, 0.05],
            [s * 0.15, 0.5, 0.19],
            [s * 0.18, 0.2, 0.1],
          ],
          0.03,
          4,
          C.trou,
        ); // the straps
      // THE COFFIN
      R.joint('box', 'spine', [0.29, -0.0, -0.13]);
      R.prim('box', slab(0, 0.03, 1.0), C.bronzeDk, { pos: [0, 0, -0.17] });
      R.prim('box', slab(0, 0.025, 0.86), 'glow', { pos: [0, 0, -0.13], name: 'inside' });
      for (const s of [-1, 1]) {
        // the sides, as three planks bent round the outline
        for (let i = 0; i < 2; i++) {
          const [x0, y0] = EDGE[i],
            [x1, y1] = EDGE[i + 1],
            len = Math.hypot(x1 - x0, (y1 - y0) * H);
          R.box('box', 0.035, len + 0.02, 0.2, C.bronze, {
            pos: [(s * (x0 + x1)) / 2, ((y0 + y1) / 2) * H, -0.07],
            rot: [0, 0, s * Math.atan2(x1 - x0, (y0 - y1) * H)],
          });
        }
        const n = s < 0 ? 'doorA' : 'doorB';
        R.joint(n, 'box', [s * 0.29, 0, 0.03]);
        R.prim(n, slab(s, 0.03), C.bronze);
        for (const y of [0.33, 1.0]) R.box(n, 0.2, 0.045, 0.045, C.iron, { pos: [-s * 0.13, y, 0.02] });
        // somebody is in there
        R.joint(s < 0 ? 'deadA' : 'deadB', 'box', [s * 0.1, 0.86, -0.08]);
        R.tube(
          s < 0 ? 'deadA' : 'deadB',
          [
            [0, 0, 0],
            [s * 0.12, 0.14, 0.24],
            [s * 0.2, 0.08, 0.5],
          ],
          [0.065, 0.055, 0.05],
          5,
          C.skin,
        );
        for (const d of [-1, 0, 1])
          R.cone(s < 0 ? 'deadA' : 'deadB', 0.028, 0.24, 4, C.bone, {
            pos: [s * 0.2 + d * 0.06, 0.1 + 0.02 * (1 - Math.abs(d)), 0.57],
            rot: [PI / 2, 0, -d * 0.4],
          });
      }
      R.lump('box', 0.13, 1, 0.1, 9, C.mouth, { pos: [0, 1.0, -0.09], scale: [0.9, 1.15, 0.5] }); // its head and shoulders, black against the light
      R.lump('box', 0.21, 1, 0.1, 5, C.mouth, { pos: [0, 0.62, -0.1], scale: [1, 1.25, 0.3] });
      R.box('box', 0.36, 0.035, 0.2, C.bronze, { pos: [0, H, -0.07] });
      R.box('box', 0.05, 0.3, 0.03, C.bone, { pos: [0, 1.16, 0.075], name: 'cross' }); // the seal over the crack: it is a tuning fork, not a cross
      // the arms: one on the spade, one with the censer
      for (const [n, s] of [
        ['armA', -1],
        ['armB', 1],
      ]) {
        R.limb('spine', n, [s * 0.24, 0.6, 0.02], { a: 0.36, b: 0.36, r0: 0.085, r1: 0.075, r2: 0.05, cellA: C.robe, cellB: C.skin });
        R.lump(n + 'M', 0.07, 0, 0.12, 5, C.skin, { pos: [0, -0.4, 0], scale: [1, 1.2, 0.9] });
      }
      R.joint('spade', 'armAM', [0, -0.4, 0.02]);
      R.cyl('spade', 0.026, 0.028, 1.24, 5, C.bone, { pos: [0, 0.08, 0] });
      R.box('spade', 0.2, 0.035, 0.035, C.bone, { pos: [0, 0.7, 0] });
      R.cone('spade', 0.16, 0.34, 4, C.iron, { pos: [0, -0.64, 0], rot: [PI, PI / 4, 0], scale: [1, 1, 0.55] });
      R.joint('chain', 'armBM', [0, -0.42, 0]);
      R.cyl('chain', 0.012, 0.012, 0.26, 4, C.iron, { pos: [0, -0.13, 0] });
      R.lump('chain', 0.09, 0, 0.1, 8, C.bronze, { pos: [0, -0.32, 0] });
      R.sph('chain', 0.045, 5, 4, 'glow', { pos: [0, -0.23, 0] });
      // the head: low, under a wide black hat with its brim gone soft
      head(R, C, { neckAt: [0, 0.68, 0.06], r: 0.15, tall: 1.25, neck: 0.14, eyes: 'both' });
      R.cyl('head', 0.25, 0.28, 0.025, 10, C.trou, { pos: [0, 0.17, 0.0], rot: [0.12, 0, 0.06] });
      R.cyl('head', 0.11, 0.15, 0.13, 8, C.trou, { pos: [0, 0.24, -0.01], rot: [0.12, 0, 0.06] });
    },
    (p, J) => {
      const t = p.t,
        h = humanoidPose(p, J, { stoop: 0.32, headX: 0.12, jawOpen: 0.25, hipY: 0.78, leg: 0.76, stride: 0.42, bob: 0.03 }),
        call = p.attack > 0 ? h.raise * (1 - h.slam) * (1 - h.rec) : 0;
      J.legA.rotation.x -= 0.1;
      J.legB.rotation.x -= 0.1;
      J.legAM.rotation.x += 0.1;
      J.legBM.rotation.x += 0.1;
      // the spade is his walking stick; for a blow he swings it
      const blow = p.dur ? clamp01(h.raise * (1 - h.rec)) : 0;
      J.armA.rotation.set(-0.5 - 1.7 * blow * (1 - h.slam) - 0.35 * blow * h.slam + 0.12 * S(p.phase) * p.walk, 0, -0.14);
      J.armAM.rotation.set(-0.62 + 0.3 * blow, 0, 0.2);
      J.spade.rotation.set(0.24 + 0.62 - 1.35 * blow, 0, 0.12);
      // the other lifts the censer as he calls
      J.armB.rotation.set(-0.45 - 1.5 * call, 0, 0.08 + 0.52 * call);
      J.armBM.rotation.set(-0.75 + 0.4 * call, 0, -0.1);
      J.chain.rotation.set(1.0 + 0.9 * call + S(t * 1.5) * 0.15, 0, S(t * 1.9) * 0.12 + 0.35 * call * S(t * 9));
      const lie = clamp01(p.dead * 3); // it slides square under him (or on top of him)
      J.box.position.x = 0.29 * (1 - lie);
      J.spade.rotation.x *= 1 - lie; // (flat along the arm: stuck in the floor it would prop him up)
      J.chain.rotation.x *= 1 - lie;
      J.box.rotation.set(-0.24 + 0.02 * S(t * 1.1), 0, 0.5 * (1 - lie) + S(p.phase - 0.6) * 0.05 * p.walk);
      // THE TELL. The lid knocks from inside now and then: it is not empty
      const knock = p.awake ? Math.max(0, S(t * 1.7)) ** 24 * 0.12 * Math.abs(S(t * 31)) : 0,
        wide = ease(clamp01(call * 1.3)); // (dead: it stays shut)
      J.doorA.rotation.y = -(knock + 2.15 * wide);
      J.doorB.rotation.y = knock * 0.6 + 2.15 * wide;
      J.cross.position.y = 1.16 + 0.1 * wide;
      J.inside.scale.set(1, 1, 1);
      for (const [n, s] of [
        ['deadA', -1],
        ['deadB', 1],
      ]) {
        J[n].scale.setScalar(Math.max(0.0001, 1.25 * ease(clamp01(call * 1.6 - 0.4))));
        J[n].rotation.set(-0.35 + 0.25 * S(t * 5 + s), 0.25 * s, 0.3 * S(t * 4 + s * 2));
      }
    },
  );
}

// ------------------------------------------------------------------------------------------------------------------ WARDEN-GRAFT (the lighthouse:
// they grafted the keeper into his own tower; the one that CHARGES)
/**
 * A striped tower that has got up and walks. Where the head should be there is a lamp room, and its beam sweeps the yard while it looks for you; when
 * the beam stops on you and burns, it is about to come. One hand drags the anchor of the ship he could not save. The keeper's face is behind the bars
 * in the tower's door. Front plate = the banded door; the way in is behind.
 */
export function wardengraft(tex) {
  const C = cellsOf('wardengraft');
  return makeCreature(
    tex,
    (R) => {
      R.joint('hips', null, [0, 1.06, 0]);
      legs(
        R,
        'hips',
        0.26,
        { a: 0.53, b: 0.49, r0: 0.18, r1: 0.15, r2: 0.15, cellA: C.leatherDk, cellB: C.ironDk, seg: 8, fw: 0.36, fh: 0.16, fl: 0.5 },
        C.iron,
      );
      R.joint('spine', 'hips', [0, 0.02, 0]);
      // the tower: bands of light and dark, narrower to the top
      const BANDS = 5,
        h0 = -0.12,
        bh = 0.242;
      for (let i = 0; i < BANDS; i++) {
        const r = 0.48 - 0.045 * i;
        R.cyl('spine', r - 0.035, r, bh, 10, i % 2 ? C.leather : C.drumskin, { pos: [0, h0 + bh * (i + 0.5), 0], scale: [1, 1, 0.92] });
      }
      R.tor('spine', 0.5, 0.05, 4, 12, C.iron, { pos: [0, h0 + 0.02, 0], rot: [PI / 2, 0, 0], scale: [1, 0.92, 1] });
      // the door, iron-bound, and the keeper behind its bars
      R.box('spine', 0.4, 0.64, 0.08, C.iron, { pos: [0, 0.3, 0.41] });
      R.box('spine', 0.27, 0.3, 0.03, C.mouth, { pos: [0, 0.42, 0.445] });
      R.lump('spine', 0.1, 1, 0.1, 3, C.skin, { pos: [0, 0.42, 0.43], scale: [0.9, 1.2, 0.55] });
      for (const s of [-1, 1]) {
        R.sph('spine', 0.021, 5, 3, 'glow', { pos: [s * 0.04, 0.45, 0.485] });
        R.box('spine', 0.022, 0.32, 0.03, C.bronze, { pos: [s * 0.075, 0.42, 0.495] });
        for (const y of [0.08, 0.62]) R.lump('spine', 0.035, 0, 0.05, 4, C.bronze, { pos: [s * 0.155, y, 0.46] });
      }
      R.box('spine', 0.06, 0.045, 0.02, C.mouth, { pos: [0, 0.355, 0.485] });
      // shoulders: the rocks it stood on, with the weed still on them
      for (const s of [-1, 1]) {
        R.lump('spine', 0.3, 0, 0.16, s + 11, C.ironDk, { pos: [s * 0.42, 0.88, -0.02], scale: [1.05, 0.8, 1.05] });
        R.lump('spine', 0.13, 0, 0.18, s + 4, C.ironDk, { pos: [s * 0.49, 1.07, -0.08] });
        for (let i = 0; i < 3; i++)
          R.rag('spine', 0.08, 0.3 + 0.07 * i, 0.03, 0.5, C.rope, { pos: [s * (0.32 + 0.13 * i), 0.7 - 0.03 * i, 0.22 - 0.05 * i], rot: [0, s * 0.3 * i, 0] });
      }
      // the gallery and the lamp room (this IS the head: the shot that counts goes here)
      R.joint('neck', 'spine', [0, 1.09, 0]);
      R.cyl('neck', 0.36, 0.28, 0.07, 10, C.iron, { pos: [0, 0.03, 0] });
      R.tor('neck', 0.37, 0.02, 4, 12, C.bronze, { pos: [0, 0.17, 0], rot: [PI / 2, 0, 0] });
      for (let i = 0; i < 8; i++) R.box('neck', 0.022, 0.14, 0.022, C.bronze, { pos: [S(i * 0.785) * 0.36, 0.11, K(i * 0.785) * 0.36] });
      R.joint('head', 'neck', [0, 0.06, 0]);
      R.cyl('head', 0.15, 0.15, 0.36, 8, 'glow', { pos: [0, 0.2, 0], name: 'lens' });
      for (let i = 0; i < 6; i++) R.box('head', 0.035, 0.38, 0.035, C.ironDk, { pos: [S(i * 1.047 + 0.52) * 0.22, 0.2, K(i * 1.047 + 0.52) * 0.22] });
      R.lathe(
        'head',
        V2([
          [0.001, 0.72],
          [0.05, 0.7],
          [0.05, 0.62],
          [0.14, 0.56],
          [0.24, 0.46],
          [0.31, 0.38],
        ]),
        10,
        C.bronze,
      );
      R.cyl('head', 0.3, 0.25, 0.03, 10, C.bronzeDk, { pos: [0, 0.38, 0] });
      // the beam: two cones out of the lamp
      R.joint('beam', 'head', [0, 0.2, 0]);
      for (const s of [1, -1]) {
        const m = R.prim('beam', new THREE.CylinderGeometry(0.42, 0.1, 2.6, 10, 1, true).translate(0, 1.4, 0).rotateX((s * PI) / 2), 'glow', {
          name: s > 0 ? 'beamF' : 'beamB',
        });
        m.material = R.echoMat;
      }
      // the arms: a fist like a bollard, and the anchor
      for (const [n, s] of [
        ['armA', -1],
        ['armB', 1],
      ]) {
        R.limb('spine', n, [s * 0.42, 0.85, 0], { a: 0.48, b: 0.46, r0: 0.14, r1: 0.12, r2: 0.13, cellA: C.leather, cellB: C.skin, seg: 7 });
        R.cyl(n + 'M', 0.155, 0.16, 0.13, 8, C.iron, { pos: [0, -0.31, 0] });
        R.lump(n + 'M', 0.19, 1, 0.14, s + 12, C.skin, { pos: [0, -0.52, 0], scale: [1, 0.95, 1] });
      }
      R.joint('anchor', 'armBM', [0, -0.52, 0.05]);
      R.cyl('anchor', 0.05, 0.06, 1.0, 6, C.iron, { pos: [0, -0.32, 0] });
      R.box('anchor', 0.07, 0.07, 0.62, C.bronzeDk, { pos: [0, 0.04, 0] });
      R.tor('anchor', 0.09, 0.028, 4, 8, C.iron, { pos: [0, 0.26, 0] });
      R.tube(
        'anchor',
        [
          [-0.36, -0.5, 0],
          [-0.33, -0.72, 0],
          [0, -0.86, 0],
          [0.33, -0.72, 0],
          [0.36, -0.5, 0],
        ],
        [0.02, 0.07, 0.085, 0.07, 0.02],
        5,
        C.iron,
      );
      for (const s of [-1, 1]) R.cone('anchor', 0.12, 0.24, 4, C.iron, { pos: [s * 0.35, -0.52, 0], rot: [0, 0, -s * 0.35], scale: [1, 1, 0.45] });
    },
    (p, J, R) => {
      const t = p.t,
        h = humanoidPose(p, J, { stoop: 0.13, lean: -0.13, headX: 0, hipY: 1.06, leg: 1.02, stride: 0.42, bob: 0.07 }),
        coming = p.attack > 0 && !p.dur ? clamp01(p.attack / 0.4) : 0, // the charge's windup holds the pose: the beam stops
        on = p.awake && !(p.dead > 0) ? 1 : 0;
      J.legA.rotation.z = -0.2;
      J.legB.rotation.z = 0.2;
      J.legA.rotation.x -= 0.3 * (1 - p.walk); // braced, one foot forward, when it stands
      J.legB.rotation.x += 0.22 * (1 - p.walk);
      J.spine.rotation.x += 0.3 * coming;
      J.armA.rotation.z = -0.1;
      J.armB.rotation.z = 0.06;
      J.armAM.rotation.x = -0.45;
      // the anchor hangs from the fist and drags; the blow swings it over
      const swing = p.dur ? h.raise * (1 - h.rec) : 0;
      J.anchor.rotation.set(0.35 - 0.9 * swing + 0.12 * S(p.phase - 0.5) * p.walk, 1.1 * (1 - swing), 0);
      // the light: it sweeps until it has you
      const look = Math.max(-1, Math.min(1, p.look ?? 0));
      J.head.rotation.set(0, 0, 0.02 * S(t * 2.3));
      J.beam.rotation.set(0.1 + 0.05 * coming, (coming > 0.05 ? look : t * 1.5) % (PI * 2), 0);
      J.beamF.scale.setScalar(on ? 0.7 + 0.75 * coming : 0.0001);
      J.beamB.scale.setScalar(on && coming < 0.05 ? 0.7 : 0.0001);
      R.echoMat.opacity = 0.14 + 0.4 * coming + 0.02 * S(t * 11);
      J.lens.scale.set(1 + 0.45 * coming, 1, 1 + 0.45 * coming);
    },
  );
}

// ------------------------------------------------------------------------------------------------------------------ CANTOR (CHOIR-MASTER, boss: her
// gown is full of people)
/**
 * She has no voice. Under the gown, tier over tier like a choir in its stalls, are the ones who have. The gown hangs a hand's breadth open and there
 * are eyes in the gap; when she conducts, it is flung wide and all of them sing. Two arms beat the time, two hold the gown.
 */
export function cantor(tex) {
  const C = cellsOf('cantor');
  return makeCreature(
    tex,
    (R) => {
      R.joint('hips', null, [0, 1.0, 0]);
      legs(R, 'hips', 0.14, { a: 0.5, b: 0.5, r0: 0.13, r1: 0.1, r2: 0.08, cellA: C.robeDk, cellB: C.robeDk, seg: 4 }, C.robeDk);
      const GOWN = V2([
        [0.24, 2.95],
        [0.4, 2.7],
        [0.52, 2.25],
        [0.62, 1.6],
        [0.72, 0.9],
        [0.84, 0.3],
        [0.92, 0.02],
      ]);
      R.pleat('hips', GOWN, 12, 7, 0.07, C.robe, { pos: [0, -0.98, 0], phi: [1.0, PI * 2 - 2.0] }); // the back and sides
      R.lathe(
        'hips',
        V2([
          [0.2, 2.9],
          [0.42, 2.3],
          [0.55, 1.5],
          [0.7, 0.6],
          [0.8, 0.04],
        ]),
        10,
        C.mouth,
        { pos: [0, -0.98, -0.06], scale: [1, 1, 0.75] },
      ); // the dark in there
      for (const [n, s] of [
        ['curtA', -1],
        ['curtB', 1],
      ]) {
        // the two halves of the front, each hung from the shoulder on its own side
        R.joint(n, 'hips', [0, -0.98, 0]);
        for (const inside of [false, true]) R.pleat(n, GOWN, 4, 9, 0.06, inside ? C.robeDk : C.robe, { inside, phi: s > 0 ? [0.13, 0.98] : [-1.11, 0.98] });
        for (const y of [2.9, 1.95, 1.0, 0.12]) {
          const r = [0.28, 0.58, 0.72, 0.92][[2.9, 1.95, 1.0, 0.12].indexOf(y)];
          R.lump(n, 0.055, 0, 0.1, 3, C.trim, { pos: [s * S(0.13) * r, y, K(0.13) * r] }); // the clasps, torn off their thread
        }
      }
      // THE CHOIR: three, two, one, and a child at the top
      R.joint('sing', 'hips', [0, -0.98, 0]);
      R.joint('mouths', 'sing', [0, 0, 0]);
      const TIERS = [
        [0.74, 0.5, [-0.33, 0, 0.33], 0.19],
        [1.26, 0.46, [-0.21, 0.22], 0.195],
        [1.74, 0.42, [0.02], 0.185],
        [2.17, 0.34, [-0.02], 0.15],
      ];
      TIERS.forEach(([y, z, xs, r], k) =>
        xs.forEach((x, i) => {
          const zz = z - Math.abs(x) * 0.62 + 0.02,
            yy = y + 0.06 * S(i * 2.4 + k);
          R.lump('sing', r, 1, 0.1, 3 + i + k * 2, i % 2 ? C.flesh : C.skin, { pos: [x, yy, zz], scale: [0.85, 1.2, 0.9] });
          for (const s of [-1, 1]) R.sph('sing', r * 0.17, 4, 3, 'glow', { pos: [x + s * r * 0.36, yy + r * 0.32, zz + r * 0.78] });
          R.sph('mouths', r * 0.38, 5, 3, C.mouth, { pos: [x, yy - r * 0.48, zz + r * 0.66], scale: [0.85, 1.25, 0.6] });
        }),
      );
      R.joint('spine', 'hips', [0, 1.95, 0]);
      R.cyl('spine', 0.2, 0.32, 0.7, 8, C.robe, { pos: [0, 0.3, 0], scale: [1, 1, 0.8] });
      R.lathe(
        'spine',
        V2([
          [0.46, 0.92],
          [0.4, 0.83],
          [0.26, 0.7],
          [0.14, 0.58],
        ]),
        10,
        C.trim,
      ); // the ruff: it opens upward, a horn she stands in
      for (const [n, s] of [
        ['armA', -1],
        ['armB', 1],
      ]) {
        // the arms that beat the time end in tuning forks
        R.limb('spine', n, [s * 0.36, 0.56, 0], { a: 0.62, b: 0.62, r0: 0.13, r1: 0.1, r2: 0.07, cellA: C.robe, cellB: C.skin, seg: 7 });
        R.cone(n, 0.24, 0.4, 7, C.robeDk, { pos: [0, -0.46, 0] }); // a hanging sleeve
        for (const d of [-1, 1]) R.box(n + 'M', 0.075, 0.62, 0.075, C.bone, { pos: [d * 0.12, -1.02, 0] });
        R.box(n + 'M', 0.32, 0.09, 0.09, C.bone, { pos: [0, -0.73, 0] });
      }
      for (const [n, s] of [
        ['handA', -1],
        ['handB', 1],
      ]) {
        // and the ones that hold the gown
        R.limb('spine', n, [s * 0.3, 0.3, 0.12], { a: 0.42, b: 0.42, r0: 0.075, r1: 0.06, r2: 0.05, cellA: C.skin, cellB: C.skin, seg: 5 });
        for (const d of [-1, 0, 1]) R.cone(n + 'M', 0.02, 0.2, 4, C.bone, { pos: [d * 0.035, -0.5, 0.01], rot: [PI, 0, 0] });
      }
      R.joint('neck', 'spine', [0, 0.66, 0.03]);
      R.cyl('neck', 0.07, 0.1, 0.42, 6, C.skin, { pos: [0, 0.12, 0] });
      R.joint('head', 'neck', [0, 0.3, 0]);
      R.lump('head', 0.2, 1, 0.08, 15, C.skin, { pos: [0, 0.2, -0.02], scale: [0.85, 1.55, 1] });
      R.box('head', 0.36, 0.13, 0.36, C.trim, { pos: [0, 0.23, 0.0] }); // blindfolded: she does not need to see you
      for (const s of [-1, 1]) R.sph('head', 0.05, 5, 3, 'glow', { pos: [s * 0.08, 0.23, 0.175] }); // it shines through the cloth
      R.joint('jaw', 'head', [0, 0.06, 0.05]);
      R.box('jaw', 0.17, 0.24, 0.13, C.skin, { pos: [0, -0.1, 0.06] });
      R.box('jaw', 0.12, 0.13, 0.02, C.mouth, { pos: [0, -0.03, 0.13] });
      // six bells orbit the head
      R.joint('halo', 'head', [0, 0.5, -0.04]);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * PI * 2,
          at = [K(a) * 0.68, -0.1, S(a) * 0.68];
        R.bell('halo', 0.32, 0.16, C.bronze, C.bronzeDk, { pos: at, seg: 6, shape: { crown: 0.44, waist: 0.6 } });
        R.sph('halo', 0.045, 4, 3, 'glow', { pos: at });
      }
      R.tor('halo', 0.68, 0.028, 3, 14, 'glow', { rot: [PI / 2, 0, 0], name: 'haloRing' });
    },
    (p, J) => {
      const t = p.t,
        h = humanoidPose(p, J, { stoop: 0.03, headX: 0.1, hipY: 1.0, stride: 0.35, jawOpen: 0.1 }),
        open = p.attack > 0 ? h.raise * (1 - h.rec) : 0,
        dead = clamp01(p.dead * 1.6),
        wide = Math.max(open, dead * 0.8);
      // she conducts: out and up, always a little in motion while she is awake
      const beat = p.awake ? S(t * 2.4) : 0.3 * S(t * 0.8);
      J.armA.rotation.set(-0.25 - 0.15 * beat - 0.35 * open, 0, -0.85 - 0.75 * open);
      J.armB.rotation.set(-0.25 + 0.15 * beat - 0.35 * open - (p.dur ? 1.6 * h.raise * (1 - h.slam) : 0), 0, 0.85 + 0.75 * open);
      J.armAM.rotation.set(-0.3, 0, -1.1 + 0.18 * beat + 0.45 * open);
      J.armBM.rotation.set(-0.3, 0, 1.1 + 0.18 * beat - 0.45 * open);
      // the gown
      J.curtA.rotation.y = -0.05 - 0.03 * S(t * 0.9) - 0.85 * wide;
      J.curtB.rotation.y = 0.05 + 0.03 * S(t * 0.9 + 1) + 0.85 * wide;
      for (const [n, s] of [
        ['handA', -1],
        ['handB', 1],
      ]) {
        J[n].rotation.set(-0.75 + 0.2 * wide, 0, s * (0.12 + 0.75 * wide));
        J[n + 'M'].rotation.set(0.15, 0, -s * (0.55 - 0.4 * wide));
      }
      // and the choir: it breathes, sways, and sings when she lets it
      J.sing.rotation.y = 0.05 * S(t * 0.7);
      J.mouths.position.y = -0.03 * open - 0.012 * S(t * 7) * open;
      J.mouths.position.z = -0.05 + 0.085 * open + 0.01 * S(t * 9) * open;
      J.halo.rotation.set(0.07 * S(t * 0.9), t * 0.7 + open * 2, 0.07 * K(t * 0.9));
      J.halo.scale.setScalar(1 + 0.6 * open);
      J.haloRing.scale.setScalar(1 + 0.05 * S(t * 4));
    },
    { maxLift: 5 },
  );
}

// SUB-CANTOR (the conductor of one district, a lesser Cantor and an afraid one: a tall thin bell of grey-green robe, a cowl, a pale mask, a baton)
export function subcantor(tex) {
  const C = cellsOf('subcantor');
  return makeCreature(
    tex,
    (R) => {
      R.joint('sc', null, [0, 0, 0]);
      R.J.sc.scale.setScalar(0.92); // a lesser Cantor: four fifths of the real one
      R.joint('hips', 'sc', [0, 1.0, 0]);
      legs(R, 'hips', 0.12, { a: 0.5, b: 0.5, r0: 0.12, r1: 0.1, r2: 0.08, cellA: C.robeDk, cellB: C.robeDk, seg: 6 }, C.robeDk);
      R.pleat(
        'hips',
        V2([
          [0.17, 3.0],
          [0.21, 2.7],
          [0.28, 2.2],
          [0.4, 1.6],
          [0.52, 1.0],
          [0.62, 0.4],
          [0.66, 0.02],
          [0.66, 0.0],
        ]),
        16,
        8,
        0.045,
        C.robe,
        { pos: [0, -0.98, 0] },
      ); // the body is a bell of washed cloth
      R.tor('hips', 0.5, 0.045, 4, 18, C.sash, { pos: [0, 0.18, 0], rot: [PI / 2, 0, 0] }); // a belt of linen
      // the sash that hangs from it, cut with the tally of the district
      R.box('hips', 0.16, 1.0, 0.04, C.sash, { pos: [0.2, -0.3, 0.46], rot: [0, 0, 0.12] });
      R.joint('spine', 'hips', [0, 1.95, 0]);
      R.cyl('spine', 0.22, 0.3, 0.55, 8, C.robe, { pos: [0, 0.2, 0], scale: [1, 1, 0.78] });
      R.cone('spine', 0.4, 0.18, 10, C.sash, { pos: [0, 0.52, 0], rot: [PI, 0, 0] }); // a linen collar
      for (const [n, s] of [
        ['armA', -1],
        ['armB', 1],
      ]) {
        R.limb('spine', n, [s * 0.3, 0.46, 0], { a: 0.62, b: 0.62, r0: 0.09, r1: 0.075, r2: 0.06, cellA: C.robe, cellB: C.skin, seg: 7 });
        R.lump(n + 'M', 0.08, 0, 0.12, 6, C.skin, { pos: [0, -0.7, 0], scale: [0.95, 1.4, 0.8] });
        // a bell sleeve hanging from the shoulder: the silhouette is a column with wings
        R.cone(n, 0.42, 1.05, 9, C.robeDk, { pos: [0, -0.5, 0], rot: [PI, 0, 0] });
      }
      R.cyl('armBM', 0.022, 0.022, 1.3, 5, C.bone, { pos: [0, -0.7, 0.5], rot: [PI / 2, 0, 0] });
      R.sph('armBM', 0.06, 6, 4, 'glow', { pos: [0, -0.7, 1.15], name: 'batonTip' }); // the baton, pointing forward from the hand
      R.joint('neck', 'spine', [0, 0.52, 0.02]);
      R.cyl('neck', 0.07, 0.09, 0.22, 6, C.skin, { pos: [0, 0.08, 0] });
      R.joint('head', 'neck', [0, 0.2, 0]);
      R.lump('head', 0.2, 1, 0.08, 17, C.bone, { pos: [0, 0.13, 0], scale: [0.8, 1.25, 1] }); // a pale mask
      R.cone('head', 0.34, 0.62, 9, C.robe, { pos: [0, 0.22, -0.04] });
      R.cyl('head', 0.62, 0.62, 0.05, 14, C.robeDk, { pos: [0, 0.02, -0.02] }); // the cowl pulled forward over a wide brim
      R.sph('head', 0.035, 6, 4, 'glow', { pos: [-0.07, 0.18, 0.17] });
      R.sph('head', 0.035, 6, 4, 'glow', { pos: [0.07, 0.18, 0.17] });
      R.box('head', 0.1, 0.05, 0.02, C.mouth, { pos: [0, 0.04, 0.17] });
    },
    (p, J, R) => {
      const t = p.t,
        h = humanoidPose(p, J, { stoop: 0.22, headX: 0.4, hipY: 1.0, stride: 0.3, jawOpen: 0 });
      const open = p.attack > 0 ? h.raise * (1 - h.rec) : 0;
      J.armA.rotation.z = -2.5 - 0.2 * open;
      J.armA.rotation.x = -0.2;
      J.armB.rotation.z = 0.7 + 0.3 * open;
      J.armB.rotation.x = -0.6 - 0.5 * open; // one arm flung up before the face, the baton arm out: an afraid man conducting
      J.spine.rotation.z += 0.36;
      J.head.rotation.z = -0.2 + S(t * 8) * 0.025;
      J.batonTip.scale.setScalar(1 + 0.3 * S(t * 3) + 1.5 * open);
    },
    { maxLift: 5 },
  );
}

// ------------------------------------------------------------------------------------------------------------------ BELL NODE (RESONATOR: a tuning
// fork struck into the ground, a bell floating between the tines)
export function bellnode(tex) {
  const C = cellsOf('bellnode');
  return makeCreature(
    tex,
    (R) => {
      R.cyl(null, 0.62, 0.7, 0.26, 10, C.stone, { pos: [0, 0.13, 0] });
      for (const s of [-1, 1]) {
        R.cyl(null, 0.11, 0.18, 2.2, 7, C.bone, { pos: [s * 0.5, 1.35, 0], rot: [0, 0, -s * 0.24] });
        R.cyl(null, 0.14, 0.14, 0.12, 7, C.bronzeDk, { pos: [s * 0.22, 0.3, 0], rot: [0, 0, -s * 0.24] });
      } // two tines of a fork, each held by a bronze collar
      R.joint('bell', null, [0, 1.9, 0]);
      const b = R.bell('bell', 0.9, 0.32, C.bronze, C.bronzeDk, { pos: [0, -0.9, 0] });
      R.tor('bell', 0.32, 0.03, 4, 12, C.bronzeDk, { pos: [0, -0.88, 0], rot: [PI / 2, 0, 0] });
      R.cyl('bell', 0.3, 0.32, 0.14, 10, C.verd, { pos: [0, -0.82, 0] });
      R.sph('bell', 0.05, 6, 4, 'glow', { pos: [0, -0.9, 0], name: 'clapper' });
      R.J.bellEchoes = R.echo(b, 1, 0.14);
      R.tor('bell', 0.62, 0.03, 6, 26, 'glow', { pos: [0, -0.35, 0], rot: [PI / 2, 0, 0], name: 'ring' });
    },
    (p, J, R) => {
      const t = p.t,
        d = ease(clamp01(p.dead));
      J.bell.position.y = 1.9 + 0.04 * S(t * 2.2) - 0.55 * d;
      J.bell.rotation.z = S(t * 1.4) * 0.03 * (1 - d);
      J.clapper.scale.setScalar(d > 0 ? 0.001 : 1 + 0.3 * S(t * 4) + 0.8 * (p.flash || 0));
      J.ring.scale.setScalar(d > 0.1 ? 0.001 : 1 + 0.12 * S(t * 3));
      R.ring(J.bellEchoes, d > 0 ? 0 : 0.5 + 0.5 * S(t * 2));
      J.rig.rotation.z = d * 0.1;
    },
  );
}

// ------------------------------------------------------------------------------------------------------------------ DRONE-GILL (SAC: a pair of lungs
// that flies)
/**
 * What the Hush wants from a body is its breath, and the Vael grow the part that holds it. Two lungs, a windpipe with a mouth at the end, and a cage
 * of ribs that beats like wings. It breathes IN before it spits: the lungs swell to twice their size.
 */
export function gill(tex) {
  const C = cellsOf('gill'),
    HOVER = 1.2;
  /** a web of skin between ribs (each a list of points), both sides, a little inside the bone */
  const web = (ribs) => {
    const pos = [],
      uv = [],
      n = ribs[0].length;
    for (const back of [0, 1])
      for (let r = 0; r < ribs.length - 1; r++)
        for (let i = 0; i < n - 1; i++) {
          const q = [
              [r, i],
              [r, i + 1],
              [r + 1, i],
              [r + 1, i + 1],
            ],
            order = back ? [0, 2, 1, 1, 2, 3] : [0, 1, 2, 1, 3, 2];
          for (const k of order) {
            const [a, b] = q[k];
            pos.push(...ribs[a][b]);
            uv.push(b / (n - 1), 1 - a / (ribs.length - 1));
          }
        }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    return g;
  };
  return makeCreature(
    tex,
    (R) => {
      R.joint('body', null, [0, 0.6, 0]);
      // the backbone, with its knuckles
      R.tube(
        'body',
        [
          [0, 0.3, -0.14],
          [0, 0.2, -0.2],
          [0, -0.1, -0.18],
          [0, -0.34, -0.08],
          [0, -0.5, 0.04],
        ],
        [0.045, 0.05, 0.045, 0.035, 0.01],
        5,
        C.bone,
      );
      for (let i = 0; i < 5; i++) R.cone('body', 0.04, 0.13, 4, C.bone, { pos: [0, 0.36 - i * 0.15, -0.25 + Math.abs(i - 1.5) * 0.02], rot: [-1.35, 0, 0] });
      for (const [n, s] of [
        ['lungA', -1],
        ['lungB', 1],
      ]) {
        R.joint(n, 'body', [s * 0.17, 0.04, 0.0]);
        // a lung's own shape: narrow at the top, broad and cut slantwise at the foot
        const l = R.lathe(
          n,
          V2([
            [0.001, 0.32],
            [0.07, 0.29],
            [0.12, 0.17],
            [0.16, 0.0],
            [0.18, -0.18],
            [0.001, -0.2],
          ]),
          7,
          C.heart,
          { scale: [0.95, 1, 1.05], rot: [0, 0, s * 0.12] },
        );
        for (const y of [0.1, -0.08])
          R.tor(n, 0.15 - y * 0.2, 0.014, 3, 9, C.tendril, { pos: [0, y, 0], rot: [PI / 2 + s * 0.3, 0, 0], scale: [0.95, 1.05, 1] });
        delete l.userData.profile; // (its whole shape for the shell of light, not the cheap one)
        R.J[n + 'E'] = R.echo(l, 1, 0.14);
      }
      R.lump('body', 0.1, 1, 0.14, 5, C.sac, { pos: [0.02, 0.0, 0.17], scale: [0.7, 1.0, 0.7], name: 'heart' });
      // the windpipe: out of the top, over, and it looks at you with the open end
      R.joint('pipe', 'body', [0, 0.2, 0.0]);
      R.tube(
        'pipe',
        [
          [0, -0.1, 0.02],
          [0, 0.08, -0.02],
          [0, 0.16, 0.05],
          [0, 0.155, 0.2],
          [0, 0.11, 0.32],
        ],
        [0.05, 0.055, 0.055, 0.055, 0.06],
        7,
        C.tendril,
      );
      for (const [y, z, x] of [
        [0.02, 0, 0],
        [0.1, 0, 0.3],
        [0.175, 0.11, 1.4],
        [0.145, 0.25, 1.9],
      ])
        R.tor('pipe', 0.06, 0.016, 3, 8, C.bone, { pos: [0, y, z], rot: [PI / 2 + x, 0, 0] });
      R.cyl('pipe', 0.12, 0.06, 0.12, 8, C.under, { pos: [0, 0.085, 0.37], rot: [PI / 2 + 0.35, 0, 0] });
      R.sph('pipe', 0.075, 6, 4, 'glow', { pos: [0, 0.07, 0.42], name: 'mouth' });
      for (const s of [-1, 1])
        R.tube(
          'body',
          [
            [0, 0.32, 0.08],
            [s * 0.05, 0.2, 0.17],
            [s * 0.13, 0.09, 0.19],
            [s * 0.19, -0.06, 0.2],
          ],
          [0.035, 0.036, 0.028, 0.012],
          5,
          C.bone,
        ); // the windpipe forks, one branch to each lung
      // the ribs: two wings of four, with the skin still between them
      for (const [n, s] of [
        ['wingA', -1],
        ['wingB', 1],
      ]) {
        R.joint(n, 'body', [s * 0.05, 0.08, -0.16]);
        const ribs = [
          [0.26, 0.68, 0.24],
          [0.12, 0.94, 0.08],
          [-0.04, 0.88, -0.05],
          [-0.2, 0.62, -0.28],
        ].map(([y, l, tip]) =>
          [
            [0, y * 0.6, 0],
            [0.4 * l, y * 0.8 + 0.07, -0.02],
            [0.66 * l, (y * 1.2 + tip * 0.8) * 0.5 + 0.08, 0.03],
            [0.85 * l, (y * 0.7 + tip * 1.3) * 0.5 + 0.05, 0.13],
            [l, tip, 0.26],
          ].map(([a, b, c]) => [s * a, b, c]),
        );
        for (const rib of ribs) R.tube(n, rib, [0.045, 0.045, 0.042, 0.034, 0.008], 6, C.bone);
        R.prim(n, web(ribs.map((r) => r.slice(0, 4))), C.domeDk); // (torn: it stops short of the tips)
      }
      for (let i = 0; i < 3; i++) {
        R.joint('td' + i, 'body', [(i - 1) * 0.11, -0.28, 0.02 - (i % 2) * 0.1]);
        R.tube(
          'td' + i,
          [
            [0, 0, 0],
            [0.03, -0.12, 0.02],
            [-0.02, -0.2, 0],
            [0.02, -0.27, -0.02],
          ],
          [0.035, 0.028, 0.022, 0.008],
          4,
          C.tendril,
        );
      }
    },
    (p, J, R) => {
      const t = p.t,
        d = ease(clamp01(p.dead)),
        live = 1 - d,
        w = p.walk,
        a = p.attack,
        swell = a > 0 ? (a < 0.5 ? ease(a / 0.5) : 1 - ease(clamp01((a - 0.5) / 0.12))) : 0,
        ph = t * (7 + 3 * w),
        beat = S(ph) * (0.42 + 0.2 * w) * (1 - 0.7 * swell) * live,
        breath = 0.5 + 0.5 * S(t * 2.2);
      // the wings beat, trailing their tips; on the breath they are held open
      for (const [n, s] of [
        ['wingA', -1],
        ['wingB', 1],
      ]) {
        J[n].rotation.set(0.12 * K(ph) * live, s * (0.1 - 0.25 * K(ph) * 0.5 * live + 0.35 * swell), s * (beat + 0.3 * swell - 0.75 * d));
      }
      for (const n of ['lungA', 'lungB']) {
        const k = live * (0.95 + 0.1 * breath + 0.5 * swell) + 0.55 * d;
        J[n].scale.set(k, live * (1 + 0.05 * breath + 0.16 * swell) + 0.6 * d, k);
      }
      J.heart.scale.setScalar(1 + 0.18 * Math.max(0, S(t * 6.5)) * live);
      J.mouth.scale.setScalar(0.65 + 1.0 * swell);
      J.pipe.rotation.set(
        -0.5 * swell + 0.45 * (a >= 0.5 ? 1 - ease(clamp01((a - 0.5) / 0.4)) : 0) + 0.08 * S(t * 1.7),
        0.4 * Math.max(-1, Math.min(1, p.look ?? 0)) * live,
        0.1 * S(t * 1.3),
      );
      for (let i = 0; i < 3; i++) J['td' + i].rotation.set(S(t * 3 + i * 1.7) * 0.25 * live + w * 0.4, 0, K(t * 2.3 + i) * 0.2 * live);
      R.ring(J.lungAE, swell);
      R.ring(J.lungBE, swell);
      J.rig.rotation.x = 0.22 * w * live - 0.2 * swell + d * 1.2;
      J.rig.rotation.z = d * 0.5 + S(t * 1.9) * 0.07 * live;
    },
    {
      afterGround: (p, J) => {
        const d = ease(clamp01(p.dead));
        J.rig.position.y += (HOVER + (0.5 + 0.5 * S(p.t * 2.2)) * 0.03) * (1 - d);
      },
    },
  );
}

// ------------------------------------------------------------------------------------------------------------------ CRADLE FEEDER (SAC: a captive
// hung in a tripod of pipes, a brass reed grown from the open mouth)
export function feeder(tex) {
  const C = cellsOf('feeder');
  return makeCreature(
    tex,
    (R) => {
      R.cyl(null, 0.66, 0.72, 0.14, 16, C.stand, { pos: [0, 0.07, 0] }); // the base ring
      for (let i = 0; i < 6; i++) {
        // the cradle: six bone ribs grown from the base, bellying out and closing over the captive like a cage
        const a = (i / 6) * PI * 2 + 0.3,
          c = K(a),
          s = S(a),
          P = (r, y) => [s * r, y, c * r];
        R.tube(
          null,
          [P(0.64, 0.1), P(0.72, 0.5), P(0.7, 0.95), P(0.58, 1.45), P(0.33, 1.85), P(0.07, 2.05)],
          [0.075, 0.07, 0.065, 0.055, 0.045, 0.03],
          6,
          i % 2 ? C.bone : C.bronze,
        );
      }
      for (const [y, r] of [
        [0.55, 0.73],
        [1.2, 0.66],
      ])
        R.tor(null, r, 0.04, 4, 20, C.bronzeDk, { pos: [0, y, 0], rot: [PI / 2, 0, 0] });
      R.sph(null, 0.07, 5, 4, 'glow', { pos: [0, 2.08, 0] });
      R.joint('sac', null, [0, 0, 0]);
      // the captive: wrapped in amber membrane from the throat down, head fallen forward, arms bound across the chest, feet just off the base; hung
      // by cables from the apex
      R.pleat(
        'sac',
        V2([
          [0.17, 1.45],
          [0.3, 1.38],
          [0.34, 1.22],
          [0.27, 1.0],
          [0.2, 0.8],
          [0.22, 0.62],
          [0.15, 0.42],
          [0.1, 0.22],
          [0.08, 0.16],
        ]),
        10,
        4,
        0.05,
        C.wrapA,
        { name: 'shroud', hem: 0.3 },
      );
      for (const [y, r, c] of [
        [1.28, 0.34, C.wrapB],
        [1.05, 0.28, C.wrapDk],
        [0.82, 0.22, C.wrapB],
        [0.58, 0.18, C.wrapDk],
      ])
        R.tor('sac', r, 0.03, 4, 12, c, { pos: [0, y, 0.0], rot: [PI / 2 + 0.35, 0, 0.0] }); // bands, tilted: the wrapping
      R.joint('hd', 'sac', [0, 1.46, 0.02], [0.55, 0, 0.18]); // the head, fallen forward and aside
      R.lump('hd', 0.15, 1, 0.1, 31, C.skin, { pos: [0, 0.14, 0], scale: [0.85, 1.2, 1] });
      R.tor('hd', 0.15, 0.025, 4, 10, C.wrapB, { pos: [0, 0.18, 0.01], rot: [PI / 2, 0.3, 0] });
      R.box('hd', 0.09, 0.07, 0.03, C.mouth, { pos: [0, 0.04, 0.14] });
      R.tube(
        'hd',
        [
          [0, 0.04, 0.15],
          [0.02, 0.2, 0.3],
          [0.0, 0.5, 0.35],
        ],
        [0.03, 0.025, 0.02],
        5,
        C.bronze,
      ); // the brass reed grown from the mouth
      for (const s of [-1, 1])
        R.tube(
          'sac',
          [
            [s * 0.33, 1.3, 0.0],
            [s * 0.38, 1.05, 0.08],
            [s * 0.2, 0.9, 0.2],
          ],
          [0.07, 0.065, 0.05],
          5,
          C.wrapA,
        ); // the arms, bound across the chest
      R.tube(
        'sac',
        [
          [-0.06, 1.46, 0.0],
          [-0.5, 1.8, -0.1],
          [-0.55, 1.98, -0.3],
        ],
        0.018,
        4,
        C.cable,
      );
      R.tube(
        'sac',
        [
          [0.06, 1.46, 0.0],
          [0.5, 1.8, 0.1],
          [0.5, 1.98, 0.3],
        ],
        0.018,
        4,
        C.cable,
      ); // cables to the apex
      R.J.sacEchoes = R.echo(R.J.shroud, 1, 0.08);
    },
    (p, J, R) => {
      const t = p.t,
        d = ease(clamp01(p.dead));
      J.sac.rotation.z = S(t * 0.9) * 0.025 * (1 - d);
      J.sac.rotation.x = S(t * 0.7) * 0.02;
      J.sac.scale.set(1 + 0.025 * S(t * 3) * (1 - d), (1 - 0.5 * d) * (1 + 0.02 * S(t * 3 + 1)), 1 + 0.025 * S(t * 3) * (1 - d));
      J.sac.position.y = 0.15 - 0.15 * d;
      J.hd.rotation.x = 0.55 + 0.05 * S(t * 1.3);
      R.ring(J.sacEchoes, d > 0 ? 0 : Math.max(0, S(t * 2.2) - 0.7) * 3 + (p.flash || 0));
      J.rig.rotation.z = d * 0.1;
    },
  );
}

// ------------------------------------------------------------------------------------------------------------------ GRAFT-MOTHER (ORGAN, boss: a
// walking church organ: three towers of pipes, a horn for a throat, cradle sacs underneath)
export function graftmother(tex) {
  const C = cellsOf('graftmother');
  return makeCreature(
    tex,
    (R) => {
      for (const [x, z] of [
        [-1, -0.6],
        [1, -0.6],
        [-1, 0.7],
        [1, 0.7],
      ]) {
        // four insect legs: hip, knee flung out, a splayed foot
        const hx = x * 0.85,
          kx = x * 1.3,
          fx = x * 1.15;
        R.tube(
          null,
          [
            [hx, 1.75, z * 0.8],
            [kx * 0.9, 2.05, z * 1.0],
            [kx, 1.4, z * 1.05],
            [fx, 0.7, z * 1.05],
            [fx, 0.06, z * 1.05],
          ],
          [0.2, 0.17, 0.15, 0.12, 0.1],
          6,
          C.leg,
        );
        R.cyl(null, 0.25, 0.3, 0.1, 6, C.iron, { pos: [fx, 0.05, z * 1.05] });
      }
      R.joint('body', null, [0, 2.2, 0]);
      R.box('body', 2.4, 1.3, 1.5, C.case, { pos: [0, 0, 0] }); // the organ case: ivory panels, engraved
      R.box('body', 2.0, 0.9, 0.05, C.flesh, { pos: [0, -0.05, 0.77] });
      R.box('body', 0.5, 1.2, 0.06, C.fleshDk, { pos: [-0.9, 0.0, 0.78] }); // flesh grown through the front panels
      R.box('body', 2.6, 0.12, 1.7, C.bronze, { pos: [0, 0.69, 0] });
      R.box('body', 2.6, 0.14, 1.7, C.bronzeDk, { pos: [0, -0.7, 0] }); // cornice and plinth
      const towers = [
        { x: -0.85, n: 5, top: 3.75 },
        { x: 0, n: 7, top: 4.2 },
        { x: 0.85, n: 5, top: 3.75 },
      ]; // three towers of pipes
      let pi = 0;
      for (const t of towers)
        for (let i = 0; i < t.n; i++, pi++) {
          const x = t.x + (i - (t.n - 1) / 2) * 0.17,
            mid = 1 - Math.abs(i - (t.n - 1) / 2) / t.n,
            top = t.top - 0.6 * (1 - mid) - 0.05 * (i % 2),
            h = top - 2.9;
          R.joint('p' + pi, 'body', [x, 0.7, -0.15]);
          R.cyl('p' + pi, 0.07, 0.09, h, 7, pi % 2 ? C.bone : C.bronze, { pos: [0, h / 2, 0] });
          R.cone('p' + pi, 0.1, 0.09, 7, C.bronzeDk, { pos: [0, h + 0.03, 0], rot: [PI, 0, 0] });
          R.sph('p' + pi, 0.05, 5, 4, 'glow', { pos: [0, h + 0.05, 0], name: 'pm' + pi });
        }
      R.J.npipes = pi;
      R.joint('hornJ', 'body', [-0.45, -0.1, 0.85], [-0.2, 0.2, 0]); // the throat: a great bronze horn forward from the case, off-centre, dark inside
      const horn = R.lathe(
        'hornJ',
        V2([
          [0.16, 0.0],
          [0.2, 0.15],
          [0.28, 0.3],
          [0.4, 0.45],
          [0.55, 0.58],
          [0.62, 0.62],
        ]),
        14,
        C.horn,
        { rot: [PI / 2, 0, 0], name: 'horn' },
      );
      R.lathe(
        'hornJ',
        V2([
          [0.15, 0.0],
          [0.19, 0.15],
          [0.27, 0.3],
          [0.39, 0.45],
          [0.53, 0.58],
          [0.6, 0.62],
        ]),
        14,
        C.sacDk,
        { rot: [PI / 2, 0, 0], inside: true },
      );
      R.tor('hornJ', 0.62, 0.055, 5, 20, C.bronzeDk, { pos: [0, 0, 0.62] });
      R.J.hornEchoes = R.echo(horn, 1, 0.12);
      for (let i = 0; i < 6; i++) {
        const x = 0.25 + i * 0.15;
        R.joint('sc' + i, 'body', [x, -0.7, 0.1 + ((i % 2) - 0.5) * 0.5]);
        R.cyl('sc' + i, 0.02, 0.02, 0.5, 4, C.bronze, { pos: [0, -0.1, 0] });
        R.lump('sc' + i, 0.2, 1, 0.1, i + 40, i % 2 ? C.sac : C.sacDk, { pos: [0, -0.5 - (i % 3) * 0.1, 0], scale: [0.8, 1.7, 0.8] });
      } // cradle sacs hang beneath
      for (const [n, s] of [
        ['armA', -1],
        ['armB', 1],
      ]) {
        // the grafting arms: pipes with needles
        R.limb('body', n, [s * 1.2, 0.3, 0.3], { a: 1.0, b: 1.0, r0: 0.16, r1: 0.13, r2: 0.1, cellA: C.bone, cellB: C.bronze, seg: 6 });
        for (let i = -1; i <= 1; i++) R.cone(n + 'M', 0.06, 0.45, 4, 'glow', { pos: [i * 0.11, -1.2, 0.05], rot: [PI, 0, 0] });
      }
    },
    (p, J, R) => {
      const t = p.t,
        d = ease(clamp01(p.dead)),
        a = p.attack,
        br = S(t * 1.4);
      J.body.scale.set(1 + 0.015 * br * (1 - d), (1 - 0.5 * d) * (1 + 0.015 * S(t * 1.4 + 1)), 1 + 0.015 * br * (1 - d));
      J.body.position.y = 2.2 * (1 - 0.3 * d);
      const up = a > 0 ? (a < 0.4 ? ease(a / 0.4) : 1) : 0,
        sl = a > 0.4 ? ease(clamp01((a - 0.4) / 0.2)) : 0;
      J.armA.rotation.x = -2.2 * up + 2.4 * sl + S(t * 0.9) * 0.05;
      J.armB.rotation.x = -2.2 * up + 2.4 * sl - S(t * 0.9) * 0.05;
      J.armA.rotation.z = -0.12 - d * 0.4;
      J.armB.rotation.z = 0.12 + d * 0.4;
      J.armAM.rotation.x = J.armBM.rotation.x = -0.4 + d * 0.8;
      for (let i = 0; i < J.npipes; i++)
        J['pm' + i].scale.setScalar(d > 0.1 ? 0.001 : 0.5 + (a > 0 ? 1.2 * (0.5 + 0.5 * S(t * 6 - i * 0.8)) : 0.3 * (0.5 + 0.5 * S(t * 2 + i))));
      for (let i = 0; i < 6; i++) J['sc' + i].rotation.z = S(t * 1.1 + i * 1.7) * 0.05;
      R.ring(J.hornEchoes, d > 0 ? 0 : a > 0 ? up : 0);
      J.rig.rotation.x = d * 0.25;
    },
    { maxLift: 5 },
  );
}

// ------------------------------------------------------------------------------------------------------------------ CHORISTER (the choirboy: four
// horns where its head was; the one that fires in BURSTS)
/**
 * They needed the throat, not the face. Four horns stand out of its collar like a battery of guns, one for each note of its burst, and each lights
 * before it fires. The boy never grew and his legs did. It carries its own head in front of it, open like a hymn book, and the head is mouthing the words.
 */
export function chorister(tex) {
  const C = cellsOf('chorister');
  // where each horn's mouth points: x, y, z of its end from the collar, its size
  const HORNS = [
    [-0.33, 0.34, 0.2, 0.17],
    [0.1, 0.48, 0.12, 0.2],
    [0.38, 0.24, 0.24, 0.155],
    [-0.05, 0.2, 0.4, 0.145],
  ];
  return makeCreature(
    tex,
    (R) => {
      R.joint('hips', null, [0, 1.0, 0]);
      legs(R, 'hips', 0.1, { a: 0.49, b: 0.48, r0: 0.07, r1: 0.05, r2: 0.04, cellA: C.robeDk, cellB: C.chitinDk }, C.chitinDk);
      R.pleat(
        'hips',
        V2([
          [0.16, 0.2],
          [0.18, 0.0],
          [0.21, -0.14],
          [0.24, -0.27],
        ]),
        14,
        7,
        0.09,
        C.robeDk,
        { scale: [1, 1, 0.85] },
      ); // the cassock
      R.joint('spine', 'hips', [0, -0.05, 0]);
      R.pleat(
        'spine',
        V2([
          [0.1, 0.66],
          [0.2, 0.59],
          [0.22, 0.42],
          [0.25, 0.18],
          [0.31, -0.06],
        ]),
        14,
        7,
        0.08,
        C.robe,
        { scale: [1, 1, 0.8] },
      ); // the short white surplice over it
      R.cyl('spine', 0.06, 0.07, 0.46, 6, C.stole, { pos: [0, 0.32, 0.17], rot: [-0.1, 0, 0], scale: [1, 1, 0.22] });
      // the ruff it was cut off at
      R.lathe(
        'spine',
        V2([
          [0.06, 0.66],
          [0.24, 0.72],
          [0.26, 0.68],
          [0.12, 0.6],
        ]),
        12,
        C.bone,
      );
      // THE HORNS
      R.joint('neck', 'spine', [0, 0.64, 0]);
      HORNS.forEach(([x, y, z, r], i) => {
        const n = 'horn' + i,
          dir = new THREE.Vector3(x * 0.8, 0.1 + y * 0.35, 0.75).normalize(),
          e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir)),
          flare = V2([
            [r * 0.24, 0],
            [r * 0.34, 0.09],
            [r * 0.6, 0.17],
            [r, 0.23],
          ]);
        R.tube(
          'neck',
          [
            [x * 0.12, -0.04, -0.02],
            [x * 0.55, y * 0.62, -0.09],
            [x * 0.92, y * 0.97, z * 0.3 - 0.06],
            [x, y, z],
          ],
          [0.05, 0.045, 0.04, r * 0.24],
          6,
          i % 2 ? C.skin : C.horn,
        );
        R.joint(n, 'neck', [x, y, z], [e.x, e.y, e.z]);
        R.lathe(n, flare, 10, C.horn);
        R.lathe(n, V2(flare.map((q) => [Math.max(0.001, q.x - 0.012), q.y - 0.002])), 10, C.hornDk, { inside: true });
        R.tor(n, r, 0.018, 3, 10, C.chitinDk, { pos: [0, 0.23, 0], rot: [PI / 2, 0, 0] });
        R.sph(n, r * 0.42, 6, 4, 'glow', { pos: [0, 0.13, 0], name: 'note' + i });
      });
      for (const [n, s] of [
        ['armA', -1],
        ['armB', 1],
      ]) {
        R.limb('spine', n, [s * 0.23, 0.56, 0], { a: 0.32, b: 0.34, r0: 0.085, r1: 0.075, r2: 0.045, cellA: C.robe, cellB: C.skin });
        R.cone(n, 0.15, 0.3, 7, C.robe, { pos: [0, -0.24, 0] }); // a choirboy's wide sleeve
        for (const d of [-1, 0, 1]) R.cone(n + 'M', 0.022, 0.18, 4, C.skin, { pos: [d * 0.035, -0.41, 0], rot: [PI, 0, 0] });
      }
      // ITS HEAD, in its hands
      R.joint('head', 'spine', [0, 0.24, 0.42]);
      R.lump('head', 0.15, 1, 0.08, 3, C.skin, { pos: [0, 0.04, 0], scale: [0.88, 1.15, 0.95] });
      for (const s of [-1, 1]) {
        R.sph('head', 0.04, 5, 3, C.iron, { pos: [s * 0.055, 0.07, 0.115] });
        R.sph('head', 0.024, 4, 3, 'glow', { pos: [s * 0.055, 0.07, 0.143] });
      }
      R.cyl('head', 0.07, 0.05, 0.05, 6, C.mouth, { pos: [0, -0.14, -0.02] }); // the cut
      R.joint('jaw', 'head', [0, -0.03, 0.05]);
      R.box('jaw', 0.13, 0.07, 0.12, C.skin, { pos: [0, -0.06, 0.05] });
      R.box('jaw', 0.09, 0.045, 0.02, C.mouth, { pos: [0, -0.015, 0.1] });
    },
    (p, J) => {
      const t = p.t,
        h = humanoidPose(p, J, { stoop: 0.05, lean: -0.1, headX: -0.05, jawOpen: 0.05, hipY: 1.0, leg: 0.96, stride: 0.6 }),
        a = p.attack > 0 ? 1 - h.rec : 0,
        d = ease(clamp01(p.dead)),
        read = p.awake ? 1 : 0.15; // the hold: both hands round it, held out at the chest; on the burst it is lifted to you
      J.legA.rotation.z = -0.13;
      J.legB.rotation.z = 0.13;
      const up = h.raise * a;
      J.armA.rotation.set(-0.62 - 0.35 * up + 0.4 * d, 0, 0.12 - 0.5 * d);
      J.armB.rotation.set(-0.62 - 0.35 * up + 0.4 * d, 0, -0.12 + 0.5 * d);
      J.armAM.rotation.set(-1.05 + 0.25 * up, 0, 0.3);
      J.armBM.rotation.set(-1.05 + 0.25 * up, 0, -0.3);
      J.head.position.set(0, 0.24 + 0.1 * up + 0.012 * S(t * 1.7) - 0.25 * d, 0.42 + 0.04 * up - 0.2 * d);
      J.jaw.rotation.x = 0.08 + read * (0.22 + 0.22 * S(t * 7) * S(t * 2.3)) + 0.45 * up; // it knows all the words
      J.neck.rotation.set(-0.06 + 0.05 * S(t * 1.1) - 0.12 * up - 0.75 * d, 0.1 * S(t * 0.7) * (1 - a), 0.1 + 0.04 * S(t * 0.9));
      for (let i = 0; i < 4; i++) {
        // the notes light in the order they are fired
        const lit = up * ease(clamp01((h.raise - 0.18 * i) * 3)),
          idle = 0.35 + 0.12 * read * Math.max(0, S(t * 2.6 - i * 1.5));
        J['note' + i].scale.setScalar(idle + 1.5 * lit * (0.85 + 0.15 * S(t * 40 + i)));
        J['horn' + i].scale.setScalar(1 + 0.22 * lit);
      }
    },
  );
}

// BULWARK SHELL
/**
 * a squat body on short legs behind a great conch it carries like a shield: pearl outside, ribbed, a bronze-bound lip, a spire on the crown; the
 * creature peeps over its top with one lit eye. The carapace hangs from a hinge at the top
 * (`shell`): when the Bulwark strikes the lower lip swings out and up, showing the nacre lining and the soft body, and the whole creature lurches
 * forward; the lip is the tell the sim's `armor.opens` rule draws.
 */
export function bulwark(tex) {
  const C = cellsOf('bulwark');
  const PROFILE = [
    [0.12, 0],
    [0.38, -0.12],
    [0.65, -0.4],
    [0.85, -0.8],
    [0.98, -1.2],
    [1.04, -1.5],
    [0.96, -1.58],
  ]; // the plate's radius by depth below the hinge: the whorl of a conch
  const radiusAt = (y) => {
    for (let i = 0; i < PROFILE.length - 1; i++) {
      const [r0, y0] = PROFILE[i],
        [r1, y1] = PROFILE[i + 1];
      if (y <= y0 && y >= y1) return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0);
    }
    return PROFILE[PROFILE.length - 1][0];
  };
  const AX = -0.62; // the lathe's axis lies this far behind the hinge, so the plate bulges ahead of the body
  const onPlate = (y, a, lift = 0.02) => {
    const r = radiusAt(y) + lift;
    return [S(a) * r, y, AX + K(a) * r];
  };
  return makeCreature(
    tex,
    (R) => {
      // repair: the first Bulwark was a tall dome like a Feeder or a Warden's chest (silhouette overlap 0.66 / 0.58). It is now LOW and WIDE: a
      // crab-like carapace 2.4 m across and 1.8 m high on four stubs of legs, edged with a row of spikes.
      R.joint('hips', null, [0, 0.36, 0]);
      legs(R, 'hips', 0.55, { a: 0.18, b: 0.2, r0: 0.2, r1: 0.17, r2: 0.14, cellA: C.chitin, cellB: C.chitinDk, seg: 7, fw: 0.42, fh: 0.13, fl: 0.55 }, C.iron);
      R.joint('spine', 'hips', [0, 0.06, 0]);
      R.lump('spine', 0.5, 1, 0.1, 4, C.flesh, { pos: [0, 0.42, 0.0], scale: [1.55, 0.8, 0.9] }); // the soft body, that the shell covers
      R.cyl('spine', 0.5, 0.58, 0.2, 10, C.chitinDk, { pos: [0, 0.08, 0], scale: [1.5, 1, 0.8] }); // a belt of plate at the hips
      R.lump('spine', 0.46, 1, 0.1, 7, C.chitin, { pos: [0, 0.68, -0.32], scale: [1.7, 0.9, 0.45] }); // the mantle on its back
      R.box('spine', 0.5, 0.17, 0.03, C.mouth, { pos: [0, 0.38, 0.4] });
      // a mouth and two slits of light in the belly
      for (const s of [-1, 1]) R.box('spine', 0.16, 0.035, 0.03, 'glow', { pos: [s * 0.24, 0.58, 0.38], rot: [0, 0, -s * 0.25] });
      for (const [n, s] of [
        ['armA', -1],
        ['armB', 1],
      ]) {
        // thick arms that hold the grips behind the shell
        R.limb('spine', n, [s * 0.74, 0.8, 0.02], { a: 0.34, b: 0.36, r0: 0.15, r1: 0.12, r2: 0.1, cellA: C.chitin, cellB: C.skin, seg: 7 });
        R.lump(n + 'M', 0.13, 1, 0.14, s + 7, C.skin, { pos: [0, -0.42, 0], scale: [1, 1.2, 1] });
        for (const d of [-1, 0, 1]) R.cone(n + 'M', 0.026, 0.22, 4, C.bone, { pos: [d * 0.065, -0.62, 0.03], rot: [PI, 0, 0] });
      }
      head(R, C, { neckAt: [0, 0.78, 0.12], r: 0.17, tall: 1.25, neck: 0.22, cell: C.skin, eyes: 'one', eyeX: 0.065, seed: 9 });
      // THE SHELL, hinged at its crown just in front of the neck, widened and shortened (the joint's scale: a pose never writes it)
      R.joint('shell', 'spine', [0, 0.98, 0.64]);
      R.J.shell.scale.set(1.38, 0.84, 1);
      R.pleat('shell', V2(PROFILE), 18, 7, 0.05, C.shell, { pos: [0, 0, AX], phi: [-1.1, 2.2], hem: 0.5 }); // the outside: a whorl, ridged
      // the nacre lining, seen when it opens
      R.pleat('shell', V2(PROFILE.map(([r, y]) => [r - 0.05, y])), 18, 7, 0.02, C.shellIn, { pos: [0, 0, AX], phi: [-1.1, 2.2], hem: 0.3, inside: true });
      for (const [y, c] of [
        [-0.62, C.shellDk],
        [-1.02, C.shellDk],
      ]) {
        const pts = Array.from({ length: 9 }, (_, i) => {
          const a = -1.05 + i * 0.26;
          return onPlate(y, a, 0.03);
        });
        R.tube('shell', pts, [0.035, 0.05, 0.055, 0.058, 0.06, 0.058, 0.055, 0.05, 0.035], 5, c);
      } // two growth ridges across the face
      {
        const pts = Array.from({ length: 10 }, (_, i) => {
          const a = -1.0 + i * 0.22;
          return onPlate(-1.5 + (i / 9) * 1.35, a, 0.04);
        });
        R.tube('shell', pts, [0.03, 0.045, 0.055, 0.06, 0.065, 0.065, 0.06, 0.055, 0.045, 0.03], 5, C.bronze);
      } // the spiral
      {
        const pts = Array.from({ length: 9 }, (_, i) => {
          const a = -1.05 + i * 0.26;
          return [S(a) * 1.0, -1.54, AX + K(a) * 1.0];
        });
        R.tube('shell', pts, 0.07, 6, C.bronze, { name: 'lip' });
      } // the bound lip
      // the spikes: a jagged edge along the carapace's shoulders (a smooth dome was what a Feeder and a bell node are)
      for (let i = 0; i < 9; i++) {
        const a = -1.0 + i * 0.25,
          y = -0.9 - 0.05 * Math.abs(i - 4),
          p = onPlate(y, a, 0.0);
        R.joint('sp' + i, 'shell', p, [0, a, 0]);
        R.cone('sp' + i, 0.09, 0.42 - 0.03 * Math.abs(i - 4), 5, C.shellDk, { pos: [0, 0, 0.05], rot: [1.0, 0, 0] });
      }
      R.cone('shell', 0.2, 0.7, 8, C.shell, { pos: [-0.32, 0.12, AX + 0.34], rot: [0.12, 0, 0.55] });
      // the spire, leaning off the crown (clear of the head)
      R.tor('shell', 0.17, 0.035, 4, 10, C.bronze, { pos: [-0.28, -0.02, AX + 0.34], rot: [PI / 2 + 0.12, 0.55, 0] });
      R.J.lipEchoes = R.echo(R.J.lip, 1, 0.5);
    },
    (p, J, R) => {
      const t = p.t,
        w = p.walk,
        ph = p.phase,
        a = p.attack,
        d = ease(clamp01(p.dead));
      const sw = S(ph) * 0.5 * w;
      J.legA.rotation.x = sw;
      J.legB.rotation.x = -sw;
      J.legAM.rotation.x = 0.1 + Math.max(0, K(ph)) * 0.5 * w;
      J.legBM.rotation.x = 0.1 + Math.max(0, -K(ph)) * 0.5 * w;
      J.hips.position.y = 0.34 + Math.abs(S(ph)) * 0.04 * w;
      J.spine.rotation.z = S(ph) * 0.05 * w;
      J.spine.rotation.x = 0.04 + 0.03 * S(t * 1.2);
      const open = a > 0 ? ease(clamp01(a / 0.2)) * (1 - ease(clamp01((a - 0.86) / 0.14))) : 0,
        lurch = a > 0 ? ease(clamp01((a - 0.42) / 0.12)) * (1 - ease(clamp01((a - 0.62) / 0.2))) : 0;
      J.shell.rotation.x = -1.05 * open + 0.03 * S(t * 1.5) * (1 - d);
      J.shell.position.y = 0.98 + 0.1 * open;
      J.rig.position.z = 0.55 * lurch; // the bash: the whole creature lurches at you
      J.armA.rotation.x = -0.75 - 0.5 * open + 0.1 * S(ph) * w;
      J.armB.rotation.x = -0.75 - 0.5 * open - 0.1 * S(ph) * w;
      J.armA.rotation.z = -0.1 - 0.15 * open;
      J.armB.rotation.z = 0.1 + 0.15 * open;
      J.armAM.rotation.x = J.armBM.rotation.x = -0.55 - 0.3 * open;
      J.head.rotation.x = 0.1 + 0.05 * S(t * 0.9) - 0.4 * open;
      J.head.rotation.z = S(t * 0.6) * 0.06;
      J.jaw.rotation.x = 0.1 + 0.5 * open;
      R.ring(J.lipEchoes, open * (1 - lurch));
      J.shell.scale.z = 1 - 0.45 * d; // the shell sags as it dies
      J.rig.rotation.x = -1.5 * d; // dead: it topples backwards and lies on its back, shell up, like a turtle
    },
  );
}

// WEEPING MOTHER (Episode 3 Batch C: the brood-mother, an organ throne hung with cradle sacs)
/**
 * a seated mass in a pleated skirt of dark flesh, a hooded pale figure bowed over her lap with two lines of light running from her eyes, a fan of
 * organ pipes grown up the back of the throne; cradle sacs (a captive in each)
 * hang from rods round her skirt and swell before they drop their young; she bows and her tears run faster as she throws one.
 */
export function weeping(tex) {
  const C = cellsOf('weeping');
  return makeCreature(
    tex,
    (R) => {
      R.joint('body', null, [0, 0, 0]);
      // repair: the first Mother was a smooth bell like the Cantor's robe (silhouette overlap 0.50). She is now THREE STEPPED DRUMS (a tiered throne)
      // with sacs hung on arms that stand out from the middle tier, and a wide fan of pipes behind.
      R.pleat(
        'body',
        V2([
          [0.98, 0.0],
          [1.0, 0.1],
          [0.96, 0.62],
          [0.9, 0.7],
        ]),
        16,
        8,
        0.06,
        C.robe,
        { scale: [1, 1, 0.92] },
      );
      R.pleat(
        'body',
        V2([
          [0.7, 0.62],
          [0.72, 0.7],
          [0.68, 1.3],
          [0.6, 1.38],
        ]),
        14,
        7,
        0.06,
        C.robeDk,
        { scale: [1, 1, 0.92] },
      );
      R.pleat(
        'body',
        V2([
          [0.5, 1.3],
          [0.5, 1.4],
          [0.46, 2.0],
          [0.36, 2.08],
        ]),
        12,
        6,
        0.05,
        C.robe,
        { scale: [1, 1, 0.92] },
      );
      R.tor('body', 1.0, 0.07, 5, 26, C.bronzeDk, { pos: [0, 0.07, 0], rot: [PI / 2, 0, 0] }); // the plinth ring
      for (const [y, r] of [
        [0.66, 0.94],
        [1.34, 0.66],
        [2.02, 0.44],
      ])
        R.tor('body', r, 0.05, 4, 22, C.bronze, { pos: [0, y, 0], rot: [PI / 2, 0, 0] }); // a bronze band between the drums
      // THE PIPES: a wide fan of nine organ pipes grown up the back of the throne, mouths lit
      for (let i = 0; i < 9; i++) {
        const k = i - 4,
          x = k * 0.3,
          lean = k * 0.14,
          h = 1.5 - Math.abs(k) * 0.1 + (i % 2) * 0.08;
        R.joint('pipe' + i, 'body', [x * 0.8, 1.7, -0.42 - Math.abs(k) * 0.02], [-0.1, 0, -lean]);
        R.cyl('pipe' + i, 0.07, 0.1, h, 5, i % 2 ? C.bone : C.bronze, { pos: [0, h / 2, 0] });
        R.cone('pipe' + i, 0.12, 0.1, 5, C.bronzeDk, { pos: [0, h + 0.03, 0], rot: [PI, 0, 0] });
        R.sph('pipe' + i, 0.065, 4, 3, 'glow', { pos: [0, h + 0.07, 0], name: 'pm' + i });
      }
      R.J.npipes = 9;
      // THE MOTHER: a pale figure in the throne, bowed
      R.joint('torso', 'body', [0, 1.95, 0.05]);
      R.lump('torso', 0.5, 1, 0.1, 3, C.skin, { pos: [0, 0.32, 0], scale: [1.05, 1.1, 0.8] });
      R.pleat(
        'torso',
        V2([
          [0.34, 0.95],
          [0.48, 0.82],
          [0.6, 0.52],
          [0.6, 0.12],
        ]),
        12,
        5,
        0.04,
        C.robe,
        { scale: [1, 1, 0.8], phi: [-0.9, PI * 2 - 1.8] },
      ); // a shawl over the shoulders
      for (const [n, s] of [
        ['armA', -1],
        ['armB', 1],
      ]) {
        // long arms that cradle the sac in her lap
        R.limb('torso', n, [s * 0.54, 0.76, 0.05], { a: 0.6, b: 0.6, r0: 0.15, r1: 0.12, r2: 0.09, cellA: C.skin, cellB: C.skin, seg: 5 });
        R.lump(n + 'M', 0.1, 1, 0.14, s + 5, C.skin, { pos: [0, -0.7, 0], scale: [0.9, 1.4, 0.8] });
        for (const d of [-1, 0, 1]) R.cone(n + 'M', 0.02, 0.24, 4, C.bone, { pos: [d * 0.05, -0.92, 0.01], rot: [PI, 0, 0] });
      }
      R.lump('torso', 0.2, 1, 0.1, 71, C.sac, { pos: [0, -0.05, 0.62], scale: [0.9, 1.1, 0.9], name: 'babe' });
      R.lump('torso', 0.09, 0, 0.1, 72, C.fleshDk, { pos: [0, -0.04, 0.7], scale: [0.8, 1, 0.8] }); // the one she holds in her lap
      R.joint('head', 'torso', [0, 0.86, 0.12], [0.4, 0, 0]);
      R.lump('head', 0.19, 1, 0.08, 6, C.skin, { pos: [0, 0.12, 0], scale: [0.85, 1.2, 1] });
      R.cone('head', 0.3, 0.62, 8, C.robeDk, { pos: [0, 0.2, -0.05], rot: [0.2, 0, 0] }); // the cowl
      R.box('head', 0.15, 0.1, 0.03, C.mouth, { pos: [0, -0.04, 0.17] });
      for (const s of [-1, 1]) {
        R.sph('head', 0.03, 4, 3, 'glow', { pos: [s * 0.065, 0.15, 0.18] });
        R.cyl('head', 0.012, 0.016, 0.34, 4, 'glow', { pos: [s * 0.075, -0.02, 0.19], name: s < 0 ? 'tearL' : 'tearR' });
      } // two lines of light down the face: the tears
      // THE SACS: six cradle sacs hung on bronze arms that stand out from the middle drum, a captive in each
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * PI * 2 + 0.3,
          big = 0.26 + (i % 2) * 0.04,
          tx = S(a) * 1.4,
          tz = K(a) * 1.4;
        R.tube(
          'body',
          [
            [S(a) * 0.62, 1.15, K(a) * 0.62],
            [S(a) * 1.0, 1.4, K(a) * 1.0],
            [tx, 1.32, tz],
          ],
          [0.07, 0.055, 0.045],
          5,
          C.bronze,
        );
        R.joint('sc' + i, 'body', [tx, 1.32, tz], [0, a, 0]);
        R.cyl('sc' + i, 0.02, 0.02, 0.3, 5, C.iron, { pos: [0, -0.14, 0] });
        R.lump('sc' + i, big, 1, 0.1, i + 50, i % 2 ? C.sac : C.sacDk, { pos: [0, -0.52, 0], scale: [0.85, 1.55, 0.85], name: 'sac' + i });
        R.lump('sc' + i, big * 0.55, 0, 0.1, i + 60, C.fleshDk, { pos: [0, -0.52, 0], scale: [0.7, 1.4, 0.7] });
      }
      R.J.nsacs = 6;
      R.J.echoSkirt = R.echo(R.J.sac0, 1, 0.3);
    },
    (p, J, R) => {
      const t = p.t,
        d = ease(clamp01(p.dead)),
        a = p.attack,
        sw = p.swell ?? 0,
        we = p.weep ?? 0,
        br = S(t * 1.2);
      const slam = a > 0 ? (a < 0.5 ? ease(a / 0.5) : 1 - ease(clamp01((a - 0.5) / 0.3))) : 0;
      J.body.scale.set(1 + 0.012 * br * (1 - d), (1 - 0.66 * d) * (1 + 0.012 * S(t * 1.2 + 1)), 1 + 0.012 * br * (1 - d));
      J.torso.rotation.x = 0.1 + 0.06 * br + 0.35 * we + 0.5 * slam + 0.2 * d;
      J.torso.position.y = 1.95 - 0.5 * d;
      J.head.rotation.x = 0.4 + 0.25 * we + 0.15 * S(t * 0.8);
      J.head.rotation.z = S(t * 0.5) * 0.05;
      J.armA.rotation.x = -0.3 - 0.25 * sw - 1.5 * slam - 0.3 * we;
      J.armB.rotation.x = -0.3 - 0.25 * sw - 1.5 * slam - 0.3 * we;
      J.armA.rotation.z = 0.5 - 0.35 * slam;
      J.armB.rotation.z = -0.5 + 0.35 * slam;
      J.armAM.rotation.x = J.armBM.rotation.x = -1.35 - 0.25 * sw + 0.9 * slam - 0.25 * we;
      const drip = 0.7 + 0.4 * S(t * 3) + 1.2 * we;
      J.tearL.scale.set(1, drip * (d > 0.2 ? 0.01 : 1), 1);
      J.tearR.scale.set(1, (0.7 + 0.4 * S(t * 3 + 1.7) + 1.2 * we) * (d > 0.2 ? 0.01 : 1), 1);
      for (let i = 0; i < J.npipes; i++)
        J['pm' + i].scale.setScalar(d > 0.1 ? 0.001 : 0.5 + 0.3 * (0.5 + 0.5 * S(t * 1.8 + i)) + 1.1 * (we + sw) * (0.5 + 0.5 * S(t * 7 - i * 0.9)));
      for (let i = 0; i < J.nsacs; i++) {
        const swell = i % 2 === 0 ? sw : sw * 0.4;
        J['sac' + i].scale.set(0.85 + 0.9 * swell, 1.55 + 0.7 * swell, 0.85 + 0.9 * swell);
        J['sc' + i].rotation.z = S(t * 1.1 + i * 1.7) * 0.04;
      }
      R.ring(J.echoSkirt, d > 0 ? 0 : sw);
      J.rig.rotation.x = d * 0.12;
    },
    { maxLift: 5 },
  );
}

// CANTOR ACOLYTE (Episode 3 Batch D: the Choir's attendant, a stilted figure with a wheel of bells behind its head)
/**
 * a tall thin figure on bare stilt legs in a short saffron robe, a pointed mitre, both hands raised round a tuning fork; behind the head and
 * shoulders a great bronze WHEEL (a ring, four spokes, six small bells hung from the rim) that turns and glows
 * while it wards and flares when it sings its pulse. The outline is a thin line with a circle behind it: nothing else in the game is.
 */
export function acolyte(tex) {
  const C = cellsOf('acolyte');
  return makeCreature(
    tex,
    (R) => {
      R.joint('hips', null, [0, 1.16, 0]);
      legs(
        R,
        'hips',
        0.1,
        { a: 0.58, b: 0.56, r0: 0.075, r1: 0.058, r2: 0.045, cellA: C.bone, cellB: C.bone, seg: 5, fw: 0.1, fh: 0.06, fl: 0.24 },
        C.bronzeDk,
      );
      R.joint('spine', 'hips', [0, 0.05, 0]);
      R.cyl('spine', 0.1, 0.13, 0.78, 7, C.skin, { pos: [0, 0.46, 0], scale: [1, 1, 0.8] });
      R.pleat(
        'spine',
        V2([
          [0.13, 0.9],
          [0.17, 0.78],
          [0.21, 0.5],
          [0.25, 0.12],
          [0.29, -0.2],
          [0.3, -0.3],
        ]),
        12,
        6,
        0.05,
        C.robe,
        { scale: [1, 1, 0.8] },
      ); // the robe: a narrow cone to the knee
      R.tor('spine', 0.29, 0.03, 4, 14, C.trim, { pos: [0, -0.28, 0], rot: [PI / 2, 0, 0] }); // gold at the hem
      R.cyl('spine', 0.05, 0.06, 0.82, 6, C.trim, { pos: [0, 0.42, 0.14], scale: [1, 1, 0.25] }); // the stole down the front
      // broad dark shoulders
      for (const s of [-1, 1]) R.lump('spine', 0.1, 0, 0.12, s + 20, C.robeDk, { pos: [s * 0.2, 0.88, 0], scale: [1.8, 0.8, 1.1] });
      for (const [n, s] of [
        ['armA', -1],
        ['armB', 1],
      ]) {
        // both arms raised in a V round a tuning fork
        R.limb('spine', n, [s * 0.17, 0.88, 0], { a: 0.34, b: 0.38, r0: 0.05, r1: 0.042, r2: 0.036, cellA: C.robe, cellB: C.skin, seg: 5 });
        R.lump(n + 'M', 0.05, 0, 0.1, s + 22, C.skin, { pos: [0, -0.42, 0], scale: [0.9, 1.3, 0.8] });
        for (const d of [-1, 1]) R.cyl(n + 'M', 0.014, 0.018, 0.3, 4, C.bone, { pos: [d * 0.03, -0.62, 0] }); // the tines of a fork held in the hand
      }
      head(R, C, { neckAt: [0, 0.92, 0.03], r: 0.12, tall: 1.3, neck: 0.16, cell: C.skin, eyes: 'both', eyeX: 0.045, seed: 12 });
      R.cone('head', 0.15, 0.34, 7, C.robe, { pos: [0, 0.3, -0.01], rot: [-0.05, 0, 0] });
      R.tor('head', 0.12, 0.018, 3, 10, C.trim, { pos: [0, 0.16, 0], rot: [PI / 2, 0, 0] }); // the mitre
      // THE WHEEL: a ring behind the head and shoulders, four spokes, six bells hung from the rim; it turns in its own plane
      R.joint('halo', 'spine', [0, 0.8, -0.24]);
      R.tor('halo', 0.9, 0.05, 5, 30, C.bronze, { name: 'ring' });
      R.tor('halo', 0.7, 0.025, 4, 26, 'glow', { name: 'ringGlow' });
      for (let k = 0; k < 6; k++) {
        const a = (k * PI) / 3 + PI / 6;
        R.tube(
          'halo',
          [
            [0, 0, 0],
            [K(a) * 0.45, S(a) * 0.45, 0],
            [K(a) * 0.88, S(a) * 0.88, 0],
          ],
          [0.03, 0.022, 0.02],
          4,
          C.bronzeDk,
        );
      }
      R.sph('halo', 0.06, 5, 4, 'glow', { name: 'hub' });
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * PI * 2;
        R.joint('hb' + i, 'halo', [K(a) * 0.9, S(a) * 0.9, 0]);
        R.bell('hb' + i, 0.2, 0.09, C.bronze, C.bronzeDk, { pos: [0, -0.16, 0], seg: 6 });
      }
      R.J.ringEchoes = R.echo(R.J.ring, 1, 0.18);
    },
    (p, J, R) => {
      const t = p.t,
        h = humanoidPose(p, J, { stoop: 0.03, headX: 0.1, jawOpen: 0.1, hipY: 1.16, stride: 0.5 }),
        up = p.attack > 0 ? h.raise * (1 - h.rec) : 0,
        d = ease(clamp01(p.dead));
      J.legA.rotation.x *= 0.7;
      J.legB.rotation.x *= 0.7;
      J.armA.rotation.x = -2.3 - 0.4 * up + 0.05 * S(t * 1.1);
      J.armB.rotation.x = -2.3 - 0.4 * up - 0.05 * S(t * 1.1);
      J.armA.rotation.z = -0.5 - 0.25 * up;
      J.armB.rotation.z = 0.5 + 0.25 * up;
      J.armAM.rotation.x = J.armBM.rotation.x = -0.3;
      {
        const dt = J.haloT == null ? 0 : Math.min(0.1, Math.max(0, t - J.haloT));
        J.haloT = t;
        J.haloA = ((J.haloA ?? (t * 0.5) % (PI * 2)) + dt * (0.5 + 2.4 * up) * (1 - d)) % (PI * 2);
      } // the wheel's ANGLE is integrated (it was time x speed, so a change of speed threw the whole wheel round in one frame)
      J.halo.rotation.z = J.haloA;
      J.halo.rotation.y = 0.12 * S(t * 0.7);
      J.ringGlow.scale.setScalar(d > 0.1 ? 0.001 : 1 + 0.06 * S(t * 3) + 0.4 * up);
      J.hub.scale.setScalar(d > 0.1 ? 0.001 : 0.8 + 0.3 * S(t * 4) + 1.4 * up);
      for (let i = 0; i < 6; i++) J['hb' + i].rotation.z = -J.halo.rotation.z + S(t * 2.1 + i) * 0.12; // the bells hang true as the wheel turns
      R.ring(J.ringEchoes, up * (1 - h.rec));
    },
    { maxLift: 3 },
  );
}

// BROOD VAT (Episode 3 Batch E: the Foundry's spawner, a riveted cistern on stilts under a membrane dome)
/**
 * a water-tower: a riveted iron tank held 3 m up on four splayed legs braced by a ring, copper bands, a gauge, four pipes arching over its shoulder
 * to vents that glow, a dome of yellow-green membrane on top with a dark shape stirring in it, and a long drain
 * hanging from its belly to a flared spout at knee height, which is where the brood drops from. It is tall and mostly air below the tank, so it can
 * be told from every creature (the low shell of the Bulwark, the stepped throne of the Mother) at a glance.
 * `p.swell` (the sim's vat_swell, 0..1) is the dome bulging, the vents flaring and the whole tank shuddering; killed, the dome slumps, the vents go
 * out and the tank sags on its legs.
 */
export function vat(tex) {
  const C = cellsOf('vat');
  return makeCreature(
    tex,
    (R) => {
      for (const [sx, sz] of [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ]) {
        R.tube(
          null,
          [
            [sx * 1.0, 0.0, sz * 1.0],
            [sx * 0.82, 1.5, sz * 0.82],
            [sx * 0.62, 3.0, sz * 0.62],
          ],
          [0.13, 0.11, 0.1],
          5,
          C.ironDk,
        ); // a stilt
        R.box(null, 0.4, 0.12, 0.4, C.iron, { pos: [sx * 1.0, 0.06, sz * 1.0] });
      }
      for (const [x0, z0, x1, z1] of [
        [-0.82, -0.82, 0.82, -0.82],
        [0.82, -0.82, 0.82, 0.82],
        [0.82, 0.82, -0.82, 0.82],
        [-0.82, 0.82, -0.82, -0.82],
      ])
        R.tube(
          null,
          [
            [x0, 1.5, z0],
            [(x0 + x1) / 2, 1.5, (z0 + z1) / 2],
            [x1, 1.5, z1],
          ],
          0.045,
          4,
          C.iron,
        ); // the ring of braces
      R.tor(null, 0.9, 0.09, 3, 14, C.rust, { pos: [0, 3.0, 0], rot: [PI / 2, 0, 0] }); // the platform ring
      R.joint('tank', null, [0, 0, 0]);
      R.lathe(
        'tank',
        V2([
          [0.45, 3.0],
          [0.8, 3.18],
          [0.98, 3.6],
          [0.96, 4.0],
          [0.8, 4.28],
          [0.6, 4.4],
        ]),
        14,
        C.iron,
      ); // the tank
      R.tor('tank', 0.97, 0.055, 3, 16, C.copper, { pos: [0, 3.5, 0], rot: [PI / 2, 0, 0] });
      R.tor('tank', 0.95, 0.055, 3, 16, C.copper, { pos: [0, 3.98, 0], rot: [PI / 2, 0, 0] }); // copper bands
      for (let i = 0; i < 4; i++) {
        const a = i * 1.7 + 0.6;
        R.lump('tank', 0.26, 0, 0.16, i + 3, C.rust, { pos: [S(a) * 0.96, 3.45 + i * 0.2, K(a) * 0.96], scale: [1, 1.1, 0.4], rot: [0, a, 0] });
      } // rust bleeding through
      R.cyl('tank', 0.19, 0.19, 0.07, 10, C.copper, { pos: [0, 3.65, 0.98], rot: [PI / 2, 0, 0] });
      R.cyl('tank', 0.11, 0.11, 0.08, 8, C.ironDk, { pos: [0, 3.65, 1.02], rot: [PI / 2, 0, 0] }); // a gauge
      R.tube(
        'tank',
        [
          [0, 3.05, 0],
          [0.02, 2.3, 0.05],
          [0.0, 1.5, 0.1],
          [0, 0.95, 0.12],
        ],
        [0.2, 0.17, 0.15, 0.14],
        6,
        C.pipe,
      ); // the drain
      R.cone('tank', 0.34, 0.34, 8, C.copper, { pos: [0, 0.78, 0.12], rot: [PI, 0, 0] });
      R.sph('tank', 0.09, 5, 4, 'glow', { pos: [0, 0.52, 0.12], name: 'drip' }); // the spout, and the light of what hangs from it
      R.joint('dome', 'tank', [0, 4.38, 0]);
      R.lump('dome', 0.64, 1, 0.1, 6, C.dome, { scale: [1, 0.74, 1], name: 'domeMesh' }); // the membrane
      R.lump('dome', 0.3, 0, 0.16, 9, C.domeDk, { pos: [0.28, 0.08, 0.2], scale: [1, 0.7, 1] });
      R.lump('dome', 0.24, 0, 0.16, 12, C.slime, { pos: [-0.24, 0.1, -0.16], scale: [1, 0.7, 1] });
      R.tor('dome', 0.65, 0.06, 3, 16, C.copper, { pos: [0, -0.04, 0], rot: [PI / 2, 0, 0] }); // the clamp ring
      for (let i = 0; i < 4; i++) {
        // pipes over the shoulder to vents
        const a = (i * PI) / 2 + PI / 4;
        R.tube(
          'tank',
          [
            [S(a) * 0.9, 3.7, K(a) * 0.9],
            [S(a) * 1.06, 4.0, K(a) * 1.06],
            [S(a) * 0.9, 4.45, K(a) * 0.9],
            [S(a) * 0.6, 4.62, K(a) * 0.6],
          ],
          [0.075, 0.07, 0.065, 0.055],
          5,
          i % 2 ? C.copper : C.pipe,
        );
        R.sph('tank', 0.075, 5, 4, 'glow', { pos: [S(a) * 0.6, 4.66, K(a) * 0.6], name: 'vent' + i });
      }
      R.J.nvents = 4;
    },
    (p, J, R) => {
      const t = p.t,
        d = ease(clamp01(p.dead)),
        sw = p.swell ?? 0,
        br = S(t * 1.6);
      const sh = sw * 0.02 * S(t * 38); // the shudder of a vessel under pressure
      J.dome.scale.set(
        (1 + 0.02 * br + 0.5 * sw + sh) * (1 + 0.15 * d),
        (1 + 0.03 * br + 0.85 * sw) * (1 - 0.88 * d),
        (1 + 0.02 * br + 0.5 * sw - sh) * (1 + 0.15 * d),
      );
      J.dome.position.y = 4.38 - 0.12 * d;
      for (let i = 0; i < J.nvents; i++) J['vent' + i].scale.setScalar(d > 0.1 ? 0.001 : 0.5 + 0.3 * (0.5 + 0.5 * S(t * 2.2 + i * 1.3)) + 1.5 * sw);
      J.drip.scale.setScalar(d > 0.1 ? 0.001 : 0.8 + 0.3 * S(t * 3 + 1) + 1.2 * sw);
      J.tank.position.x = sh * 0.6;
      J.tank.position.y = -0.35 * d;
      J.tank.rotation.z = 0.06 * d;
    },
    { maxLift: 2 },
  );
}

// REED (Episode 3 Batch E: a bagpipe grown from the floor of the Throat, the Grand Cantor's shield node)
/**
 * a verdigris stone, a tall bronze chanter with ivory collars and finger holes, a bladder of pale hide laced with cord held aloft round its top and a
 * crook over it with a glowing mouth: a shepherd's staff that breathes. The bag swells and the pipe hums
 * (the glow flares when it is struck); killed, the bag empties and the pipe leans over. 3.4 m, thin below and round above: the opposite of the
 * Bulwark's low shell and of the Vat's barrel.
 */
export function reed(tex) {
  const C = cellsOf('reed');
  return makeCreature(
    tex,
    (R) => {
      R.cyl(null, 0.7, 0.78, 0.22, 10, C.stone, { pos: [0, 0.11, 0] });
      R.joint('pipes', null, [0, 0, 0]);
      R.cyl('pipes', 0.15, 0.2, 2.4, 8, C.bronze, { pos: [0, 1.4, 0] }); // the chanter
      for (const y of [0.55, 1.1, 1.65]) R.tor('pipes', 0.2, 0.045, 3, 10, C.bone, { pos: [0, y, 0], rot: [PI / 2, 0, 0] });
      for (let i = 0; i < 4; i++) R.sph('pipes', 0.055, 4, 3, C.mouth, { pos: [0, 0.6 + i * 0.28, 0.17] }); // finger holes
      R.joint('bag', 'pipes', [0, 2.62, 0]);
      R.lump('bag', 0.62, 1, 0.1, 5, C.flesh, { scale: [1, 0.92, 1] });
      R.lump('bag', 0.34, 0, 0.14, 8, C.fleshDk, { pos: [0.38, -0.1, 0.26], scale: [1, 0.9, 0.7] });
      for (let i = 0; i < 6; i++) {
        const a = i * 1.05 + 0.4;
        R.tube(
          'bag',
          [
            [S(a) * 0.4, 0.4, K(a) * 0.4],
            [S(a + 0.18) * 0.62, 0.0, K(a + 0.18) * 0.62],
            [S(a) * 0.4, -0.4, K(a) * 0.4],
          ],
          0.028,
          4,
          C.cord,
        );
      } // the lacing, zig-zag
      R.tube(
        'pipes',
        [
          [0, 3.1, 0],
          [0.22, 3.36, 0],
          [0.62, 3.4, 0],
          [0.9, 3.16, 0],
          [0.96, 2.86, 0],
        ],
        [0.11, 0.1, 0.09, 0.08, 0.07],
        5,
        C.bronzeDk,
      ); // the crook
      R.cone('pipes', 0.2, 0.34, 7, C.bronze, { pos: [0.96, 2.7, 0], rot: [PI, 0, 0] });
      R.sph('pipes', 0.075, 5, 4, 'glow', { pos: [0.96, 2.54, 0], name: 'mouthGlow' });
    },
    (p, J, R) => {
      const t = p.t,
        d = ease(clamp01(p.dead)),
        br = S(t * 1.4),
        fl = p.flash || 0;
      J.bag.scale.set((1 + 0.05 * br) * (1 + 0.2 * d), (1 - 0.06 * br) * (1 - 0.8 * d), (1 + 0.05 * br) * (1 + 0.2 * d));
      J.bag.position.y = 2.62 - 0.35 * d;
      J.pipes.rotation.z = 0.012 * S(t * 23) * (1 - d) + 0.5 * d;
      J.pipes.rotation.x = 0.004 * S(t * 31) * (1 - d); // they hum; dead, they lean over
      J.mouthGlow.scale.setScalar(d > 0.1 ? 0.001 : 1 + 0.3 * S(t * 4) + 1.6 * fl);
    },
    { maxLift: 2 },
  );
}

// GRAND CANTOR (Episode 3 Batch E: the Choir's voice, four legs and a horn the size of a doorway)
/**
 * a trumpet flare as a lathe profile, lip (r0) at y = 0 up to the throat (r1) at y = h, ascending in y so it faces outward; `k` > 1 flares it late
 */
const trumpet = (h, r0, r1, k, n) =>
  Array.from({ length: n + 1 }, (_, i) => new THREE.Vector2(Math.max(0.001, r1 + (r0 - r1) * Math.pow(1 - i / n, k)), (h * i) / n));
/**
 * a low heavy four-legged body of oxblood flesh under black chitin plates; a neck that rises and bends over it, ending in a great brass HORN (green
 * at the seams, its throat raw and red) that faces the player and takes the place of a face; a crest of seven ivory
 * organ pipes along the back; three bells slung under the belly and a tail with one more. Its pulse is the horn drawing breath: the body rears, the
 * horn lifts, the pipes light and the throat glows; the slam drops the horn on you. Dead, it folds onto its knees and
 * lets the horn down. Seen from the front it is a round brass mouth on four spread legs, from the side a long arch: nothing else is a horn.
 */
export function grandcantor(tex) {
  const C = cellsOf('grandcantor'),
    HL = 1.55,
    TILT = 0.6;
  return makeCreature(
    tex,
    (R) => {
      R.joint('body', null, [0, 2.5, 0]);
      for (const [n, x, z] of [
        ['legFA', -0.95, 1.05],
        ['legFB', 0.95, 1.05],
        ['legBA', -0.95, -1.05],
        ['legBB', 0.95, -1.05],
      ]) {
        // four legs, splayed
        R.limb('body', n, [x, -0.2, z], { a: 1.07, b: 1.07, r0: 0.24, r1: 0.19, r2: 0.15, cellA: C.leg, cellB: C.chitinDk, seg: 7 });
        R.box(n + 'M', 0.6, 0.14, 0.8, C.iron, { pos: [0, -1.12, 0.12] });
        R.J[n].rotation.z = -Math.sign(x) * 0.22;
      }
      R.lump('body', 1.0, 1, 0.1, 3, C.flesh, { scale: [1.0, 0.8, 1.7], name: 'torso' });
      // plates down the back
      for (let i = 0; i < 4; i++) R.lump('body', 0.55, 0, 0.12, 10 + i, C.chitin, { pos: [0, 0.55, -1.0 + i * 0.7], scale: [1.2, 0.45, 0.75] });
      for (let i = 0; i < 3; i++)
        // hoops round the belly
        R.tor('body', 0.76 + 0.06 * (i % 2), 0.05, 3, 14, C.bronzeDk, { pos: [0, 0, -0.85 + i * 0.85], rot: [0, PI / 2, 0], scale: [0.8, 0.8, 1] });
      // THE NECK AND THE HORN
      R.tube(
        'body',
        [
          [0, 0.1, 1.05],
          [0, 0.6, 1.25],
          [0, 1.2, 1.15],
          [0, 1.75, 0.95],
        ],
        [0.58, 0.48, 0.4, 0.34],
        7,
        C.fleshDk,
        { name: 'neck' },
      );
      for (const s of [-1, 1]) {
        R.sph('body', 0.1, 4, 3, C.iron, { pos: [s * 0.38, 1.0, 1.4] });
        R.sph('body', 0.05, 4, 3, 'glow', { pos: [s * 0.38, 1.0, 1.5] });
      } // two small eyes on the neck: the horn is the face
      R.joint('horn', 'body', [0, 1.75, 0.95], [-(PI / 2 + TILT), 0, 0]);
      const P = trumpet(HL, 1.2, 0.2, 2.0, 10),
        rAt = (y) => 0.2 + (1.2 - 0.2) * Math.pow(1 - y / HL, 2.0);
      R.lathe('horn', P, 14, C.horn, { pos: [0, -HL, 0], name: 'hornMesh' });
      R.lathe(
        'horn',
        P.map((v) => new THREE.Vector2(Math.max(0.001, v.x - 0.05), v.y)),
        14,
        C.hornIn,
        { pos: [0, -HL, 0], inside: true },
      ); // the throat: raw and ridged
      R.tor('horn', 1.2, 0.09, 4, 18, C.bronze, { pos: [0, -HL, 0], rot: [PI / 2, 0, 0] });
      for (const y of [0.4, 0.8, 1.2]) R.tor('horn', rAt(y) + 0.015, 0.045, 3, 14, C.trim, { pos: [0, y - HL, 0], rot: [PI / 2, 0, 0] });
      R.cyl('horn', 0.4, 0.2, 0.06, 10, 'glow', { pos: [0, 0.5 - HL, 0], name: 'plug' }); // the light deep in the throat
      R.J.hornEchoes = R.echo(R.J.hornMesh, 1, 0.1);
      // THE CREST: seven ivory and bronze organ pipes along the back, mouths lit
      const HS = [1.1, 1.5, 1.9, 2.2, 1.9, 1.5, 1.2];
      for (let i = 0; i < 7; i++) {
        const h = HS[i],
          z = -1.2 + i * 0.4;
        R.joint('pipe' + i, 'body', [0, 0.62, z], [-0.22, 0, 0]);
        R.cyl('pipe' + i, 0.09, 0.13, h, 6, i % 2 ? C.bronze : C.bone, { pos: [0, h / 2, 0] });
        R.cone('pipe' + i, 0.15, 0.12, 6, C.bronzeDk, { pos: [0, h + 0.04, 0], rot: [PI, 0, 0] });
        R.sph('pipe' + i, 0.075, 4, 3, 'glow', { pos: [0, h + 0.1, 0], name: 'pm' + i });
      }
      R.J.npipes = 7;
      // THE BELLS: three slung under the belly, one on the tail
      for (let i = 0; i < 3; i++) {
        R.joint('bb' + i, 'body', [(i - 1) * 0.45, -0.62, 0.5 - i * 0.2]);
        R.bell('bb' + i, 0.6, 0.27, C.bronze, C.bronzeDk, { pos: [0, -0.6, 0], seg: 6 });
      }
      R.tube(
        'body',
        [
          [0, 0.1, -1.7],
          [0, -0.1, -2.2],
          [0, -0.45, -2.55],
          [0, -0.9, -2.65],
        ],
        [0.3, 0.22, 0.16, 0.1],
        6,
        C.fleshDk,
        { name: 'tail' },
      );
      R.joint('tb', 'body', [0, -0.9, -2.65]);
      R.bell('tb', 0.5, 0.22, C.bronze, C.bronzeDk, { pos: [0, -0.5, 0], seg: 6 });
    },
    (p, J, R) => {
      const t = p.t,
        w = p.walk,
        ph = p.phase,
        a = p.attack,
        d = ease(clamp01(p.dead)),
        br = S(t * 1.1);
      const rear = a > 0 ? ease(clamp01(a / 0.55)) * (1 - ease(clamp01((a - 0.8) / 0.2))) : 0,
        slam = a > 0.55 ? ease(clamp01((a - 0.55) / 0.12)) * (1 - ease(clamp01((a - 0.7) / 0.3))) : 0;
      const sw = S(ph) * 0.5 * w;
      J.legFA.rotation.x = J.legBB.rotation.x = sw * (1 - d);
      J.legFB.rotation.x = J.legBA.rotation.x = -sw * (1 - d);
      for (const [n, s] of [
        ['legFAM', 1],
        ['legBBM', 1],
        ['legFBM', -1],
        ['legBAM', -1],
      ])
        J[n].rotation.x = (0.1 + Math.max(0, K(ph) * s) * 0.5 * w) * (1 - d) + 1.2 * d;
      J.body.position.y = 2.5 + Math.abs(S(ph)) * 0.06 * w + 0.025 * br - 1.0 * d;
      // dead: it goes over onto its side, legs out J.body.rotation.x = -0.2 * rear + 0.05 * S(ph) * w + 0.12 * slam; J.body.rotation.z = 0.04 * S(ph)
      // * w + 0.05 * d;
      J.rig.rotation.z = 1.3 * d;
      J.horn.rotation.x = -(PI / 2 + TILT) - 0.4 * rear + 0.85 * slam + 0.9 * d;
      J.plug.scale.setScalar(d > 0.1 ? 0.001 : 1 + 0.25 * S(t * 3.3) + 1.3 * rear);
      R.ring(J.hornEchoes, d > 0 ? 0 : rear);
      for (let i = 0; i < J.npipes; i++)
        J['pm' + i].scale.setScalar(d > 0.1 ? 0.001 : 0.5 + 0.3 * (0.5 + 0.5 * S(t * 1.8 + i)) + 1.2 * rear * (0.5 + 0.5 * S(t * 9 - i)));
      for (let i = 0; i < 3; i++) J['bb' + i].rotation.z = S(t * 1.7 + i * 2) * 0.12 * (1 - d) + 0.3 * S(ph + i) * w;
      J.tb.rotation.z = S(t * 1.3) * 0.15 * (1 - d) + 0.3 * S(ph * 0.5) * w;
      J.tb.rotation.x = 0.1 * S(t * 0.9);
    },
    { maxLift: 6 },
  );
}

// GATE WARDEN (Episode 4 Batch E: the Campaign One boss, an arch in the mouth of the Gate)
/**
 * A tall stilted arch of ivory bone standing in two great brass bells on stone plinths, plated in white bell-chitin and hooped in brass, with a RING
 * OF LIGHT standing behind it (a ring is nothing else's silhouette) and one great EYE hanging from the keystone in a
 * socket with a lid. Two long arms hang in front of the legs and end in bells for fists; two small bells hang inside the arch; a crest of bone spines
 * crowns it. The eye is the sweep: the lid lifts through the tell and the eye turns after the beam (`p.sweep`: 0 none,
 * 0..1 the tell, 1..2 the beam; `p.aim`: the beam's angle relative to the Warden's own). The pulse is the arms going up and the ring flaring; the
 * slam brings the fists down. Dead, the arch goes over forward, the ring out. It never walks.
 */
export function gatewarden(tex) {
  const C = cellsOf('gatewarden'),
    A = 1.55,
    YS = 4.45,
    LEG = 5,
    ARC = 9,
    YB = 0.8;
  const pts = [],
    rad = [];
  for (let i = 0; i <= LEG; i++) {
    pts.push([-A, YB + ((YS - YB) * i) / LEG, 0]);
    rad.push(0.42 - (0.04 * i) / LEG);
  }
  for (let i = 1; i < ARC; i++) {
    const th = PI - (PI * i) / ARC;
    pts.push([A * K(th), YS + A * S(th), 0]);
    rad.push(0.38 - 0.02 * S(th));
  }
  for (let i = LEG; i >= 0; i--) {
    pts.push([A, YB + ((YS - YB) * i) / LEG, 0]);
    rad.push(0.42 - (0.04 * i) / LEG);
  }
  return makeCreature(
    tex,
    (R) => {
      for (const s of [-1, 1]) {
        R.box(null, 1.7, 0.26, 1.5, C.stone, { pos: [s * A, 0.13, 0] });
        R.bell(null, 1.1, 0.64, C.bronze, C.bronzeDk, { pos: [s * A, 0.24, 0], seg: 8 }); // each leg stands in a great bell
        R.tor(null, 0.64, 0.05, 3, 10, C.trim, { pos: [s * A, 0.3, 0], rot: [PI / 2, 0, 0] });
        for (let i = 0; i < 3; i++)
          // plates of bell-chitin up the leg
          R.lump(null, 0.3, 0, 0.12, 4 + i + (s > 0 ? 3 : 0), C.chitin, { pos: [s * A, 1.7 + i * 1.05, 0.26 - 0.06 * i], scale: [0.95, 1.45, 0.7] });
        for (const y of [1.45, 2.65, 3.85]) R.tor(null, 0.44, 0.06, 3, 8, C.bronze, { pos: [s * A, y, 0], rot: [PI / 2, 0, 0] });
      }
      R.tube(null, pts, rad, 7, C.bone, { name: 'arch' });
      for (let i = 0; i < 5; i++) {
        const th = PI * (0.12 + 0.19 * i);
        R.lump(null, 0.26, 0, 0.12, 12 + i, C.chitin, { pos: [A * K(th), YS + A * S(th) + 0.02, 0.2], scale: [0.9, 0.8, 0.7] });
      } // and plates along the curve
      R.box(null, 0.8, 0.62, 0.95, C.stone, { pos: [0, YS + A + 0.2, 0] });
      R.tor(null, 0.42, 0.05, 3, 8, C.trim, { pos: [0, YS + A + 0.2, 0.48], rot: [0, 0, 0], scale: [1, 0.7, 1] });
      for (const [x, tilt, h] of [
        [0, 0, 0.62],
        [-0.38, 0.45, 0.46],
        [0.38, -0.45, 0.46],
        [-0.7, 0.85, 0.34],
        [0.7, -0.85, 0.34],
      ])
        R.cone(null, 0.09, h, 5, C.bone, { pos: [x, YS + A + 0.5 + h / 2 - 0.18 * Math.abs(x), 0], rot: [0, 0, tilt] }); // the crest
      // THE RING OF LIGHT, behind: a halo of teal light with beads travelling round it
      R.joint('ring', null, [0, 3.85, -0.95]);
      R.tor('ring', 2.05, 0.09, 5, 28, 'glow', { name: 'halo' });
      R.tor('ring', 2.05, 0.05, 3, 20, C.iron, { pos: [0, 0, -0.1] });
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * PI * 2;
        R.sph('ring', 0.15, 4, 3, 'glow', { pos: [S(a) * 2.05, K(a) * 2.05, 0.02], name: 'bead' + i });
      }
      // THE EYE, hung from the keystone by a thick cord, in a socket with a lid
      R.tube(
        null,
        [
          [0, YS + A - 0.1, 0.02],
          [0, YS + A - 0.7, 0.06],
          [0, YS + 0.1, 0.1],
        ],
        0.16,
        6,
        C.boneDk,
      );
      R.joint('eyeG', null, [0, 3.7, 0.1]);
      R.sph('eyeG', 0.58, 10, 7, C.bone);
      R.sph('eyeG', 0.27, 8, 6, 'glow', { pos: [0, 0, 0.42], name: 'iris' });
      R.box('eyeG', 0.06, 0.42, 0.05, C.iron, { pos: [0, 0, 0.7], name: 'slit' });
      // the socket: a bowl under the eye
      R.prim('eyeG', new THREE.SphereGeometry(0.66, 10, 4, 0, PI * 2, 0, PI / 2), C.chitinDk, { rot: [PI, 0, 0] });
      R.joint('lid', 'eyeG', [0, 0, 0]);
      R.prim('lid', new THREE.SphereGeometry(0.66, 10, 4, 0, PI * 2, 0, PI / 2), C.chitin); // the lid: a dome that lifts back
      R.tor('lid', 0.5, 0.05, 3, 10, C.trim, { pos: [0, 0.3, 0.3], rot: [0.9, 0, 0], scale: [1, 0.7, 1] });
      // two small bells inside the arch
      for (const s of [-1, 1]) {
        R.joint('hb' + (s > 0 ? 'B' : 'A'), null, [s * 0.95, 5.2, 0]);
        R.bell('hb' + (s > 0 ? 'B' : 'A'), 0.7, 0.27, C.bronze, C.bronzeDk, { pos: [0, -0.7, 0], seg: 7 });
      }
      // THE ARMS: long, in front of the legs, bells for fists
      for (const [n, s] of [
        ['armA', -1],
        ['armB', 1],
      ]) {
        R.limb(null, n, [s * (A + 0.05), 3.9, 0.66], { a: 1.4, b: 1.5, r0: 0.23, r1: 0.19, r2: 0.15, cellA: C.boneDk, cellB: C.bone, seg: 6 });
        R.lump(n, 0.3, 0, 0.12, 20 + s, C.chitinDk, { pos: [0, 0.05, 0], scale: [1.1, 0.9, 1] });
        R.bell(n + 'M', 0.62, 0.3, C.bronze, C.bronzeDk, { pos: [0, -1.5 - 0.62, 0], seg: 6 });
        R.tor(n + 'M', 0.3, 0.04, 3, 8, C.trim, { pos: [0, -1.5 - 0.6, 0], rot: [PI / 2, 0, 0] });
      }
    },
    (p, J, R) => {
      const t = p.t,
        d = ease(clamp01(p.dead)),
        a = p.attack,
        sw = p.sweep || 0,
        fl = p.flash || 0,
        awake = p.awake !== false;
      const rear = a > 0 ? ease(clamp01(a / 0.55)) * (1 - ease(clamp01((a - 0.8) / 0.2))) : 0,
        slam = a > 0.55 ? ease(clamp01((a - 0.55) / 0.12)) * (1 - ease(clamp01((a - 0.7) / 0.3))) : 0;
      const open = d > 0 ? 0 : sw > 0 ? ease(clamp01(sw / 0.55)) : awake ? 0.22 + 0.06 * S(t * 0.9) : 0;
      J.lid.rotation.x = -open * 1.3;
      J.eyeG.rotation.y = sw > 1 ? Math.max(-1.3, Math.min(1.3, p.aim || 0)) : (sw > 0 ? (p.aim || 0) * ease(clamp01(sw)) * 0.9 : 0.1 * S(t * 0.6)) * (1 - d);
      J.iris.scale.setScalar(d > 0.05 || open < 0.12 ? 0.001 : (0.55 + 0.45 * open) * (1 + 0.1 * S(t * 3) + 0.9 * fl + (sw > 1 ? 0.35 : 0)));
      J.slit.scale.set(1, open < 0.12 || d > 0.05 ? 0.001 : 1, 1);
      J.armA.rotation.x = -2.4 * rear + 1.95 * slam + 0.04 * S(t * 0.8) - 0.1 * d + 0.5 * d;
      J.armB.rotation.x = -2.4 * rear + 1.95 * slam + 0.04 * S(t * 0.8 + 1) - 0.1 * d + 0.5 * d;
      J.armA.rotation.z = 0.12 * rear + 0.06 * S(t * 0.7);
      J.armB.rotation.z = -0.12 * rear - 0.06 * S(t * 0.7 + 1);
      J.armAM.rotation.x = -0.5 * rear - 0.1 * S(t * 1.1);
      J.armBM.rotation.x = -0.5 * rear - 0.1 * S(t * 1.1 + 1);
      J.hbA.rotation.z = S(t * 1.5) * 0.1 * (1 - d) + 0.2 * rear * S(t * 9);
      J.hbB.rotation.z = S(t * 1.3 + 2) * 0.1 * (1 - d) - 0.2 * rear * S(t * 9 + 1);
      J.ring.rotation.z = t * (0.35 + 0.9 * rear + 0.5 * Math.min(1, sw));
      J.ring.scale.setScalar(d > 0.1 ? 0.001 : 1 + 0.03 * S(t * 2) + 0.14 * rear + 0.05 * Math.min(1, sw));
      for (let i = 0; i < 8; i++) J['bead' + i].scale.setScalar(d > 0.1 ? 0.001 : 0.7 + 0.5 * (0.5 + 0.5 * S(t * 3 - i)) + 1.0 * rear);
      J.halo.scale.setScalar(d > 0.1 ? 0.001 : 1);
      J.rig.rotation.x = 0.08 * slam + 1.5 * d;
      J.rig.position.z = 0.15 * slam; // it leans into the blow; dead, the arch goes over forward
    },
    { maxLift: 8 },
  );
}

// SEAL (a seal on the Warden's arch; a node: an ARMILLARY, three crossed rings of old brass round a diamond of light, on a bone post and a stone
// plinth)
export function seal(tex) {
  const C = cellsOf('seal');
  return makeCreature(
    tex,
    (R) => {
      R.cyl(null, 0.42, 0.5, 0.2, 8, C.stone, { pos: [0, 0.1, 0] });
      R.cyl(null, 0.1, 0.17, 0.5, 6, C.bone, { pos: [0, 0.45, 0] });
      R.tor(null, 0.17, 0.04, 3, 8, C.bronzeDk, { pos: [0, 0.68, 0], rot: [PI / 2, 0, 0] });
      R.joint('gem', null, [0, 1.56, 0]);
      R.prim('gem', new THREE.OctahedronGeometry(0.3, 0), 'glow', { scale: [1, 1.5, 1], name: 'core' });
      // three vertical rings, a third of a turn apart: round from every side
      for (let i = 0; i < 3; i++) R.tor('gem', 0.95, 0.09, 3, 20, i === 0 ? C.trim : C.bronze, { rot: [0, (i * PI) / 3, 0] });
      R.tor('gem', 0.95, 0.07, 3, 20, C.bronzeDk, { rot: [PI / 2, 0, 0] }); // and the equator
    },
    (p, J, R) => {
      const t = p.t,
        d = ease(clamp01(p.dead));
      J.gem.position.y = 1.56 + 0.05 * S(t * 1.6) * (1 - d) - 0.8 * d;
      J.gem.rotation.y = t * 0.5;
      J.gem.rotation.z = 0.9 * d;
      J.gem.scale.setScalar(1 - 0.55 * d); // dead: the rings fold in as the cage drops
      J.core.scale.set(1, 1.5, 1).multiplyScalar(d > 0.1 ? 0.001 : 1 + 0.1 * S(t * 3) + 0.8 * (p.flash || 0));
      J.rig.rotation.z = 1.5 * d;
    },
  );
}

// VAEL CIVILIAN
/**
 * a tall, thin person of milk-glass: bird-hocked legs, a spindle of a torso, long arms folded over the belly, crystal grown from the shoulders and
 * along the spine, a belt of undyed cord, a narrow head with gold eyes, and a
 * FAN-FRILL of ribs and amber membrane behind the head that stands open while it is calm and folds shut when it is afraid (`p.afraid`): the widest
 * thing about it is at head height, which no coat-wearer's outline has, and the
 * fold is the fear tell. Warm and pale where the hostile Vael are bronze and oxblood; gold eyes where theirs are teal. 2.1 m, no weapon, hands empty.
 */
export function vaelfolk(tex) {
  const C = cellsOf('vaelfolk');
  return makeCreature(
    tex,
    (R) => {
      R.joint('hips', null, [0, 0.96, 0]);
      for (const [n, s] of [
        ['legA', -1],
        ['legB', 1],
      ]) {
        // long legs, the knee turned the bird's way
        R.joint(n, 'hips', [s * 0.12, 0, 0]);
        R.cyl(n, 0.07, 0.055, 0.5, 6, C.skin, { pos: [0, -0.25, 0] });
        R.joint(n + 'M', n, [0, -0.5, 0]);
        R.cyl(n + 'M', 0.05, 0.034, 0.5, 6, C.skinDk, { pos: [0, -0.25, 0] });
        R.box(n + 'M', 0.1, 0.04, 0.34, C.skinDk, { pos: [0, -0.48, 0.1] });
      }
      R.joint('spine', 'hips', [0, 0.04, 0]);
      R.lathe(
        'spine',
        V2([
          [0.05, 0],
          [0.1, 0.1],
          [0.13, 0.34],
          [0.15, 0.52],
          [0.11, 0.63],
          [0.05, 0.69],
        ]),
        8,
        C.skin,
        { scale: [1, 1, 0.68] },
      ); // the spindle of the torso
      for (let i = 0; i < 6; i++)
        // the ridge of crystal down the back
        R.cone('spine', 0.05 - i * 0.004, 0.2 + (i % 2) * 0.1, 4, i % 2 ? C.crystalDk : C.crystal, { pos: [0, 0.1 + i * 0.095, -0.11], rot: [-0.9, 0, 0] });
      for (const s of [-1, 1])
        for (const [dx, h, lean] of [
          [0.2, 0.34, 0.5],
          [0.27, 0.24, 0.9],
          [0.14, 0.42, 0.2],
        ])
          // crystal grown from each shoulder
          R.cone('spine', 0.045, h, 4, dx > 0.2 ? C.crystalDk : C.crystal, { pos: [s * dx, 0.66 + h * 0.4, -0.02], rot: [0, 0, -s * lean] });
      const strips = 7;
      for (let i = 0; i < strips; i++) {
        // the belt of cord: strands hanging to the knee
        const a = (i / strips) * PI * 2 + 0.2,
          len = 0.34 + 0.1 * ((i * 5) % 3);
        R.joint('cord' + i, 'hips', [S(a) * 0.16, 0.02, K(a) * 0.11], [0, a, 0]);
        R.rag('cord' + i, 0.05, len, 0.03, 0.4, C.cord, { pos: [0, -len / 2, 0] });
      }
      for (const [n, s] of [
        ['armA', -1],
        ['armB', 1],
      ]) {
        R.limb('spine', n, [s * 0.19, 0.62, 0], { a: 0.45, b: 0.5, r0: 0.045, r1: 0.04, r2: 0.03, cellA: C.skin, cellB: C.skinDk, seg: 6 });
        for (const d of [-1, 0, 1]) R.cone(n + 'M', 0.014, 0.17, 4, C.rib, { pos: [d * 0.03, -0.55, 0.01], rot: [PI, 0, 0] }); // three long fingers
      }
      R.joint('neck', 'spine', [0, 0.68, 0.02]);
      R.cyl('neck', 0.04, 0.05, 0.2, 6, C.skin, { pos: [0, 0.085, 0] });
      R.joint('head', 'neck', [0, 0.19, 0.03]);
      R.lump('head', 0.11, 1, 0.06, 4, C.skin, { pos: [0, 0.12, 0.02], scale: [0.78, 1.4, 0.95] }); // a long narrow head
      for (const s of [-1, 1]) R.sph('head', 0.032, 5, 4, C.eye, { pos: [s * 0.058, 0.17, 0.102] });
      R.box('head', 0.065, 0.014, 0.02, C.mouth, { pos: [0, 0.04, 0.108] });
      R.joint('frill', 'head', [0, 0.1, -0.07], [-0.16, 0, 0]); // the fan: a half disc of membrane and seven ribs, leaning back
      R.prim('frill', new THREE.CylinderGeometry(0.35, 0.35, 0.014, 16, 1, false, PI / 2, PI), C.frill, { rot: [PI / 2, 0, 0], name: 'fan' });
      for (let i = 0; i < 7; i++) {
        const a = -1.3 + i * (2.6 / 6);
        R.cone('frill', 0.013, 0.4, 3, C.rib, { pos: [S(a) * 0.2, K(a) * 0.2, 0.01], rot: [0, 0, -a] });
      }
      R.tor('frill', 0.35, 0.011, 3, 14, C.rib, { rot: [0, 0, 0] });
    },
    (p, J, R) => {
      const t = p.t,
        w = p.walk,
        ph = p.phase,
        d = ease(clamp01(p.dead)),
        fear = p.afraid ? 1 : 0,
        run = clamp01((w - 0.35) / 0.55),
        swing = S(ph) * (0.35 + 0.5 * run) * w;
      J.legA.rotation.x = -0.28 + swing;
      J.legB.rotation.x = -0.28 - swing;
      J.legAM.rotation.x = 0.7 + Math.max(0, K(ph)) * 0.7 * w;
      J.legBM.rotation.x = 0.7 + Math.max(0, -K(ph)) * 0.7 * w;
      J.hips.position.y = 0.96 - 0.02 + Math.abs(S(ph)) * 0.04 * w - 0.6 * d;
      J.spine.rotation.x = 0.1 + 0.2 * run + S(t * 1.1) * 0.02;
      J.spine.rotation.y = -S(ph) * 0.1 * w;
      const calmA = -0.18,
        calmB = -0.95,
        flA = -S(ph) * 0.9 * w - 0.25,
        flB = -0.5 - Math.max(0, S(ph + 1)) * 0.5 * w; // calm: the hands folded over the belly; running: the arms pump
      J.armA.rotation.x = calmA + (flA - calmA) * run;
      J.armB.rotation.x = calmA + (-flA - 0.5 - calmA) * run;
      J.armA.rotation.z = -0.66 + 0.54 * run - S(t * 0.9) * 0.05 * (1 - run);
      // calm: the arms held out from the body, hands open (a person with nothing to hide); running: tucked in
      J.armB.rotation.z = 0.66 - 0.54 * run + S(t * 0.9 + 1.7) * 0.05 * (1 - run);
      J.armAM.rotation.x = calmB + (flB - calmB) * run;
      J.armBM.rotation.x = calmB + (flB - calmB) * run;
      J.neck.rotation.x = 0.05 + 0.15 * fear;
      J.head.rotation.x = 0.1 - 0.2 * fear + S(t * 0.8) * 0.03;
      J.head.rotation.z = S(t * 0.6) * 0.05;
      const open = (1 - 0.8 * fear) * (1 - 0.5 * d) + 0.025 * S(t * 2.2) * (1 - fear); // the fan stands open, breathing, and folds when it is afraid
      J.frill.scale.set(Math.max(0.1, open), 1 - 0.1 * fear, 1);
      J.frill.rotation.x = -0.16 - 0.45 * fear + 0.5 * d;
      for (let i = 0; J['cord' + i]; i++) J['cord' + i].rotation.x = S(t * 1.5 + i * 1.3) * 0.08 + 0.4 * w * S(ph + i);
      J.rig.rotation.x = -d * 1.45 + (p.dead > 0.85 ? S((p.dead - 0.85) * 40) * 0.02 : 0);
    },
  );
}

// ZEALOT
/**
 * A tall hooded Vael in tempered bronze: broad round pauldrons, a plate cuirass, a skirt of black-iron lames, a bone blade swept back from the hood,
 * and a LONG lance held across the body, tip forward and up, with a small
 * bell below the blade. The lance is the silhouette (no other creature carries a diagonal that long) and the tell: it is drawn back and the tip dips
 * on the windup, thrust out level on the blow, and held out flat on the lunge.
 */
export function zealot(tex) {
  const C = cellsOf('zealot');
  return makeCreature(
    tex,
    (R) => {
      R.joint('hips', null, [0, 0.86, 0]);
      legs(R, 'hips', 0.15, { a: 0.43, b: 0.43, r0: 0.11, r1: 0.09, r2: 0.065, cellA: C.plate, cellB: C.plateDk, seg: 7, fw: 0.15, fh: 0.1, fl: 0.36 }, C.iron);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * PI * 2 + 0.2;
        R.joint('lame' + i, 'hips', [S(a) * 0.22, 0.02, K(a) * 0.16], [0, a, 0]);
        R.joint('lamef' + i, 'lame' + i, [0, 0, 0], [-0.45, 0, 0]);
        R.box('lamef' + i, 0.26, 0.56, 0.035, i % 2 ? C.plate : C.plateDk, { pos: [0, -0.28, 0] });
      } // a skirt of lames that flares to the hem: an A of plate, which no coat-wearer's outline is
      R.joint('spine', 'hips', [0, 0.05, 0]);
      R.cyl('spine', 0.2, 0.25, 0.86, 9, C.plate, { pos: [0, 0.43, 0], scale: [1, 1, 0.7] });
      R.tor('spine', 0.24, 0.04, 4, 12, C.bronzeDk, { pos: [0, 0.02, 0], rot: [PI / 2, 0, 0] });
      R.box('spine', 0.1, 0.62, 0.05, C.plateDk, { pos: [0, 0.42, 0.18] });
      for (const s of [-1, 1]) {
        R.lump('spine', 0.27, 1, 0.1, s + 8, C.bronze, { pos: [s * 0.4, 0.78, 0], scale: [1.15, 0.78, 1.1] });
        R.tor('spine', 0.24, 0.03, 4, 12, C.bronzeDk, { pos: [s * 0.4, 0.7, 0], rot: [PI / 2, 0, s * 0.18] });
        R.cone('spine', 0.05, 0.22, 4, C.bone, { pos: [s * 0.44, 0.98, 0], rot: [0, 0, -s * 0.4] });
      }
      for (const [n, s] of [
        ['armA', -1],
        ['armB', 1],
      ]) {
        R.limb('spine', n, [s * 0.4, 0.72, 0], { a: 0.34, b: 0.36, r0: 0.072, r1: 0.06, r2: 0.05, cellA: C.plate, cellB: C.plateDk });
        R.lump(n + 'M', 0.07, 0, 0.12, 5, C.iron, { pos: [0, -0.4, 0], scale: [1, 1.3, 0.9] });
      }
      head(R, C, { neckAt: [0, 0.86, 0.02], r: 0.14, tall: 1.2, neck: 0.1, cell: C.skin, eyes: 'both' });
      R.cone('head', 0.19, 0.34, 8, C.hood, { pos: [0, 0.17, -0.05], rot: [0.28, 0, 0] });
      R.cone('head', 0.04, 0.32, 4, C.bone, { pos: [0, 0.3, -0.2], rot: [-1.1, 0, 0] });
      R.tor('head', 0.17, 0.022, 4, 10, C.bronze, { pos: [0, 0.1, 0], rot: [PI / 2, 0, 0] });
      R.cone('spine', 0.18, 0.46, 6, C.hoodDk, { pos: [0, 0.78, -0.17], rot: [0.5, 0, 0] }); // the cowl falling over the back
      // THE LANCE: held across the body at the chest; local +y is the shaft, rotated forward so the tip rides up and out in front
      R.joint('lanceY', 'spine', [0.44, 0.2, 0.2], [0, 0, 0]);
      R.joint('lance', 'lanceY', [0, 0, 0], [1.3, 0, 0]);
      R.cyl('lance', 0.028, 0.034, 1.8, 5, C.bone, { pos: [0, 0.1, 0] });
      for (const y of [0.1]) R.cyl('lance', 0.04, 0.04, 0.07, 5, C.cord, { pos: [0, y, 0] }); // the binding where the hands go
      R.cone('lance', 0.055, 0.28, 4, C.iron, { pos: [0, 1.14, 0] });
      R.tor('lance', 0.05, 0.015, 4, 8, C.bronze, { pos: [0, 1.0, 0], rot: [PI / 2, 0, 0] });
      R.joint('lbell', 'lance', [0, 0.92, 0.0]);
      R.bell('lbell', 0.16, 0.08, C.bronze, C.bronzeDk, { pos: [0, -0.16, 0.06], name: 'lbellMesh', seg: 5 });
      R.sph('lbell', 0.03, 5, 4, 'glow', { pos: [0, -0.15, 0.06], name: 'lclapper' });
    },
    (p, J, R) => {
      const t = p.t,
        lu = p.lunge,
        cr = Math.max(0, -lu),
        ex = Math.max(0, lu),
        h = humanoidPose(p, J, { stoop: 0.12, lean: 0.0, headX: 0.2, headZ: 0.0, jawOpen: 0.1, hipY: 0.86, stride: 0.55 });
      const raise = h.raise * (1 - h.slam),
        slam = h.slam * (1 - h.rec),
        draw = Math.max(raise, cr); // drawn back: the tell (a thrust's windup or a lunge's crouch)
      const carry = p.awake ? 1 : 0,
        eng = Math.max(carry, draw, slam, ex),
        dd = h.d; // asleep, the lance stands upright at its side (a guard at rest); awake it is carried forward and up
      J.spine.rotation.x += 0.18 * ex + 0.1 * slam - 0.1 * draw;
      J.hips.position.y -= 0.12 * cr;
      const splay = 0.58 * (1 - 0.6 * Math.min(1, p.walk));
      J.legA.rotation.z = -splay;
      J.legB.rotation.z = splay; // a planted, wide stance: an A of legs under the skirt (no robe or coat hides its legs)
      const pitch = Math.min(1.55, 0.08 + 0.92 * carry + 0.3 * draw + 0.25 * slam + 0.15 * ex + 0.04 * S(t * 1.1));
      J.lance.rotation.x = pitch * (1 - dd);
      J.lanceY.rotation.y = -0.5 * carry * (1 - 0.9 * Math.max(draw, slam, ex)) * (1 - dd);
      J.lanceY.position.set(0.44 * (1 - eng), 0.2 + 0.3 * eng - 0.06 * draw, 0.2 + (-0.38 * draw + 0.8 * slam + 0.55 * ex) * (1 - dd));
      const reach = 0.5 * slam + 0.3 * ex - 0.25 * draw,
        L = (lo, hi) => lo + (hi - lo) * eng; // the hands go where the lance goes
      J.armA.rotation.x = L(-0.15, -0.95 - reach);
      J.armA.rotation.z = L(-0.14, -0.1 + 0.25 * draw);
      J.armAM.rotation.x = L(-0.3, -0.75 + 0.5 * slam);
      J.armB.rotation.x = L(-0.45, -1.15 - reach);
      J.armB.rotation.z = L(0.12, 0.08);
      J.armBM.rotation.x = L(-0.6, -0.55 + 0.4 * slam);
      J.lbell.rotation.x = S(t * 5.3 + p.phase) * (p.awake ? 0.18 + 0.2 * p.walk : 0.02) - 0.5 * slam;
      J.lclapper.scale.setScalar(1 + 0.3 * draw + 0.8 * slam);
      for (let i = 0; J['lamef' + i]; i++) J['lamef' + i].rotation.x = -0.45 + S(t * 1.4 + i * 1.1) * 0.04 + 0.28 * p.walk * S(p.phase + i * 0.4);
    },
  );
}

// MARKSMAN
/**
 * A tall, slim Songkeeper in a lichen-grey cloak: a short mantle over the shoulders, one black-iron pauldron on the rifle side, legs showing (no coat
 * to the floor), a monocle lens, and a long bone-white REED-RIFLE bound in brass with a flared muzzle. The rifle is the silhouette (a straight line
 * longer than the body is wide) and the tell: carried across the body when awake, laid to the shoulder when it takes aim, and the amber lens at the
 * muzzle swells with `p.snipe` (0..1 over the whole tell).
 */
export function marksman(tex) {
  const C = cellsOf('marksman');
  return makeCreature(
    tex,
    (R) => {
      R.joint('hips', null, [0, 1.1, 0]);
      legs(
        R,
        'hips',
        0.13,
        { a: 0.55, b: 0.55, r0: 0.1, r1: 0.08, r2: 0.06, cellA: C.cloakDk, cellB: C.cloakDk, seg: 7, fw: 0.13, fh: 0.09, fl: 0.34 },
        C.iron,
      );
      R.joint('spine', 'hips', [0, 0.05, 0]);
      R.cyl('spine', 0.13, 0.17, 0.8, 8, C.cloakDk, { pos: [0, 0.4, 0], scale: [1, 1, 0.7] });
      R.tor('spine', 0.2, 0.035, 4, 12, C.cord, { pos: [0, 0.03, 0], rot: [PI / 2, 0, 0] });
      R.pleat(
        'spine',
        V2([
          [0.12, 0.94],
          [0.26, 0.86],
          [0.38, 0.62],
          [0.46, 0.34],
          [0.5, 0.12],
        ]),
        14,
        6,
        0.05,
        C.cloak,
        { pos: [0, 0, -0.02], scale: [1, 1, 0.9] },
      ); // the mantle: shoulders to the ribs, ragged
      R.lump('spine', 0.2, 1, 0.1, 5, C.plate, { pos: [0.3, 0.86, 0], scale: [1.1, 0.7, 1] }); // one pauldron, on the rifle side
      R.box('spine', 0.12, 0.5, 0.05, C.cloakDk, { pos: [0, 0.4, 0.15] });
      for (const [n, s] of [
        ['armA', -1],
        ['armB', 1],
      ]) {
        R.limb('spine', n, [s * 0.3, 0.8, 0], { a: 0.32, b: 0.34, r0: 0.065, r1: 0.055, r2: 0.046, cellA: C.cloak, cellB: C.skin });
        hand(R, C, n, { len: 0.38, finger: 0.14 });
      }
      head(R, C, { neckAt: [0, 0.88, 0.02], r: 0.14, tall: 1.2, neck: 0.14, eyes: 'one' });
      R.cyl('head', 0.4, 0.4, 0.025, 12, C.reed, { pos: [0, 0.2, 0] });
      R.cyl('head', 0.15, 0.2, 0.12, 8, C.reedDk, { pos: [0, 0.27, 0] });
      // a flat reed hat: a wide brim that no other creature wears
      R.tor('head', 0.2, 0.02, 4, 12, C.cord, { pos: [0, 0.22, 0], rot: [PI / 2, 0, 0] });
      R.tor('head', 0.07, 0.012, 4, 10, C.brass, { pos: [0.06, 0.1, 0.13] });
      R.cyl('head', 0.003, 0.003, 0.2, 3, C.brass, { pos: [0.14, 0.0, 0.12], rot: [0, 0, 0.5] }); // the monocle and its chain
      R.cone('spine', 0.17, 0.4, 6, C.cloakDk, { pos: [0, 0.74, -0.17], rot: [0.5, 0, 0] });
      // THE REED-RIFLE: held at the right hip; local +y is the barrel, rotated forward so the muzzle rides out in front
      R.joint('rifleY', 'spine', [0.32, 0.35, 0.18], [0, 0, 0]);
      R.joint('rifle', 'rifleY', [0, 0, 0], [0.4, 0, 0]);
      R.cyl('rifle', 0.026, 0.034, 1.1, 6, C.reed, { pos: [0, 0.25, 0] });
      for (const y of [-0.15, 0.2, 0.55, 0.78]) R.tor('rifle', 0.043, 0.012, 4, 8, C.brass, { pos: [0, y, 0], rot: [PI / 2, 0, 0] });
      R.box('rifle', 0.07, 0.3, 0.11, C.reedDk, { pos: [0, -0.3, 0] }); // the stock
      R.bell('rifle', 0.16, 0.08, C.brass, C.reedDk, { pos: [0, 0.88, 0], rot: [PI, 0, 0], name: 'muzzle', seg: 6 });
      R.sph('rifle', 0.04, 5, 4, 'glow', { pos: [0, 0.97, 0], name: 'lens' });
    },
    (p, J, R) => {
      const t = p.t,
        sn = p.snipe ?? 0,
        carry = p.awake ? 1 : 0,
        aim = Math.min(1, sn * 4),
        h = humanoidPose(p, J, { stoop: 0.06, lean: 0, headX: 0.22, headZ: 0, jawOpen: 0.08, hipY: 1.1, stride: 0.6 }),
        dd = h.d;
      const splay = 0.4 * (1 - 0.6 * Math.min(1, p.walk));
      J.legA.rotation.z = -splay;
      J.legB.rotation.z = splay; // a planted stance for the shot
      J.spine.rotation.x -= 0.1 * aim;
      J.spine.rotation.y += 0.25 * aim;
      // at rest the rifle is a YOKE across the shoulders (a T no other creature has); awake it comes down and forward, aimed it is at the shoulder
      const yk = (1 - carry) * (1 - aim);
      J.rifle.rotation.x = ((0.3 + 0.6 * carry + 0.7 * aim) * (1 - yk) + 0.05 * yk + 0.03 * S(t * 1.1)) * (1 - dd + dd * 0.4);
      J.rifleY.rotation.y = -0.45 * carry * (1 - aim) * (1 - dd);
      J.rifleY.rotation.z = (PI / 2) * yk * (1 - dd);
      J.rifleY.position.set(
        (0.32 - 0.22 * aim) * (1 - yk) + 0.28 * yk,
        (0.35 + 0.5 * aim + 0.05 * carry) * (1 - yk) + 0.86 * yk,
        (0.18 + 0.3 * aim) * (1 - yk) - 0.14 * yk,
      );
      const eng = Math.max(carry * 0.6, aim),
        L = (lo, hi) => lo + (hi - lo) * eng;
      J.armA.rotation.x = L(-0.15, -1.15);
      J.armA.rotation.z = L(-0.1, -0.05);
      J.armAM.rotation.x = L(-0.3, -0.7);
      J.armB.rotation.x = L(-0.45, -1.3 + 0.1 * S(t * 3) * (1 - aim));
      J.armB.rotation.z = L(0.1, 0.08);
      J.armBM.rotation.x = L(-0.6, -0.9);
      J.head.rotation.x -= 0.18 * aim;
      J.head.rotation.y = -0.28 * aim; // cheek to the stock
      J.lens.scale.setScalar(0.5 + 3.2 * sn + 0.25 * S(t * 9) * aim);
    },
  );
}

// MENDER
/**
 * A small pale hooded Vael, a metre and a half at most, wrapped in milk-white bandage stitched with amber, a big round head with two lit eyes, one
 * thin arm holding up a hooked staff with a lantern of amber glass. The lantern is the tell: it swells and the free hand reaches toward the one it
 * mends when `p.heal` is 1.
 */
export function mender(tex) {
  const C = cellsOf('mender');
  return makeCreature(
    tex,
    (R) => {
      R.joint('hips', null, [0, 0.46, 0]);
      legs(
        R,
        'hips',
        0.08,
        { a: 0.22, b: 0.22, r0: 0.06, r1: 0.05, r2: 0.04, cellA: C.robeDk, cellB: C.robeDk, seg: 6, fw: 0.09, fh: 0.06, fl: 0.24 },
        C.robeDk,
      );
      R.joint('spine', 'hips', [0, 0.04, 0]);
      R.pleat(
        'spine',
        V2([
          [0.1, 0.5],
          [0.15, 0.38],
          [0.19, 0.2],
          [0.24, -0.06],
          [0.3, -0.3],
          [0.33, -0.42],
        ]),
        12,
        6,
        0.05,
        C.robe,
        { scale: [1, 1, 0.85] },
      ); // the wraps: a short bell of bandage to the knee
      R.tor('spine', 0.19, 0.03, 4, 12, C.cord, { pos: [0, 0.18, 0], rot: [PI / 2, 0, 0] });
      R.tor('spine', 0.28, 0.03, 4, 12, C.cord, { pos: [0, -0.2, 0], rot: [PI / 2, 0, 0] });
      R.rag('spine', 0.1, 0.5, 0.04, 0.3, C.amber, { pos: [0, 0.44, 0.13] }); // one amber stripe down the front
      for (const [n, s] of [
        ['armA', -1],
        ['armB', 1],
      ]) {
        R.limb('spine', n, [s * 0.17, 0.46, 0], { a: 0.22, b: 0.24, r0: 0.04, r1: 0.035, r2: 0.03, cellA: C.robe, cellB: C.skin, seg: 6 });
        hand(R, C, n, { len: 0.27, finger: 0.1, r: 0.045 });
      }
      head(R, C, { neckAt: [0, 0.5, 0.02], r: 0.17, tall: 1.05, neck: 0.1, eyes: 'both', eyeX: 0.07, brow: -0.18, teeth: false });
      R.cone('head', 0.2, 0.3, 8, C.robe, { pos: [0, 0.2, -0.05], rot: [0.3, 0, 0] });
      R.tor('head', 0.2, 0.02, 4, 12, C.amber, { pos: [0, 0.12, 0], rot: [PI / 2, 0, 0] });
      // THE STAFF AND ITS LANTERN: a thin pole in the free (right) hand, hooked at the top, an amber glass lantern hanging from the hook
      R.joint('staff', 'armBM', [0, -0.27, 0.02], [0.2, 0, 0]);
      R.cyl('staff', 0.014, 0.018, 1.1, 5, C.bone, { pos: [0, 0.3, 0] });
      R.tube(
        'staff',
        [
          [0, 0.84, 0],
          [0.0, 0.92, 0.06],
          [0.0, 0.88, 0.14],
          [0.0, 0.78, 0.14],
        ],
        0.012,
        4,
        C.bone,
      );
      R.joint('lamp', 'staff', [0, 0.72, 0.14]);
      R.cyl('lamp', 0.07, 0.05, 0.16, 6, C.amber, { pos: [0, -0.08, 0] });
      R.cone('lamp', 0.08, 0.07, 6, C.bronzeDk, { pos: [0, 0.03, 0] });
      R.sph('lamp', 0.05, 5, 4, 'glow', { pos: [0, -0.08, 0], name: 'flame' });
    },
    (p, J, R) => {
      const t = p.t,
        hl = p.heal ?? 0,
        h = humanoidPose(p, J, { stoop: 0.12, lean: 0, headX: 0.15, headZ: 0.06, jawOpen: 0.05, hipY: 0.46, stride: 0.4 }),
        dd = h.d;
      J.armB.rotation.x = -0.7 - 0.2 * hl;
      J.armB.rotation.z = 0.2;
      J.armBM.rotation.x = -0.5;
      J.staff.rotation.x = 0.15 + 0.1 * S(t * 1.3) - 0.2 * hl;
      J.armA.rotation.x = -0.15 - 1.1 * hl + 0.05 * S(t * 2);
      J.armAM.rotation.x = -0.3 - 0.4 * hl; // the free hand reaches toward the one it mends
      J.lamp.rotation.z = S(t * 1.7) * 0.06;
      J.flame.scale.setScalar(0.7 + 0.6 * hl + 0.12 * S(t * 7) + 0.4 * (p.awake ? 1 : 0));
      J.rig.rotation.x += 0 * dd;
    },
  );
}
export const FACTORIES = {
  tollbearer,
  gaunt,
  bellhand,
  sexton,
  wardengraft,
  cantor,
  subcantor,
  bellnode,
  gill,
  chorister,
  bulwark,
  weeping,
  acolyte,
  vat,
  reed,
  grandcantor,
  gatewarden,
  seal,
  feeder,
  graftmother,
  vaelfolk,
  zealot,
  resonant,
  hivecantor,
  rootbell,
  rootanchor,
  marksman,
  mender,
};
