// The melee view models: the fists (always in hand, slot 6) and the found weapons (boat hook, marlinspike, lamplighter's mallet, fire axe, the shipwright's chainsaw).
// Same contract as the gun rigs (models.js): { group, sleeveMat, flash, ... }. Made at the guns' own bench since 2026-12-27 (gunshop.js, forge.js, the paint of
// guns_atlas), with Ines's sculpted hands (handshop.js) and her coat (arms.js).
// What is different: a melee rig has no sights; it carries `anim(st)`, which poses its parts from a swing phase. `st` is plain numbers (weapon-pose.js builds it):
//   { a, b, c }  the swing: wind-up 0..1, the blow 0..1, the return 0..1 (weapon-pose.js swingPhase)    kind: 'jab' | 'heavy' | weapon id
// charge 0..1 how far the fists are drawn back for the heavy punch; guard 0..1 the guard raised; alt 0|1 which fist leads; t seconds (idle sway)
// A found weapon is authored UPRIGHT (+y along the handle, the grip near y = 0, the business end at the top, the blade/point facing -z = forward) and posed by
// keyframes on a `hold` group; the arms are NOT children of the weapon: each runs from an anchor below the screen's edge to wherever the hand is this frame.
import * as THREE from 'three';
import { tails } from './fittings.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { FEEL } from './weapon-pose.js';
import { gunKit } from './gunkit.js';
import { arm } from './arms.js';
import { handMesh, wristOf } from './handshop.js';
import { band, loft, screw, shade, slab, turned, weld } from './gunshop.js';
import { ASH, BRIGHT, FORGED, RED, bar, blade, haft, lashing, post, stand, tint } from './forge.js';

export { arm };
const PI = Math.PI;
const lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (A, B, t) => [lerp(A[0], B[0], t), lerp(A[1], B[1], t), lerp(A[2], B[2], t)];
const UP = new THREE.Vector3(0, 1, 0);
/** where a found weapon's two arms start (view space, metres from the eye) and which way each elbow bends */
const BODY = [
  { shoulder: [0.34, -0.34, -0.06], pole: [0.55, -1, 0.3] },
  { shoulder: [-0.3, -0.34, -0.08], pole: [-0.5, -1, 0.25] },
];

// ---------------------------------------------------------------------------------------------------------------------- the fists
export function makeFists(tex, gunTex) {
  const { handMat, sleeveMat } = gunKit(tex, gunTex),
    g = new THREE.Group();
  sleeveMat.transparent = false; // (nothing fades here: a fist has no sights)
  sleeveMat.depthWrite = true;
  /* `a` = where a fist is and how it is turned (the poses below); the arm is solved to it from her shoulder, every frame */
  const fist = (side) => {
    const a = new THREE.Group(),
      hand = handMesh(handMat, 'fist', side < 0);
    hand.position.z = -0.53;
    hand.scale.setScalar(1.14);
    hand.rotation.z = -side * 0.72; // rolled thumb-side up, the palms toward each other
    a.add(hand);
    a.userData = { hand, sleeve: arm(sleeveMat, 0.046, 0.36, 0.36), shoulder: [side * 0.42, -0.62, 0.3], pole: [side * 1.0, -0.8, 0.25] };
    g.add(a.userData.sleeve.mesh, a.userData.sleeve.cuff);
    return a;
  };
  const R = fist(1),
    L = fist(-1),
    w = new THREE.Vector3();
  g.add(R, L);
  // ready: two fists up in front of the chest, the forearms rising from below the screen
  const READY = { R: { p: [0.24, -0.6, 0.22], r: [0.78, 0.1, 0.0] }, L: { p: [-0.24, -0.6, 0.22], r: [0.78, -0.1, 0.0] } };
  const put = (a, P, R_) => {
    a.position.set(...P);
    a.rotation.set(...R_);
  };
  const reachOut = (a) => {
    const { hand, sleeve, shoulder, pole } = a.userData;
    a.updateMatrix();
    w.set(...wristOf(hand)).applyMatrix4(a.matrix);
    sleeve.aim(shoulder, [w.x, w.y, w.z], pole, [w.x, w.y, w.z]);
  };
  function anim(st) {
    pose(st);
    reachOut(R);
    reachOut(L);
  }
  function pose(st) {
    const lead = st.alt ? 'L' : 'R',
      rear = st.alt ? 'R' : 'L',
      sgn = lead === 'R' ? 1 : -1,
      arms = { R, L };
    const sway = Math.sin((st.t ?? 0) * 1.6) * 0.006;
    for (const k of ['R', 'L']) put(arms[k], [READY[k].p[0], READY[k].p[1] + sway * (k === 'R' ? 1 : -1), READY[k].p[2]], READY[k].r);
    // the guard: both fists up and together in front of the face
    const gd = st.guard ?? 0;
    if (gd > 0) {
      put(R, lerp3(R.position.toArray(), [0.17, -0.62, 0.3], gd), lerp3(R.rotation.toArray(), [0.88, 0.3, -0.1], gd));
      put(L, lerp3(L.position.toArray(), [-0.17, -0.62, 0.3], gd), lerp3(L.rotation.toArray(), [0.88, -0.3, 0.1], gd));
    }
    // a heavy punch charging: the leading fist drawn back past the shoulder, trembling at full
    const ch = st.charge ?? 0;
    if (ch > 0) {
      const A = arms[lead],
        shake = ch >= 1 ? Math.sin((st.t ?? 0) * 70) * 0.006 : 0;
      put(A, lerp3(A.position.toArray(), [sgn * 0.3 + shake, -0.55, 0.5], ch), lerp3(A.rotation.toArray(), [0.45, sgn * -0.55, sgn * 0.28], ch));
    }
    // the swing: wind-up -> blow -> return
    const heavy = st.kind === 'heavy',
      A = arms[lead],
      B = arms[rear];
    const wind = heavy ? { p: [sgn * 0.3, -0.55, 0.5], r: [0.45, sgn * -0.55, sgn * 0.28] } : { p: [sgn * 0.26, -0.6, 0.34], r: [0.7, sgn * -0.28, 0] };
    const hit = heavy ? { p: [sgn * -0.05, -0.42, -0.14], r: [0.3, sgn * 0.5, sgn * -0.12] } : { p: [sgn * -0.04, -0.46, 0.06], r: [0.42, sgn * 0.36, 0] };
    if (st.a > 0 || st.b > 0) {
      const ready = A.position.toArray(),
        rr = A.rotation.toArray();
      let p = lerp3(ready, wind.p, st.a),
        r = lerp3(rr, wind.r, st.a);
      p = lerp3(p, hit.p, st.b);
      r = lerp3(r, hit.r, st.b);
      p = lerp3(p, READY[lead].p, st.c);
      r = lerp3(r, READY[lead].r, st.c);
      put(A, p, r);
      // the other hand comes in to cover
      put(B, lerp3(B.position.toArray(), [-sgn * 0.14, -0.52, 0.2], 0.6 * Math.max(0, st.a - st.c)), B.rotation.toArray());
    }
  }
  anim({ a: 0, b: 0, c: 0, t: 0 });
  return {
    group: g,
    flash: null,
    sleeveMat,
    melee: true,
    anim,
    adsY: 0,
    parts: { R, L },
    arms: [R.userData.sleeve, L.userData.sleeve],
    hip: { pos: [0, 0.085, -0.34], scale: 1 },
  };
}

