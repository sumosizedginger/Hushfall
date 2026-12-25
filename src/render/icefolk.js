// WHAT WAS PUT AWAY IN THE ICE (Fishmarket Rows): break a stack and what its faces showed slides out of it. Fish, stiff as boards. In a few of them somebody, knees up
// as he was laid in, in his oilskins with his hat over his face and a lot tag on his boot: he comes out WHOLE and never shatters, no face is ever seen, nobody says a
// word about him and nothing is gained by it. In two of them somebody who is not dead (engine/smash.js `iced`): the ice he stood in falls off him as he comes.
// `inTheIce` says who is where; the pictures on the faces (props_market.js) ask it too, so nothing falls out that could not be seen. Drawn only; a loaded save
// finds them lying where they came to rest.
import * as THREE from 'three';
import { mergeStatic } from './merge.js';
import { lam } from './models.js';
import { Kit, chance } from './props_quay.js';

const TAU = Math.PI * 2,
  FROST = [0.12, 0.4, 0.84],
  DIM = [0.2, 0.28, 0.42], // (frozen cloth and scale: dull, and cold)
  // (blue enough to stay blue under a street lamp)
  ease = (t) => 1 - (1 - t) ** 3;

/** what each of the four faces of stack `seed` shows. One person to a stack at most, and on a side that looks into an aisle, never at the next stack */
export function inTheIce(seed, alive = false) {
  if (alive) return Array(4).fill('waiting');
  const his = chance(seed, 71) < 0.3 ? (chance(seed, 72) < 0.5 ? 1 : 3) : -1;
  return [0, 1, 2, 3].map((s) => (s === his ? 'sleeper' : chance(seed * 3 + s, 7) < 0.7 ? 'herring' : 'ray'));
}

/** frost lies on what looks up: `k` 0..1 */
function rime(group, k) {
  group.traverse((m) => {
    if (!m.isMesh) return;
    m.geometry.computeVertexNormals();
    const { color: c, normal: n, position: p } = m.geometry.attributes;
    for (let i = 0; i < c.count; i++) {
      // in drifts, thickest on what looks up: the coat shows between them
      const drift = Math.sin(p.getX(i) * 11 + 1.7 * Math.sin(p.getZ(i) * 9)) * Math.cos(p.getZ(i) * 13 + p.getY(i) * 8);
      const f = k * Math.min(1, Math.max(0.12, 0.55 * Math.max(0, n.getY(i)) + 0.65 * drift));
      c.setXYZ(i, ...[c.getX(i), c.getY(i), c.getZ(i)].map((v, q) => v * DIM[q] + (FROST[q] - v * DIM[q]) * f));
    }
  });
  return group;
}

/** the kit's tubes are wound inside out (their material is lit on both sides): these are turned, so that the frost lies on top of an arm and not under it */
function limb(k, ...how) {
  k.tube(...how);
  const g = k.parts.get(how[0]).at(-1);
  for (const [name, a] of Object.entries(g.attributes))
    for (let i = 0; i < a.count; i += 3)
      for (let c = 0; c < a.itemSize; c++) {
        const [p, q] = [(i + 1) * a.itemSize + c, (i + 2) * a.itemSize + c];
        [a.array[p], a.array[q]] = [a.array[q], a.array[p]];
        if (name === 'normal') for (const j of [i * a.itemSize + c, p, q]) a.array[j] *= -1;
      }
}

