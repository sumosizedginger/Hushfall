// A HOLED BOAT GOES DOWN (engine/hulks.js says when). She heels away from whatever stands beside her (`rollSide`), settles by the stern, and stops on the harbour's mud with her mast
// and the head of her sail still out of the water. Drawn from the time since she was holed, so a loaded save finds her where she is. Render only.
import * as THREE from 'three';
import { TICK } from '../engine/defs.js';
import { sunkAt } from '../engine/hulks.js';

export const SINK = Object.freeze({ time: 11, heel: 0.42, trim: 0.2, down: 2.75, foam: 6 }); // foam: seconds the white water lasts after she is down

/**
 * the white water where she goes down: a ragged ring that boils up round her, breaks into patches and slides apart. One flat mesh a boat, added when she is
 * holed. `u_t` = seconds since; drawn from that alone
 */
function foam(water) {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(13, 8.5).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { u_t: { value: 0 } },
      vertexShader: 'varying vec2 v; void main() { v = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `
        varying vec2 v; uniform float u_t;
        float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + vec2(1.0, 1.0)), f.x), f.y); }
        void main() {
          float k = clamp(u_t / 11.0, 0.0, 1.0), gone = clamp((u_t - 11.0) / 6.0, 0.0, 1.0);
          float r = length(v / vec2(4.6, 1.9)); // her own shape on the water
          float swirl = n(v * 1.7 + vec2(u_t * 0.35, -u_t * 0.22)) * 0.6 + n(v * 4.1 - vec2(u_t * 0.5, u_t * 0.3)) * 0.4;
          float ring = 1.0 - smoothstep(0.0, 0.42 + 0.35 * k, abs(r - mix(0.85, 1.05, k) - gone * 0.3));
          float boil = (1.0 - smoothstep(0.2, 1.0, r)) * smoothstep(0.45, 1.0, k) * (1.0 - gone);
          float cover = max(ring * (1.0 - 0.35 * k), boil) * smoothstep(0.0, 0.8, u_t) * (1.0 - gone);
          float a = smoothstep(1.0 - cover, 1.0 - cover + 0.16, swirl + 0.12);
          if (a < 0.02) discard;
          gl_FragColor = vec4(mix(vec3(0.42, 0.62, 0.66), vec3(0.93, 0.95, 0.9), smoothstep(0.45, 0.8, swirl)), a * 0.88);
        }`,
    }),
  );
  m.position.y = water + 0.03;
  m.renderOrder = 2;
  m.userData.dressing = true;
  return m;
}

const ease = (a, b, t) => {
  const k = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
/** `t` seconds after she was holed: how far she has heeled, trimmed by the stern (radians) and gone down (metres) */
export function sinkPose(t, side = 1) {
  const s = SINK.time,
    lurch = 0.09 * Math.exp(-t * 0.5) * Math.sin(t * 2.6);
  return {
    heel: side * (0.12 * ease(0, 0.7, t) + (SINK.heel - 0.12) * ease(1.2, s, t) + lurch),
    trim: SINK.trim * (0.75 * ease(0.4, s * 0.55, t) + 0.25 * ease(s * 0.55, s, t)),
    down: SINK.down * (0.12 * ease(0, 1.5, t) + 0.88 * ease(1.5, s, t)),
  };
}

const TALL = new Set(['crane', 'gantry', 'ferry', 'tower', 'lighthouse', 'hoist']),
  REACH = 9; // metres: farther off than this her mast cannot touch it
/** which way she rolls: her mast goes down on the side away from the nearest tall thing (the owner, F9, 2026-12-24: "Ship goes through the crane when sunk") */
export function rollSide(b, yaw, scenery) {
  if (scenery[b.i]?.roll) return scenery[b.i].roll; // (the map says so: what stands beside her is a set piece, not scenery)
  let best = REACH,
    side = b.i % 2 ? 1 : -1;
  for (const s of scenery) {
    const dx = s.x - b.x,
      dz = s.z - b.z,
      d = Math.hypot(dx, dz);
    if (!TALL.has(s.kind) || d >= best) continue;
    best = d;
    side = dx * Math.sin(yaw) + dz * Math.cos(yaw) > 0 ? -1 : 1; // (a heel above 0 lays the mast toward her own +z)
  }
  return side;
}

export class Sinking {
  /** `boats` = levelmesh's [{ i, group }]; `scenery` = the map's; `burst(family, x, y, z, k)` throws spray */
  constructor(boats, scenery, marks, burst, rnd, water) {
    this.boats = boats.map((b) => {
      const home = b.group.position.clone(),
        yaw = b.group.rotation.y;
      return { ...b, home, yaw, side: rollSide({ i: b.i, x: home.x, z: home.z }, yaw, scenery), next: 0 };
    });
    this.marks = marks;
    this.burst = burst;
    this.rnd = rnd;
    this.water = water;
    // (laid at the start, unseen: its shader is ready before the first boat goes down)
    for (const b of this.boats) {
      if (!b.group.parent) continue;
      b.foam = foam(water);
      b.foam.position.x = b.home.x;
      b.foam.position.z = b.home.z;
      b.foam.rotation.y = b.yaw;
      b.foam.visible = false;
      b.group.parent.add(b.foam);
    }
  }
  update(w, alpha = 0) {
    for (const b of this.boats) {
      const at = sunkAt(w, b.i);
      if (at == null || b.done) continue;
      const t = (w.tick - at + alpha) * TICK,
        p = sinkPose(t, b.side);
      if (!b.down) {
        b.down = true;
        b.group.traverse((o) => (o.userData.adrift = true)); // she is no longer where the shots are traced (surfgrid.js)
        this.marks.holes.drop((o) => o.prop === 'boat:' + b.i);
        if (b.foam) b.foam.visible = true;
      }
      b.group.position.set(b.home.x, b.home.y - p.down, b.home.z);
      b.group.rotation.set(p.heel, b.yaw, p.trim, 'YXZ');
      b.group.updateMatrixWorld(true);
      if (b.foam) b.foam.material.uniforms.u_t.value = t;
      if (t < SINK.time && t >= b.next) {
        // the air leaves her
        b.next = t + 0.09 + 0.1 * this.rnd();
        const v = new THREE.Vector3(-3.6 + 7 * this.rnd() * (1 - 0.6 * (t / SINK.time)), 0, (this.rnd() < 0.5 ? -1 : 1) * (0.9 + 0.5 * this.rnd()));
        v.applyAxisAngle(new THREE.Vector3(0, 1, 0), b.yaw).add(b.home);
        this.burst('water', v.x, this.water + 0.05, v.z, 0.5 + this.rnd());
      }
      if (t > SINK.time + SINK.foam) {
        b.done = true;
        if (b.foam) b.foam.visible = false;
      }
    }
  }
}
