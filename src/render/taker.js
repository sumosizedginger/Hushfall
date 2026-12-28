// THE FLOWER THAT TAKES YOU (engine/freight.js at the end of level 2, engine/lift.js on level 5): one body for both. It is a bloom of the bell: five great petals and
// five small ones round a fluted throat, a ring of stamens, and the heart hanging in the middle like a clapper. The heart is what you shoot, so nothing is ever drawn
// over it. Its beat is one number, and the throat, the veins of every petal and the halo all move with it. Render only.
import * as THREE from 'three';
import { mergeStatic } from './merge.js';
import { petalGeo, veined, vine, bas, lam } from './bloom.js';
import { HUSK, makeHatchPod, SKIN } from './podmodels.js';

const UP = 1.95, // from the hook to the middle of the pod it was
  CROWN = -UP + HUSK.at(-1).y,
  over = { depthFunc: THREE.AlwaysDepth, transparent: true, fog: false }, // heart and throat lie over the folds of the petals, so that no ink of theirs crosses them
  VERT = `varying vec3 vP; varying float vIn; void main() { vP = position; vec4 p = modelViewMatrix * vec4(position, 1.0);
    vIn = abs(dot(normalize(normalMatrix * normal), normalize(-p.xyz))); gl_Position = projectionMatrix * p; }`,
  shader = (fragmentShader, uniforms, more) => new THREE.ShaderMaterial({ ...over, vertexShader: VERT, fragmentShader, uniforms, ...more });

/**
 * the cable, where it passes over the flower that has you: it bows up over the head of it. Straight, it ran through the petals, and its dark underside between two of
 * them looked like a hole in the skin (the owner, 2026-12-28). `mesh` = the cable alone, `at` = your hook
 */
export function bowCable(mesh, at) {
  const P = mesh.geometry.attributes.position,
    home = (mesh.userData.home ??= P.array.slice());
  let moved = false;
  for (let i = 0; i < P.count; i++) {
    const far = Math.hypot(home[3 * i] - at.x, home[3 * i + 2] - at.z),
      y = home[3 * i + 1] + BOW.up * (1 - THREE.MathUtils.smoothstep(far, BOW.flat, BOW.reach));
    if (Math.abs(P.getY(i) - y) < 1e-4) continue;
    P.setY(i, y);
    moved = true;
  }
  if (moved) P.needsUpdate = true;
}
export const BOW = Object.freeze({ up: 2.6, flat: 2.8, reach: 6.5 }); // metres: how high, as wide as the petals hang, and where it is a straight line again