/** him, on his side along x, his back to -z: 1.2 m, curled */
export function iceSleeper(seed = 0) {
  const k = new Kit(),
    coat = [0x9a6c14, 0x2c3e58, 0x4c5c38, 0x6c2c1c][Math.floor(chance(seed, 1) * 4)],
    dark = 0x1e242c,
    folds = (hex) => (t, u) => new THREE.Color(hex).multiplyScalar(0.72 + 0.3 * Math.abs(Math.sin(t * 9 + u * 7))).toArray();
  // the back of him, the coat to his knees
  limb(
    k,
    'plain',
    [
      [-0.34, 0.2, 0.02],
      [-0.14, 0.215, -0.09],
      [0.12, 0.225, -0.08],
      [0.3, 0.215, 0.02],
    ],
    (t) => 0.165 + 0.035 * Math.sin(t * Math.PI),
    folds(coat),
    10,
    10,
  );
  k.ball('plain', 0.18, coat, [-0.36, 0.2, 0.05], [1, 1, 1.1], 10);
  k.ball('plain', 0.17, coat, [0.3, 0.21, 0.03], [0.9, 1.1, 1], 10);
  k.ball('plain', 0.17, () => new THREE.Color(coat).multiplyScalar(0.6).toArray(), [-0.02, 0.19, 0.2], [1.7, 0.95, 1.5], 10); // (the skirts of the coat, round his knees)
  for (const [y, z] of [
    [0.13, 0],
    [0.3, -0.03],
  ]) {
    // knees to his chest, one on the other, and the boots under him
    limb(k, 'plain', [[-0.36, y, 0.06], [-0.2, y + 0.01, 0.36 + z], [-0.1, y, 0.5 + z]], (t) => 0.115 - 0.02 * t, folds(coat), 6, 8); // prettier-ignore
    limb(k, 'plain', [[-0.1, y, 0.5 + z], [-0.28, y - 0.01, 0.44 + z], [-0.47, y - 0.02, 0.36 + z]], 0.082, dark, 5, 8); // prettier-ignore
    k.ball('plain', 0.09, dark, [-0.52, y - 0.02, 0.41 + z], [0.8, 0.95, 1.7], 8);
    k.box('plain', 0.03, 0.15, 0.27, 0xb8b2a0, [-0.585, y - 0.02, 0.43 + z]);
  }
  for (const [y, reach] of [
    [0.12, 0.02],
    [0.33, 0],
  ])
    // his arms round his knees, the hands up his sleeves
    limb(
      k,
      'plain',
      [
        [0.28, y, 0.06],
        [0.2, y + 0.02, 0.3 + reach],
        [0.0, y - 0.02, 0.5 + reach],
        [-0.12, y - 0.04, 0.6],
      ],
      (t) => 0.082 - 0.016 * t,
      folds(coat),
      8,
      8,
    );
  limb(
    k,
    'plain',
    [
      [0.38, 0.2, 0.03],
      [0.47, 0.17, 0.08],
    ],
    0.075,
    0x8a8c78,
    2,
    8,
  ); // (his scarf)
  for (const y of [0.08, 0.27]) k.ball('plain', 0.085, 0x5a3c28, [-0.15, y, 0.63], [1.1, 0.8, 1], 8); // (mittens)
  // the hat has slid down over all of it: brim, crown, the flap at the back
  k.ball('plain', 0.125, dark, [0.52, 0.15, 0.13], [1, 1, 1], 10);
  k.place([0.545, 0.17, 0.17], [1.02, 0.2, -0.75]);
  k.add(
    'plain',
    new THREE.LatheGeometry(
      [
        [0.27, -0.03],
        [0.25, 0],
        [0.15, 0.035],
        [0.145, 0.11],
        [0.1, 0.18],
        [0.004, 0.2],
      ].map((p) => new THREE.Vector2(...p)),
      14,
    ),
    folds(coat),
    [0, 0, 0],
    [0, 0, 0],
    [1, 1, 1.12],
  );
  k.place();
  // the tag on his boot, as on a side of fish
  k.bar('plain', [-0.5, 0.36, 0.38], [-0.56, 0.3, 0.6], 0.012, 0xc8a868);
  k.box('plain', 0.15, 0.012, 0.1, 0xe0b848, [-0.57, 0.292, 0.65], [0.3, 0.4, 0.1]);
  const him = rime(k.group(), 0.85);
  // the ice that is still on him
  const c = new Kit();
  for (let i = 0; i < 7; i++) {
    const a = chance(seed, i + 20) * TAU;
    c.add(
      'plain',
      new THREE.IcosahedronGeometry(0.06 + 0.07 * chance(seed, i + 30), 0),
      [0.1, 0.36, 0.8],
      [Math.cos(a) * 0.52, 0.05 + 0.03 * (i % 2), Math.sin(a) * 0.4 + 0.12],
      [a, a * 2, 0],
      [1.4, 0.8, 1],
    );
  }
  c.box('plain', 0.62, 0.1, 0.3, [0.08, 0.32, 0.74], [0.02, 0.06, -0.24], [0.05, 0.12, 0.04]);
  him.add(...c.group().children);
  mergeStatic(him);
  him.scale.setScalar(1.18);
  him.children[0].material = lam({ vertexColors: true, side: THREE.DoubleSide, emissive: 0x081826 });
  return him;
}