// ---------------------------------------------------------------------------------------------------------------------- found weapons
/**
 * a keyframed hold: ready / wind (the pull-back or raise) / hit (the end of the blow) / guard; each { p, r } on the `hold` group; the arms are
 * re-aimed to the hands afterwards
 */
/**
 * a key pose's orientation: Euler [x, y, z] (XYZ), and an optional 4th number: a ROLL about the weapon's own long axis, applied first (it turns the
 * head to show its flat side)
 */
const quatOf = (r) =>
  r.isQuaternion
    ? r.clone()
    : new THREE.Quaternion().setFromEuler(new THREE.Euler(r[0], r[1], r[2], 'XYZ')).multiply(new THREE.Quaternion().setFromAxisAngle(UP, r[3] ?? 0));
const V = new THREE.Vector3();
/** a pose said as a person would: which way the weapon points from the lower hand, and which way its face looks */
function lay(along, face) {
  const y = new THREE.Vector3(...along).normalize(),
    z = new THREE.Vector3(...face).negate();
  z.addScaledVector(y, -z.dot(y)).normalize();
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(y, z), y, z));
}
/**
 * THE STREAK a heavy head leaves in the air behind it (K.streak = { y, z, w }: the middle of the head in the weapon's own terms, how far behind it, half its width).
 * It is worked out from the pose itself, a little earlier in the same blow, so it cannot trail anywhere the head has not been.
 */
