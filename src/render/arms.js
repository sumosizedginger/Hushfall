// INES'S ARMS: the oilskin coat, one sleeve that bends at a real elbow. The arm is solved every frame from a shoulder to a wrist: an upper arm and a forearm of
// fixed length, the elbow going out and down (`pole`); a hand out of reach drags the SHOULDER toward it (the body leans into the blow) instead of stretching the arm.
// The cloth: stiff oiled cotton does not ripple like a hose. It breaks into a few hard folds, deep on the inside of the elbow, it bunches above the cuff, and it is
// rubbed pale on every ridge and black in every crease (painted in the corners, so the folds are there in any light). `last` = { S, E, W } of the latest solve (the tests
// project them).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const RINGS = 56,
  SIDES = 20,
  UP = new THREE.Vector3(0, 1, 0);
const lin = (r, g, b) => new THREE.Color().setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace).toArray();
const COAT = { cloth: lin(172, 130, 38), ridge: lin(214, 172, 66), crease: lin(44, 33, 20), wet: lin(78, 62, 34) },
  STRAP = { hide: lin(82, 52, 32), edge: lin(136, 92, 56), brass: lin(214, 168, 78), linen: lin(214, 199, 166), shade: lin(96, 78, 54) };
const blend = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const smooth01 = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** the fold at t (0 shoulder .. 1 wrist) and angle a (0 = the inside of the bend is at PI): -1 in a crease .. 1 on a ridge */
function crease(t, a) {
  const inside = 0.5 - 0.5 * Math.cos(a), // 0 on the elbow's point, 1 in the bend
    elbow = Math.exp(-(((t - 0.52) / 0.17) ** 2)),
    bunch = smooth01(0.8, 0.95, t),
    hard = (x) => 1 - 2 * Math.abs(Math.sin(x)) ** 0.7; // (a hard valley, a round ridge)
  const across = -hard(t * 44 + 1.3 * Math.sin(a + 0.6) + 0.5 * Math.sin(2 * a)) * elbow * (0.25 + 0.95 * inside),
    drag = -hard(t * 21 + 1.05 * a + 0.8 * Math.sin(a - 1)) * 0.5 * (1 - 0.6 * elbow) * smooth01(0.02, 0.2, t),
    stack = -hard(t * 60 + 0.9 * Math.sin(a * 2 + 1)) * 0.75 * bunch;
  return Math.max(-1, Math.min(1, across + drag * (1 - bunch) + stack));
}
const radiusAt = (r, t) =>
  r * (1.34 - 0.14 * smooth01(0, 0.45, t) + 0.1 * Math.exp(-(((t - 0.6) / 0.11) ** 2)) - 0.4 * smooth01(0.62, 0.95, t) + 0.05 * smooth01(0.9, 1, t));

const FOLD = new Float32Array((RINGS + 1) * (SIDES + 1)),
  DYE = new Float32Array((RINGS + 1) * (SIDES + 1) * 3);
for (let i = 0; i <= RINGS; i++)
  for (let k = 0; k <= SIDES; k++) {
    const j = i * (SIDES + 1) + k,
      a = ((k % SIDES) / SIDES) * Math.PI * 2,
      t = i / RINGS,
      f = crease(t, a),
      stain = 0.5 + 0.5 * Math.sin(t * 19 + 2 * Math.sin(a * 2 + t * 9));
    FOLD[j] = 1 + 0.1 * f;
    let c = blend(COAT.cloth, COAT.wet, 0.55 * smooth01(0.45, 0.95, stain));
    c = blend(c, COAT.ridge, 0.8 * smooth01(0.1, 0.65, f));
    c = blend(c, COAT.crease, 0.9 * (1 - smooth01(-0.55, 0, f)));
    DYE.set(c, j * 3);
  }
function sleeveGeometry() {
  const n = (RINGS + 1) * (SIDES + 1),
    g = new THREE.BufferGeometry(),
    idx = [];
  for (let i = 0; i < RINGS; i++)
    for (let k = 0; k < SIDES; k++) {
      const a = i * (SIDES + 1) + k,
        c = a + SIDES + 1;
      idx.push(a, a + 1, c, a + 1, c + 1, c);
    }
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('color', new THREE.BufferAttribute(DYE.slice(), 3));
  g.setIndex(idx);
  g.userData = { rings: RINGS + 1, sides: SIDES + 1 };
  return g;
}
const K0 = 0.4,
  K1 = 0.6;
/** two straight bones and a short bend between them */
function line(S, E, W, u, P, T) {
  if (u <= K0) {
    P.lerpVectors(S, E, u / 0.5);
    T.subVectors(E, S).normalize();
  } else if (u >= K1) {
    P.lerpVectors(E, W, (u - 0.5) / 0.5);
    T.subVectors(W, E).normalize();
  } else {
    const t = (u - K0) / (K1 - K0),
      a = K0 / 0.5,
      b = (K1 - 0.5) / 0.5,
      k0 = (1 - t) * (1 - t),
      k1 = 2 * t * (1 - t),
      k2 = t * t;
    P.set(0, 0, 0)
      .addScaledVector(S, k0 * (1 - a))
      .addScaledVector(E, k0 * a + k1 + k2 * (1 - b))
      .addScaledVector(W, k2 * b);
    T.set(0, 0, 0)
      .addScaledVector(E, (1 - t) * (1 - a) - t * b)
      .addScaledVector(S, -(1 - t) * (1 - a))
      .addScaledVector(W, t * b)
      .normalize();
  }
}