/** a frozen fish, 0.7 m, flat on the ground, nose to +x */
function stiffFish() {
  const k = new Kit(),
    body = new THREE.LatheGeometry(
      [
        [0.004, -0.34],
        [0.05, -0.3],
        [0.088, -0.16],
        [0.085, 0],
        [0.05, 0.18],
        [0.018, 0.27],
      ].map((p) => new THREE.Vector2(...p)),
      8,
    );
  k.add('plain', body, (x, y, z) => (z > 0.02 ? [0.2, 0.32, 0.42] : [0.62, 0.74, 0.8]), [0, 0.06, 0], [Math.PI / 2, 0, Math.PI / 2], [1, 1, 0.62]);
  for (const s of [-1, 1])
    k.add('plain', new THREE.CircleGeometry(0.1, 3), [0.24, 0.36, 0.46], [-0.31, 0.062, s * 0.05], [-Math.PI / 2, 0, s * 0.5], [1, 0.5, 1]);
  k.add('plain', new THREE.CircleGeometry(0.014, 6), [0.9, 0.86, 0.6], [0.26, 0.105, 0.012], [-Math.PI / 2, 0, 0]);
  const g = rime(k.group(), 0.6);
  mergeStatic(g);
  return g.children[0];
}
const FISH = 9, // to a stack that holds fish
  FALL = 0.42; // s from the middle of the stack to the stones
const LUMPS = 44, // to a stack that has just broken, for the last FEW of them
  FEW = 4;
/** cracks on its four faces: struck once, and the next one breaks it */
function cracks() {
  const k = new Kit();
  for (let s = 0; s < 4; s++) {
    const yaw = (s * Math.PI) / 2;
    k.place([Math.sin(yaw) * 1.02, 0, Math.cos(yaw) * 1.02], [0, yaw, 0]);
    const from = [0.5 * (chance(s, 1) - 0.5), 1.3 + 0.5 * chance(s, 2)];
    for (let i = 0; i < 7; i++) {
      let [x, y] = from,
        a = (i / 7) * TAU + 0.5 * chance(s, i + 5);
      for (let q = 0; q < 4; q++) {
        const L = 0.16 + 0.2 * chance(s * 7 + i, q),
          to = [Math.max(-0.95, Math.min(0.95, x + Math.cos(a) * L)), Math.max(0.12, Math.min(2.85, y + Math.sin(a) * L))];
        k.bar('plain', [x, y, 0], [...to, 0], 0.004, [0.93, 1.08, 1.16], 0.034 - 0.007 * q);
        [x, y] = to;
        a += 1.5 * (chance(s * 11 + i, q + 9) - 0.5);
      }
    }
  }
  const g = k.group();
  mergeStatic(g);
  return g.children[0];
}
const O = new THREE.Object3D(),
  NOWHERE = new THREE.Matrix4().makeScale(0, 0, 0);