const STREAK = Object.freeze({ n: 14, back: 0.62, color: [0.5, 0.42, 0.28] });
function makeStreak(g, F) {
  const geo = new THREE.BufferGeometry(),
    at = new THREE.BufferAttribute(new Float32Array((STREAK.n + 1) * 6), 3),
    color = new THREE.BufferAttribute(new Float32Array((STREAK.n + 1) * 6), 3),
    index = [];
  for (let i = 0; i < STREAK.n; i++) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  geo.setAttribute('position', at);
  geo.setAttribute('color', color);
  geo.setIndex(index);
  const m = new THREE.Mesh(
    geo,
    new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
  );
  m.frustumCulled = false;
  m.renderOrder = 5;
  m.visible = false;
  m.name = 'streak';
  g.add(m);
  const v = new THREE.Vector3();
  /** `far`: how far the blow has gone (1 = it lands, up to 2 = it has come to rest); poseAt(far, q) = where the weapon was then */
  return (far, poseAt, q) => {
    m.visible = far > 0.05 && far < 2;
    if (!m.visible) return;
    const strong = Math.min(1, far * 1.6) * Math.min(1, 2 - far);
    for (let i = 0; i <= STREAK.n; i++) {
      const p = poseAt(Math.max(0, far - (STREAK.back * i) / STREAK.n), q),
        k = strong * (1 - i / STREAK.n) ** 1.5;
      for (const [j, s] of [
        [0, -1],
        [1, 1],
      ]) {
        v.set(s * F.w * (1 - (0.5 * i) / STREAK.n), F.y, F.z).applyQuaternion(q);
        at.setXYZ(i * 2 + j, v.x + p[0], v.y + p[1], v.z + p[2]);
        color.setXYZ(i * 2 + j, ...STREAK.color.map((c) => c * k));
      }
    }
    at.needsUpdate = color.needsUpdate = true;
  };
}
/** one number of a pose (how far up the haft the loose hand is, how far round it) carried through a swing the way the poses are */
function along(S, st) {
  const x = lerp(S.ready, S.guard, st.guard ?? 0);
  if (!(st.a > 0 || st.b > 0)) return x;
  const blow = lerp(lerp(x, S.wind, st.a), S.hit, st.b);
  return lerp(st.b >= 1 ? lerp(blow, S.through, Math.sin((Math.PI / 2) * (st.h ?? 0))) : blow, S.ready, st.c ** 1.7);
}
function holdAnim(g, hold, K, arms, hands) {
  const tmp = new THREE.Vector3(),
    lunge = K.lunge ?? [0, -0.03, -0.05],
    arc = K.arc ?? [0, 0, 0],
    antic = K.antic ?? [0, -0.03, -0.03],
    Q = { ready: quatOf(K.ready.r), wind: quatOf(K.wind.r), hit: quatOf(K.hit.r), guard: quatOf(K.guard.r), through: K.through && quatOf(K.through.r) },
    q = new THREE.Quaternion(),
    qo = new THREE.Quaternion(); // the turn between two key poses is a slerp: a lerp of Euler angles swings a weapon through poses nobody authored
  const streak = K.streak && makeStreak(g, K.streak),
    qs = new THREE.Quaternion(),
    // where the weapon was when the blow had gone this far (the same path as below, without the breathing)
    poseAt = (far, to) => {
      const b = Math.min(1, far) ** 2,
        k = Math.sin((Math.PI / 2) * Math.max(0, far - 1)),
        bow = Math.sin(Math.PI * b);
      to.copy(Q.wind).slerp(Q.hit, b).slerp(Q.through, k);
      return lerp3(lerp3(K.wind.p, K.hit.p, b), K.through.p, k).map((x, i) => x + arc[i] * bow + lunge[i] * b);
    };
  return function anim(st) {
    if (streak) streak(st.b > 0 && !(st.c > 0) ? Math.sqrt(st.b) + (st.b >= 1 ? (st.h ?? 0) : 0) : 0, poseAt, qs);
    let p = K.ready.p;
    q.copy(Q.ready);
    p = [p[0], p[1] + Math.sin((st.t ?? 0) * 1.5) * 0.004, p[2]];
    if ((st.guard ?? 0) > 0) {
      p = lerp3(p, K.guard.p, st.guard);
      q.slerp(Q.guard, st.guard);
    }
    if (st.a > 0 || st.b > 0) {
      p = lerp3(p, K.wind.p, st.a);
      q.slerp(Q.wind, st.a);
      // ANTICIPATION: first the weapon moves AGAINST the blow, then it is drawn back
      const an = Math.sin(Math.PI * Math.min(1, st.a * 1.7)) * (1 - st.b);
      p = [p[0] + antic[0] * an, p[1] + antic[1] * an, p[2] + antic[2] * an];
      p = lerp3(p, K.hit.p, st.b);
      q.slerp(Q.hit, st.b);
      // OVERSHOOT: after the contact the weapon sinks past its hit pose and settles
      if (Q.through && st.b >= 1) {
        // a heavy head is not stopped by what it meets: it goes on through to where it ends
        const k = Math.sin((Math.PI / 2) * (st.h ?? 0));
        p = lerp3(p, K.through.p, k);
        q.slerp(Q.through, k);
      }
      const ov = Q.through ? 0 : (FEEL[st.kind]?.over ?? 0.06) * Math.sin(Math.PI * (st.h ?? 0));
      if (ov > 0) {
        for (let i = 0; i < 3; i++) p[i] += (K.hit.p[i] - K.wind.p[i]) * ov;
        qo.copy(Q.wind).slerp(Q.hit, 1 + ov);
        q.copy(qo);
      }
      const c = Q.through ? st.c ** 1.7 : st.c; // (a heavy head hangs where it fell, then comes up)
      p = lerp3(p, K.ready.p, c);
      q.slerp(Q.ready, c);
    }
    const strike = st.a > 0 || st.b > 0 ? st.b * (1 - st.c) : 0,
      // the body goes into the blow; the hand takes an arc, not a straight line
      bow = st.a > 0 || st.b > 0 ? Math.sin(Math.PI * st.b) * (1 - st.c) : 0;
    p = [p[0] + lunge[0] * strike + arc[0] * bow, p[1] + lunge[1] * strike + arc[1] * bow, p[2] + lunge[2] * strike + arc[2] * bow];
    if (K.slide) {
      hands[0].at[1] = hands[0].mesh.position.y = along(K.slide, st);
      hands[0].mesh.quaternion.setFromAxisAngle(UP, along(K.roll, st));
      if (K.turn) hands[1].mesh.quaternion.setFromAxisAngle(UP, along(K.turn, st));
    }
    hold.position.set(...p);
    hold.quaternion.copy(q);
    hold.updateMatrix();
    arms.forEach((a, i) => {
      const B = BODY[i],
        sh = hands[i].shoulder ?? B.shoulder;
      tmp.set(...hands[i].at).applyMatrix4(hold.matrix);
      const wr = V.set(...wristOf(hands[i].mesh))
        .applyMatrix4(hold.matrix)
        .toArray();
      a.aim([sh[0] + lunge[0] * strike, sh[1] + lunge[1] * strike, sh[2] + lunge[2] * strike], [tmp.x, tmp.y, tmp.z], hands[i].pole ?? B.pole, wr);
    });
  };
}
/** how a hand is turned round what it holds: so that its wrist looks back along the arm, at rest and (half as much) at the end of the blow */
function turnOf(h, i, K, mesh) {
  if (h.yaw != null) return h.yaw;
  const sh = new THREE.Vector3(...(h.shoulder ?? BODY[i].shoulder)),
    base = new THREE.Quaternion().setFromEuler(new THREE.Euler(...(h.rot ?? [0, 0, 0]))),
    q = new THREE.Quaternion(),
    v = new THREE.Vector3(),
    at = new THREE.Vector3();
  let best = -9,
    yaw = 0;

  for (let y = 0; y < 2 * PI; y += PI / 36) {
    let score = 0;
    for (const [k, w] of [
      ['ready', 1],
      ['hit', 0.5],
    ]) {
      const Q = quatOf(K[k].r);
      v.set(...mesh.userData.wrist).applyQuaternion(q.copy(Q).multiply(base).multiply(new THREE.Quaternion().setFromAxisAngle(UP, y)));
      at.set(...h.at)
        .applyQuaternion(Q)
        .add(new THREE.Vector3(...K[k].p));
      score += w * v.normalize().dot(at.subVectors(sh, at).normalize());
    }
    if (score > best) [best, yaw] = [score, y];
  }

  return yaw;
}
function holdRig(tex, gunTex, build) {
  const K = gunKit(tex, gunTex),
    g = new THREE.Group(),
    hold = new THREE.Group();
  K.sleeveMat.transparent = false; // (nothing fades here: no sights)
  K.sleeveMat.depthWrite = true;
  g.add(hold);
  const spec = build(K, hold, (...m) => hold.add(...m.flat())); // { K, hands: [{ at, rot?, yaw?, shoulder?, pole? }], keep?, hip }
  weld(hold, K.gmat, new Set(spec.keep ?? []));
  const gloves = spec.hands.map((h, i) => {
    const m = handMesh(K.handMat, h.pose ?? 'grip', i === 1),
      q = new THREE.Quaternion().setFromEuler(new THREE.Euler(...(h.rot ?? [0, 0, 0])));
    m.position.set(...h.at);
    m.quaternion.copy(q.multiply(new THREE.Quaternion().setFromAxisAngle(UP, turnOf(h, i, spec.K, m)))); // `rot`: a grip that does not run along the weapon's own y
    hold.add(m);
    h.mesh = m;
    return m;
  });
  const arms = spec.hands.map(() => arm(K.sleeveMat, 0.045));
  arms.forEach((a) => g.add(a.mesh, a.cuff));
  return {
    group: g,
    flash: null,
    sleeveMat: K.sleeveMat,
    melee: true,
    anim: holdAnim(g, hold, spec.K, arms, spec.hands),
    adsY: 0,
    hold,
    gloves,
    arms,
    hands: spec.hands,
    loose: spec.loose,
    hip: spec.hip ?? { pos: [0, 0, 0], scale: 1 },
  };
}
/** rivets through a strap, seen from both sides */
const rivets = (K, g, x, list, r = 0.006) => {
  for (const [y, z] of list) for (const s of [-1, 1]) screw(K, g, s, x, y, z, r, 10);
};

