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
import { tollbearer } from './cast_tollbearer.js'; // (sculpted, 2026-12-30)
import { gaunt } from './cast_gaunt.js';
import { bellhand } from './cast_bellhand.js';
import { sexton } from './cast_sexton.js';
import { wardengraft } from './cast_wardengraft.js';
export { tollbearer, sexton, wardengraft, gaunt, bellhand };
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
    const F = n + 'F'; // the ankle: humanoidPose lays the sole on the floor
    R.joint(F, n + 'M', [0, -spec.b + 0.06, 0]);
    R.box(F, spec.fw ?? 0.13, spec.fh ?? 0.08, spec.fl ?? 0.3, footCell, { pos: [0, -0.05, 0.06] });
  }
};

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
        h = humanoidPose(p, J, { stoop: 0.03, headX: 0.1, hipY: 1.0, jawOpen: 0.1 }),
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
        h = humanoidPose(p, J, { stoop: 0.05, lean: -0.1, headX: -0.05, jawOpen: 0.05, hipY: 1.0, leg: 0.96 }),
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
      J.legAM.rotation.x = 0.7 + Math.max(0, -K(ph)) * 0.7 * w; // (the foot that swings forward is the one that is lifted: gait.js)
      J.legBM.rotation.x = 0.7 + Math.max(0, K(ph)) * 0.7 * w;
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
