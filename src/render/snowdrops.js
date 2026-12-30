// THE SNOWDROPS (a Mender's pod, design/PODS.md 8): three nodding white bells on one root, green light in them, the only thing on the level that looks kind. It rings
// before it opens. Then the two small ones fall over as if somebody had cut them, and the great one throws up its skirt: he was standing under it. Render only.
import * as THREE from 'three';
import { leafGeo, lit, rosette, vine } from './bloom.js';

const pol = (a, r, y) => [Math.sin(a) * r, y, Math.cos(a) * r],
  clamp = (x) => Math.min(1, Math.max(0, x)),
  /** which way each leans, how big it is, how high its bell hangs */
  THREE_OF_THEM = [
    { a: 0, k: 1.1, r: 0.5, y: 1.92 },
    { a: 2.2, k: 0.84, r: 0.56, y: 1.42 },
    { a: 4.2, k: 0.68, r: 0.46, y: 1.05 },
  ];
const end = (f) => pol(f.a, f.r, f.y);
/** the stem of one: up, over, and down to where the bell hangs from it */
const stem = (f) =>
  vine([[0, 0, 0], pol(f.a, 0.07 * f.k, f.y * 0.68), pol(f.a, 0.24 * f.k, f.y * 1.17), pol(f.a, f.r * 0.86, f.y * 1.13), end(f)], [0.055 * f.k, 0.024], {
    nv: 20,
  });
/** one of the three petals of a bell, hung at the origin */
const petal = () => leafGeo([[0.03, 0], [0.22, -0.14], [0.33, -0.46], [0.2, -0.76]], 0.23, { tint: [1.12, 1.12, 1.06], cup: -0.3, nv: 12 }); // prettier-ignore

/** `kit` = { skin, torn, dark, glow } the materials, { fuse, halo, puddle } podmodels.js' own */
export function snowdrops(v, S, { skin, torn, dark, glow }, { fuse, halo, puddle }) {
  rosette(v.still, dark, 7, [[0.06, 0], [0.24, 0.48], [0.5, 0.78], [0.94, 0.62]], 0.13, { vary: 0.3, cup: 0.7, tint: [0.42, 0.72, 0.46] }); // prettier-ignore
  fuse(v.still);
  // the great one's stem stays where it is when all else goes
  const held = new THREE.Group();
  held.add(new THREE.Mesh(stem(THREE_OF_THEM[0]), dark));
  v.hang.add(fuse(held));
  v.bells = THREE_OF_THEM.map((f, i) => {
    if (i) v.body.add(new THREE.Mesh(stem(f), dark));
    const b = new THREE.Group();
    b.add(new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 9), dark));
    for (let j = 0; j < 3; j++) {
      const p = new THREE.Mesh(petal(), skin);
      p.rotation.y = (j * Math.PI * 2) / 3 + f.a + 0.4;
      b.add(p);
    }
    const light = new THREE.Mesh(lit(new THREE.SphereGeometry(0.15, 14, 10), 0.15), glow);
    light.position.y = -0.43;
    light.scale.set(1, 1.4, 1);
    b.add(light);
    fuse(b);
    b.position.set(...end(f));
    b.scale.setScalar(f.k);
    return b;
  });
  fuse(v.body);
  v.body.add(...v.bells, (v.halo = halo(0.85, 1.1, 1.45)));
  v.lightAt = 1.45;
  v.tear = () => {
    // the great one: three petals on hinges at the end of its stem
    const [big, ...small] = THREE_OF_THEM;
    for (let j = 0; j < 3; j++) {
      const h = new THREE.Group();
      h.position.set(...end(big));
      h.rotation.order = 'YXZ';
      h.rotation.y = (j * Math.PI * 2) / 3 + 0.4;
      h.scale.setScalar(big.k);
      h.userData.skirt = j;
      h.add(new THREE.Mesh(petal(), torn));
      v.petals.push(h);
    }
    // the small ones: stem and bell in one, on a hinge at the root
    for (const f of small) {
      const h = new THREE.Group(),
        lean = new THREE.Group();
      h.rotation.y = f.a;
      h.userData.cut = f;
      lean.add(new THREE.Mesh(stem({ ...f, a: 0 }), dark));
      for (let j = 0; j < 3; j++) {
        const p = new THREE.Mesh(petal(), torn);
        p.position.set(...end({ ...f, a: 0 }));
        p.rotation.y = (j * Math.PI * 2) / 3;
        p.scale.setScalar(f.k);
        lean.add(p);
      }
      h.add(lean);
      v.petals.push(h);
    }
    v.pool = puddle(S, 0.04);
    v.hang.add(...v.petals);
    v.group.add(v.pool);
  };
  return v;
}

/** it rings: `k` 0..1 = how near it is to opening, `kick` = the beat */
export function ring(v, k, kick, t) {
  v.bells.forEach((b, i) => {
    b.rotation.x = (0.5 * k + 0.35 * k * kick) * Math.sin(t * (15 + 4 * i) + i * 2);
    b.rotation.z = 0.3 * k * Math.sin(t * (12 + 3 * i) + i);
    b.scale.setScalar(THREE_OF_THEM[i].k * (1 + 0.1 * k * kick));
  });
}
/** how far a small one goes over: until its head is on the ground */
const lies = (f) => Math.atan2(f.y - 0.78 * f.k, f.r + 0.25 * f.k);
/** `u` seconds after it broke */
export function lift(v, u, wet) {
  for (const h of v.petals) {
    const f = h.userData.cut;
    if (f) {
      // over it goes, faster and faster, and once off the ground again
      const down = clamp(u / 0.62) ** 2,
        hit = Math.max(0, u - 0.62),
        lean = h.children[0];
      lean.rotation.x = lies(f) * (down - 0.1 * Math.abs(Math.sin(hit * 10)) * Math.exp(-hit * 6));
    } else {
      const w = Math.max(0, u - 0.03 * h.userData.skirt),
        up = 1 - (1 - clamp(w / 0.2)) ** 3 + 0.22 * Math.sin(Math.min(w, 2) * 14) * Math.exp(-w * 4);
      h.rotation.x = -2.5 * up;
      h.children[0].scale.set(1 - 0.4 * wet, 1 - 0.12 * wet, 1 - 0.12 * wet);
    }
  }
}