/** THE BOAT HOOK: two fathoms of ash with a harbour's colours painted on it, an iron socket, a pike and a hook drawn from one bar */
export function makeBoatHook(tex, gunTex) {
  return holdRig(tex, gunTex, (K, hold, put) => {
    put(
      tint(
        haft(K, 7, [
          [-0.38, 0, 0.03, 0.03],
          [-0.2, 0, 0.0285, 0.0285],
          [0.4, 0, 0.0275, 0.0275],
          [1.0, 0, 0.0255, 0.0255],
          [1.16, 0, 0.026, 0.026],
        ]),
        ASH,
      ),
    );
    // the harbour's marks: which quay it belongs to, seen from a boat
    for (const [y, c] of [
      [0.72, RED],
      [0.79, [1.05, 1, 0.92]],
      [0.86, RED],
    ])
      put(
        tint(
          post(K, 13, [
            [0.0262, y - 0.033],
            [0.0275, y - 0.031],
            [0.0272, y + 0.031],
            [0.0262, y + 0.033],
          ]),
          c,
        ),
      );
    put(lashing(K, -0.085, 0.085, [0.0285, 0.0285], { cell: 9 }));
    put(lashing(K, 0.345, 0.5, [0.0275, 0.0275], { cell: 9 }));
    // the socket: iron, rolled at its mouth, riveted through
    put(
      tint(
        post(K, 8, [
          [0.026, 0.98],
          [0.037, 0.98],
          [0.039, 0.99],
          [0.037, 1.002],
          [0.033, 1.01],
          [0.035, 1.14],
          [0.043, 1.15],
          [0.045, 1.175],
          [0.04, 1.195],
          [0.03, 1.21],
        ]),
        FORGED,
      ),
    );
    rivets(K, hold, 0.034, [
      [1.04, 0],
      [1.1, 0],
    ]);
    // the pike, four-sided, ground bright toward the point
    put(
      tint(
        stand(
          loft(
            K,
            13,
            [
              [1.18, 0, 0.024, 0.024],
              [1.3, 0, 0.027, 0.027],
              [1.44, 0, 0.018, 0.018],
              [1.6, 0, 0.002, 0.002],
            ],
            { sq: 1.35, sides: 24 },
          ),
        ),
        BRIGHT,
      ),
    );
    const rag = tails(K, [0.034, 0.955, 0.01], 4, 0.2); // a strip of signal cloth, so the crew can see where the hook is
    for (const m of rag.children) tint(m, RED);
    put(rag);
    // the hook: out, over and back, thick where it bears and sharp where it bites
    put(
      tint(
        bar(
          K,
          8,
          [
            [0, 1.16, -0.02],
            [0, 1.25, -0.085],
            [0, 1.345, -0.165],
            [0, 1.36, -0.27],
            [0, 1.28, -0.345],
            [0, 1.165, -0.335],
            [0, 1.085, -0.265],
          ],
          [0.03, 0.031, 0.03, 0.028, 0.024, 0.017, 0.003],
          { flat: 0.72, n: 56, worn: 1.6 },
        ),
        FORGED,
      ),
    );
    return {
      K: {
        ready: { p: [0.27, -0.17, -0.5], r: [-1.15, 0.0, 0.14, 0.45] },
        wind: { p: [0.31, -0.14, -0.34], r: [-1.0, 0.0, 0.22, 0.3] },
        hit: { p: [0.16, -0.2, -0.78], r: [-1.35, 0.0, 0.1, 0.1] },
        guard: { p: [0.02, -0.09, -0.46], r: [-0.3, 0.0, 1.15, 0.3] },
        lunge: [0.0, -0.02, -0.1],
        antic: [0.0, -0.015, -0.05],
      },
      loose: [rag],
      hands: [{ at: [0, 0, 0] }, { at: [0, 0.42, 0] }],
    };
  });
}

/** THE MARLINSPIKE: a rigger's steel fid with a knuckle bow brazed on by somebody who had stopped splicing rope with it */
export function makeMarlinspike(tex, gunTex) {
  return holdRig(tex, gunTex, (K, hold, put) => {
    put(
      haft(K, 14, [
        [-0.1, 0, 0.026, 0.028],
        [-0.04, 0, 0.03, 0.033],
        [0.03, 0, 0.029, 0.032],
        [0.1, 0, 0.025, 0.027],
      ]),
    );
    put(lashing(K, -0.088, 0.088, [0.0275, 0.03], { cell: 14 }));
    // the pommel: a brass cap with an eye, and the lanyard through it
    put(
      post(K, 10, [
        [0.02, -0.165],
        [0.03, -0.16],
        [0.0365, -0.145],
        [0.0365, -0.125],
        [0.031, -0.112],
        [0.027, -0.1],
      ]),
    );
    const eye = K.G(new THREE.TorusGeometry(0.017, 0.005, 8, 20), 10);
    eye.position.y = -0.178;
    put(eye);
    put(
      bar(
        K,
        9,
        [
          [0.0, -0.176, 0.0],
          [0.03, -0.21, 0.012],
          [0.045, -0.27, 0.03],
          [0.03, -0.32, 0.04],
        ],
        [0.0065, 0.0065, 0.007, 0.012],
        { n: 24, sides: 8 },
      ),
    );
    // the guard: a brass shell, and the bow that comes back over the knuckles
    const guard = new THREE.Group();
    guard.rotation.y = 0.35;
    hold.add(guard);
    guard.add(
      post(K, 2, [
        [0.024, 0.098],
        [0.058, 0.102],
        [0.064, 0.108],
        [0.06, 0.117],
        [0.034, 0.124],
        [0.028, 0.135],
      ]),
      bar(
        K,
        10,
        [
          [0, 0.108, -0.05],
          [0, 0.096, -0.083],
          [0, 0.045, -0.096],
          [0, -0.04, -0.094],
          [0, -0.11, -0.075],
          [0, -0.142, -0.03],
        ],
        [0.012, 0.0115, 0.0105, 0.0105, 0.01, 0.0095],
        { flat: 1.35, n: 44 },
      ),
    );
    // the spike: round at the root, drawn to a needle, a flat ground along it, bright from use
    put(
      tint(
        haft(
          K,
          13,
          [
            [0.12, 0, 0.0255, 0.0255],
            [0.17, 0, 0.0275, 0.0275],
            [0.32, 0, 0.0245, 0.0245],
            [0.46, 0.002, 0.0195, 0.0195],
          ],
          { sq: 2 },
        ),
        [0.3, 0.33, 0.37],
      ),
      tint(
        haft(
          K,
          13,
          [
            [0.45, 0.002, 0.0198, 0.0198],
            [0.62, 0.005, 0.0135, 0.0135],
            [0.78, 0.01, 0.0068, 0.0068],
            [0.88, 0.014, 0.0012, 0.0012],
          ],
          { sq: 2 },
        ),
        BRIGHT,
      ),
      post(K, 10, [
        [0.0265, 0.18],
        [0.0305, 0.183],
        [0.0305, 0.2],
        [0.0265, 0.203],
      ]),
    );
    return {
      K: {
        ready: { p: [0.27, -0.13, -0.5], r: [-1.02, 0.0, 0.2] },
        wind: { p: [0.29, -0.08, -0.3], r: [-1.05, 0.0, 0.4] },
        hit: { p: [0.12, -0.12, -0.86], r: [-1.42, 0.0, 0.1] },
        guard: { p: [0.02, -0.09, -0.46], r: [-0.3, 0.0, 1.1] },
        lunge: [0.0, -0.02, -0.1],
        antic: [0.0, -0.01, -0.04],
      },
      hands: [{ at: [0, 0, 0] }],
    };
  });
}

