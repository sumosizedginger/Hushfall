// THE BLACK WATER (the Drowned Chandlery, 2026-12-24): the water of a level with a plug (engine/plug.js). A mirror, the honest way: the room is drawn a second time from
// under the floor, at half the size, and the surface shows it, bent by whatever has moved in it. Rings run out from everybody who wades. A shot of the lamp runs over the
// whole of it as a web of light, only as far as that water goes (the event says which squares: weapons.js sameWater). When the plug is out it turns, and goes down.
// A weak machine (the quality governor) gets the mirror at a quarter of the size, or none. Render only.
import * as THREE from 'three';
import { TICK } from '../engine/defs.js';
import { keptAt, waterNow } from '../engine/tide.js';
import { drainTime } from '../engine/plug.js';
import { sameWater, shockReach } from '../engine/weapons.js';

export const RINGS = 14;
/** m it dips in the middle of the whirl, seconds of a shock, how fast it runs (m/s) */
export const WATER = Object.freeze({ dip: 1.5, shock: 0.9, runs: 46, step: 0.55 });

const VERT = `
attribute float aFloor;
uniform mat4 uMirror;
uniform vec4 uWhirl; // x, z, strength, how low the middle may go
varying vec3 vAt;
varying vec4 vSee;
varying float vDeep, vFar;
#include <common>
void main() {
  vec3 p = position;
  float r = distance(p.xz, uWhirl.xy);
  p.y -= uWhirl.z * min(uWhirl.w, ${WATER.dip.toFixed(1)}) * exp(-r * r / 3.4);
  vec4 at = modelMatrix * vec4(p, 1.0);
  vAt = at.xyz;
  vDeep = at.y - aFloor;
  vSee = uMirror * vec4(at.x, modelMatrix[3].y, at.z, 1.0);
  vec4 mv = viewMatrix * at;
  vFar = -mv.z;
  gl_Position = projectionMatrix * mv;
}`;
const FRAG = `
uniform sampler2D uRoom, uWet;
uniform float uTime, uHas, uFogK;
uniform vec3 uFog;
uniform vec4 uRing[${RINGS}]; // x, z, seconds old, strength
uniform vec4 uShock;          // x, z, seconds old, strength
uniform vec4 uWhirl;
uniform vec4 uCells;          // 1 / (size of the map in metres), its two halves of a cell unused
uniform vec4 uToll;           // x, z, metres the bell's ring has come, strength
varying vec3 vAt;
varying vec4 vSee;
varying float vDeep, vFar;
#include <common>
float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
float soft(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
// lightning lying down: where a warped noise crosses its own middle there is a thread of light
float web(vec2 p, float seed) {
  float v = 0.0, k = 1.0;
  for (int i = 0; i < 3; i++) {
    vec2 q = p * (0.55 + 0.75 * float(i)) + seed * vec2(3.7, 9.1) + float(i) * 17.0;
    q += 1.3 * vec2(soft(q * 1.7 + 5.0), soft(q * 1.7 + 31.0));
    float n = abs(soft(q) - 0.5);
    v += k * (smoothstep(0.05, 0.0, n) + 0.35 * smoothstep(0.16, 0.0, n));
    k *= 0.62;
  }
  return v;
}
void main() {
  vec2 p = vAt.xz, n = vec2(0.0);
  // it is never quite still
  float t = uTime;
  n += 0.012 * vec2(cos(p.x * 1.9 + p.y * 0.7 + t * 0.9), cos(p.y * 2.3 - p.x * 0.6 + t * 0.7));
  n += 0.007 * vec2(cos(p.x * 5.1 - t * 1.3), cos(p.y * 4.7 + t * 1.6));
  float lift = 0.0;
  for (int i = 0; i < ${RINGS}; i++) {
    vec4 R = uRing[i];
    if (R.w <= 0.0) continue;
    vec2 d = p - R.xy;
    float r = length(d) + 0.001, front = r - 1.9 * R.z;
    float a = R.w * exp(-front * front * 7.0) * exp(-R.z * 1.5) * sin(front * 11.0);
    n += d / r * a * 0.16;
    lift += a;
  }
  // the bell's own ring goes over it like the wake of a ship
  if (uToll.w > 0.0) {
    vec2 d = p - uToll.xy;
    float r = length(d) + 0.001, front = r - uToll.z, a = uToll.w * exp(-front * front * 0.8) * sin(front * 5.0);
    n += d / r * a * 0.1;
    lift += 0.6 * a;
  }
  // the whirl
  vec2 w = p - uWhirl.xy;
  float wr = length(w) + 0.001, turn = uWhirl.z * smoothstep(9.0, 0.5, wr);
  float arms = sin(atan(w.y, w.x) * 3.0 + 7.0 * log(wr + 0.3) + t * 7.0);
  n += turn * (0.11 * arms * w / wr + 0.05 * vec2(-w.y, w.x) / wr);

  vec3 eye = normalize(cameraPosition - vAt);
  float up = clamp(eye.y, 0.0, 1.0), F = 0.1 + 0.9 * pow(1.0 - up, 2.6);
  vec2 uv = vSee.xy / max(vSee.w, 0.001) + n * (0.35 + 1.4 / (1.0 + 0.2 * vFar));
  vec3 room = uHas > 0.5 ? texture2D(uRoom, clamp(uv, 0.002, 0.998)).rgb : mix(vec3(0.05, 0.045, 0.05), uFog, 0.5);
  // black, a little green where it is thin: the brighter the thing over it, the better it is seen
  vec3 deep = mix(vec3(0.007, 0.016, 0.015), vec3(0.002, 0.005, 0.008), clamp(vDeep * 0.7, 0.0, 1.0));
  vec3 c = deep + room * room / (room + 0.03) * (0.2 + 0.8 * F) * vec3(0.86, 0.96, 1.0);
  c += vec3(0.16, 0.24, 0.26) * max(0.0, lift) * 0.4 * (0.3 + F);
  c += turn * vec3(0.12, 0.2, 0.2) * smoothstep(0.55, 1.0, arms) * smoothstep(8.0, 1.0, wr);
  // the edge of it, where it meets stone
  c += vec3(0.05, 0.08, 0.075) * smoothstep(0.1, 0.02, vDeep);
  float a = mix(mix(0.8, 0.985, clamp(vDeep * 0.9, 0.0, 1.0)), 1.0, F);

  if (uShock.w > 0.0) {
    float wet = texture2D(uWet, p * uCells.xy).r, d = distance(p, uShock.xy), s = uShock.z, run = ${WATER.runs.toFixed(1)} * s;
    float here = smoothstep(run + 0.4, run - 1.6, d) * smoothstep(0.25, 0.75, wet) * uShock.w;
    float beat = floor(s * 26.0), k = exp(-s * 4.2);
    float l = web(p * 1.25, beat) * k;
    float front = exp(-pow(d - run, 2.0) * 0.55) * step(s, 0.6);
    vec3 hot = mix(vec3(0.18, 0.75, 1.0), vec3(1.0, 0.97, 0.86), clamp(l * 1.1 - 0.35, 0.0, 1.0));
    c += here * (hot * l * 3.4 + vec3(0.1, 0.42, 0.55) * k * (0.7 + 0.3 * hash(vec2(beat, 3.0))) + vec3(0.9, 0.98, 1.0) * front * 1.5);
    a = max(a, here * k);
  }
  c = mix(c, uFog, 1.0 - exp(-uFogK * uFogK * vFar * vFar));
  gl_FragColor = vec4(c, a);
  #include <colorspace_fragment>
}`;