export class Taker {
  constructor(tex, mats = {}) {
    const S = SKIN.husk;
    this.live = { heart: { value: 0 }, thru: { value: 0.3 } };
    this.u = { uT: { value: 0 }, uK: { value: 0 }, tone: { value: new THREE.Color(S.glow) } };
    this.own = makeHatchPod({ look: 'husk', top: UP, y: 0, floor: -9, open: false, n: 1, empty: true }, tex.pod_organic_a, { mats });
    this.cords = this.own.hang.children.filter((c) => c !== this.own.body);
    const skin = veined(lam({ map: tex.pod_organic_a, color: 0xf0c4e6, side: THREE.DoubleSide, vertexColors: true }), S.glow, 0, this.live);
    // the great petals, and between them the small ones, which stay closer about the throat
    const grow = (n, prof, o, wide) =>
      Array.from({ length: n }, (_, i) => {
        const h = new THREE.Group();
        h.position.y = CROWN;
        h.rotation.order = 'YXZ';
        h.rotation.y = ((i + (o.half ?? 0)) * Math.PI * 2) / n;
        h.add(new THREE.Mesh(petalGeo(prof, i, n, o), skin));
        h.userData.wide = wide + 0.14 * Math.abs(Math.sin(i * 2.3));
        this.own.hang.add(h);
        return h;
      });
    this.own.petals = grow(5, HUSK, { rag: 0.12, curl: 0.62, lap: 1.24, nu: 14, nv: 26, paint: [1.15, 0.85] }, 0.56);
    const small = HUSK.map((p) => new THREE.Vector2(p.x * 0.62, p.y * 0.52 + 0.47));
    this.inner = grow(5, small, { half: 0.5, rag: 0.1, curl: 0.8, lap: 1.05, nu: 10, nv: 16, paint: [1.5, 1.2] }, 0.42);
    this.shell = new THREE.Group();
    this.shell.add(this.own.group);

    // the throat: fluted like the mouth of a bell, its rim cut in scallops, rings of light running down it on every beat
    this.cup = new THREE.Mesh(
      new THREE.SphereGeometry(0.66, 40, 12, 0, Math.PI * 2, 0, Math.PI * 0.42),
      shader(
        `uniform vec3 tone; uniform float uT, uK; varying vec3 vP; varying float vIn; void main() {
          float r = length(vP.xz) / 0.64, a = atan(vP.z, vP.x);
          if (r > 0.88 + 0.12 * abs(cos(a * 5.0))) discard;
          float flute = 0.5 + 0.5 * cos(a * 20.0), run = fract(r * 2.2 - uT * 0.55);
          vec3 c = mix(tone * 0.95, vec3(0.2, 0.05, 0.3), smoothstep(0.28, 0.78, r));
          c *= mix(1.0, 0.45 + 0.75 * flute, smoothstep(0.3, 0.55, r));
          c += tone * (0.25 + 0.6 * uK) * smoothstep(0.72, 0.95, run) * smoothstep(1.0, 0.35, r);
          c = mix(c, vec3(0.93, 0.6, 0.78), smoothstep(0.86, 0.93, r) * 0.7);
          gl_FragColor = vec4(c, 1.0); }`,
        this.u,
        { side: THREE.BackSide },
      ),
    );
    this.halo = new THREE.Mesh(
      new THREE.SphereGeometry(0.4, 28, 20),
      shader('uniform vec3 tone; varying float vIn; void main() { gl_FragColor = vec4(tone, 0.8 * pow(vIn, 2.6)); }', this.u, {
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    this.core = new THREE.Mesh(
      new THREE.SphereGeometry(0.17, 28, 20),
      shader(
        `uniform vec3 tone; uniform float uT, uK; varying vec3 vP; varying float vIn; void main() {
          float a = atan(vP.z, vP.x), w = abs(sin(a * 3.0 + vP.y * 14.0 + uT * 0.5));
          vec3 c = mix(tone * 0.75, vec3(0.94, 1.0, 0.95), smoothstep(0.25, 0.62, vIn));
          c = mix(c, tone * 0.8, (1.0 - smoothstep(0.05, 0.16, w)) * (0.75 - 0.45 * uK) * smoothstep(0.98, 0.8, vIn));
          gl_FragColor = vec4(c, 1.0); }`,
        this.u,
      ),
    );
    this.heart = new THREE.Group();
    this.heart.add(this.halo, this.core);
    // stamens: they come out of the throat, bend away from the heart, and carry a bead of its light
    this.stamens = new THREE.Group();
    const stem = bas({ ...over, color: 0x8a3f86 }),
      bead = bas({ ...over, color: 0xc4ffe4 });
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI * 2) / 10 + 0.1 * Math.sin(i * 3),
        far = 0.62 + 0.09 * Math.sin(i * 2.3),
        low = -0.34 - 0.12 * Math.abs(Math.sin(i * 1.7)),
        at = (r, y) => [Math.sin(a) * r, y, Math.cos(a) * r];
      this.stamens.add(new THREE.Mesh(vine([at(0.34, 0.28), at(0.46, 0.05), at(0.52, -0.16), at(far, low)], [0.022, 0.01], { nv: 8, nu: 5 }), stem));
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 6), bead);
      b.position.set(...at(far, low - 0.02));
      b.scale.y = 1.7;
      this.stamens.add(b);
    }
    mergeStatic(this.stamens);
    this.stamens.children.forEach((m, i) => (m.renderOrder = 6 + 0.1 * i));
    this.stamens.children.forEach((m) => (m.matrixAutoUpdate = true));
    [this.cup, this.halo, this.core].forEach((m, i) => (m.renderOrder = [5, 7, 8][i]));
    // it drips: light falls past your eyes, and whoever wonders where from looks up
    this.drips = [0, 1, 2, 3].map(() => new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 5), bas({ color: 0x9dffd0, fog: false })));
    this.parts = [this.shell, this.cup, this.stamens, this.heart, ...this.drips];
  }
  /** how far its petals stand out (0 shut round you, 2.6 flung wide) */
  spread(split, now, near = 0) {
    const put = (l, k, f) =>
      l.forEach((q, i) => {
        q.visible = true;
        q.rotation.x = -q.userData.wide * (split * k - 0.35 * near) * (1 + 0.05 * Math.sin(now * f + i * 2));
      });
    put(this.own.petals, 1, 1.4);
    put(this.inner, 0.92, 1.9);
  }
  hide() {
    for (const q of [...this.own.petals, ...this.inner]) q.visible = false;
  }
  /** throat, stamens and heart at the hook `at`: `size` of the heart, `beat` 0..1, `on` = how far it has come alive */
  beat(at, now, beat, size, on = 1) {
    this.u.uT.value = now;
    this.u.uK.value = beat;
    this.live.heart.value = on * (0.55 + 0.5 * beat);
    this.heart.position.set(at.x, at.y - 0.5, at.z);
    this.heart.scale.setScalar(Math.max(0.01, size));
    this.cup.position.set(at.x, at.y - 0.42, at.z);
    this.stamens.position.copy(this.cup.position);
    this.stamens.rotation.set(0.05 * Math.sin(now * 1.3), 0.06 * Math.sin(now * 0.7), 0.05 * Math.cos(now * 1.1));
    this.stamens.scale.setScalar(1 + 0.05 * beat);
  }
  drip(at, n0, fall, visible) {
    this.drips.forEach((q, i) => {
      const n = n0 + i / 4,
        k = n % 1,
        a = Math.floor(n) * 2.4 + i * 1.6; // each falls somewhere else round you
      q.visible = visible;
      q.position.set(at.x + 0.75 * Math.sin(a), at.y - 0.5 - fall * k * k, at.z + 0.75 * Math.cos(a));
      q.scale.set(1, 1.5 + 9 * k, 1);
    });
  }
}