/** a turned ring of cloth or hide: `prof` = [radius, y, paint] up the arm; `wave` = how far from round it hangs */
function turn(r, prof, wave = 0, sides = 28) {
  const pos = [],
    col = [],
    idx = [];
  prof.forEach(([q, y, paint], i) => {
    for (let k = 0; k <= sides; k++) {
      const a = ((k % sides) / sides) * Math.PI * 2,
        w = 1 + wave * (Math.sin(3 * a + 1) + 0.6 * Math.sin(5 * a + i * 0.4));
      pos.push(Math.sin(a) * q * r * w, y + 0.12 * r * wave * 10 * Math.sin(2 * a + 0.7), Math.cos(a) * q * r * w);
      const c = 1 - 0.22 * (0.5 + 0.5 * Math.sin(5 * a + i * 0.4 + 2.6)) * (wave ? 1 : 0);
      col.push(...paint.map((v) => v * c));
      if (i && k < sides) {
        const n = i * (sides + 1) + k,
          m = n - sides - 1;
        idx.push(m, m + 1, n, m + 1, n + 1, n);
      }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g.toNonIndexed();
}
const dyed = (g, c) => {
  const q = g.index ? g.toNonIndexed() : g,
    n = q.attributes.position.count,
    a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set(c, i * 3);
  q.setAttribute('color', new THREE.BufferAttribute(a, 3));
  q.deleteAttribute('uv');
  return q;
};
/** the turned-back cuff with its rolled edge, a strap and buckle round it, the linen coming out of it (+y is toward the hand) */
function cuffGeometry(r) {
  const { cloth, ridge, crease: dark, wet } = COAT;
  // the wrist: linen wound round it, a ball at the end so that a bent hand still sits on something
  const bound = [[0.55, -0.1, STRAP.shade]];
  for (let i = 0; i < 4; i++) {
    const y = -0.036 + i * 0.0125;
    bound.push([0.555, y - 0.011, STRAP.shade], [0.585, y - 0.0085, STRAP.linen], [0.565, y, STRAP.linen]);
  }
  for (let i = 0; i <= 5; i++) {
    const a = (i / 5) * (Math.PI / 2 - 0.05);
    bound.push([0.56 * Math.cos(a), 0.0015 + 0.56 * r * Math.sin(a), STRAP.linen]);
  }
  const parts = [
    turn(r, bound, 0.012).translate(0, 0.024, 0),
    turn(
      r,
      [
        [0.8, -0.115, dark],
        [1.0, -0.112, wet],
        [1.045, -0.1, ridge],
        [1.03, -0.088, cloth],
        [1.0, -0.055, cloth],
        [0.98, -0.022, cloth],
        [0.98, -0.012, ridge],
        [0.95, 0.0, ridge],
        [0.86, 0.005, wet],
        [0.66, 0.001, dark],
        [0.42, -0.012, dark],
      ],
      0.022,
    ),
    turn(r, [
      [0.98, -0.076, STRAP.edge],
      [1.075, -0.074, STRAP.edge],
      [1.085, -0.068, STRAP.hide],
      [1.085, -0.048, STRAP.hide],
      [1.075, -0.042, STRAP.edge],
      [0.98, -0.04, STRAP.edge],
    ]),
  ];
  const bar = (w, h, x, y) => {
    const b = new THREE.BoxGeometry(w * r, h * r, 0.07 * r, 4);
    b.translate(x * r, y, 0);
    const p = b.attributes.position; // (bent round the arm)
    for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + Math.sqrt(Math.max(0, 1.12 ** 2 * r * r - p.getX(i) ** 2)));
    return dyed(b, STRAP.brass);
  };
  for (const s of [-1, 1]) parts.push(bar(0.62, 0.1, 0, -0.058 + s * 0.27 * r), bar(0.1, 0.62, s * 0.27, -0.058));
  parts.push(bar(0.4, 0.07, 0.05, -0.058));
  const g = mergeGeometries(parts.map((p) => (p.attributes.uv && p.deleteAttribute('uv'), p)));
  parts.forEach((p) => p.dispose());
  return g;
}

export function arm(sleeve, r = 0.04, upper = 0.5, fore = 0.5) {
  const geo = sleeveGeometry(),
    skin = new THREE.Mesh(geo, sleeve),
    cuff = new THREE.Mesh(cuffGeometry(r), sleeve),
    g = new THREE.Group();
  skin.frustumCulled = false;
  skin.userData.sleeve = true;
  cuff.renderOrder = 1; // (it lies on the sleeve, and the sleeve writes no depth: it fades in the sights)
  g.add(skin);
  const SWING = 14, // radians a second
    was = new THREE.Vector3(),
    V = () => new THREE.Vector3(),
    [S, W, E, H, d, p, t, P, Tn, Nn, Bn, side] = Array.from({ length: 12 }, V),
    basis = new THREE.Matrix4();
  const pos = geo.attributes.position,
    nor = geo.attributes.normal;
  return {
    mesh: g,
    cuff,
    last: { S, E, W },
    /**
     * `wrist` = where the hand's own wrist is (handshop.js wristOf); without it, a hand's length short of the hand's middle. `out` = the way the hand's bones point
     * (outOf): where the wrist would have to bend further than one does, the elbow comes round to meet it. `dress` = false: the bones only, the sleeve stays as it was
     */
    aim(shoulder, hand, pole, wrist, out, pull = 1, dt = 9, dress = true) {
      S.set(...shoulder);
      if (wrist) W.set(...wrist);
      else {
        H.set(...hand);
        d.subVectors(H, S);
        W.copy(H).addScaledVector(d, -0.07 / (d.length() || 1e-6));
      }
      d.subVectors(W, S);
      let dd = d.length();
      const reach = (upper + fore) * 0.97;
      if (dd > reach) {
        S.addScaledVector(d, (dd - reach) / dd);
        d.subVectors(W, S);
        dd = d.length();
      } // out of reach: the body leans into it
      d.divideScalar(dd || 1e-6);
      // (clamped: a hand nearer the shoulder than |upper - fore| cannot be folded to: tests/properties.test.js P20)
      const a = Math.max(-upper, Math.min(upper, (upper * upper - fore * fore + dd * dd) / (2 * (dd || 1e-6)))),
        h = Math.sqrt(Math.max(0, upper * upper - a * a));
      const elbow = (k) => {
        p.set(...pole).normalize();
        if (k) p.addScaledVector(side.set(...out), k);
        p.addScaledVector(d, -p.dot(d));
        if (p.lengthSq() < 1e-6) p.set(0, -1, 0);
        p.normalize();
        E.copy(S).addScaledVector(d, a).addScaledVector(p, h);
      };
      elbow(0);
      if (out) {
        const c = t
          .subVectors(E, W)
          .normalize()
          .dot(side.set(...out)); // the cosine of the wrist's bend
        if (c < 0.6) elbow(1.7 * pull * smooth01(0.6, -0.3, c));
      }
      // it swings round the line from shoulder to wrist no faster than an arm does (`dt` = seconds since the last picture; a long time = where it belongs at once)
      if (dt < 0.2) {
        was.addScaledVector(d, -was.dot(d));
        if (was.lengthSq() > 1e-6) {
          was.normalize();
          const far = Math.atan2(side.crossVectors(was, p).dot(d), was.dot(p)),
            go = Math.max(-SWING * dt, Math.min(SWING * dt, far));
          p.copy(was).applyAxisAngle(d, go);
          E.copy(S).addScaledVector(d, a).addScaledVector(p, h);
        }
      }
      was.copy(p);
      if (!dress) return; // (only asked where the bones go: the cloth is the dear part)
      const cloth = 1 - (0.85 * r) / (2 * fore); // (the cloth ends under the cuff, short of the wrist)
      for (let i = 0; i <= RINGS; i++) {
        const u = i / RINGS,
          rad = radiusAt(r, u);
        line(S, E, W, u * cloth, P, Tn);
        Nn.copy(p).addScaledVector(Tn, -p.dot(Tn)).normalize();
        Bn.crossVectors(Tn, Nn);
        for (let k = 0; k <= SIDES; k++) {
          const ang = ((k % SIDES) / SIDES) * Math.PI * 2,
            j = i * (SIDES + 1) + k,
            ca = Math.cos(ang) * rad * FOLD[j],
            sa = Math.sin(ang) * rad * FOLD[j];
          pos.setXYZ(j, P.x + Nn.x * ca + Bn.x * sa, P.y + Nn.y * ca + Bn.y * sa, P.z + Nn.z * ca + Bn.z * sa);
        }
      }
      pos.needsUpdate = true;
      geo.computeVertexNormals();
      for (let i = 0; i <= RINGS; i++) {
        const j0 = i * (SIDES + 1),
          j1 = j0 + SIDES;
        nor.setXYZ(j0, (nor.getX(j0) + nor.getX(j1)) / 2, (nor.getY(j0) + nor.getY(j1)) / 2, (nor.getZ(j0) + nor.getZ(j1)) / 2);
        nor.setXYZ(j1, nor.getX(j0), nor.getY(j0), nor.getZ(j0));
      } // no lighting seam where the tube closes
      nor.needsUpdate = true;
      t.subVectors(W, E).normalize();
      cuff.position.copy(W).addScaledVector(t, -0.024); // (the cuff stops short of the wrist)
      side.crossVectors(UP, t);
      if (side.lengthSq() < 1e-6) side.set(1, 0, 0);
      side.normalize();
      Nn.crossVectors(side, t).multiplyScalar(-1); // the buckle on the upper side, where the eye is
      side.crossVectors(t, Nn);
      cuff.quaternion.setFromRotationMatrix(basis.makeBasis(side, t, Nn));
    },
  };
}