/** the squares it lies on, as one sheet: finer in the round of the plug, where it turns */
function sheet(map, high, plug, R = map.tide.rect ?? [0, 0, map.w - 1, map.h - 1]) {
  const S = map.cell,
    pos = [],
    deep = [];
  for (let z = R[1]; z <= R[3]; z++)
    for (let x = R[0]; x <= R[2]; x++) {
      const k = map.kind(x, z);
      if ((k !== 'floor' && k !== 'outdoor') || map.floor(x, z) >= high) continue;
      const f = map.floor(x, z),
        n = Math.hypot((x + 0.5) * S - plug[0], (z + 0.5) * S - plug[1]) < 7 ? 5 : 1,
        q = S / n;
      for (let i = 0; i < n; i++)
        for (let j = 0; j < n; j++) {
          const a = x * S + i * q,
            b = z * S + j * q;
          pos.push(a, 0, b, a, 0, b + q, a + q, 0, b + q, a, 0, b, a + q, 0, b + q, a + q, 0, b);
          for (let v = 0; v < 6; v++) deep.push(f);
        }
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aFloor', new THREE.Float32BufferAttribute(deep, 1));
  g.computeBoundingSphere();
  g.boundingSphere.radius += 2;
  return g;
}

export class BlackWater {
  /** `plug` = [x, z] of the drain, in metres */
  constructor(map, plug) {
    this.map = map;
    this.plug = plug;
    this.high = map.tide.levels[0][1];
    this.wet = new THREE.DataTexture(new Uint8Array(map.w * map.h).fill(0), map.w, map.h, THREE.RedFormat);
    this.wet.magFilter = this.wet.minFilter = THREE.LinearFilter;
    this.wet.unpackAlignment = 1;
    this.wet.needsUpdate = true;
    const V4 = (...a) => new THREE.Vector4(...a);
    this.uniforms = {
      uRoom: { value: null },
      uWet: { value: this.wet },
      uMirror: { value: new THREE.Matrix4() },
      uTime: { value: 0 },
      uHas: { value: 0 },
      uFog: { value: new THREE.Color(0x101a2a) },
      uFogK: { value: 0.012 },
      uRing: { value: Array.from({ length: RINGS }, () => V4(0, 0, 0, 0)) },
      uShock: { value: V4(0, 0, 9, 0) },
      uWhirl: { value: V4(plug[0], plug[1], 0, 0) },
      uCells: { value: V4(1 / (map.w * map.cell), 1 / (map.h * map.cell), 0, 0) },
      uToll: { value: V4(0, 0, 0, 0) },
    };
    this.mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: this.uniforms, transparent: true });
    this.mat.name = 'blackwater';
    this.sea = new THREE.Mesh(sheet(map, this.high, plug), this.mat);
    this.sea.renderOrder = 2;
    this.sea.userData.dressing = true;
    this.group = new THREE.Group();
    this.group.add(this.sea);
    // the hollows that keep theirs (tide.js `keep`): the same water, each with a mirror of its own, seen once the sea has gone down past them
    this.kept = (map.tide.keep ?? []).map(({ rect, y }) => {
      const u = { ...this.uniforms, uMirror: { value: new THREE.Matrix4() }, uHas: { value: 0 }, uWhirl: { value: V4(0, 0, 0, 0) } },
        m = new THREE.Mesh(sheet(map, y, plug, rect), new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: u, transparent: true }));
      m.material.name = 'blackwater';
      m.position.y = y;
      m.renderOrder = 2;
      m.visible = false;
      m.userData.dressing = true;
      this.group.add(m);
      return { m, u, y, x: ((rect[0] + rect[2] + 1) / 2) * map.cell, z: ((rect[1] + rect[3] + 1) / 2) * map.cell };
    });
    this.cam = new THREE.PerspectiveCamera();
    this.cam.matrixAutoUpdate = false;
    this.nth = 0;
    this.last = new Map(); // who waded where when they last left a ring
    this.level = this.high;
  }
  ring(x, z, k = 1) {
    const R = this.uniforms.uRing.value[this.nth++ % RINGS];
    R.set(x, z, 0, k);
  }
  /** the lamp's shot has gone into it: `e` = the `arc` event, its `wet` the places it went in and the bodies it found. Returns the squares it ran over, or null */
  shock(w, e) {
    if (!e.wet?.length) return null;
    const [x, z] = e.wet[0],
      cells = sameWater(w, x, z, shockReach(e.charge ?? 0)).cells;
    this.wet.image.data.fill(0);
    for (const [a, b] of cells) this.wet.image.data[b * this.map.w + a] = 255;
    this.wet.needsUpdate = true;
    this.uniforms.uShock.value.set(x, z, 0, 1);
    return cells;
  }
  /** how high it stands at a place */
  at(x, z) {
    return Math.max(this.level, keptAt(this.map, Math.floor(x / this.map.cell), Math.floor(z / this.map.cell))?.y ?? -Infinity);
  }
  isWet(x, z) {
    const c = [Math.floor(x / this.map.cell), Math.floor(z / this.map.cell)],
      k = this.map.kind(...c);
    return (k === 'floor' || k === 'outdoor') && this.map.floor(...c) < this.at(x, z) - 0.03 && this.inside(...c);
  }
  inside(x, z) {
    const R = this.map.tide.rect;
    return !R || (x >= R[0] && x <= R[2] && z >= R[1] && z <= R[3]);
  }
  /** `ring` = { x, z, r, k } of the bell, or null */
  update(w, dt, time, bell = null, calm = false) {
    const U = this.uniforms,
      L = (this.level = waterNow(w));
    this.sea.position.y = L;
    for (const k of this.kept) k.m.visible = L < k.y - 0.01;
    U.uTime.value = time;
    for (const R of U.uRing.value) if (R.w > 0 && (R.z += dt) > 3) R.w = 0;
    const s = U.uShock.value;
    if (s.w > 0 && (s.z += dt) > WATER.shock) s.w = 0;
    if (calm) s.w = Math.min(s.w, 0.45);
    // whoever wades leaves rings
    for (const o of [w.player, ...w.enemies]) {
      if (o.state === 'dead' || (o.y ?? 0) > this.at(o.x, o.z) + 0.05 || !this.isWet(o.x, o.z)) continue;
      const id = o === w.player ? 'you' : o.id,
        was = this.last.get(id);
      if (was && Math.hypot(o.x - was[0], o.z - was[1]) < WATER.step) continue;
      if (was) this.ring(o.x, o.z, o === w.player ? 0.8 : 1);
      this.last.set(id, [o.x, o.z]);
    }
    if ((this.drip = (this.drip ?? 1) - dt) <= 0) {
      // the roof sweats
      this.drip = 0.35 + 0.8 * Math.abs(Math.sin(time * 7.3));
      const a = this.sea.geometry.attributes.position,
        i = Math.floor(Math.abs(Math.sin(time * 91.7)) * (a.count - 1));
      this.ring(a.getX(i), a.getZ(i), 0.35);
    }
    const t = w.plug ? (w.tick - w.plug.at) * TICK : -1,
      all = drainTime(this.map),
      k = t < 0 ? 0 : Math.min(1, t / 1.6) * Math.min(1, Math.max(0, (all + 0.4 - t) / 1.2));
    U.uWhirl.value.z = k;
    U.uWhirl.value.w = Math.max(0, L - 0.15);
    if (bell) U.uToll.value.set(bell.x, bell.z, bell.r, bell.k);
    else U.uToll.value.w = 0;
  }
  /** may the eye (a Sight that has just looked) see any of it? Without this the room was drawn twice in the dry shop too, with no water in the picture */
  inView(sight) {
    if (sight.all) return true;
    const { map } = this,
      S = map.cell;
    this.squares ??= [];
    if (!this.squares.length)
      for (let z = 0; z < map.h; z++)
        for (let x = 0; x < map.w; x++) {
          const wet = ['floor', 'outdoor'].includes(map.kind(x, z)) && map.floor(x, z) < this.high && this.inside(x, z);
          if (wet) this.squares.push([(x + 0.5) * S, (z + 0.5) * S]);
        }
    return this.squares.some(([x, z]) => this.isWet(x, z) && sight.near(x, z, 0, this.at(x, z) + 0.35));
  }
  /** draw the room as the water sees it. `size` = [w, h] of the picture, null for no mirror */
  reflect(renderer, scene, cam, size, fog) {
    const all = this.uniforms;
    if (fog) {
      all.uFog.value.copy(fog.color);
      all.uFogK.value = fog.density ?? 0.012;
    }
    all.uHas.value = 0;
    for (const k of this.kept) k.u.uHas.value = 0;
    if (!size) return false;
    // one mirror a picture: of the hollow, when that is the water you stand nearest to
    const p = cam.position,
      far = (x, z) => Math.hypot(p.x - x, p.z - z),
      own = this.kept.find((k) => k.m.visible && p.y > k.y + 0.05 && far(k.x, k.z) < far(...this.plug)),
      U = own?.u ?? all,
      L = own?.y ?? this.sea.position.y,
      C = this.cam;
    if (cam.position.y <= L + 0.05) return false;
    if (!this.rt) this.rt = new THREE.WebGLRenderTarget(size[0], size[1], { type: THREE.HalfFloatType, depthBuffer: true });
    else if (this.rt.width !== size[0] || this.rt.height !== size[1]) this.rt.setSize(size[0], size[1]);
    // the eye, as far under the water as it is over it, looking up the way you look down
    const at = new THREE.Vector3().setFromMatrixPosition(cam.matrixWorld),
      m = new THREE.Matrix4().extractRotation(cam.matrixWorld),
      to = new THREE.Vector3(0, 0, -1).applyMatrix4(m).add(at),
      up = new THREE.Vector3(0, 1, 0).applyMatrix4(m);
    C.position.set(at.x, 2 * L - at.y, at.z);
    C.up.set(up.x, -up.y, up.z);
    C.lookAt(to.x, 2 * L - to.y, to.z);
    C.updateMatrix();
    C.matrixWorld.copy(C.matrix);
    C.matrixWorldInverse.copy(C.matrixWorld).invert();
    C.projectionMatrix.copy(cam.projectionMatrix);
    U.uMirror.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(C.projectionMatrix).multiply(C.matrixWorldInverse);
    // nothing that is under the water: the near side of the picture is the water itself (Lengyel's slanted near plane)
    const P = new THREE.Plane(new THREE.Vector3(0, 1, 0), -(L - 0.02)).applyMatrix4(C.matrixWorldInverse),
      c = new THREE.Vector4(P.normal.x, P.normal.y, P.normal.z, P.constant),
      e = C.projectionMatrix.elements,
      q = new THREE.Vector4((Math.sign(c.x) + e[8]) / e[0], (Math.sign(c.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]);
    c.multiplyScalar(2 / c.dot(q));
    e[2] = c.x;
    e[6] = c.y;
    e[10] = c.z + 1;
    e[14] = c.w;
    C.projectionMatrixInverse.copy(C.projectionMatrix).invert();
    const was = this.group.visible,
      auto = renderer.shadowMap.autoUpdate,
      target = renderer.getRenderTarget();
    this.group.visible = false;
    renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(this.rt);
    renderer.clear();
    renderer.render(scene, C);
    renderer.setRenderTarget(target);
    renderer.shadowMap.autoUpdate = auto;
    this.group.visible = was;
    all.uRoom.value = this.rt.texture;
    U.uHas.value = 1;
    return true;
  }
  dispose() {
    this.sea.geometry.dispose();
    this.mat.dispose();
    for (const { m } of this.kept) {
      m.geometry.dispose();
      m.material.dispose();
    }
    this.wet.dispose();
    this.rt?.dispose();
  }
}