/** THE LAMPLIGHTER'S MALLET: the head is a cask of bronze hooped in iron, with a struck face at each end; two iron straps hold it on the haft */
export function makeMallet(tex, gunTex) {
  return holdRig(tex, gunTex, (K, hold, put) => {
    put(
      haft(K, 0, [
        [-0.15, 0, 0.027, 0.03],
        [-0.12, 0, 0.034, 0.039],
        [-0.08, 0, 0.028, 0.032],
        [0.0, 0, 0.027, 0.031],
        [0.3, 0, 0.028, 0.032],
        [0.6, 0, 0.026, 0.03],
        [0.82, 0, 0.029, 0.034],
        [1.075, 0, 0.027, 0.032],
      ]),
    );
    put(lashing(K, -0.055, 0.075, [0.0275, 0.0315]), lashing(K, 0.215, 0.335, [0.028, 0.032]));
    const Y = 0.93,
      lie = (m) => (m.position.setY(Y), m);
    // the cask, end to end: struck face, swage, hoop, belly, hoop, swage, struck face
    put(
      tint(
        lie(
          turned(
            K,
            2,
            [
              [0.099, -0.15],
              [0.11, -0.142],
              [0.117, -0.1],
              [0.121, -0.05],
              [0.122, 0],
              [0.121, 0.05],
              [0.117, 0.1],
              [0.11, 0.142],
              [0.099, 0.15],
            ],
            0,
          ),
        ),
        [2.7, 2.1, 1.5],
      ),
      lie(band(K, 10, 0.1215, 0, { w: 0.05, h: 0.006 })),
    );
    for (const s of [-1, 1]) {
      const hoop = lie(
          turned(
            K,
            8,
            [
              [0.112, s * 0.128 - 0.019],
              [0.126, s * 0.128 - 0.019],
              [0.129, s * 0.128 - 0.015],
              [0.129, s * 0.128 + 0.015],
              [0.126, s * 0.128 + 0.019],
              [0.108, s * 0.128 + 0.019],
            ],
            0,
          ),
        ),
        rim = [
          [0.1, 0.146],
          [0.106, 0.15],
          [0.108, 0.188],
          [0.101, 0.197],
          [0.074, 0.2],
          [0.07, 0.195],
          [0.03, 0.195],
          [0.0, 0.197],
        ],
        face = lie(turned(K, 13, s > 0 ? rim : rim.map(([r, z]) => [r, -z]).reverse(), 0));
      put(tint(hoop, FORGED), tint(face, [0.46, 0.48, 0.52]));
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * PI * 2 + 0.3,
          m = shade(new THREE.SphereGeometry(0.0085, 10, 6), () => 1.5),
          r = K.G(m, 10);
        r.position.set(Math.cos(a) * 0.129, Y + Math.sin(a) * 0.129, s * 0.128);
        put(r);
      } // the hoops' rivets
    }
    // two straps down the haft, over the head and riveted; the wedge that keeps it tight
    for (const s of [-1, 1]) {
      const strap = slab(
        K,
        15,
        [
          [-0.017, 0.62],
          [0, 0.6],
          [0.017, 0.62],
          [0.021, 1.055],
          [-0.021, 1.055],
        ],
        0.007,
        { r: 0.002, x: s * 0.0305 },
      );
      put(tint(strap, [1.5, 1.5, 1.5]));
    }
    rivets(K, hold, 0.035, [
      [0.645, 0],
      [0.72, 0],
      [0.79, 0],
    ]);
    put(
      tint(
        post(K, 8, [
          [0.02, 1.045],
          [0.046, 1.045],
          [0.05, 1.052],
          [0.046, 1.066],
          [0.028, 1.072],
          [0, 1.073],
        ]),
        FORGED,
      ),
    );
    return {
      K: {
        // AS A SLEDGE IS SWUNG (the owner, F9 of 2026-12-29: "left hand should be on the left side of the body, the head laying flat with the right hand under the
        // head ... imagine yourself swinging an ax"): carried across the body; up over the right shoulder; down across to the left, and on. `slide`: the right hand
        // runs down the haft to the left one as it falls. Each pose: where the left hand is, where the head lies from there, which way its face looks.
        ready: { p: [-0.25, -0.185, -0.54], r: lay([0.9, 0.35, -0.26], [0, 0, -1]) },
        wind: { p: [0.08, -0.17, -0.5], r: lay([0.3, 0.92, 0.12], [0.1, 0, -1]) },
        hit: { p: [0.05, -0.245, -0.46], r: lay([-0.05, 0.265, -0.96], [0, -1, -0.3]) },
        through: { p: [0.13, -0.28, -0.46], r: lay([-0.25, -0.22, -0.94], [0, -1, 0.4]) },
        slide: { ready: 0.62, wind: 0.36, hit: 0.13, through: 0.12, guard: 0.62 },
        roll: { ready: 2.85, wind: 2.2, hit: 0.5, through: 0.5, guard: 2.85 }, // and turns round it: under the head at rest, over the top as it lands
        streak: { y: 0.93, z: 0.12, w: 0.13 },
        guard: { p: [-0.31, -0.07, -0.42], r: lay([0.98, 0.1, -0.3], [0, 0, -1]) },
        arc: [0.0, 0.06, 0.0],
        lunge: [0.0, 0.0, -0.04],
        antic: [0.0, -0.05, 0.0],
      },
      hands: [
        { at: [0, 0.62, 0], pose: 'haft', yaw: 0 },
        { at: [0, 0, 0], pose: 'haft' },
      ], // the RIGHT hand by the head, the left at the end: it falls from the right shoulder (the owner: "Switch the hands")
    };
  });
}

