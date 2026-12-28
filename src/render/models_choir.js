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
import { marksman, bulwark, zealot, acolyte, mender, weeping } from './models_kept.js'; // the second cast (2026-12-23)
import { rootanchor } from './models_hive.js'; // the anchor of Act D
import { resonant, hivecantor, rootbell, subcantor, graftmother, grandcantor, gatewarden } from './models_great.js'; // the bosses (2026-12-23)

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
      if (p.lunge) {
        // over a window sill (vault.js): he beats on the glass with the hook and then with the other hand, and goes over it on his arms, legs last
        const c = Math.max(0, -p.lunge),
          o = Math.max(0, p.lunge),
          beat = (from) => S(PI * Math.min(1, Math.max(0, (c - from) / 0.4))),
          to = (j, x, z) => {
            j.rotation.x += (x - j.rotation.x) * (o || Math.min(1, c * 5));
            j.rotation.z += (z - j.rotation.z) * (o || Math.min(1, c * 5));
          };
        to(J.armB, o ? -2.3 : -1.7 - 0.7 * beat(0.35), 0.1);
        to(J.armBM, o ? -0.15 : -1.1 + 0.95 * beat(0), 0);
        to(J.armA, o ? -2.2 : -1.5, -0.15);
        to(J.armAM, o ? -0.2 : -1.2 + 1.05 * beat(0.45), 0);
        J.spine.rotation.x += 0.16 * c + 0.2 * o;
        to(J.legA, o ? 0.75 : -0.35, -0.11);
        to(J.legB, o ? 0.35 : -0.35, 0.11);
        to(J.legAM, o ? 0.5 : 0.6, 0);
        to(J.legBM, o ? 1.3 : 0.6, 0);
      }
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
