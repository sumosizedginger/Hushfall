// THE FERRY ADRIFT, DRAWN (engine/castoff.js says what happens). She is a body of her own from the start (levelmesh.js `lvl.ship`); here she moves, the water
// opens round her, and the pods the bell throws come over: tumbling, a tail of their own light behind them, and they open like a flower where they land.
// Everything stands in a pool made with the level, so nothing is built (and no shader is compiled) in the middle of the ride. Render only.
import * as THREE from 'three';
import { TICK } from '../engine/defs.js';
import { RIDE } from '../engine/castoff.js';
import { DECK, ferryAt } from '../engine/ferry.js';
import { poseHatchPod } from './podview.js';
import { makeHatchPod, SKIN } from './podmodels.js';

export const CAST = Object.freeze({ pool: 14, big: 1.75, lie: 5.5, shrink: 1.2, tail: 7, sway: 0.011, righting: 4 });
const UP = 1.2; // the pod's own middle under its hook
const C = SKIN.husk;

/** a thrown pod: the husk of podmodels.js turned about its middle, and its tail */
function thrown(tex) {
  const v = makeHatchPod({ look: 'husk', top: UP, y: 0, floor: -1.1, open: false, n: 1 }, tex.pod_organic_a),
    body = new THREE.Group(),
    group = new THREE.Group();
  v.group.position.y = UP;
  body.add(v.group);
  body.scale.setScalar(CAST.big);
  // the tail: a long cone of its light, wide at the pod and nothing at the end
  const g = new THREE.CylinderGeometry(0.02, 0.8, CAST.tail, 9, 6, true).translate(0, CAST.tail / 2, 0),
    P = g.attributes.position,
    col = new Float32Array(P.count * 4),
    c = new THREE.Color(C.light);
  for (let i = 0; i < P.count; i++) {
    col.set([c.r, c.g, c.b, (1 - P.getY(i) / CAST.tail) ** 1.4], i * 4);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 4));
  const tail = new THREE.Mesh(
    g,
    new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.8, depthWrite: false, fog: false, side: THREE.DoubleSide }),
  );
  group.add(body, tail);
  group.visible = false;
  group.traverse((o) => o.isMesh && ((o.frustumCulled = false), (o.userData.dressing = true)));
  return { v, body, tail, group, id: null, down: 0 };
}

