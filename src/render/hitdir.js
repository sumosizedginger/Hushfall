// WHERE A BLOW CAME FROM, on the EDGE of the screen (the owner, 2026-12-24: "when you're hit your screen gives a sign from when and where ... most recent is
// brighter and slowly fades away ... Not overwhelming, just enough to be like hey! ... a screen edge thing, not a reticule thing"). A stroke of a loaded
// brush along the edge on the side the blow came from: ahead = the top, behind = the bottom. Until then it was a soft glow, gone in under half a second,
// that nobody had noticed.
// A PURE model the view feeds and post.js draws (`HIT_GLSL`). The `hurt` event carries where the blow came from (fx, fz; player.js hurtPlayer); a blow with no
// source (a toxic floor, vacuum, a fall) has none and only the all-round flush shows. The stroke is anchored to the WORLD point, so it swings round the edge
// as you turn: turn till it is at the top and you face what hit you. A bigger blow is a longer, thicker stroke; blows from one side refresh one stroke; every
// new blow dims the ones before it, so the brightest is always the last; at most `max` at once; a blow the armour took half of is paler.
import { flashFor } from './hurtflash.js';

export const HITDIR = Object.freeze({ life: 3, hold: 0.3, merge: 0.6, max: 4, flushShare: 0.45, dim: 0.55, width0: 0.42, widthK: 0.28, s0: 0.66, sK: 0.34 });

/** how bright a mark is: its size, what newer blows took from it, its age (full for `hold` seconds, gone at `life`) */
export const markStrength = (m) => {
  const old = Math.max(0, (m.age - HITDIR.hold) / (HITDIR.life - HITDIR.hold));
  return old >= 1 ? 0 : (HITDIR.s0 + HITDIR.sK * m.k) * m.dim * (1 - old) ** 1.4;
};

/**
 * the bearing of world point (x, z) from a viewer at (px, pz) facing yaw, as { s: sin, c: cos } of the angle from straight ahead (positive = to the
 * right)
 */
export function bearing(px, pz, yaw, x, z) {
  const dx = x - px,
    dz = z - pz,
    d = Math.hypot(dx, dz);
  if (d < 1e-6) return { s: 0, c: 1 };
  const fwd = (-Math.sin(yaw) * dx - Math.cos(yaw) * dz) / d,
    right = (Math.cos(yaw) * dx - Math.sin(yaw) * dz) / d;
  return { s: right, c: fwd };
}

export class HitMarkers {
  constructor() {
    this.list = [];
  }
  /** a blow of `amount` from world point (x, z), with the viewer at (px, pz) facing yaw at that moment; `soaked` = what the armour took of it besides */
  hit(x, z, amount, px, pz, yaw, soaked = 0) {
    const k = flashFor(amount + soaked),
      pale = soaked > 0 && soaked >= amount * 0.5;
    if (k <= 0) return null;
    const b = bearing(px, pz, yaw, x, z),
      a = Math.atan2(b.s, b.c);
    const same = this.list.find((m) => {
      const mb = bearing(px, pz, yaw, m.x, m.z),
        d = Math.abs(Math.atan2(Math.sin(Math.atan2(mb.s, mb.c) - a), Math.cos(Math.atan2(mb.s, mb.c) - a)));
      return d < HITDIR.merge;
    });
    if (same) {
      same.x = x;
      same.z = z;
      same.k = Math.max(same.k * (1 - same.age / HITDIR.life), k);
      Object.assign(same, { age: 0, dim: 1, pale });
    }
    const m = same ?? { x, z, k, age: 0, dim: 1, pale };
    for (const o of this.list) if (o !== m) o.dim *= HITDIR.dim; // the last blow is the brightest
    if (same) return same;
    this.list.unshift(m);
    if (this.list.length > HITDIR.max) {
      const old = this.list.slice(1).sort((p, q) => markStrength(q) - markStrength(p));
      this.list = [m, ...old.slice(0, HITDIR.max - 1)]; // the newest always shows
    }
    return m;
  }
  step(dt) {
    for (const m of this.list) m.age += dt > 0 ? dt : 0;
    this.list = this.list.filter((m) => m.age < HITDIR.life);
  }
  /**
   * write the post pass's uniform: four vec4 (sin, cos, strength, half-width in radians, below 0 for a pale one); unused slots have strength 0. `out` is an array of objects
   * with set(x, y, z, w) (THREE.Vector4)
   */
  write(px, pz, yaw, out) {
    for (let i = 0; i < out.length; i++) {
      const m = this.list[i];
      if (!m) {
        out[i].set(0, 1, 0, 0);
        continue;
      }
      const b = bearing(px, pz, yaw, m.x, m.z);
      out[i].set(b.s, b.c, markStrength(m), (m.pale ? -1 : 1) * (HITDIR.width0 + HITDIR.widthK * m.k));
    }
    return out;
  }
}

/**
 * the stroke, for the post pass: `hitMark(q, asp)` = the colour and cover at a point of the picture (q from the middle, -0.5 to 0.5; asp = width / height). It is
 * thickest in its middle, its inner side is ragged like bristles, dry streaks run along it, and a dark line keeps it readable on a bright wall. Never further
 * in than `reach` of the picture's height
 */
export const HIT_REACH = 0.115;
export const HIT_GLSL = `
uniform vec4 uHit[4];          // hitdir.js: where blows came from: (sin, cos) of the bearing from straight ahead, strength, half-width in radians (below 0: the armour took half)
float hitN(float x) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(fract(sin(i * 91.7) * 4375.5), fract(sin((i + 1.0) * 91.7) * 4375.5), f); }
vec4 hitMark(vec2 q, float asp) {
  float edge = min((0.5 - abs(q.x)) * asp, 0.5 - abs(q.y));
  vec4 best = vec4(0.0);
  if (edge > ${HIT_REACH}) return best;
  float ang = atan(q.x * asp, q.y);
  for (int i = 0; i < 4; i++) {
    vec4 h = uHit[i];
    if (h.z <= 0.0) continue;
    float at = atan(h.x, h.y), u = (mod(ang - at + 3.14159265, 6.28318531) - 3.14159265) / abs(h.w);
    if (abs(u) >= 1.0) continue;
    float along = u * abs(h.w), body = 1.0 - u * u, big = smoothstep(0.42, 0.66, abs(h.w));
    float thick = (0.056 + 0.024 * big) * body * (0.72 + 0.42 * hitN(along * 26.0 + 40.0) + 0.16 * hitN(along * 90.0 + 9.0));
    float in0 = 1.0 - smoothstep(thick - 0.006, thick, edge), rim = (1.0 - smoothstep(thick + 0.003, thick + 0.01, edge)) * smoothstep(0.02, 0.3, body);
    float dry = smoothstep(0.62, 0.8, hitN(edge * 210.0 + hitN(along * 7.0) * 3.0)) * smoothstep(0.2, 0.9, edge / max(thick, 0.001)) * 0.55;
    vec3 wet = h.w < 0.0 ? vec3(0.9, 0.38, 0.3) : vec3(0.93, 0.1, 0.05);
    vec3 c = mix(vec3(0.05, 0.015, 0.02), mix(wet * 0.6, wet, smoothstep(0.0, 0.03, edge)), in0);
    float a = h.z * max(in0 * (1.0 - dry), rim * 0.6);
    if (a > best.a) best = vec4(c, a);
  }
  return best;
}
`;
