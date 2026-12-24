// THE LINE, DRAWN (engine/freight.js says what happens): a cable on tall ribs over the evening water, and a pod every few metres with somebody in it. The one
// in front and the one behind look at you. A pod that is shot opens, and whoever was in it goes down on two threads and floats by a light. Round the
// player hang the petals of their own. Everything is made with the level and hidden: nothing is built in the middle of the ride. Render only.
import * as THREE from 'three';
import { TICK } from '../engine/defs.js';
import { LINE, lineAt, shutting } from '../engine/freight.js';
import { mergeStatic } from './merge.js';
import { makeHatchPod, SKIN } from './podmodels.js';
import { poseHatchPod, watch } from './podview.js';

export const ROW = Object.freeze({ big: 1.15, man: 1.55, own: 2.35, float: 9, water: -0.55, rib: 34 });
const lam = (c, more) => new THREE.MeshLambertMaterial({ color: c, ...more }),
  UP = 1.95; // from a pod's hook to its middle

/** one of the people: a coat, a pale face, both arms up on the threads, and a small lamp at the belt */
function person(i) {
  const g = new THREE.Group(),
    c = [0x5a74a8, 0xa8624e, 0x6f8a62, 0x927aa8][i % 4],
    coat = lam(c, { emissive: new THREE.Color(c).multiplyScalar(0.45) }), // (their own lamp lights them)
    skin = lam(0xe8b898, { emissive: 0x7a5038 }),
    ball = new THREE.SphereGeometry(1, 8, 6),
    put = (m, x, y, z, sx, sy, sz, rz = 0) => {
      const o = new THREE.Mesh(ball, m);
      o.position.set(x, y, z);
      o.scale.set(sx, sy, sz);
      o.rotation.z = rz;
      g.add(o);
    };
  put(coat, 0, 0, 0, 0.23, 0.4, 0.17);
  put(coat, -0.1, -0.5, 0, 0.1, 0.42, 0.11);
  put(coat, 0.1, -0.48, 0.05, 0.1, 0.42, 0.11);
  put(coat, -0.27, 0.42, 0, 0.07, 0.34, 0.07, 0.28);
  put(coat, 0.27, 0.42, 0, 0.07, 0.34, 0.07, -0.28);
  put(skin, 0, 0.5, 0.02, 0.12, 0.15, 0.13);
  put(skin, -0.35, 0.76, 0, 0.05, 0.07, 0.05);
  put(skin, 0.35, 0.76, 0, 0.05, 0.07, 0.05);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffe0a0, fog: false }));
  lamp.position.set(0.2, 0.08, 0.2);
  g.add(lamp);
  mergeStatic(g);
  // the lamp's light in the haze, and on the water once they float
  const glow = (r, k) =>
      new THREE.Mesh(
        new THREE.SphereGeometry(r, 12, 8),
        new THREE.MeshBasicMaterial({ color: 0xffa040, transparent: true, opacity: k, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }),
      ),
    pool = glow(1.5, 0.3);
  pool.scale.y = 0.02;
  pool.position.y = -0.02;
  pool.visible = false;
  g.add(glow(0.42, 0.32), glow(0.8, 0.14), pool);
  g.userData.pool = pool;
  g.scale.setScalar(ROW.man);
  return g;
}