/** THE FIRE AXE: red from the harbour's fire post, the bevel ground bright, a pick behind for doors */
export function makeAxe(tex, gunTex) {
  return holdRig(tex, gunTex, (K, hold, put) => {
    put(
      tint(
        haft(K, 7, [
          [-0.15, 0.022, 0.024, 0.031],
          [-0.12, 0.018, 0.026, 0.037],
          [-0.08, 0.008, 0.0215, 0.029],
          [0.0, 0, 0.022, 0.029],
          [0.12, -0.003, 0.0235, 0.031],
          [0.35, 0.002, 0.0225, 0.028],
          [0.55, 0, 0.022, 0.028],
          [0.74, 0, 0.0225, 0.032],
        ]),
        ASH,
      ),
    ); // (it bends a little and ends in a fawn's foot, so a wet hand cannot slide off)
    put(lashing(K, -0.06, 0.075, [0.0225, 0.0295]), lashing(K, 0.24, 0.36, [0.023, 0.029]));
    const Y = 0.66,
      at = (m) => (m.position.setY(Y), m);
    // the eye: a block with the haft through it
    put(
      tint(
        at(
          slab(
            K,
            4,
            [
              [-0.055, -0.052],
              [-0.055, 0.05],
              [0.05, 0.05],
              [0.062, 0.03],
              [0.062, -0.034],
              [0.05, -0.052],
            ],
            0.064,
            { r: 0.008 },
          ),
        ),
        RED,
      ),
    );
    // the blade: red cheeks drawn thinner and wider, a line where the paint is worn through, the bevel, the edge
    put(
      tint(
        at(
          blade(
            K,
            4,
            [
              [0.05, -0.05, 0.048, 0.027],
              [0.1, -0.06, 0.055, 0.02],
              [0.15, -0.086, 0.072, 0.0155],
              [0.2, -0.128, 0.1, 0.0125, 0.008],
              [0.226, -0.152, 0.116, 0.0115, 0.02],
            ],
            { glow: (s, v) => 0.86 + 0.34 * v },
          ),
        ),
        RED,
      ),
      tint(
        at(
          blade(
            K,
            8,
            [
              [0.225, -0.152, 0.116, 0.0118, 0.02],
              [0.236, -0.16, 0.122, 0.0112, 0.024],
            ],
            { glow: () => 1.7 },
          ),
        ),
        FORGED,
      ),
      tint(
        at(
          blade(K, 13, [
            [0.235, -0.16, 0.122, 0.0112, 0.024],
            [0.275, -0.186, 0.143, 0.0004, 0.036],
          ]),
        ),
        [0.78, 0.84, 0.88],
      ),
    );
    // the pick: four-sided, drooping, bright at its point
    put(
      tint(
        bar(
          K,
          4,
          [
            [0, Y + 0.004, 0.05],
            [0, Y + 0.008, 0.11],
            [0, Y - 0.004, 0.165],
          ],
          [0.031, 0.024, 0.0165],
          { flat: 0.8, n: 16, sides: 4 },
        ),
        RED,
      ),
      tint(
        bar(
          K,
          13,
          [
            [0, Y - 0.001, 0.15],
            [0, Y - 0.016, 0.195],
            [0, Y - 0.042, 0.24],
          ],
          [0.0185, 0.0115, 0.0012],
          { flat: 0.8, n: 16, sides: 4 },
        ),
        BRIGHT,
      ),
    );
    // straps down the haft, riveted; the haft's end wedged in the eye
    for (const s of [-1, 1])
      put(
        tint(
          slab(
            K,
            15,
            [
              [-0.014, 0.43],
              [0, 0.415],
              [0.014, 0.43],
              [0.017, 0.625],
              [-0.017, 0.625],
            ],
            0.006,
            { r: 0.002, x: s * 0.0245 },
          ),
          [1.6, 1.6, 1.6],
        ),
      );
    rivets(K, hold, 0.0285, [
      [0.45, 0],
      [0.52, 0],
      [0.59, 0],
    ]);
    rivets(K, hold, 0.032, [[Y, 0.004]], 0.011);
    return {
      K: {
        // raised over the right shoulder, swung across and down: the cleave
        // (as the sledge is; its blade leads)
        ready: { p: [-0.17, -0.2, -0.5], r: lay([0.88, 0.4, -0.26], [0.35, -0.9, -0.35]) },
        wind: { p: [0.08, -0.17, -0.5], r: lay([0.3, 0.92, 0.12], [0.1, 0, -1]) },
        hit: { p: [0.05, -0.215, -0.46], r: lay([-0.05, 0.325, -0.94], [0, -1, -0.3]) },
        through: { p: [0.1, -0.235, -0.47], r: lay([-0.42, -0.16, -0.9], [-0.35, -1, 0.2]) },
        slide: { ready: 0.42, wind: 0.32, hit: 0.13, through: 0.12, guard: 0.42 },
        roll: { ready: 3.6, wind: 2.2, hit: 0.5, through: 0.5, guard: 2.85 },
        turn: { ready: 6.2, wind: 5.24, hit: 5.24, through: 5.24, guard: 5.6 }, // (the left hand stays as it is while the haft rolls in it)
        streak: { y: 0.66, z: -0.06, w: 0.035 },
        guard: { p: [-0.24, -0.07, -0.42], r: lay([0.98, 0.1, -0.3], [0, 0.2, -1]) },
        arc: [0.0, 0.06, 0.0],
        lunge: [0.0, 0.0, -0.04],
        antic: [0.0, -0.05, 0.0],
      },
      hands: [
        { at: [0, 0.42, 0], pose: 'haft', yaw: 0 },
        { at: [0, 0, 0], pose: 'haft' },
      ], // (as the mallet: the right hand by the head)
    };
  });
}

/**
 * THE SHIPWRIGHT'S CHAINSAW, authored with the guide bar along +y like every found weapon, so the engine lies along y as well: its left side is -x, its top +z
 * (which is UP once the saw is carried level). Fire-post red over a cast engine: fins, a pull-cord drum, a silencer full of holes, a brass tank cap, a bent-tube handle
 * in front and a
 * closed one behind,
 * dogs to bite the timber. The chain is two sets of cutters in turns: at rest both show, running the view flips between them every frame so the chain seems to
 * travel (and a faint blur sweeps the bar). `st.saw` = { spin 0..1, heat 0..1, stall (s), eng } from the sim's player; a running saw shakes in the hands, a stalled one
 * hangs dead.
 */