export class IceFolk {
  constructor(group, map) {
    this.group = group;
    this.map = map;
    this.stacks = map.props.flatMap((p, i) => (p.kind === 'ice' ? [{ p, i, sides: inTheIce(i + 1, !!p.iced), t0: null }] : []));
    this.shells = [];
    if (!this.stacks.length) return;
    const f = stiffFish();
    this.fish = new THREE.InstancedMesh(f.geometry, f.material, this.stacks.length * FISH);
    this.fish.frustumCulled = false;
    for (let i = 0; i < this.fish.count; i++) this.fish.setMatrixAt(i, NOWHERE);
    const s = new Kit();
    s.add(
      'plain',
      new THREE.IcosahedronGeometry(0.15, 0),
      (x, y) => [0.05, 0.27, 0.66].map((v) => v + 1.0 * Math.max(0, y)),
      [0, 0, 0],
      [0.4, 0.2, 0],
      [1, 1.3, 0.7],
    );
    this.lump = s.group().children[0];
    this.lump.material = lam({ vertexColors: true, emissive: 0x14364e }); // (ice is blue under a lamp too)
    const c = cracks();
    this.cracked = new THREE.InstancedMesh(c.geometry, c.material, this.stacks.length);
    this.lumps = new THREE.InstancedMesh(this.lump.geometry, this.lump.material, LUMPS * FEW);
    for (const m of [this.cracked, this.lumps]) {
      m.frustumCulled = false;
      for (let i = 0; i < m.count; i++) m.setMatrixAt(i, NOWHERE);
    }
    this.falls = []; // the last few that broke: { s, n: its place in the pool }
    this.next = 0;
    group.add(this.fish, this.cracked, this.lumps);
  }
  /** somebody came out of it alive */
  thaw(e, now) {
    const m = new THREE.InstancedMesh(this.lump.geometry, this.lump.material, 16);
    m.frustumCulled = false;
    m.userData.dressing = true;
    this.group.add(m);
    this.shells.push({ id: e.id, t0: now, m });
  }
  update(w, now) {
    if (!this.fish) return;
    const gone = w.smash?.gone;
    if (gone && gone.length !== this.seen)
      for (const s of this.stacks)
        if (s.t0 === null && gone.includes(s.i)) {
          s.t0 = this.seen === undefined ? -99 : now; // (broken before this view was made: they lie where they lie)
          s.done = false;
          if (s.t0 === now) {
            this.falls = this.falls.filter((q) => q.n !== this.next);
            this.falls.push({ s, n: this.next });
            this.next = (this.next + 1) % FEW;
          }
          const side = s.sides.indexOf('sleeper');
          if (side < 0) continue;
          s.him = iceSleeper(s.i);
          s.out = (side * Math.PI) / 2;
          s.him.traverse((o) => (o.userData.dressing = true)); // (stepped over: not ground)
          this.group.add(s.him);
        }
    this.seen = gone?.length ?? 0;
    this.crack(w);
    this.falls = this.falls.filter((q) => this.shatter(q, now - q.s.t0));
    for (const [n, s] of this.stacks.entries()) if (s.t0 !== null && !s.done) this.spill(s, n, now - s.t0);
    this.shells = this.shells.filter((q) => this.shed(w, q, now - q.t0));
  }
  floor = (x, z) => this.map.floor(Math.floor(x / this.map.cell), Math.floor(z / this.map.cell));
  crack(w) {
    for (const [n, s] of this.stacks.entries()) {
      const on = s.t0 === null && w.smash?.hp?.[s.i] !== undefined;
      if (on === !!s.on) continue;
      s.on = on;
      O.position.set(s.p.x, this.floor(s.p.x, s.p.z), s.p.z);
      O.rotation.set(0, 0, 0);
      O.updateMatrix();
      this.cracked.setMatrixAt(n, on ? O.matrix : NOWHERE);
      this.cracked.instanceMatrix.needsUpdate = true;
    }
  }
  /** lumps of it, thrown out, down, once up again, and then they melt. False when the last has */
  shatter({ s, n }, t) {
    const { x, z } = s.p,
      f0 = this.floor(x, z);
    for (let i = 0; i < LUMPS; i++) {
      const c = (q) => chance(s.i * 3 + i, q),
        a = TAU * c(1),
        big = 0.5 + 1.5 * c(2) ** 2,
        up = 0.2 + 2.5 * c(3),
        v = 1.4 * c(4),
        land = (v + Math.sqrt(v * v + 44 * up)) / 22,
        hop = 0.3 * c(5),
        t2 = t - land,
        y = t < land ? up + v * t - 11 * t * t : Math.max(0, 22 * hop * t2 - 44 * t2 * t2) * 0.5,
        out = 0.5 + 0.35 * c(6) + (0.5 + 1.5 * c(7)) * ease(Math.min(1, t / (land + 0.5))),
        q = [x + Math.cos(a) * out, z + Math.sin(a) * out],
        near = Math.abs(this.floor(...q) - f0) < 0.1 ? q : [x + Math.cos(a) * 0.8, z + Math.sin(a) * 0.8];
      O.position.set(near[0], f0 + 0.09 * big + y, near[1]);
      O.rotation.set(a + 6 * Math.min(t, land + 0.3), i, a * 2 + 4 * Math.min(t, land + 0.3));
      O.scale.setScalar(big * Math.max(0.0001, Math.min(1, (2.4 + 2.5 * c(8) - t) / 1.4)));
      O.updateMatrix();
      this.lumps.setMatrixAt(n * LUMPS + i, O.matrix);
    }
    O.scale.setScalar(1);
    this.lumps.instanceMatrix.needsUpdate = true;
    return t < 5;
  }
  /** down, along the wet stones, and still */
  spill(s, n, t) {
    const { x, z } = s.p,
      floor = this.floor(x, z),
      fall = Math.min(1, t / FALL),
      slide = ease(Math.min(1, Math.max(0, t - FALL) / 0.8));
    if (s.him) {
      const far = 0.15 + 0.3 * fall + 0.45 * slide;
      s.him.position.set(x + Math.sin(s.out) * far, floor + 1.15 * (1 - fall * fall), z + Math.cos(s.out) * far);
      s.him.rotation.set(0, s.out - 0.5 + 0.9 * slide, (1 - fall) * 1.3, 'YXZ'); // he was upright in it
    }
    if (!s.p.iced)
      for (let i = 0; i < FISH; i++) {
        const a = TAU * chance(s.i, i),
          r = 0.35 + 0.95 * chance(s.i, i + 40),
          up = 0.5 + 2 * chance(s.i, i + 60),
          k = Math.min(1, t / Math.sqrt((2 * up) / 22)),
          on = ease(Math.min(1, Math.max(0, t - 0.3) / 0.7));
        O.position.set(
          x + Math.cos(a) * r * (0.4 + 0.3 * k + 0.3 * on),
          floor + up * (1 - k * k) + 0.012 * i * k,
          z + Math.sin(a) * r * (0.4 + 0.3 * k + 0.3 * on),
        );
        O.rotation.set((1 - k) * 2 * (chance(s.i, i + 80) - 0.5), a * 3 + 1.2 * on, (1 - k) * 1.4);
        O.updateMatrix();
        this.fish.setMatrixAt(n * FISH + i, O.matrix);
        this.fish.instanceMatrix.needsUpdate = true;
      }
    s.done = t > 2;
  }
  /** the ice he stood in lets go of him, from the top down. False when the last of it has melted */
  shed(w, { id, m }, t) {
    const e = w.enemies.find((q) => q.id === id);
    if (!e || t > 5) {
      this.group.remove(m);
      m.dispose();
      return false;
    }
    for (let i = 0; i < m.count; i++) {
      const a = i * 2.4,
        y = 1.95 - i * 0.115,
        off = Math.max(0, t - 0.35 - i * 0.2),
        fell = Math.min(y - 0.05, 11 * off * off),
        r = 0.34 + 0.05 * Math.sin(i * 5) + Math.min(0.5, off * 0.9);
      O.position.set(e.x + Math.cos(a) * r, (e.y ?? 0) + y - fell, e.z + Math.sin(a) * r);
      O.rotation.set(a, off * 5, a * 2);
      O.scale.setScalar((0.8 + 0.5 * chance(i, 9)) * Math.max(0.001, Math.min(1, 2.2 - off)));
      O.updateMatrix();
      m.setMatrixAt(i, O.matrix);
    }
    O.scale.setScalar(1);
    m.instanceMatrix.needsUpdate = true;
    return true;
  }
}