export class Lineway {
  constructor(view) {
    this.view = view;
    this.path = view.map.freight.path;
    this.group = new THREE.Group();
    this.group.visible = false;
    this.pods = new Map();
    const mats = {},
      dark = lam(0x4a3550),
      thread = new THREE.MeshBasicMaterial({ color: SKIN.husk.glow, transparent: true, opacity: 0.95, fog: false });
    // the cable, and the ribs that hold it: every so often one stands out of the water, bent over it
    const T = this.path.at(-1)[0] + LINE.ahead * LINE.gap + 12,
      along = Array.from({ length: 70 }, (_, k) => lineAt(this.path, LINE.out + ((T - LINE.out) * k) / 69)).map((p) => new THREE.Vector3(p.x, p.y, p.z)),
      still = new THREE.Group();
    still.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(along), 180, 0.055, 5), dark));
    for (let s = LINE.out + 9; s < T; s += ROW.rib / 5.5) {
      const p = lineAt(this.path, s),
        q = lineAt(this.path, s + 0.3),
        L = Math.hypot(q.x - p.x, q.z - p.z) || 1,
        n = [-(q.z - p.z) / L, (q.x - p.x) / L], // to one side of it
        at = (out, y) => new THREE.Vector3(p.x + n[0] * out, y, p.z + n[1] * out),
        curve = new THREE.CatmullRomCurve3([at(4.6, -3), at(5.6, p.y * 0.45), at(4.2, p.y + 1.2), at(1.4, p.y + 1.9), at(0, p.y)]),
        g = new THREE.TubeGeometry(curve, 16, 0.42, 7),
        P = g.attributes.position;
      for (let k = 0; k < P.count; k++) {
        const ring = Math.floor(k / 8) / 16,
          c = curve.getPointAt(ring),
          f = 1 - 0.8 * ring + 0.12 * Math.sin(ring * 40);
        P.setXYZ(k, c.x + (P.getX(k) - c.x) * f, c.y + (P.getY(k) - c.y) * f, c.z + (P.getZ(k) - c.z) * f);
      }
      g.computeVertexNormals();
      still.add(new THREE.Mesh(g, dark));
    }
    mergeStatic(still);
    this.group.add(still);
    for (let i = -LINE.behind; i <= LINE.ahead; i++) {
      if (!i) continue;
      const v = makeHatchPod({ look: 'husk', top: UP, y: 0, floor: -9, open: false, n: 1 }, view.tex.pod_organic_a, { up: 0.2, mats }),
        man = person(i + 20),
        lines = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1, 5).translate(0, 0.5, 0), thread),
        g = new THREE.Group();
      g.add(v.group);
      v.group.add(v.still);
      g.scale.setScalar(ROW.big);
      g.rotation.y = i * 1.3;
      man.visible = lines.visible = false;
      this.group.add(g, man, lines);
      this.pods.set(i, { v, g, man, lines, land: null });
    }
    // your own: what you see of it are the petals it hangs open with
    this.own = makeHatchPod({ look: 'husk', top: UP, y: 0, floor: -9, open: false, n: 1 }, view.tex.pod_organic_a, { mats });
    this.own.tear();
    this.own.body.visible = this.own.strings.visible = this.own.pool.visible = false;
    for (const c of this.own.hang.children) if (!this.own.petals.includes(c)) c.visible = false; // (the cords would hang before your eyes)
    this.shell = new THREE.Group();
    this.shell.add(this.own.group);
    this.shell.scale.setScalar(ROW.own);
    this.group.add(this.shell);
    // its heart, over your head: lit from the moment a shot at it counts, and beating faster as the petals close
    // It sits in a clean cup, and both are drawn over the folds of the petals (depth and all, so no ink line of theirs crosses it)
    const over = { depthFunc: THREE.AlwaysDepth, transparent: true, fog: false },
      cup = new THREE.Mesh(
        new THREE.SphereGeometry(0.62, 28, 12, 0, Math.PI * 2, 0, Math.PI * 0.42),
        new THREE.MeshBasicMaterial({ ...over, color: 0x2a1440, side: THREE.BackSide }),
      ),
      core = new THREE.Mesh(new THREE.SphereGeometry(0.17, 28, 20), new THREE.MeshBasicMaterial({ ...over, color: 0xeafff2 })),
      halo = new THREE.Mesh(
        new THREE.SphereGeometry(0.56, 28, 20),
        new THREE.ShaderMaterial({
          ...over,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          uniforms: { tone: { value: new THREE.Color(SKIN.husk.glow) } },
          vertexShader:
            'varying float vIn; void main() { vec4 p = modelViewMatrix * vec4(position, 1.0); vIn = abs(dot(normalize(normalMatrix * normal), normalize(-p.xyz))); gl_Position = projectionMatrix * p; }',
          fragmentShader: 'uniform vec3 tone; varying float vIn; void main() { gl_FragColor = vec4(tone, 0.85 * pow(vIn, 2.6)); }',
        }),
      );
    [cup, halo, core].forEach((m, i) => (m.renderOrder = 5 + i));
    this.cup = cup;
    this.heart = new THREE.Group();
    this.heart.add(halo, core);
    this.group.add(cup);
    this.group.add(this.heart);
    // it drips: light falls past your eyes, and whoever wonders where from looks up
    this.drips = [0, 1, 2, 3].map(() => new THREE.Mesh(new THREE.SphereGeometry(0.011, 6, 5), new THREE.MeshBasicMaterial({ color: 0x9dffd0, fog: false })));
    this.group.add(...this.drips);
    this.group.traverse((o) => o.isMesh && ((o.frustumCulled = false), (o.userData.dressing = true)));
    view.scene.add(this.group);
  }
  /** its own events; true = nobody else needs this one */
  event(e) {
    const V = this.view,
      C = SKIN.husk;
    if (e.type === 'line_freed') {
      V.impacts.spray(e.x, e.y, e.z, C.light, 34);
      V.impacts.spray(e.x, e.y - 0.3, e.z, 0x8a4aa8, 26);
    } else if (e.type === 'freight_up') {
      V.shakeAmp = 0.5;
      V.shakeT = 0.5;
    } else if (e.type === 'freight_cut') {
      // the heart bursts: you are loose
      const h = this.heart.position;
      V.impacts.spray(h.x, h.y, h.z, 0xeafff2, 40);
      V.impacts.spray(h.x, h.y - 0.2, h.z, C.light, 40);
      V.shakeAmp = 0.4;
      V.shakeT = 0.35;
    } else return false;
    return true;
  }
  update(w, alpha, dt) {
    const f = w.freight;
    if (!f) return;
    const V = this.view,
      t = Math.max(0, f.t - (1 - alpha) * TICK),
      cam = V.cam.position;
    this.group.visible = true;
    for (const [i, q] of this.pods) {
      const s = t + i * LINE.gap,
        p = lineAt(this.path, s),
        since = f.freed[i] == null ? -1 : t - f.freed[i],
        near = Math.hypot(p.x - cam.x, p.z - cam.z);
      q.g.visible = s > LINE.out && near < 125;
      if (!q.g.visible) continue;
      q.g.position.set(p.x, p.y - 0.15, p.z);
      q.g.rotation.z = 0.05 * Math.sin(t * 1.1 + i);
      poseHatchPod(q.v, since >= 0 ? { stir: 0, due: 0, open: f.freed[i], shot: true } : undefined, t, i * 1.7);
      if (q.v.pool) q.v.pool.visible = false;
      if (since < 0) {
        if (near < 22) this.look(q, cam, dt);
        continue;
      }
      this.lower(q, p, since, t, i);
    }
    // the petals shut round you as it takes you; out over the water it hangs open
    const u = Math.min(1, t / 1.5),
      shut = shutting(f),
      beat = Math.max(0, Math.sin(t * (3 + 2 * shut))) ** 3,
      split = f.cut != null ? 2.6 : t < LINE.out ? 1.9 - 1.75 * u * u : 0.1 + 2.1 * Math.min(1, (t - LINE.out) / 2) ** 2 * (1 - shut),
      at = lineAt(this.path, t),
      sway = 0.03 * Math.sin(t * 0.8);
    this.shell.position.set(at.x, at.y + 0.9, at.z);
    this.heart.visible = t > LINE.own && f.cut == null;
    this.heart.position.set(at.x, at.y - 0.5, at.z);
    this.cup.visible = f.cut == null && t > LINE.shut;
    this.cup.position.set(at.x, at.y - 0.42, at.z);
    this.heart.scale.setScalar(Math.min(1, (t - LINE.own) / 0.8) * (0.85 + 0.35 * beat + 0.4 * shut));
    this.drips.forEach((q, i) => {
      const n = t / (1.9 - 0.7 * shut) + i / 4,
        k = n % 1,
        a = Math.floor(n) * 2.4 + i * 1.6; // each falls somewhere else round you
      q.visible = this.heart.visible;
      q.position.set(at.x + 0.75 * Math.sin(a), at.y - 0.5 - 4.5 * k * k, at.z + 0.75 * Math.cos(a));
      q.scale.set(1, 1.5 + 9 * k, 1);
    });
    this.shell.rotation.set(sway, 0.5, sway * 0.7);
    this.own.petals.forEach((q, i) => {
      q.visible = true;
      q.rotation.x = -q.userData.wide * split * (1 + 0.06 * Math.sin(t * 1.4 + i * 2));
    });
  }
  /** the heads come round (podview.js `watch`, in the pod's own space) */
  look(q, cam, dt) {
    const r = q.g.rotation.y,
      dx = (cam.x - q.g.position.x) / ROW.big,
      dz = (cam.z - q.g.position.z) / ROW.big,
      d = Math.hypot(dx, dz) || 1,
      k = Math.min(1, 9 / d); // (it sees farther out here than in a room)
    watch(q.v, { x: (dx * Math.cos(r) - dz * Math.sin(r)) * k, z: (dx * Math.sin(r) + dz * Math.cos(r)) * k }, dt || 1 / 60);
  }
  /** down on the threads, and then on the water by their lamp */
  lower(q, p, since, t, i) {
    const u = Math.min(1, since / LINE.lower),
      top = p.y - LINE.hang,
      y = top + (ROW.water + 0.15 - top) * (u * u * (3 - 2 * u));
    if (u < 1) q.man.position.set(p.x, y, p.z);
    else if (!q.land) {
      q.land = q.man.position.clone();
      q.man.userData.pool.visible = true;
      this.view.impacts.burst('water', q.land.x, ROW.water, q.land.z, 3);
    }
    if (q.land) q.man.position.set(q.land.x, ROW.water + 0.02 + 0.07 * Math.sin(t * 1.9 + i), q.land.z);
    q.man.rotation.set(0, i * 2 + 0.4 * Math.sin(t * 0.7 + i), 0.08 * Math.sin(t * 1.3 + i));
    q.man.visible = true;
    q.lines.visible = u < 1;
    q.lines.position.set(p.x, y + 1.1, p.z);
    q.lines.scale.set(1, Math.max(0.01, top - y - 0.8), 1);
  }
}