/** the water she pushes aside: ragged white down both her sides, and what she leaves behind */
function wash(water) {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(92, 30).rotateX(-Math.PI / 2).translate(9, 0, 4.5),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { u_t: { value: 0 }, u_k: { value: 0 } },
      vertexShader: 'varying vec2 v; void main() { v = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `
        varying vec2 v; uniform float u_t, u_k;
        float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + vec2(1.0, 1.0)), f.x), f.y); }
        void main() {
          float half_ = 4.6 * smoothstep(-30.0, -17.0, v.x); // her own beam: a point at the bow
          float side = abs(v.y - 4.5);
          float astern = max(0.0, v.x - 12.0);
          float edge = half_ + 0.35 + astern * 0.13;
          float line = 1.0 - smoothstep(0.0, 0.5 + astern * 0.05, abs(side - edge));
          float behind = step(12.0, v.x) * (1.0 - smoothstep(0.0, edge, side)) * 0.62;
          float far = 1.0 - smoothstep(4.0, 42.0, astern);
          float p = n(vec2(v.x * 0.9 - u_t * 2.1, v.y * 1.6)) * 0.62 + n(vec2(v.x * 2.7 - u_t * 3.0, v.y * 3.4 + u_t * 0.4)) * 0.38;
          float cover = max(line * 0.85, behind) * far * smoothstep(-30.5, -27.0, v.x) * u_k;
          float a = smoothstep(1.0 - cover, 1.0 - cover + 0.14, p + 0.1);
          if (a < 0.02) discard;
          gl_FragColor = vec4(mix(vec3(0.36, 0.5, 0.6), vec3(0.86, 0.88, 0.86), smoothstep(0.42, 0.75, p)), a * 0.8);
        }`,
    }),
  );
  m.position.y = water + 0.04;
  m.renderOrder = 2;
  m.visible = false;
  m.userData.dressing = true;
  return m;
}

const dir = new THREE.Vector3(),
  axis = new THREE.Vector3(0, 1, 0),
  turn = new THREE.Quaternion(),
  spin = new THREE.Quaternion();

export class Castaway {
  constructor(view, ship, water) {
    this.view = view;
    this.ship = ship;
    this.water = water;
    this.lean = [ship.rotation.x, ship.rotation.z];
    this.pods = [];
    for (let i = 0; i < CAST.pool; i++) {
      const q = thrown(view.tex);
      this.pods.push(q);
      view.scene.add(q.group);
    }
    this.wash = wash(water);
    ship.add(this.wash);
    this.on = false;
    this.next = 0;
  }
  /** she is loose: no longer where the shots are traced (surfgrid.js) */
  loose() {
    this.on = true;
    this.wash.visible = true;
    this.ship.traverse((o) => (o.userData.adrift = true));
    this.view.snap(this.view.world);
  }
  take() {
    // a free one, or the one that has lain longest
    let best = this.pods[0];
    for (const q of this.pods) {
      if (q.id == null) return q;
      if ((q.down || Infinity) < (best.down || Infinity)) best = q;
    }
    return best;
  }
  free(q) {
    q.id = null;
    q.down = 0;
    q.group.visible = false;
    if (q.group.parent !== this.view.scene) this.view.scene.add(q.group);
  }
  update(w, alpha, dt) {
    const r = w.ride;
    if (!r) return;
    if (!this.on) this.loose();
    const V = this.view,
      t = Math.max(0, r.t - (1 - alpha) * TICK),
      at = ferryAt(w.map.castoff.path, t);
    this.ship.position.set(at.x, this.ship.position.y, at.z);
    const up = Math.min(1, t / CAST.righting); // moored she leans on the pier; afloat she comes level, before anything lands on her deck
    this.ship.rotation.set(this.lean[0] * (1 - up) ** 2, this.ship.rotation.y, this.lean[1] * (1 - up) ** 2);
    this.wash.material.uniforms.u_t.value = t;
    this.wash.material.uniforms.u_k.value = Math.min(1, t / 3);
    if (t > this.next && dt > 0) {
      // water thrown up where her blunt bow and the dead paddle box meet it
      this.next = t + 0.16 + 0.1 * V.rnd();
      V.impacts.burst('water', at.x - 18 + 3 * V.rnd(), this.water + 0.05, at.z - 1.1 * V.rnd() - 0.4, 0.5);
      V.impacts.burst('water', at.x - 27 + 2 * V.rnd(), this.water + 0.05, at.z + 1.5 + 2 * V.rnd(), 0.6);
    }
    for (const s of r.pods) {
      let q = this.pods.find((o) => o.id === s.id);
      if (!q) {
        if (s.down) continue;
        q = this.take();
        this.free(q);
        q.id = s.id;
        q.v.pool && (q.v.pool.visible = false);
        q.group.visible = true;
        q.tail.visible = true;
      }
      if (!s.down) this.fly(q, s, t);
    }
    for (const q of this.pods) if (q.down) this.lie(q, t);
  }
  fly(q, s, t) {
    const u = Math.min(1, Math.max(0, (t - s.t0) / RIDE.flight)),
      dy = s.y1 - s.y0 + 4 * RIDE.arch * (1 - 2 * u);
    q.group.position.set(s.x0 + (s.x1 - s.x0) * u, s.y0 + (s.y1 - s.y0) * u + 4 * RIDE.arch * u * (1 - u), s.z0 + (s.z1 - s.z0) * u);
    dir.set(s.x0 - s.x1, -dy, s.z0 - s.z1).normalize(); // back along its way
    turn.setFromUnitVectors(axis, dir);
    q.tail.quaternion.copy(turn);
    q.body.quaternion.copy(turn).multiply(spin.setFromAxisAngle(axis, t * 5 + s.id));
    q.body.scale.setScalar(CAST.big * Math.min(1, 0.25 + u * 5)); // it swells out of the bell's mouth
    poseHatchPod(q.v, { stir: t - 9, due: t + 1, open: null }, t, s.id);
    q.v.glow.color.setHex(C.glow).multiplyScalar(1.25);
  }
  /** where it came down it stands on its crown, its petals out like a flower's, and dries up */
  lie(q, t) {
    const since = t - q.down;
    poseHatchPod(q.v, { stir: 0, due: 0, open: q.down }, t, q.id);
    if (q.v.pool) q.v.pool.visible = false;
    if (q.v.strings) q.v.strings.visible = false;
    q.body.scale.setScalar(CAST.big * Math.max(0.01, Math.min(1, (CAST.lie + CAST.shrink - since) / CAST.shrink)));
    if (since > CAST.lie + CAST.shrink) this.free(q);
  }
  event(e) {
    const V = this.view,
      far = Math.hypot((e.x ?? 0) - V.cam.position.x, (e.z ?? 0) - V.cam.position.z);
    if (e.type === 'ferry_adrift') {
      this.loose();
      V.shakeAmp = 0.7;
      V.shakeT = 0.5;
    } else if (e.type === 'sky_pop') {
      const q = this.near(e);
      if (q) this.free(q);
      V.impacts.spray(e.x, e.y, e.z, C.light, 46);
      V.impacts.spray(e.x, e.y, e.z, 0x8a4aa8, 40);
    } else if (e.type === 'pod_land') {
      const q = this.near(e),
        t = V.world.ride?.t ?? 0;
      V.impacts.spray(e.x, e.y + 0.6, e.z, C.light, 30);
      V.impacts.spray(e.x, e.y + 0.3, e.z, 0x8a4aa8, 22);
      V.impacts.burst(e.deck ? 'wood' : 'stone', e.x, e.y + 0.1, e.z, 3);
      const amp = Math.max(0, 1 - far / 22) * (e.deck ? 0.9 : 0.5);
      V.shakeAmp = Math.max(V.shakeT > 0 ? V.shakeAmp : 0, amp);
      V.shakeT = Math.max(V.shakeT || 0, 0.35);
      if (!q) return;
      q.down = t || 1e-3;
      q.tail.visible = false;
      q.body.quaternion.setFromAxisAngle(dir.set(1, 0, 0), Math.PI);
      q.group.position.set(e.x, e.y + 0.55 * CAST.big, e.z);
      if (e.deck) {
        q.group.position.set(e.x - V.world.ride.x, DECK.y + 0.55 * CAST.big, e.z - V.world.ride.z);
        this.ship.add(q.group); // it goes along
      }
    }
  }
  near(e) {
    let best = null,
      bd = 9;
    for (const q of this.pods) {
      if (q.id == null || q.down) continue;
      const d = q.group.position.distanceTo(dir.set(e.x, e.y, e.z));
      if (d < bd) [best, bd] = [q, d];
    }
    return best;
  }
  /** the slow roll of a deck under your feet (radians) */
  sway(time) {
    return this.on ? CAST.sway * Math.sin(time * 0.9) + 0.4 * CAST.sway * Math.sin(time * 1.7 + 1) : 0;
  }
}