export function makeChainsaw(tex, gunTex) {
  const parts = {};
  const rig = holdRig(tex, gunTex, (K, hold, put) => {
    // the engine's case, cut to a shape: low at the back, high over the cylinder, raked in front ([z, y]: z up when carried)
    const red = (m, k = 1) => tint(m, [RED[0] * k, RED[1] * k, RED[2] * k]);
    put(
      red(
        slab(
          K,
          4,
          [
            [-0.085, -0.06],
            [-0.095, -0.03],
            [-0.095, 0.24],
            [-0.075, 0.27],
            [0.03, 0.27],
            [0.075, 0.235],
            [0.088, 0.12],
            [0.07, 0.0],
            [0.03, -0.06],
          ],
          0.13,
          { r: 0.016, curve: 3 },
        ),
      ),
      red(
        slab(
          K,
          4,
          [
            [0.06, 0.02],
            [0.105, 0.05],
            [0.118, 0.12],
            [0.105, 0.19],
            [0.06, 0.22],
          ],
          0.085,
          { r: 0.012, curve: 3 },
        ),
        1.12,
      ), // the hood over the cylinder
    );
    // cooling fins, showing through the left side
    for (let i = 0; i < 6; i++)
      put(
        tint(K.G(new THREE.BoxGeometry(0.018, 0.0075, 0.075), 15), [1.9, 1.9, 1.95])
          .translateX(-0.066)
          .translateY(0.155 + i * 0.0155)
          .translateZ(0.03),
      );
    // the pull-cord drum on the left: a cast cover, a ring of slots, the handle on its cord
    const drum = new THREE.Group();
    drum.position.set(-0.063, 0.055, -0.012);
    drum.rotation.y = -PI / 2;
    hold.add(drum);
    drum.add(
      tint(
        turned(
          K,
          15,
          [
            [0.0, 0.026],
            [0.017, 0.026],
            [0.02, 0.02],
            [0.05, 0.018],
            [0.058, 0.012],
            [0.062, 0.0],
          ].map(([r, z]) => [r, z]),
          0,
        ),
        [1.7, 1.7, 1.75],
      ),
    );
    for (let i = 0; i < 8; i++) {
      const s = K.G(new THREE.BoxGeometry(0.007, 0.026, 0.004), 6),
        a = (i / 8) * PI * 2;
      s.position.set(Math.cos(a) * 0.036, Math.sin(a) * 0.036, 0.0185);
      s.rotation.z = a - PI / 2 + 0.5;
      drum.add(s);
    }
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * PI * 2 + 0.5,
        b = K.G(
          shade(new THREE.SphereGeometry(0.006, 10, 6), () => 1.4),
          10,
        );
      b.position.set(Math.cos(a) * 0.056, Math.sin(a) * 0.056, 0.013);
      drum.add(b);
    }
    const pull = tint(K.G(new THREE.CylinderGeometry(0.009, 0.009, 0.052, 14), 7), ASH);
    pull.position.set(-0.071, 0.135, -0.055);
    pull.rotation.x = PI / 2;
    put(pull);
    // louvres in the hood, a cream stripe down the case, the filler's brass plate
    for (let i = 0; i < 5; i++)
      put(
        K.G(new THREE.BoxGeometry(0.056, 0.009, 0.006), 6)
          .translateY(0.075 + i * 0.0225)
          .translateZ(0.1165 - Math.abs(i - 2) * 0.0008),
      );
    for (const s of [-1, 1])
      put(
        K.G(new THREE.BoxGeometry(0.003, 0.2, 0.013), 13)
          .translateX(s * 0.0655)
          .translateY(0.1)
          .translateZ(-0.0665),
      );
    put(
      K.G(new THREE.BoxGeometry(0.05, 0.034, 0.004), 10)
        .translateX(-0.03)
        .translateY(-0.015)
        .translateZ(0.0585),
    );
    // the silencer on the right, a sheet of holes; the brass plate with the maker's name; the tank's cap on top, on its chain
    put(
      K.G(new THREE.BoxGeometry(0.035, 0.1, 0.09), 5)
        .translateX(0.075)
        .translateY(0.2)
        .translateZ(-0.03),
      K.G(new THREE.BoxGeometry(0.004, 0.05, 0.036), 10)
        .translateX(-0.0665)
        .translateY(-0.02)
        .translateZ(-0.045),
    );
    const capg = new THREE.Group();
    capg.position.set(0.02, -0.005, 0.066);
    capg.rotation.x = -0.35;
    hold.add(capg);
    capg.add(
      turned(
        K,
        10,
        [
          [0.0, 0.024],
          [0.019, 0.024],
          [0.024, 0.019],
          [0.024, 0.006],
          [0.028, 0.004],
          [0.028, 0.0],
        ],
        0,
      ),
      K.G(new THREE.BoxGeometry(0.036, 0.008, 0.01), 10).translateZ(0.027),
    );
    rivets(
      K,
      hold,
      0.0655,
      [
        [0.24, -0.075],
        [-0.035, 0.02],
        [0.13, -0.08],
      ],
      0.0085,
    );
    // the closed handle behind: black grip, trigger, a guard under it
    const rail = (pts, r, cell, o) => bar(K, cell, pts, r, o);
    put(
      rail(
        [
          [0, -0.045, 0.045],
          [0, -0.09, 0.085],
          [0, -0.14, 0.092],
          [0, -0.185, 0.06],
          [0, -0.2, 0.0],
          [0, -0.18, -0.065],
          [0, -0.13, -0.09],
          [0, -0.05, -0.075],
        ],
        [0.022, 0.0205, 0.0195, 0.0195, 0.0205, 0.02, 0.018, 0.02],
        15,
        { n: 60 },
      ),
      rail(
        [
          [0, -0.112, 0.092],
          [0, -0.152, 0.084],
          [0, -0.187, 0.05],
          [0, -0.2, 0.0],
          [0, -0.186, -0.05],
        ],
        [0.0235, 0.026, 0.027, 0.0265, 0.0245],
        6,
        { n: 30 },
      ),
      tint(
        rail(
          [
            [0, -0.115, -0.03],
            [0, -0.15, -0.012],
            [0, -0.158, 0.02],
          ],
          [0.006, 0.006, 0.004],
          10,
          { n: 14, sides: 8 },
        ),
        [1.1, 1.1, 1.1],
      ),
    );
    // the bent tube in front: up the left side, over the top, down the right; rubber where the hand goes
    const hoop = [
      [-0.07, 0.225, -0.05],
      [-0.115, 0.215, 0.02],
      [-0.118, 0.2, 0.1],
      [-0.085, 0.19, 0.155],
      [0.0, 0.187, 0.17],
      [0.075, 0.19, 0.155],
      [0.1, 0.2, 0.1],
      [0.09, 0.215, 0.03],
      [0.06, 0.225, 0.0],
    ];
    put(
      tint(rail(hoop, [0.0135, 0.0135], 15, { n: 70 }), [1.8, 1.8, 1.85]),
      rail(
        [
          [-0.098, 0.193, 0.14],
          [-0.05, 0.187, 0.167],
          [0.0, 0.187, 0.171],
          [0.052, 0.188, 0.165],
        ],
        [0.0175, 0.0205, 0.0205, 0.0175],
        6,
        { n: 24 },
      ),
    );
    // the guard in front of that hand, and the dogs that bite the timber
    put(
      tint(
        slab(
          K,
          15,
          [
            [0.07, 0.275],
            [0.14, 0.285],
            [0.172, 0.31],
            [0.177, 0.322],
            [0.14, 0.303],
            [0.07, 0.293],
          ],
          0.115,
          { r: 0.004 },
        ),
        [1.5, 1.5, 1.55],
      ),
    );
    for (const x of [-0.04, 0.04])
      put(
        tint(
          slab(
            K,
            13,
            [
              [-0.075, 0.26],
              [-0.07, 0.315],
              [-0.052, 0.285],
              [-0.036, 0.325],
              [-0.018, 0.285],
              [0.0, 0.325],
              [0.018, 0.285],
              [0.036, 0.312],
              [0.045, 0.26],
            ],
            0.008,
            { r: 0.0022, x },
          ),
          BRIGHT,
        ),
      );
    // the guide bar: a plate with a round nose, its rails worn bright, a row of lightening holes
    const y0 = 0.27,
      y1 = 0.9,
      R = 0.04,
      nose = Array.from({ length: 11 }, (_, i) => {
        const a = (i / 10) * PI;
        return [Math.cos(a) * R, y1 + Math.sin(a) * R];
      });
    put(tint(slab(K, 13, [[-R, y0], [R, y0], ...nose], 0.011, { r: 0.003 }), [0.42, 0.46, 0.5]));
    for (let i = 0; i < 4; i++)
      for (const s of [-1, 1]) {
        const h = K.G(new THREE.CylinderGeometry(0.0125 - i * 0.0012, 0.0125 - i * 0.0012, 0.002, 18), 6);
        h.rotation.z = PI / 2;
        h.position.set(s * 0.0056, 0.4 + i * 0.13, 0);
        put(h);
      }
    const nut = tint(K.G(new THREE.CylinderGeometry(0.012, 0.012, 0.016, 6), 10), [1.1, 1.1, 1.1]);
    nut.rotation.z = PI / 2;
    nut.position.set(0, 0.92, 0);
    put(nut);
    // the chain: cutters with a raked tooth and a low drag link between them, in two interleaved sets
    const teeth = [[], []],
      N = 44,
      r = R + 0.007,
      len = 2 * (y1 - y0) + PI * r;
    const cutter = (tall) => {
      const o = slab(
        K,
        13,
        tall
          ? [
              [-0.004, -0.016],
              [0.011, -0.014],
              [0.024, 0.012],
              [0.009, 0.007],
              [0.006, 0.016],
              [-0.004, 0.016],
            ]
          : [
              [-0.004, -0.015],
              [0.006, -0.015],
              [0.009, 0],
              [0.006, 0.015],
              [-0.004, 0.015],
            ],
        tall ? 0.021 : 0.014,
        { r: 0.0022 },
      );
      return tint(o, tall ? [0.85, 0.9, 0.95] : [0.3, 0.3, 0.33]).geometry;
    };
    const kinds = [cutter(true), cutter(false)];
    for (let i = 0; i < N; i++) {
      const run = y1 - y0;
      let d = ((i + 0.5) / N) * len,
        y,
        z,
        turn;
      if (d < run) [y, z, turn] = [y0 + d, r, 0];
      else if ((d -= run) < PI * r) [y, z, turn] = [y1 + Math.sin(d / r) * r, Math.cos(d / r) * r, d / r];
      else [y, z, turn] = [y1 - (d - PI * r), -r, PI];
      const t = kinds[Math.floor(i / 2) % 2 ? 0 : i % 2].clone();
      t.rotateX(-turn);
      t.translate(0, y, z);
      teeth[Math.floor(i / 2) % 2].push(t);
    }
    kinds.forEach((k) => k.dispose());
    [parts.chainA, parts.chainB] = teeth.map((set) => {
      const m = new THREE.Mesh(mergeGeometries(set), K.gmat);
      hold.add(m);
      return m;
    });
    const blur = new THREE.Mesh(
      new THREE.BoxGeometry(0.012, y1 - y0 + 0.06, 0.125),
      new THREE.MeshBasicMaterial({ color: 0xcfd6d8, transparent: true, opacity: 0, depthWrite: false }),
    );
    blur.position.set(0, (y0 + y1) / 2 + 0.03, 0);
    blur.visible = false;
    hold.add(blur);
    parts.blur = blur;
    return {
      K: {
        ready: { p: [0.27, -0.27, -0.52], r: [-1.2, 0.0, 0.4, 0.15] },
        wind: { p: [0.42, -0.22, -0.3], r: [-1.15, 0.0, -0.3] },
        hit: { p: [0.06, -0.27, -0.5], r: [-1.3, 0.0, 0.95] },
        guard: { p: [0.27, -0.27, -0.52], r: [-1.2, 0.0, 0.4, 0.15] },
        lunge: [0.0, -0.02, -0.08],
        antic: [0.02, -0.01, -0.03],
      },
      hands: [
        { at: [0, -0.196, 0.0], rot: [PI / 2, 0, 0] },
        { at: [-0.03, 0.187, 0.169], rot: [0, 0, -PI / 2] },
      ],
      keep: [parts.chainA, parts.chainB],
    };
  });
  const base = rig.anim;
  rig.anim = (st) => {
    const S = st.saw ?? {},
      spin = S.spin ?? 0,
      dead = (S.stall ?? 0) > 0,
      t = st.t ?? 0,
      run = spin > 0.05 && !dead,
      flip = Math.floor(t * 60) % 2 === 0;
    base(st);
    const k = 0.0035 * spin + (S.eng ? 0.0025 : 0); // a running saw shakes in the hands; one that is cutting shakes harder
    if (k > 0) {
      rig.hold.position.x += Math.sin(t * 93) * k;
      rig.hold.position.y += Math.sin(t * 117 + 1) * k + 0.012 * spin;
      rig.hold.position.z += Math.sin(t * 71 + 2) * k;
    }
    if (dead) rig.hold.position.y -= 0.03; // hanging dead
    parts.chainA.visible = !run || flip;
    parts.chainB.visible = !run || !flip;
    parts.blur.visible = run && spin > 0.6;
    parts.blur.material.opacity = 0.32 * spin;
  };
  return rig;
}

export const MELEE_MAKERS = {
  fists: makeFists,
  boathook: makeBoatHook,
  marlinspike: makeMarlinspike,
  mallet: makeMallet,
  axe: makeAxe,
  chainsaw: makeChainsaw,
};

/** a found weapon lying on the floor (the same model, small, lying flat, with a glint): for maps that place one */
export function makePickupMelee(kind, tex, gunTex) {
  const id = kind.replace(/^weapon_/, ''),
    make = MELEE_MAKERS[id];
  const g = new THREE.Group();
  if (!make) return g;
  const rig = make(tex, gunTex);
  rig.anim({ a: 0, b: 0, c: 0, t: 0 });
  const m = rig.hold ?? rig.group;
  for (const gl of rig.gloves ?? []) gl.parent?.remove(gl);
  m.position.set(0, 0.14, 0);
  m.rotation.set(Math.PI / 2, 0, 0);
  m.scale.setScalar(0.5);
  g.add(m); // the weapon alone, lying flat: not the forearms and gloves of the first-person rig
  const glow = new THREE.Mesh(new THREE.IcosahedronGeometry(0.05, 0), new THREE.MeshBasicMaterial({ color: 0xffe08a }));
  glow.position.y = 0.62;
  g.add(glow);
  return g;
}
